package market

import (
	"math"
	"regexp"
	"sort"
	"strconv"
	"time"
)

// 买入评分的数值部分，逐条移植自 web/src/lib/score.ts（排行榜在服务端批量打分用）。
// 只算分数，不生成说明文字；说明文字仍由前端 score.ts 生成。
// 两边必须一致：改了任何一边的分档、权重或规则，都要同步改另一边，
// 并重新生成 testdata/score 的对照数据（见 score_test.go）。

// ScoreFactorIDs 六项评分的顺序与权重，和 score.ts 的 FACTORS 一致。
var ScoreFactorIDs = []string{"valuation", "profit", "growth", "health", "entry", "consensus"}

var scoreWeights = map[string]float64{
	"valuation": 0.22,
	"profit":    0.2,
	"growth":    0.18,
	"health":    0.16,
	"entry":     0.12,
	"consensus": 0.12,
}

// ScoreResult 总分（参与项少于 3 项时为 nil）和各项分数（不参与为 nil）。
type ScoreResult struct {
	Score   *int            `json:"score"`
	Factors map[string]*int `json:"factors"`
}

type scorePoint struct{ at, score float64 }

type scoreCurves struct {
	pe, peg, grossMargin, netMargin, roe, roa, growth, debtAsset, currentRatio, cashConversion []scorePoint
	distressDebt, distressCurrent                                                             float64
}

var cnCurves = scoreCurves{
	pe:             []scorePoint{{8, 92}, {14, 82}, {20, 70}, {28, 56}, {40, 38}, {60, 22}, {90, 12}},
	peg:            []scorePoint{{0.6, 92}, {1, 82}, {1.5, 66}, {2.2, 48}, {3.5, 30}},
	grossMargin:    []scorePoint{{0.1, 36}, {0.25, 55}, {0.4, 72}, {0.55, 84}, {0.75, 93}},
	netMargin:      []scorePoint{{-0.05, 16}, {0.02, 40}, {0.08, 58}, {0.15, 74}, {0.25, 86}, {0.4, 94}},
	roe:            []scorePoint{{0, 32}, {0.08, 52}, {0.15, 70}, {0.22, 82}, {0.35, 92}},
	roa:            []scorePoint{{0, 34}, {0.04, 55}, {0.08, 70}, {0.15, 84}, {0.25, 92}},
	growth:         []scorePoint{{-0.25, 12}, {-0.05, 28}, {0, 40}, {0.08, 60}, {0.15, 74}, {0.25, 86}, {0.4, 94}},
	debtAsset:      []scorePoint{{0.15, 92}, {0.3, 80}, {0.45, 68}, {0.6, 52}, {0.75, 36}, {0.9, 18}},
	currentRatio:   []scorePoint{{0.6, 22}, {1, 48}, {1.5, 72}, {2.2, 86}, {3.2, 92}},
	cashConversion: []scorePoint{{0.3, 36}, {0.7, 62}, {1, 80}, {1.3, 90}},
	distressDebt:   0.75, distressCurrent: 1,
}

var usCurves = func() scoreCurves {
	c := cnCurves
	c.grossMargin = []scorePoint{{0.05, 18}, {0.2, 32}, {0.36, 46}, {0.55, 60}, {0.74, 74}, {0.89, 86}}
	c.netMargin = []scorePoint{{-0.05, 14}, {0.047, 32}, {0.1, 46}, {0.158, 60}, {0.257, 74}, {0.383, 86}, {0.5, 92}}
	c.roe = []scorePoint{{-0.1, 16}, {0.015, 32}, {0.134, 46}, {0.218, 60}, {0.35, 74}, {0.5, 86}}
	c.roa = []scorePoint{{-0.05, 16}, {0.033, 32}, {0.057, 46}, {0.096, 60}, {0.159, 74}, {0.247, 86}, {0.3, 90}}
	c.debtAsset = []scorePoint{{0.2, 92}, {0.33, 86}, {0.47, 74}, {0.62, 60}, {0.73, 46}, {0.88, 32}, {0.97, 18}}
	c.currentRatio = []scorePoint{{0.5, 18}, {0.74, 32}, {0.9, 46}, {1.26, 60}, {1.86, 74}, {3.3, 86}}
	c.distressDebt, c.distressCurrent = 0.88, 0.8
	return c
}()

var (
	entryCurve     = []scorePoint{{0.08, 82}, {0.3, 74}, {0.5, 62}, {0.72, 48}, {0.9, 34}, {1, 26}}
	positiveCurve  = []scorePoint{{0.2, 24}, {0.45, 46}, {0.65, 64}, {0.8, 78}, {0.95, 90}}
	upsideCurve    = []scorePoint{{-0.2, 18}, {-0.05, 36}, {0.05, 52}, {0.15, 68}, {0.28, 82}, {0.45, 92}}
	financialRegex = regexp.MustCompile(`银行|保险|证券|券商|信托|多元金融|资本市场|金融服务|期货`)
)

func curvesOf(c *Company) *scoreCurves {
	if c.Kind == KindUS {
		return &usCurves
	}
	return &cnCurves
}

