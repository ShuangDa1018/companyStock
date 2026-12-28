package market

// 与 shared/types.ts 一一对应，JSON 输出必须和原 TS 版一致：
//   - TS 的 `number | null` → *float64（不加 omitempty，缺失输出 null）
//   - TS 的可选字段 `x?:` → 加 omitempty
//   - 数组字段一律初始化为非 nil，保证输出 [] 而不是 null

type MarketKind string

const (
	KindA  MarketKind = "A"
	KindHK MarketKind = "HK"
	KindUS MarketKind = "US"
)

type Bar struct {
	Date  string  `json:"date"`
	Open  float64 `json:"open"`
	Close float64 `json:"close"`
	High  float64 `json:"high"`
	Low   float64 `json:"low"`
	// Volume 成交量（股）；源没给时为 0。
	Volume float64 `json:"volume,omitempty"`
}

type YearPoint struct {
	Year    string   `json:"year"`
	Revenue *float64 `json:"revenue"`
	Profit  *float64 `json:"profit"`
}

type ForecastYear struct {
	Year  string   `json:"year"`
	Mark  string   `json:"mark"`
	EPS   *float64 `json:"eps"`
	Label string   `json:"label,omitempty"`
}

type Forecast struct {
	OrgCount   *float64 `json:"orgCount"`
	Buy        *float64 `json:"buy"`
	Overweight *float64 `json:"overweight"`
	Neutral    *float64 `json:"neutral"`
	Reduce     *float64 `json:"reduce"`
	Sell       *float64 `json:"sell"`
	TargetLow  *float64 `json:"targetLow"`
	TargetHigh *float64 `json:"targetHigh"`
	// TS 里是 `targetMean?: number | null`：不设时省略
	TargetMean *Opt[float64]  `json:"targetMean,omitempty"`
	Source     string         `json:"source,omitempty"`
	Years      []ForecastYear `json:"years"`
}

type Dividend struct {
	Period   string  `json:"period"`
	PerShare float64 `json:"perShare"`
	Progress string  `json:"progress"`
	ExDate   *string `json:"exDate"`
}

type Segment struct {
	Name    string   `json:"name"`
	Revenue *float64 `json:"revenue"`
	Ratio   float64  `json:"ratio"`
	Margin  *float64 `json:"margin"`
	Sub     bool     `json:"sub,omitempty"`
}

type SegmentGroup struct {
	Period string    `json:"period"`
	Date   string    `json:"date"`
	Items  []Segment `json:"items"`
}

type Internal struct {
	Gross   float64 `json:"gross"`
	Revenue float64 `json:"revenue"`
}

type BusinessMix struct {
	Currency     *string        `json:"currency"`
	Product      *SegmentGroup  `json:"product"`
	Region       *SegmentGroup  `json:"region"`
	History      []SegmentGroup `json:"history"`
	MarginPeriod *string        `json:"marginPeriod"`
	Note         *string        `json:"note"`
	Internal     *Internal      `json:"internal"`
}

type ProductMetric struct {
	Name   string `json:"name"`
	Value  string `json:"value"`
	Period string `json:"period"`
}

type ProductInfo struct {
	Business *string         `json:"business"`
	Types    *string         `json:"types"`
	Names    []string        `json:"names"`
	Metrics  []ProductMetric `json:"metrics"`
	URL      string          `json:"url"`
}

type Company struct {
	Secid             string       `json:"secid"`
	Code              string       `json:"code"`
	Name              string       `json:"name"`
	FullName          *string      `json:"fullName"`
	EnglishName       *string      `json:"englishName"`
	Kind              MarketKind   `json:"kind"`
	Exchange          string       `json:"exchange"`
	Currency          string       `json:"currency"`
	ReportCurrency    *string      `json:"reportCurrency"`
	Industry          *string      `json:"industry"`
	Region            *string      `json:"region"`
	Website           *string      `json:"website"`
	Employees         *float64     `json:"employees"`
	Chairman          *string      `json:"chairman"`
	Founded           *string      `json:"founded"`
	Profile           *string      `json:"profile"`
	Business          *string      `json:"business"`
	Price             *float64     `json:"price"`
	PrevClose         *float64     `json:"prevClose"`
	Open              *float64     `json:"open"`
	High              *float64     `json:"high"`
	Low               *float64     `json:"low"`
	Change            *float64     `json:"change"`
	ChangePercent     *float64     `json:"changePercent"`
	Volume            *float64     `json:"volume"`
	Amount            *float64     `json:"amount"`
	Turnover          *float64     `json:"turnover"`
	QuoteTime         *string      `json:"quoteTime"`
	MarketCap         *float64     `json:"marketCap"`
	PE                *float64     `json:"pe"`
	PEDynamic         *float64     `json:"peDynamic"`
	PB                *float64     `json:"pb"`
	EPS               *float64     `json:"eps"`
	BPS               *float64     `json:"bps"`
	DividendYield     *float64     `json:"dividendYield"`
	Week52High        *float64     `json:"week52High"`
	Week52Low         *float64     `json:"week52Low"`
	ReportName        *string      `json:"reportName"`
	PeriodMonths      *float64     `json:"periodMonths"`
	Revenue           *float64     `json:"revenue"`
	Profit            *float64     `json:"profit"`
	RevenueGrowth     *float64     `json:"revenueGrowth"`
	ProfitGrowth      *float64     `json:"profitGrowth"`
	GrossMargin       *float64     `json:"grossMargin"`
	NetMargin         *float64     `json:"netMargin"`
	ROE               *float64     `json:"roe"`
	ROA               *float64     `json:"roa"`
	DebtAsset         *float64     `json:"debtAsset"`
	CurrentRatio      *float64     `json:"currentRatio"`
	QuickRatio        *float64     `json:"quickRatio"`
	OperatingCashflow *float64     `json:"operatingCashflow"`
	Cash              *float64     `json:"cash"`
	Annual            []YearPoint  `json:"annual"`
	Forecast          *Forecast    `json:"forecast"`
	Dividends         []Dividend   `json:"dividends"`
	Mix               *BusinessMix `json:"mix"`
	Products          *ProductInfo `json:"products"`
	Bars              []Bar        `json:"bars"`
}

