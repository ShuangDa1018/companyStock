package market

import (
	"math"
	"sort"
	"time"
)

// 行业分析：在排行榜那份数据（市值前 300 家，每家带原始指标和六项得分）之上，按板块、细分行业汇总，
// 给每个行业打六个维度的分和总分。和排行榜同一批股票、同一个交易日，不额外抓数据。
//
// 六个维度（0–100）：
//   growth    成长景气：成分股成长分 + 营收增长的家数占比 + 分析师预期的下一年 EPS 增速
//   profit    盈利质量：成分股盈利分 + 不亏损的家数占比
//   valuation 估值性价比：成分股估值分
//   momentum  资金动能：相对全市场的 6 个月、3 个月涨幅（市值加权）+ 站上 200 日均线的家数占比
//   health    财务稳健：成分股财务分（银行保险等金融股不参与，和个股评分一致）
//   consensus 机构预期：成分股分析师分
// “成分股某项分”的汇总 = 中位数和市值加权平均各半：中位数看整体，加权看龙头。

// RankMetrics 一家公司的原始指标，比例都是小数（0.12 = 12%）。
type RankMetrics struct {
	PE             *float64 `json:"pe"` // 滚动市盈率，亏损为负
	ForwardPE      *float64 `json:"forwardPE"`
	PB             *float64 `json:"pb"`
	DividendYield  *float64 `json:"dividendYield"`
	RevenueGrowth  *float64 `json:"revenueGrowth"`
	ProfitGrowth   *float64 `json:"profitGrowth"`
	ForwardGrowth  *float64 `json:"forwardGrowth"` // 分析师预期下一年 EPS 增速
	GrossMargin    *float64 `json:"grossMargin"`
	NetMargin      *float64 `json:"netMargin"`
	ROE            *float64 `json:"roe"`
	DebtAsset      *float64 `json:"debtAsset"`
	CurrentRatio   *float64 `json:"currentRatio"`
	CashConversion *float64 `json:"cashConversion"` // 经营现金流 / 净利润（净利润为正时）
	Ret1M          *float64 `json:"ret1m"`
	Ret3M          *float64 `json:"ret3m"`
	Ret6M          *float64 `json:"ret6m"`
	Ret1Y          *float64 `json:"ret1y"`
	RangePos       *float64 `json:"rangePos"` // 在 52 周区间的位置，0 = 最低，1 = 最高
	AboveMA200     *bool    `json:"aboveMA200"`
	Analysts       *float64 `json:"analysts"`
	Positive       *float64 `json:"positive"` // 买入 + 增持占比
	Upside         *float64 `json:"upside"`   // 目标价相对现价
	Financial      bool     `json:"financial,omitempty"`
}

func rankMetricsOf(c *Company, now time.Time) *RankMetrics {
	m := &RankMetrics{
		PE: c.PE, PB: c.PB, DividendYield: c.DividendYield,
		RevenueGrowth: c.RevenueGrowth, ProfitGrowth: c.ProfitGrowth,
		GrossMargin: c.GrossMargin, NetMargin: c.NetMargin, ROE: c.ROE,
		DebtAsset: c.DebtAsset, CurrentRatio: c.CurrentRatio,
		Financial: isFinancialCompany(c),
	}
	if pe, ok := forwardPE(c, now); ok && pe > 0 {
		m.ForwardPE = &pe
	}
	if g, ok := forwardGrowth(c, now); ok {
		m.ForwardGrowth = &g
	}
	if c.OperatingCashflow != nil && c.Profit != nil && *c.Profit > 0 {
		v := *c.OperatingCashflow / *c.Profit
		m.CashConversion = &v
	}
	m.Ret1M, m.Ret3M, m.Ret6M = barReturn(c.Bars, 21), barReturn(c.Bars, 63), barReturn(c.Bars, 126)
	if len(c.Bars) >= 230 {
		m.Ret1Y = barReturn(c.Bars, len(c.Bars)-1)
	}
	if span := priceSpanOf(c); span != nil {
		pos := span.pos
		m.RangePos = &pos
		if span.ma200 != nil && c.Price != nil {
			above := *c.Price >= *span.ma200
			m.AboveMA200 = &above
		}
	}
	if f := c.Forecast; f != nil {
		if f.OrgCount != nil && *f.OrgCount > 0 {
			m.Analysts = f.OrgCount
			if f.Buy != nil || f.Overweight != nil {
				v := (Deref(f.Buy) + Deref(f.Overweight)) / *f.OrgCount
				m.Positive = &v
			}
		}
		if c.Price != nil && *c.Price > 0 && f.TargetLow != nil && f.TargetHigh != nil && *f.TargetHigh >= *f.TargetLow {
			mid := (*f.TargetLow + *f.TargetHigh) / 2
			if f.TargetMean != nil && f.TargetMean.V != nil {
				mid = *f.TargetMean.V
			}
			v := mid / *c.Price - 1
			m.Upside = &v
		}
	}
	return m
}

