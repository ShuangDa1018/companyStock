package market

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"testing"
	"time"
)

// Go 评分必须和前端 web/src/lib/score.ts 完全一致。对照数据在 testdata/score：
//   companies.json  评分用到的公司数据（真实抓取 + 几个人造的边界情况）
//   expected.json   前端 scoreCompany 对同一批数据算出的分数
//
// 改了任一边的评分规则后重新生成：
//   cd backend && SCORE_FIXTURES=1 go test ./internal/market -run TestGenerateScoreFixtures   # 重新抓公司数据（可选）
//   cd web && npm run score-fixtures                                                         # 用前端规则算期望分数
//   cd backend && go test ./internal/market -run TestScoreParity

const scoreFixtureDir = "testdata/score"

type scoreFixtures struct {
	// 固定“今天”：预期市盈率按日期选年份，不固定的话分数会随日期变
	Now       string     `json:"now"`
	Companies []*Company `json:"companies"`
}

type scoreExpected struct {
	Secid   string          `json:"secid"`
	Score   *int            `json:"score"`
	Factors map[string]*int `json:"factors"`
}

func TestScoreParity(t *testing.T) {
	var fx scoreFixtures
	readJSON(t, filepath.Join(scoreFixtureDir, "companies.json"), &fx)
	var want []scoreExpected
	readJSON(t, filepath.Join(scoreFixtureDir, "expected.json"), &want)
	if len(want) != len(fx.Companies) {
		t.Fatalf("expected.json 有 %d 条，companies.json 有 %d 条，先重新生成 expected.json", len(want), len(fx.Companies))
	}
	now, err := time.Parse(time.RFC3339, fx.Now)
	if err != nil {
		t.Fatal(err)
	}
	for i, c := range fx.Companies {
		got := ScoreCompany(c, now)
		w := want[i]
		if w.Secid != c.Secid {
			t.Fatalf("第 %d 条代码对不上：%s vs %s", i, w.Secid, c.Secid)
		}
		if !sameInt(got.Score, w.Score) {
			t.Errorf("%s 总分：Go %s，前端 %s", c.Secid, showInt(got.Score), showInt(w.Score))
		}
		for _, id := range ScoreFactorIDs {
			if !sameInt(got.Factors[id], w.Factors[id]) {
				t.Errorf("%s %s：Go %s，前端 %s", c.Secid, id, showInt(got.Factors[id]), showInt(w.Factors[id]))
			}
		}
	}
}

func TestGenerateScoreFixtures(t *testing.T) {
	if os.Getenv("SCORE_FIXTURES") == "" {
		t.Skip("设置 SCORE_FIXTURES=1 才重新抓取对照数据（需要联网）")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Minute)
	defer cancel()

	secids := []string{
		// A 股、港股（含银行、保险，走金融业分支）
		"1.600519", "0.300750", "0.002594", "1.600036", "1.601318", "0.000858", "116.00700", "116.09988", "116.03690", "116.00005",
	}
	listings, err := LoadListings(ctx)
	if err != nil {
		t.Fatal(err)
	}
	sort.SliceStable(listings, func(i, j int) bool { return capOf(listings[i]) > capOf(listings[j]) })
	for _, l := range listings[:min(40, len(listings))] {
		secids = append(secids, l.Market+"."+l.Symbol)
	}

	fx := scoreFixtures{Now: time.Now().UTC().Truncate(time.Hour).Format(time.RFC3339)}
	for _, secid := range secids {
		c, err := LoadCompany(ctx, secid)
		if err != nil {
			t.Logf("跳过 %s：%v", secid, err)
			continue
		}
		fx.Companies = append(fx.Companies, trimForScore(c))
	}
	fx.Companies = append(fx.Companies, syntheticScoreCases(fx.Companies)...)

	if err := os.MkdirAll(scoreFixtureDir, 0o755); err != nil {
		t.Fatal(err)
	}
	data, err := json.Marshal(fx)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(scoreFixtureDir, "companies.json"), data, 0o644); err != nil {
		t.Fatal(err)
	}
	t.Logf("写入 %d 家公司，接着在 web/ 里运行 npm run score-fixtures", len(fx.Companies))
}

// trimForScore 只留评分用到的字段，日 K 只留最后 200 根（只用来算 200 日均线）。
func trimForScore(c *Company) *Company {
	bars := c.Bars
	if len(bars) > 200 {
		bars = bars[len(bars)-200:]
	}
	return &Company{
		Secid: c.Secid, Code: c.Code, Name: c.Name, Kind: c.Kind, Currency: c.Currency, Industry: c.Industry,
		Price: c.Price, PE: c.PE, PB: c.PB, Week52High: c.Week52High, Week52Low: c.Week52Low,
		ReportName: c.ReportName, PeriodMonths: c.PeriodMonths, Profit: c.Profit,
		RevenueGrowth: c.RevenueGrowth, ProfitGrowth: c.ProfitGrowth, GrossMargin: c.GrossMargin, NetMargin: c.NetMargin,
		ROE: c.ROE, ROA: c.ROA, DebtAsset: c.DebtAsset, CurrentRatio: c.CurrentRatio, OperatingCashflow: c.OperatingCashflow,
		Forecast: c.Forecast, Bars: bars,
		Annual: []YearPoint{}, Dividends: []Dividend{},
	}
}

// syntheticScoreCases 真实数据不一定碰得到的分支：亏损、困境、低于 200 日线、数据缺失。
func syntheticScoreCases(base []*Company) []*Company {
	if len(base) == 0 {
		return nil
	}
	f := func(v float64) *float64 { return &v }
	clone := func(secid string, edit func(c *Company)) *Company {
		data, _ := json.Marshal(base[len(base)-1])
		var c Company
		_ = json.Unmarshal(data, &c)
		c.Secid = secid
		edit(&c)
		return &c
	}
	return []*Company{
		clone("synthetic.losing", func(c *Company) { c.PE, c.Profit, c.NetMargin = f(-12), f(-1e8), f(-0.08); c.Forecast = nil }),
		clone("synthetic.distress", func(c *Company) { c.DebtAsset, c.CurrentRatio, c.OperatingCashflow = f(0.95), f(0.5), f(-5e7) }),
		clone("synthetic.belowMA", func(c *Company) {
			if len(c.Bars) > 0 {
				low := c.Bars[0].Close * 0.6
				c.Price, c.Week52Low, c.Week52High = f(low*1.05), f(low), f(c.Bars[0].Close*1.4)
			}
		}),
		clone("synthetic.sparse", func(c *Company) {
			c.GrossMargin, c.NetMargin, c.ROE, c.ROA, c.RevenueGrowth, c.ProfitGrowth = nil, nil, nil, nil, nil, nil
			c.Forecast = nil
		}),
		clone("synthetic.cheapBook", func(c *Company) { c.PB, c.PE = f(0.7), f(6) }),
	}
}

func capOf(l Listing) float64 {
	if l.MarketCap == nil {
		return 0
	}
	return *l.MarketCap
}

func readJSON(t *testing.T, path string, v any) {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(data, v); err != nil {
		t.Fatal(err)
	}
}

func sameInt(a, b *int) bool { return (a == nil && b == nil) || (a != nil && b != nil && *a == *b) }

func showInt(p *int) string {
	if p == nil {
		return "null"
	}
	return FormatJSNumber(float64(*p))
}