type SearchHit struct {
	Secid       string     `json:"secid"`
	Code        string     `json:"code"`
	Name        string     `json:"name"`
	Exchange    string     `json:"exchange"`
	MarketLabel string     `json:"marketLabel"`
	Kind        MarketKind `json:"kind"`
	NameEn      string     `json:"nameEn,omitempty"`
}

type QuoteLite struct {
	Secid         string   `json:"secid"`
	Name          string   `json:"name"`
	Price         *float64 `json:"price"`
	ChangePercent *float64 `json:"changePercent"`
	Currency      string   `json:"currency"`
}

type OptionQuote struct {
	Last         *float64 `json:"last"`
	Change       *float64 `json:"change"`
	Bid          *float64 `json:"bid"`
	Ask          *float64 `json:"ask"`
	Volume       *float64 `json:"volume"`
	OpenInterest *float64 `json:"openInterest"`
	IV           *float64 `json:"iv"`
	Delta        *float64 `json:"delta"`
	Gamma        *float64 `json:"gamma"`
	Theta        *float64 `json:"theta"`
	Vega         *float64 `json:"vega"`
}

type OptionRow struct {
	Strike float64     `json:"strike"`
	Call   OptionQuote `json:"call"`
	Put    OptionQuote `json:"put"`
}

type OptionExpiry struct {
	Date string      `json:"date"`
	Days float64     `json:"days"`
	Rows []OptionRow `json:"rows"`
}

type MonthOption struct {
	Label string `json:"label"`
	Value string `json:"value"`
}

type OptionChain struct {
	Symbol     string         `json:"symbol"`
	Underlying *float64       `json:"underlying"`
	AsOf       *string        `json:"asOf"`
	Months     []MonthOption  `json:"months"`
	Month      string         `json:"month"`
	Expiries   []OptionExpiry `json:"expiries"`
	Rate       float64        `json:"rate"`
}

type Rivalry struct {
	Zh string `json:"zh"`
	En string `json:"en"`
}

type Peer struct {
	Secid         string   `json:"secid"`
	Code          string   `json:"code"`
	Name          string   `json:"name"`
	NameEn        string   `json:"nameEn,omitempty"`
	Self          bool     `json:"self"`
	MarketCap     *float64 `json:"marketCap"`
	PE            *float64 `json:"pe"`
	PB            *float64 `json:"pb"`
	Revenue       *float64 `json:"revenue"`
	RevenueGrowth *float64 `json:"revenueGrowth"`
	NetMargin     *float64 `json:"netMargin"`
	ROE           *float64 `json:"roe"`
	Rivalry       *Rivalry `json:"rivalry,omitempty"`
}

type InsightPoint struct {
	Title string `json:"title"`
	Text  string `json:"text"`
}

type NewsItem struct {
	ID     string `json:"id"`
	Title  string `json:"title"`
	Time   string `json:"time"`
	URL    string `json:"url"`
	Source string `json:"source,omitempty"`
}

type UsEnglish struct {
	Name        *string `json:"name"`
	Description *string `json:"description"`
	Industry    *string `json:"industry"`
	Sector      *string `json:"sector"`
	URL         *string `json:"url"`
}

type Board struct {
	Code   string `json:"code"`
	Name   string `json:"name"`
	Broad  bool   `json:"broad"`
	Source string `json:"source"`
	// 竞品由 AI 生成时的生成日期 YYYY-MM-DD；人工整理或行业分类时省略
	Generated string `json:"generated,omitempty"`
}

type PeerFields struct {
	Growth  bool `json:"growth"`
	Margin  bool `json:"margin"`
	ROE     bool `json:"roe"`
	Revenue bool `json:"revenue"`
}

type Insight struct {
	Headline     *string        `json:"headline"`
	Summary      *string        `json:"summary"`
	IndustryNote *InsightPoint  `json:"industryNote"`
	Strengths    []InsightPoint `json:"strengths"`
	Tags         []string       `json:"tags"`
	Board        *Board         `json:"board"`
	Peers        []Peer         `json:"peers"`
	PeerTotal    *float64       `json:"peerTotal"`
	Rank         *float64       `json:"rank"`
	Fields       PeerFields     `json:"fields"`
}