// barReturn 最近一根收盘相对 n 个交易日前的涨跌幅。
func barReturn(bars []Bar, n int) *float64 {
	if n <= 0 || len(bars) <= n {
		return nil
	}
	last, base := bars[len(bars)-1].Close, bars[len(bars)-1-n].Close
	if base <= 0 || last <= 0 {
		return nil
	}
	v := last/base - 1
	return &v
}

// IndustryDimIDs 六个维度的顺序与权重。
var IndustryDimIDs = []string{"growth", "profit", "valuation", "momentum", "health", "consensus"}

var industryWeights = map[string]float64{
	"growth":    0.22,
	"profit":    0.20,
	"valuation": 0.18,
	"momentum":  0.15,
	"health":    0.13,
	"consensus": 0.12,
}

// 样本少于这个数的行业照样打分，但标为 thin（仅供参考），也不参与行业间排名
const industryMinSample = 3

var (
	breadthCurve = []scorePoint{{0.2, 20}, {0.4, 40}, {0.6, 62}, {0.8, 80}, {0.95, 92}}
	relRetCurve  = []scorePoint{{-0.3, 12}, {-0.15, 30}, {-0.05, 44}, {0, 52}, {0.05, 60}, {0.15, 74}, {0.3, 88}}
)

// IndustryGroup 一个板块、细分行业或整个股票池的汇总。
type IndustryGroup struct {
	Key           string              `json:"key"`    // 板块：Nasdaq 板块英文原文；细分行业：行业原文
	Name          string              `json:"name"`   // 细分行业的中文名；板块由前端翻译
	NameEn        string              `json:"nameEn"` // 细分行业的英文名；A 股为空
	Count         int                 `json:"count"`
	MarketCap     float64             `json:"marketCap"`
	CapShare      float64             `json:"capShare"`      // 占股票池总市值
	ChangePercent *float64            `json:"changePercent"` // 当日涨跌，市值加权（百分数，和个股一致）
	Score         *int                `json:"score"`
	Dims          map[string]*int     `json:"dims"`
	Thin          bool                `json:"thin"`
	Rank          int                 `json:"rank"` // 在同级里按总分的名次（thin 的为 0）
	Stats         map[string]*float64 `json:"stats"`
	Leaders       []string            `json:"leaders"` // 市值最大的三家 secid
}

type IndustrySector struct {
	IndustryGroup
	Subs []IndustryGroup `json:"subs"`
}

// IndustryReport 给 /api/industries：一个市场的全部行业分析。
type IndustryReport struct {
	Market    string           `json:"market"`
	AsOf      string           `json:"asOf"`
	UpdatedAt string           `json:"updatedAt"`
	Pool      int              `json:"pool"`
	Overall   IndustryGroup    `json:"overall"`
	Sectors   []IndustrySector `json:"sectors"`
	Companies []RankItem       `json:"companies"` // 带 metrics；未登录时不含个股分数和名次
	Locked    bool             `json:"locked,omitempty"`
	Building  *RankProgress    `json:"building,omitempty"`
}

