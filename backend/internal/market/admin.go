package market

import (
	"errors"
	"fmt"
	"math"
	"os"
	"sort"
	"time"
)

// 后台管理：排行榜任务状态、手动重算、数据质量检查。

// RankJobStatus 一个市场排行榜任务的状态。
type RankJobStatus struct {
	Market    string        `json:"market"`
	AsOf      string        `json:"asOf"`
	UpdatedAt string        `json:"updatedAt"`
	Items     int           `json:"items"`
	Failed    int           `json:"failed"`
	Pool      int           `json:"pool"`
	Outdated  bool          `json:"outdated"` // 存的是旧格式，等重算
	Due       string        `json:"due"`      // 现在应该算到的交易日
	NextRun   string        `json:"nextRun"`  // RFC3339
	Building  *RankProgress `json:"building,omitempty"`
	Queued    bool          `json:"queued"` // 手动重算已排队（在等另一个市场算完）
	Off       bool          `json:"off"`    // RANKING=off，定时任务没开
}

func RankJobs() []RankJobStatus {
	out := []RankJobStatus{}
	now := time.Now()
	for _, market := range []string{rankMarketUS, rankMarketCN} {
		st := rankStates[market]
		s := RankJobStatus{
			Market:  market,
			Due:     st.spec.latestSession(now).Format("2006-01-02"),
			NextRun: st.spec.nextRun(now).UTC().Format(time.RFC3339),
			Queued:  st.queued.Load() && !st.busy.Load(),
			Off:     os.Getenv("RANKING") == "off",
		}
		st.mu.RLock()
		if cur := st.current; cur != nil {
			s.AsOf, s.UpdatedAt, s.Items, s.Failed, s.Pool = cur.AsOf, cur.UpdatedAt, len(cur.Items), cur.Failed, cur.Pool
			s.Outdated = cur.Version < rankingVersion
		}
		st.mu.RUnlock()
		if st.busy.Load() {
			s.Building = &RankProgress{Done: int(st.done.Load()), Total: int(st.total.Load())}
		}
		out = append(out, s)
	}
	return out
}

var ErrRankBusy = errors.New("这个市场正在计算或已经排队")

// RebuildRanking 立即重算一个市场的排行榜（不管今天算没算过），在后台跑。
func RebuildRanking(market string) error {
	st := rankStates[market]
	if st == nil {
		return &BadRequest{Msg: "市场只有 us、cn"}
	}
	if st.busy.Load() || !st.queued.CompareAndSwap(false, true) {
		return ErrRankBusy
	}
	go func() {
		defer st.queued.Store(false)
		st.build(bgCtx, st.spec.latestSession(time.Now()).Format("2006-01-02"))
	}()
	return nil
}

// QualityProblem 一条可疑数据。
type QualityProblem struct {
	Field string   `json:"field"`
	Value *float64 `json:"value"`
	Rule  string   `json:"rule"`
}

type QualityItem struct {
	Secid     string           `json:"secid"`
	Code      string           `json:"code"`
	Name      string           `json:"name"`
	NameEn    string           `json:"nameEn"`
	Sector    string           `json:"sector"`
	MarketCap *float64         `json:"marketCap"`
	Score     *int             `json:"score"`
	Problems  []QualityProblem `json:"problems"`
}

type FieldCoverage struct {
	Field string `json:"field"`
	Have  int    `json:"have"`
}

type QualityReport struct {
	Market   string          `json:"market"`
	AsOf     string          `json:"asOf"`
	Total    int             `json:"total"`
	Failed   int             `json:"failed"`
	Coverage []FieldCoverage `json:"coverage"`
	Items    []QualityItem   `json:"items"`
}

// qualityFields 检查覆盖率的字段（RankMetrics 里的）
var qualityFields = []struct {
	name string
	get  func(*RankMetrics) *float64
}{
	{"pe", func(m *RankMetrics) *float64 { return m.PE }},
	{"forwardPE", func(m *RankMetrics) *float64 { return m.ForwardPE }},
	{"pb", func(m *RankMetrics) *float64 { return m.PB }},
	{"revenueGrowth", func(m *RankMetrics) *float64 { return m.RevenueGrowth }},
	{"profitGrowth", func(m *RankMetrics) *float64 { return m.ProfitGrowth }},
	{"grossMargin", func(m *RankMetrics) *float64 { return m.GrossMargin }},
	{"netMargin", func(m *RankMetrics) *float64 { return m.NetMargin }},
	{"roe", func(m *RankMetrics) *float64 { return m.ROE }},
	{"debtAsset", func(m *RankMetrics) *float64 { return m.DebtAsset }},
	{"currentRatio", func(m *RankMetrics) *float64 { return m.CurrentRatio }},
	{"cashConversion", func(m *RankMetrics) *float64 { return m.CashConversion }},
	{"ret6m", func(m *RankMetrics) *float64 { return m.Ret6M }},
	{"ret1y", func(m *RankMetrics) *float64 { return m.Ret1Y }},
	{"analysts", func(m *RankMetrics) *float64 { return m.Analysts }},
	{"upside", func(m *RankMetrics) *float64 { return m.Upside }},
}