func scoreClamp(v float64) float64 { return math.Max(0, math.Min(100, v)) }

func along(value float64, points []scorePoint) float64 {
	sorted := append([]scorePoint(nil), points...)
	sort.SliceStable(sorted, func(i, j int) bool { return sorted[i].at < sorted[j].at })
	if value <= sorted[0].at {
		return sorted[0].score
	}
	for i := 1; i < len(sorted); i++ {
		left, right := sorted[i-1], sorted[i]
		if value <= right.at {
			frac := (value - left.at) / (right.at - left.at)
			return left.score + (right.score-left.score)*frac
		}
	}
	return sorted[len(sorted)-1].score
}

func average(values []float64) (float64, bool) {
	if len(values) == 0 {
		return 0, false
	}
	sum := 0.0
	for _, v := range values {
		sum += v
	}
	return sum / float64(len(values)), true
}

// jsRound 等同 JS 的 Math.round（.5 向正无穷取整）。
func jsRound(v float64) int { return int(math.Floor(v + 0.5)) }

func intPtr(v int) *int { return &v }

// jsNumber 等同 JS 的 Number(string)：解析不了时为 NaN（比较全为 false）。
func jsNumber(s string) float64 {
	if s == "" {
		return 0
	}
	v, err := strconv.ParseFloat(s, 64)
	if err != nil {
		return math.NaN()
	}
	return v
}

// forwardYear 预期市盈率用哪一年：上半年用当年预期，下半年改看下一年。
func forwardYear(c *Company, now time.Time) *ForecastYear {
	if c.Forecast == nil {
		return nil
	}
	years := []ForecastYear{}
	for _, y := range c.Forecast.Years {
		if y.Mark == "E" && y.EPS != nil && *y.EPS > 0 {
			years = append(years, y)
		}
	}
	if len(years) == 0 {
		return nil
	}
	minYear := float64(now.Year())
	if now.Month() >= time.July {
		minYear++
	}
	for i := range years {
		if jsNumber(years[i].Year) >= minYear {
			return &years[i]
		}
	}
	return &years[len(years)-1]
}

func forwardPE(c *Company, now time.Time) (pe float64, ok bool) {
	next := forwardYear(c, now)
	if c.Price == nil || *c.Price <= 0 || next == nil || next.EPS == nil || *next.EPS == 0 {
		return 0, false
	}
	return *c.Price / *next.EPS, true
}

func forwardGrowth(c *Company, now time.Time) (growth float64, ok bool) {
	base := forwardYear(c, now)
	if base == nil || base.EPS == nil || *base.EPS == 0 {
		return 0, false
	}
	for _, y := range c.Forecast.Years {
		if jsNumber(y.Year) == jsNumber(base.Year)+1 && y.EPS != nil && *y.EPS > 0 {
			return *y.EPS / *base.EPS - 1, true
		}
	}
	return 0, false
}

func isFinancialCompany(c *Company) bool {
	return c.Industry != nil && financialRegex.MatchString(*c.Industry)
}

type priceSpanT struct {
	pos, high, low float64
	ma200          *float64
}

func priceSpanOf(c *Company) *priceSpanT {
	if c.Price == nil || c.Week52High == nil || c.Week52Low == nil || *c.Week52High <= *c.Week52Low {
		return nil
	}
	price, high, low := *c.Price, *c.Week52High, *c.Week52Low
	span := &priceSpanT{pos: math.Max(0, math.Min(1, (price-low)/(high-low))), high: high, low: low}
	if len(c.Bars) >= 200 {
		sum := 0.0
		for _, b := range c.Bars[len(c.Bars)-200:] {
			sum += b.Close
		}
		ma := sum / 200
		span.ma200 = &ma
	}
	return span
}

func lt0(p *float64) bool { return p != nil && *p < 0 }

func scoreValuation(c *Company, now time.Time) *int {
	curves := curvesOf(c)
	var trailing *float64
	if c.PE != nil && *c.PE > 0 {
		trailing = c.PE
	}
	fwd, hasFwd := forwardPE(c, now)
	losing := lt0(c.NetMargin) || lt0(c.Profit) || lt0(c.PE)
	if trailing == nil && !hasFwd {
		if losing {
			return intPtr(24)
		}
		return nil
	}
	anchor := fwd
	if trailing != nil {
		anchor = *trailing
	}
	score := along(anchor, curves.pe)
	if trailing != nil && hasFwd {
		score = along(*trailing, curves.pe)*0.55 + along(fwd, curves.pe)*0.45
	}
	growth, hasGrowth := forwardGrowth(c, now)
	expected := hasGrowth
	if !expected {
		if c.ProfitGrowth != nil {
			growth, hasGrowth = math.Min(*c.ProfitGrowth, 0.5), true
		}
	}
	pegPE := anchor
	if expected && hasFwd {
		pegPE = fwd
	}
	if !losing && hasGrowth && growth >= 0.08 {
		peg := pegPE / (growth * 100)
		if peg > 0 && peg < 6 {
			score = score*0.65 + along(peg, curves.peg)*0.35
		}
	}
	if c.PB != nil && *c.PB > 0 {
		switch {
		case *c.PB < 1:
			score += 6
		case *c.PB > 20:
			score -= 12
		case *c.PB > 10:
			score -= 8
		}
	}
	if losing {
		score = math.Min(score, 40)
	}
	return intPtr(jsRound(scoreClamp(score)))
}