// LoadIndustries 由当前排行榜算出行业分析。withScores=false（未登录）时去掉个股的分数和名次，行业分照常给。
func LoadIndustries(market string, withScores bool) (*IndustryReport, error) {
	st := rankStates[market]
	if st == nil {
		return nil, &BadRequest{Msg: "行业分析只有美股（us）和 A 股（cn）"}
	}
	st.mu.RLock()
	cur := st.current
	st.mu.RUnlock()
	out := &IndustryReport{Market: market, Sectors: []IndustrySector{}, Companies: []RankItem{}}
	if st.busy.Load() {
		out.Building = &RankProgress{Done: int(st.done.Load()), Total: int(st.total.Load())}
	}
	// 旧格式的榜没有原始指标，算不了行业分析；等重算完
	if cur == nil || cur.Version < rankingVersion {
		return out, nil
	}
	out.AsOf, out.UpdatedAt, out.Pool = cur.AsOf, cur.UpdatedAt, cur.Pool
	items := make([]RankItem, len(cur.Items))
	copy(items, cur.Items)
	for i := range items {
		items[i].Rank = i + 1
	}
	buildIndustryReport(out, items)
	if !withScores {
		out.Locked = true
		for i := range out.Companies {
			out.Companies[i].Score = nil
			out.Companies[i].Rank = 0
			out.Companies[i].Factors = map[string]*int{}
		}
	}
	return out, nil
}

func buildIndustryReport(out *IndustryReport, items []RankItem) {
	all := make([]*RankItem, len(items))
	for i := range items {
		all[i] = &items[i]
	}
	total := 0.0
	for _, it := range all {
		total += capOrZero(it.MarketCap)
	}
	overall := summarize(all, nil, total)
	out.Overall = overall

	bySector := map[string][]*RankItem{}
	order := []string{}
	for _, it := range all {
		if _, ok := bySector[it.Sector]; !ok {
			order = append(order, it.Sector)
		}
		bySector[it.Sector] = append(bySector[it.Sector], it)
	}
	for _, key := range order {
		group := bySector[key]
		sec := IndustrySector{IndustryGroup: summarize(group, &overall, total), Subs: []IndustryGroup{}}
		sec.Key = key

		byIndustry := map[string][]*RankItem{}
		subOrder := []string{}
		for _, it := range group {
			if _, ok := byIndustry[it.Industry]; !ok {
				subOrder = append(subOrder, it.Industry)
			}
			byIndustry[it.Industry] = append(byIndustry[it.Industry], it)
		}
		for _, ik := range subOrder {
			members := byIndustry[ik]
			sub := summarize(members, &overall, total)
			sub.Key = ik
			sub.Name, sub.NameEn = industryNames(members[0])
			sec.Subs = append(sec.Subs, sub)
		}
		sort.SliceStable(sec.Subs, func(i, j int) bool { return sec.Subs[i].MarketCap > sec.Subs[j].MarketCap })
		out.Sectors = append(out.Sectors, sec)
	}

	groups := make([]*IndustryGroup, len(out.Sectors))
	for i := range out.Sectors {
		groups[i] = &out.Sectors[i].IndustryGroup
	}
	assignRanks(groups)
	// 细分行业的名次在整个市场的细分行业里排，方便跨板块比较
	subs := []*IndustryGroup{}
	for i := range out.Sectors {
		for j := range out.Sectors[i].Subs {
			subs = append(subs, &out.Sectors[i].Subs[j])
		}
	}
	assignRanks(subs)
	sort.SliceStable(out.Sectors, func(i, j int) bool { return groupLess(&out.Sectors[i].IndustryGroup, &out.Sectors[j].IndustryGroup) })
	out.Companies = items
}

func industryNames(it *RankItem) (zh, en string) {
	if it.NameEn != "" {
		// 美股：Nasdaq 行业英文原文，中文用对照表（没有时用公司页的中文行业）
		zh = uspIndustryZh[it.Industry]
		if zh == "" {
			zh = it.IndustryZh
		}
		return zh, it.Industry
	}
	return it.Industry, ""
}

