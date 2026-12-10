package market

// 美股期权链：数据来自 Nasdaq 公开接口（延迟约 15 分钟），对应 server/options.ts。
// 接口只给报价、成交量和持仓量；隐含波动率与希腊字母在这里用 Black-Scholes 推算。

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"

	"golang.org/x/text/cases"
	"golang.org/x/text/language"
)

// optRate 推算用的无风险利率（近似美国短期国债收益率）
const optRate = 0.04

const optUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

var (
	optSymbolRe = regexp.MustCompile(`^[A-Z][A-Z0-9.]{0,9}$`)
	optMonthRe  = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}\|\d{4}-\d{2}-\d{2}$`)
	optUpper    = cases.Upper(language.Und)
)

// NormalizeSymbol 不合法返回 ""。
func NormalizeSymbol(raw string) string {
	// JS toUpperCase 做完整大小写映射（如 ß → SS），用 x/text/cases 对齐
	symbol := optUpper.String(engTrim(raw))
	if optSymbolRe.MatchString(symbol) {
		return symbol
	}
	return ""
}

// NormalizeMonth 不合法或为空返回 ""。
func NormalizeMonth(raw string) string {
	if raw != "" && optMonthRe.MatchString(raw) {
		return raw
	}
	return ""
}

// ---- HTTP：与 Node fetch 的报错文案对齐 ----

// optClient 直连、不设整体超时（各调用用 context 控制，与 AbortSignal.timeout 对应）。
var optClient = &http.Client{Transport: &http.Transport{Proxy: nil, MaxIdleConnsPerHost: 8, IdleConnTimeout: 90 * time.Second}}

// optGetJSON 对应 `fetch(...)` + `res.ok` 检查 + `res.json()`。statusMsg 生成非 2xx 时的报错。
func optGetJSON(ctx context.Context, rawURL string, headers map[string]string, timeout time.Duration, statusMsg func(int) string) (any, error) {
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawURL, nil)
	if err != nil {
		return nil, err
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	res, err := optClient.Do(req)
	if err != nil {
		return nil, optFetchErr(err)
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, errors.New(statusMsg(res.StatusCode))
	}
	body, err := io.ReadAll(res.Body)
	if err != nil {
		return nil, optFetchErr(err)
	}
	var v any
	if err := json.Unmarshal(bytes.TrimPrefix(body, []byte("\xef\xbb\xbf")), &v); err != nil {
		return nil, err
	}
	return v, nil
}

// optFetchErr 把 Go 的网络错误换成 Node fetch 的报错文案。
func optFetchErr(err error) error {
	if errors.Is(err, context.DeadlineExceeded) {
		return errors.New("The operation was aborted due to timeout")
	}
	return errors.New("fetch failed")
}

// ---- Nasdaq 期权链 ----

func optFetchNasdaq(ctx context.Context, symbol, assetclass, month string) (map[string]any, error) {
	// URLSearchParams 的顺序：assetclass、limit、money，再 fromdate、todate
	params := "assetclass=" + url.QueryEscape(assetclass) + "&limit=2000&money=all"
	if month != "" {
		from, to, _ := strings.Cut(month, "|")
		params += "&fromdate=" + url.QueryEscape(from) + "&todate=" + url.QueryEscape(to)
	}
	u := "https://api.nasdaq.com/api/quote/" + url.PathEscape(symbol) + "/option-chain?" + params
	// 注意：带上 Origin/Referer 时这个接口会返回空表
	body, err := optGetJSON(ctx, u, map[string]string{"User-Agent": optUA, "Accept": "application/json"}, 30*time.Second,
		func(status int) string { return fmt.Sprintf("期权数据源返回 %d", status) })
	if err != nil {
		return nil, err
	}
	data := Rec(Path(body, "data"))
	if len(Arr(Path(data, "table", "rows"))) == 0 {
		return nil, nil
	}
	return data, nil
}

// optAssetClass 个股用 stocks，ETF（SPY、QQQ）要用 etf；记住每个代码试出来的类别
var (
	optAssetMu    sync.Mutex
	optAssetClass = map[string]string{}
)

func optLoadRaw(ctx context.Context, symbol, month string) (map[string]any, error) {
	optAssetMu.Lock()
	known := optAssetClass[symbol]
	optAssetMu.Unlock()
	classes := []string{"stocks", "etf"}
	if known != "" {
		classes = []string{known}
	}
	for _, assetclass := range classes {
		data, err := optFetchNasdaq(ctx, symbol, assetclass, month)
		if err != nil {
			return nil, err
		}
		if data != nil {
			optAssetMu.Lock()
			optAssetClass[symbol] = assetclass
			optAssetMu.Unlock()
			return data, nil
		}
	}
	return nil, fmt.Errorf("%s 没有可用的期权数据", symbol)
}

// optNum 对应 options.ts 自己的 num：只接受字符串，去逗号后按 JS Number() 解析；空串、含 "--"、非有限数为 null。
func optNum(raw any) *float64 {
	s, ok := raw.(string)
	if !ok {
		return nil
	}
	if engTrim(s) == "" || strings.Contains(s, "--") {
		return nil
	}
	return parseJSNumber(strings.ReplaceAll(s, ",", ""))
}

var optMonths = map[string]string{
	"January": "01", "February": "02", "March": "03", "April": "04", "May": "05", "June": "06",
	"July": "07", "August": "08", "September": "09", "October": "10", "November": "11", "December": "12",
}

var optGroupRe = regexp.MustCompile(`^([A-Za-z]+)` + engJSSpace + `+(\d{1,2}),` + engJSSpace + `*(\d{4})$`)

// optGroupDate "December 18, 2026" → "2026-12-18"
func optGroupDate(label string) string {
	m := optGroupRe.FindStringSubmatch(engTrim(label))
	if m == nil || optMonths[m[1]] == "" {
		return ""
	}
	day := m[2]
	if len(day) < 2 {
		day = "0" + day
	}
	return m[3] + "-" + optMonths[m[1]] + "-" + day
}

// optExpiryMs 对应 Date.parse(`${date}T21:00:00Z`)：美股期权在美东 16:00 收盘到期，按 UTC 21:00 近似。
// V8 的 ISO 解析只校验 月 1–12、日 1–31，超出当月天数时顺延（2026-02-30 → 3 月 2 日），这里照做。
func optExpiryMs(date string) float64 {
	var y, mo, d int
	if n, _ := fmt.Sscanf(date, "%4d-%2d-%2d", &y, &mo, &d); n != 3 || len(date) != 10 || mo < 1 || mo > 12 || d < 1 || d > 31 {
		return math.NaN()
	}
	return float64(time.Date(y, time.Month(mo), d, 21, 0, 0, 0, time.UTC).UnixMilli())
}

func optYearsTo(date string, now float64) float64 {
	return math.Max(optExpiryMs(date)-now, 3600_000) / (365 * 86400_000)
}

func optMid(row map[string]any, prefix string) *float64 {
	bid := optNum(row[prefix+"_Bid"])
	ask := optNum(row[prefix+"_Ask"])
	if bid != nil && ask != nil && *ask >= *bid && *ask > 0 {
		v := (*bid + *ask) / 2
		return &v
	}
	return nil
}

// optParityPrice 用平值附近的认购-认沽平价反推标的价：S ≈ C − P + K·e^(−rT)。
// 偏离最新价超过 3% 视为数据异常，退回最新价。
func optParityPrice(rows []map[string]any, last, T float64) float64 {
	found := false
	var bestGap, bestImplied float64
	for _, row := range rows {
		K := optNum(row["strike"])
		c := optMid(row, "c")
		p := optMid(row, "p")
		if K == nil || c == nil || p == nil {
			continue
		}
		gap := math.Abs(*K - last)
		if !found || gap < bestGap {
			found = true
			bestGap = gap
			bestImplied = *c - *p + float64(*K*bsExp(-optRate*T))
		}
	}
	if !found || math.Abs(bestImplied/last-1) > 0.03 {
		return last
	}
	return bestImplied
}

func optQuote(row map[string]any, prefix string, side bsSide, S *float64, K, T float64) OptionQuote {
	last := optNum(row[prefix+"_Last"])
	q := OptionQuote{
		Last:         last,
		Change:       optNum(row[prefix+"_Change"]),
		Bid:          optNum(row[prefix+"_Bid"]),
		Ask:          optNum(row[prefix+"_Ask"]),
		Volume:       optNum(row[prefix+"_Volume"]),
		OpenInterest: optNum(row[prefix+"_Openinterest"]),
	}
	// 有双边报价用中间价，否则退回最新成交价（可能偏旧）
	mark := Coalesce(optMid(row, prefix), last)
	if S == nil || mark == nil || *mark <= 0 {
		return q
	}
	input := bsInput{Side: side, S: *S, K: K, T: T, R: optRate}
	sigma := bsImpliedVol(*mark, input)
	if sigma == nil {
		return q
	}
	input.Sigma = *sigma
	g := bsGreeksOf(input)
	q.IV = FiniteOrNil(*sigma)
	q.Delta = FiniteOrNil(g.Delta)
	q.Gamma = FiniteOrNil(g.Gamma)
	q.Theta = FiniteOrNil(g.Theta)
	q.Vega = FiniteOrNil(g.Vega)
	return q
}

var (
	optPriceRe = regexp.MustCompile(`\$([\d,.]+)`)
	// JS /AS OF (.+?)\)/i：不加 u 时只做 ASCII 大小写折叠，`.` 不匹配任何行终止符
	optAsOfRe = regexp.MustCompile(`[Aa][Ss] [Oo][Ff] ([^\n\r\x{2028}\x{2029}]+?)\)`)
)

func optBuild(symbol string, data map[string]any, month string, now float64) *OptionChain {
	lastTrade, _ := data["lastTrade"].(string)
	var underlying *float64
	if m := optPriceRe.FindStringSubmatch(lastTrade); m != nil {
		underlying = optNum(m[1])
	}
	var asOf *string
	if m := optAsOfRe.FindStringSubmatch(lastTrade); m != nil {
		asOf = S(m[1])
	}
	months := []MonthOption{}
	for _, item := range Arr(Path(data, "filterlist", "fromdate", "filter")) {
		rec := Rec(item)
		value, _ := rec["value"].(string)
		if rec == nil || !optMonthRe.MatchString(value) {
			continue
		}
		label, _ := rec["label"].(string)
		months = append(months, MonthOption{Label: label, Value: value})
	}

	// 先按到期日分组：数据源用一行 expirygroup 作为每组的表头
	type group struct {
		date string
		rows []map[string]any
	}
	var groups []*group
	for _, item := range Arr(Path(data, "table", "rows")) {
		row := Rec(item)
		if row == nil {
			continue
		}
		date := ""
		if eg, ok := row["expirygroup"].(string); ok && eg != "" {
			date = optGroupDate(eg)
		}
		if date != "" {
			groups = append(groups, &group{date: date})
		} else if len(groups) > 0 && optNum(row["strike"]) != nil {
			g := groups[len(groups)-1]
			g.rows = append(g.rows, row)
		}
	}

	expiries := []OptionExpiry{}
	for _, g := range groups {
		T := optYearsTo(g.date, now)
		var S *float64
		if underlying != nil {
			v := optParityPrice(g.rows, *underlying, T)
			S = &v
		}
		items := make([]OptionRow, 0, len(g.rows))
		for _, row := range g.rows {
			strike := *optNum(row["strike"])
			items = append(items, OptionRow{
				Strike: strike,
				Call:   optQuote(row, "c", bsCall, S, strike, T),
				Put:    optQuote(row, "p", bsPut, S, strike, T),
			})
		}
		sort.SliceStable(items, func(i, j int) bool { return items[i].Strike < items[j].Strike })
		if len(items) == 0 {
			continue
		}
		days := math.Max(0, math.Ceil((optExpiryMs(g.date)-now)/86400_000))
		expiries = append(expiries, OptionExpiry{Date: g.date, Days: days, Rows: items})
	}

	if month == "" && len(months) > 0 {
		month = months[0].Value
	}
	return &OptionChain{
		Symbol:     symbol,
		Underlying: underlying,
		AsOf:       asOf,
		Months:     months,
		Month:      month,
		Expiries:   expiries,
		Rate:       optRate,
	}
}

// LoadOptionChain month 为 "" 表示默认月份。
// 数据源一次要 1–8 秒，缓存 30 秒（前端盘中每 60 秒刷新一次）；并发同请求合并。
func LoadOptionChain(ctx context.Context, symbol, month string) (*OptionChain, error) {
	return Cached(ctx, "options:"+symbol+":"+month, 30*time.Second, func(ctx context.Context) (*OptionChain, error) {
		data, err := optLoadRaw(ctx, symbol, month)
		if err != nil {
			return nil, err
		}
		return optBuild(symbol, data, month, float64(time.Now().UnixMilli())), nil
	})
}