func scoreProfit(c *Company) *int {
	curves := curvesOf(c)
	parts := []float64{}
	if c.GrossMargin != nil {
		parts = append(parts, along(*c.GrossMargin, curves.grossMargin))
	}
	if c.NetMargin != nil {
		parts = append(parts, along(*c.NetMargin, curves.netMargin))
	}
	if c.ROE != nil {
		parts = append(parts, along(math.Min(*c.ROE, 0.5), curves.roe))
	}
	if c.ROA != nil && !isFinancialCompany(c) {
		parts = append(parts, along(math.Min(*c.ROA, 0.3), curves.roa))
	}
	mean, ok := average(parts)
	if !ok {
		return nil
	}
	return intPtr(jsRound(scoreClamp(mean)))
}

func scoreGrowth(c *Company) *int {
	curve := curvesOf(c).growth
	parts := []float64{}
	if c.RevenueGrowth != nil {
		parts = append(parts, along(*c.RevenueGrowth, curve))
	}
	if c.ProfitGrowth != nil {
		parts = append(parts, along(*c.ProfitGrowth, curve))
	}
	mean, ok := average(parts)
	if !ok {
		return nil
	}
	return intPtr(jsRound(scoreClamp(mean)))
}

func scoreHealth(c *Company) *int {
	if isFinancialCompany(c) {
		return nil
	}
	curves := curvesOf(c)
	parts := []float64{}
	if c.DebtAsset != nil {
		parts = append(parts, along(*c.DebtAsset, curves.debtAsset))
	}
	if c.CurrentRatio != nil {
		parts = append(parts, along(*c.CurrentRatio, curves.currentRatio))
	}
	if c.OperatingCashflow != nil && c.Profit != nil && *c.Profit != 0 {
		if *c.OperatingCashflow <= 0 {
			parts = append(parts, 26)
		} else {
			parts = append(parts, along(*c.OperatingCashflow / *c.Profit, curves.cashConversion))
		}
	} else if c.OperatingCashflow != nil {
		if *c.OperatingCashflow > 0 {
			parts = append(parts, 70)
		} else {
			parts = append(parts, 30)
		}
	}
	score, ok := average(parts)
	if !ok {
		return nil
	}
	if c.DebtAsset != nil && *c.DebtAsset > curves.distressDebt && c.CurrentRatio != nil && *c.CurrentRatio < curves.distressCurrent {
		score = math.Min(score, 36)
	}
	return intPtr(jsRound(scoreClamp(score)))
}

func scoreEntry(c *Company) *int {
	span := priceSpanOf(c)
	if span == nil {
		return nil
	}
	score := along(span.pos, entryCurve)
	if span.ma200 != nil && span.pos < 0.35 && c.Price != nil && *c.Price < *span.ma200*0.97 {
		score -= 8
	}
	return intPtr(jsRound(scoreClamp(math.Min(score, 84))))
}

func scoreConsensus(c *Company) *int {
	f := c.Forecast
	if f == nil {
		return nil
	}
	parts := []float64{}
	val := func(p *float64) float64 {
		if p == nil {
			return 0
		}
		return *p
	}
	if f.OrgCount != nil && *f.OrgCount > 0 && (f.Buy != nil || f.Overweight != nil) {
		parts = append(parts, along((val(f.Buy)+val(f.Overweight)) / *f.OrgCount, positiveCurve))
	}
	if c.Price != nil && *c.Price > 0 && f.TargetLow != nil && f.TargetHigh != nil && *f.TargetHigh >= *f.TargetLow {
		mid := (*f.TargetLow + *f.TargetHigh) / 2
		if f.TargetMean != nil && f.TargetMean.V != nil {
			mid = *f.TargetMean.V
		}
		parts = append(parts, along(mid / *c.Price - 1, upsideCurve))
	}
	mean, ok := average(parts)
	if !ok {
		return nil
	}
	return intPtr(jsRound(scoreClamp(mean)))
}

// ScoreCompany 和 score.ts 的 scoreCompany 一致：参与项不足 3 项不给总分，总分按参与项的权重加权。
func ScoreCompany(c *Company, now time.Time) ScoreResult {
	factors := map[string]*int{
		"valuation": scoreValuation(c, now),
		"profit":    scoreProfit(c),
		"growth":    scoreGrowth(c),
		"health":    scoreHealth(c),
		"entry":     scoreEntry(c),
		"consensus": scoreConsensus(c),
	}
	sum, weight, active := 0.0, 0.0, 0
	for _, id := range ScoreFactorIDs {
		if s := factors[id]; s != nil {
			sum += float64(*s) * scoreWeights[id]
			weight += scoreWeights[id]
			active++
		}
	}
	res := ScoreResult{Factors: factors}
	if active >= 3 {
		res.Score = intPtr(jsRound(sum / weight))
	}
	return res
}