// groupLess 有分的在前、分高的在前；thin 的排在同分的后面。
func groupLess(a, b *IndustryGroup) bool {
	if (a.Score == nil) != (b.Score == nil) {
		return a.Score != nil
	}
	if a.Thin != b.Thin {
		return !a.Thin
	}
	if a.Score != nil && *a.Score != *b.Score {
		return *a.Score > *b.Score
	}
	return a.MarketCap > b.MarketCap
}

func assignRanks(groups []*IndustryGroup) {
	ranked := []*IndustryGroup{}
	for _, g := range groups {
		if g.Score != nil && !g.Thin {
			ranked = append(ranked, g)
		}
	}
	sort.SliceStable(ranked, func(i, j int) bool { return groupLess(ranked[i], ranked[j]) })
	for i, g := range ranked {
		g.Rank = i + 1
	}
}

// summarize 汇总一组公司。overall 为 nil 时就是在算全市场（相对涨幅的基准为 0）。
func summarize(items []*RankItem, overall *IndustryGroup, poolCap float64) IndustryGroup {
	g := IndustryGroup{Count: len(items), Dims: map[string]*int{}, Stats: map[string]*float64{}, Leaders: []string{}}
	g.Thin = len(items) < industryMinSample
	for _, it := range items {
		g.MarketCap += capOrZero(it.MarketCap)
	}
	if poolCap > 0 {
		g.CapShare = g.MarketCap / poolCap
	}

	byCap := append([]*RankItem(nil), items...)
	sort.SliceStable(byCap, func(i, j int) bool { return capOrZero(byCap[i].MarketCap) > capOrZero(byCap[j].MarketCap) })
	for i := 0; i < len(byCap) && i < 3; i++ {
		g.Leaders = append(g.Leaders, byCap[i].Secid)
	}

	metric := func(get func(*RankMetrics) *float64) func(*RankItem) *float64 {
		return func(it *RankItem) *float64 {
			if it.Metrics == nil {
				return nil
			}
			return get(it.Metrics)
		}
	}
	s := g.Stats
	positivePE := func(m *RankMetrics) *float64 {
		if m.PE != nil && *m.PE > 0 {
			return m.PE
		}
		return nil
	}
	s["pe"] = medianOf(items, metric(positivePE))
	s["peAggregate"] = aggregatePE(items)
	s["forwardPE"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.ForwardPE }))
	s["pb"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return positive(m.PB) }))
	s["dividendYield"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.DividendYield }))
	s["revenueGrowth"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.RevenueGrowth }))
	s["profitGrowth"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.ProfitGrowth }))
	s["forwardGrowth"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.ForwardGrowth }))
	s["grossMargin"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.GrossMargin }))
	s["netMargin"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.NetMargin }))
	s["roe"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.ROE }))
	s["debtAsset"] = medianOf(items, metric(func(m *RankMetrics) *float64 {
		if m.Financial {
			return nil
		}
		return m.DebtAsset
	}))
	s["currentRatio"] = medianOf(items, metric(func(m *RankMetrics) *float64 {
		if m.Financial {
			return nil
		}
		return m.CurrentRatio
	}))
	s["cashConversion"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.CashConversion }))
	s["ret1m"] = capWeighted(items, metric(func(m *RankMetrics) *float64 { return m.Ret1M }))
	s["ret3m"] = capWeighted(items, metric(func(m *RankMetrics) *float64 { return m.Ret3M }))
	s["ret6m"] = capWeighted(items, metric(func(m *RankMetrics) *float64 { return m.Ret6M }))
	s["ret1y"] = capWeighted(items, metric(func(m *RankMetrics) *float64 { return m.Ret1Y }))
	s["rangePos"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.RangePos }))
	s["upside"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.Upside }))
	s["positive"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.Positive }))
	s["analysts"] = medianOf(items, metric(func(m *RankMetrics) *float64 { return m.Analysts }))
	s["aboveMA200"] = shareOf(items, func(it *RankItem) (bool, bool) {
		if it.Metrics == nil || it.Metrics.AboveMA200 == nil {
			return false, false
		}
		return *it.Metrics.AboveMA200, true
	})
	s["revenueUp"] = shareOf(items, func(it *RankItem) (bool, bool) {
		if it.Metrics == nil || it.Metrics.RevenueGrowth == nil {
			return false, false
		}
		return *it.Metrics.RevenueGrowth > 0, true
	})
	s["profitUp"] = shareOf(items, func(it *RankItem) (bool, bool) {
		if it.Metrics == nil || it.Metrics.ProfitGrowth == nil {
			return false, false
		}
		return *it.Metrics.ProfitGrowth > 0, true
	})
	s["lossShare"] = shareOf(items, func(it *RankItem) (bool, bool) {
		if it.Metrics == nil || it.Metrics.NetMargin == nil {
			return false, false
		}
		return *it.Metrics.NetMargin < 0, true
	})
	s["goodShare"] = shareOf(items, func(it *RankItem) (bool, bool) {
		if it.Score == nil {
			return false, false
		}
		return *it.Score >= 66, true
	})
	s["weakShare"] = shareOf(items, func(it *RankItem) (bool, bool) {
		if it.Score == nil {
			return false, false
		}
		return *it.Score < 45, true
	})
	s["medianScore"] = medianOf(items, func(it *RankItem) *float64 { return intToFloat(it.Score) })
	s["avgScore"] = capWeighted(items, func(it *RankItem) *float64 { return intToFloat(it.Score) })

	// 格局：前三家市值占比、HHI（0–1，越大越集中）
	if g.MarketCap > 0 {
		top, hhi := 0.0, 0.0
		for i, it := range byCap {
			share := capOrZero(it.MarketCap) / g.MarketCap
			if i < 3 {
				top += share
			}
			hhi += share * share
		}
		s["top3Share"], s["hhi"] = &top, &hhi
	}
	g.ChangePercent = capWeighted(items, func(it *RankItem) *float64 { return it.ChangePercent })

	// —— 六个维度 ——
	factor := func(id string) *float64 { return factorAggregate(items, id) }
	g.Dims["growth"] = blendScore(
		part{factor("growth"), 0.6},
		part{alongPtr(s["revenueUp"], breadthCurve), 0.25},
		part{alongPtr(clampPtr(s["forwardGrowth"], -0.5, 1), usCurves.growth), 0.15},
	)
	notLosing := (*float64)(nil)
	if s["lossShare"] != nil {
		v := 1 - *s["lossShare"]
		notLosing = &v
	}
	g.Dims["profit"] = blendScore(part{factor("profit"), 0.75}, part{alongPtr(notLosing, breadthCurve), 0.25})
	g.Dims["valuation"] = blendScore(part{factor("valuation"), 1})
	g.Dims["health"] = blendScore(part{factor("health"), 1})
	g.Dims["consensus"] = blendScore(part{factor("consensus"), 1})

	var base6, base3 float64
	if overall != nil {
		base6, base3 = Deref(overall.Stats["ret6m"]), Deref(overall.Stats["ret3m"])
	}
	g.Dims["momentum"] = blendScore(
		part{alongPtr(minus(s["ret6m"], base6), relRetCurve), 0.45},
		part{alongPtr(minus(s["ret3m"], base3), relRetCurve), 0.25},
		part{alongPtr(s["aboveMA200"], breadthCurve), 0.3},
	)

	sum, weight, active := 0.0, 0.0, 0
	for _, id := range IndustryDimIDs {
		if d := g.Dims[id]; d != nil {
			sum += float64(*d) * industryWeights[id]
			weight += industryWeights[id]
			active++
		}
	}
	if active >= 3 {
		g.Score = intPtr(jsRound(sum / weight))
	}
	return g
}