// DataQuality 扫一遍当前排行榜里每家公司的原始指标，列出明显不合常理的数（多半是数据源口径问题）和缺得多的。
func DataQuality(market string) (*QualityReport, error) {
	st := rankStates[market]
	if st == nil {
		return nil, &BadRequest{Msg: "市场只有 us、cn"}
	}
	st.mu.RLock()
	cur := st.current
	st.mu.RUnlock()
	out := &QualityReport{Market: market, Coverage: []FieldCoverage{}, Items: []QualityItem{}}
	if cur == nil {
		return out, nil
	}
	out.AsOf, out.Total, out.Failed = cur.AsOf, len(cur.Items), cur.Failed
	have := make([]int, len(qualityFields))
	currency := "USD"
	if market == rankMarketCN {
		currency = "CNY"
	}
	for _, it := range cur.Items {
		var problems []QualityProblem
		add := func(field string, v *float64, rule string) {
			problems = append(problems, QualityProblem{Field: field, Value: v, Rule: rule})
		}
		if it.Score == nil {
			add("score", nil, "有分的项不足 3 项，没有总分")
		}
		if it.Currency != "" && it.Currency != currency {
			add("currency", nil, fmt.Sprintf("报价币种是 %s", it.Currency))
		}
		m := it.Metrics
		if m == nil {
			if cur.Version >= rankingVersion {
				add("metrics", nil, "没有原始指标")
			}
		} else {
			missing := 0
			for i, f := range qualityFields {
				if f.get(m) != nil {
					have[i]++
				} else if i < 10 {
					missing++
				}
			}
			if missing >= 4 {
				add("missing", F(float64(missing)), fmt.Sprintf("10 项核心财务指标缺 %d 项", missing))
			}
			check := func(field string, v *float64, bad func(float64) bool, rule string) {
				if v != nil && (math.IsNaN(*v) || bad(*v)) {
					add(field, v, rule)
				}
			}
			check("revenueGrowth", m.RevenueGrowth, func(v float64) bool { return v > 2 }, "营收增速超过 200%")
			check("revenueGrowth", m.RevenueGrowth, func(v float64) bool { return v < -0.7 }, "营收下降超过 70%")
			check("roe", m.ROE, func(v float64) bool { return v > 1 || v < -1 }, "ROE 绝对值超过 100%")
			check("netMargin", m.NetMargin, func(v float64) bool { return v > 0.6 && !m.Financial }, "非金融公司净利率超过 60%")
			check("netMargin", m.NetMargin, func(v float64) bool { return v < -2 }, "净利率低于 -200%")
			check("grossMargin", m.GrossMargin, func(v float64) bool { return v > 0.98 || v < -0.5 }, "毛利率超出合理范围")
			if m.GrossMargin != nil && m.NetMargin != nil && *m.NetMargin > *m.GrossMargin+0.05 && !m.Financial {
				add("netMargin", m.NetMargin, "净利率高于毛利率")
			}
			check("pe", m.PE, func(v float64) bool { return v > 300 }, "市盈率超过 300 倍")
			if m.PE != nil && m.ForwardPE != nil && *m.PE > 0 && *m.ForwardPE > 0 && (*m.PE / *m.ForwardPE > 4 || *m.ForwardPE / *m.PE > 4) {
				add("forwardPE", m.ForwardPE, "预期市盈率和滚动市盈率相差 4 倍以上（可能是币种或口径不一致）")
			}
			check("debtAsset", m.DebtAsset, func(v float64) bool { return v > 1.2 || v < 0 }, "资产负债率超出 0–120%")
			check("currentRatio", m.CurrentRatio, func(v float64) bool { return v > 20 }, "流动比率超过 20")
			check("ret1m", m.Ret1M, func(v float64) bool { return math.Abs(v) > 0.6 }, "1 个月涨跌超过 60%（可能是拆股或 K 线断档）")
			check("upside", m.Upside, func(v float64) bool { return v > 2 || v < -0.6 }, "目标价偏离现价过大")
		}
		if len(problems) > 0 {
			out.Items = append(out.Items, QualityItem{
				Secid: it.Secid, Code: it.Code, Name: it.Name, NameEn: it.NameEn, Sector: it.Sector,
				MarketCap: it.MarketCap, Score: it.Score, Problems: problems,
			})
		}
	}
	for i, f := range qualityFields {
		out.Coverage = append(out.Coverage, FieldCoverage{Field: f.name, Have: have[i]})
	}
	sort.SliceStable(out.Items, func(i, j int) bool {
		a, b := out.Items[i], out.Items[j]
		if len(a.Problems) != len(b.Problems) {
			return len(a.Problems) > len(b.Problems)
		}
		return capOrZero(a.MarketCap) > capOrZero(b.MarketCap)
	})
	return out, nil
}