type part struct {
	v *float64
	w float64
}

// blendScore 加权平均，缺的部分按剩下的权重重新分配；全缺时为 nil。
func blendScore(parts ...part) *int {
	sum, weight := 0.0, 0.0
	for _, p := range parts {
		if p.v != nil && !math.IsNaN(*p.v) {
			sum += *p.v * p.w
			weight += p.w
		}
	}
	if weight == 0 {
		return nil
	}
	return intPtr(jsRound(scoreClamp(sum / weight)))
}

// factorAggregate 成分股某项得分：中位数和市值加权平均各半。有分的不到四成时不算。
func factorAggregate(items []*RankItem, id string) *float64 {
	get := func(it *RankItem) *float64 {
		if it.Factors == nil {
			return nil
		}
		return intToFloat(it.Factors[id])
	}
	med := medianOf(items, get)
	if med == nil {
		return nil
	}
	n := 0
	for _, it := range items {
		if get(it) != nil {
			n++
		}
	}
	if float64(n) < float64(len(items))*0.4 {
		return nil
	}
	w := capWeighted(items, get)
	if w == nil {
		return med
	}
	v := (*med + *w) / 2
	return &v
}

func medianOf(items []*RankItem, get func(*RankItem) *float64) *float64 {
	vals := []float64{}
	for _, it := range items {
		if v := get(it); v != nil && !math.IsNaN(*v) && !math.IsInf(*v, 0) {
			vals = append(vals, *v)
		}
	}
	if len(vals) == 0 {
		return nil
	}
	sort.Float64s(vals)
	mid := len(vals) / 2
	v := vals[mid]
	if len(vals)%2 == 0 {
		v = (vals[mid-1] + vals[mid]) / 2
	}
	return &v
}

func capWeighted(items []*RankItem, get func(*RankItem) *float64) *float64 {
	sum, weight := 0.0, 0.0
	for _, it := range items {
		v := get(it)
		w := capOrZero(it.MarketCap)
		if v == nil || w <= 0 || math.IsNaN(*v) || math.IsInf(*v, 0) {
			continue
		}
		sum += *v * w
		weight += w
	}
	if weight == 0 {
		return nil
	}
	v := sum / weight
	return &v
}

func shareOf(items []*RankItem, test func(*RankItem) (hit, ok bool)) *float64 {
	hits, n := 0, 0
	for _, it := range items {
		hit, ok := test(it)
		if !ok {
			continue
		}
		n++
		if hit {
			hits++
		}
	}
	if n == 0 {
		return nil
	}
	v := float64(hits) / float64(n)
	return &v
}

// aggregatePE 整体法市盈率：总市值 / 总盈利（盈利 = 市值 / PE，亏损公司的亏损也计入）。总盈利不为正时为 nil。
func aggregatePE(items []*RankItem) *float64 {
	totalCap, earnings := 0.0, 0.0
	for _, it := range items {
		if it.Metrics == nil || it.Metrics.PE == nil || *it.Metrics.PE == 0 || capOrZero(it.MarketCap) <= 0 {
			continue
		}
		totalCap += *it.MarketCap
		earnings += *it.MarketCap / *it.Metrics.PE
	}
	if earnings <= 0 {
		return nil
	}
	v := totalCap / earnings
	return &v
}

func alongPtr(v *float64, curve []scorePoint) *float64 {
	if v == nil {
		return nil
	}
	s := along(*v, curve)
	return &s
}

func clampPtr(v *float64, lo, hi float64) *float64 {
	if v == nil {
		return nil
	}
	c := math.Max(lo, math.Min(hi, *v))
	return &c
}

func minus(v *float64, base float64) *float64 {
	if v == nil {
		return nil
	}
	d := *v - base
	return &d
}

func positive(v *float64) *float64 {
	if v == nil || *v <= 0 {
		return nil
	}
	return v
}

func intToFloat(v *int) *float64 {
	if v == nil {
		return nil
	}
	f := float64(*v)
	return &f
}
