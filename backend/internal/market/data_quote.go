package market

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"sync"
	"time"
)

// 行情快照（腾讯）、日 K（东方财富 + 腾讯）、批量报价、搜索。对应 data.ts 前半部分。

var (
	dataReTencent     = regexp.MustCompile(`v_(\w+)="([^"]*)"`)
	dataReCompactTime = regexp.MustCompile(`^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})`)
	dataReETFQuery    = regexp.MustCompile(`(?i)etf|基金`)
	dataReETFName     = regexp.MustCompile(`ETF|做多|做空`)
)

func dataQuoteTime(raw string) *string {
	if raw == "" {
		return nil
	}
	if m := dataReCompactTime.FindStringSubmatch(raw); m != nil {
		return S(m[1] + "-" + m[2] + "-" + m[3] + " " + m[4] + ":" + m[5])
	}
	return S(dataSlice(strings.ReplaceAll(raw, "/", "-"), 0, 16))
}

// dataFetchTencent 腾讯行情快照：symbol → 以 ~ 分隔的字段。
func dataFetchTencent(ctx context.Context, symbols []string) (map[string][]string, error) {
	unique := []string{}
	seen := map[string]bool{}
	for _, s := range symbols {
		if s != "" && !seen[s] {
			seen[s] = true
			unique = append(unique, s)
		}
	}
	out := map[string][]string{}
	if len(unique) == 0 {
		return out, nil
	}
	body, status, err := dataFetch(ctx, "https://qt.gtimg.cn/q="+strings.Join(unique, ","),
		map[string]string{"Referer": "https://gu.qq.com/"}, 12*time.Second)
	if err != nil {
		return nil, err
	}
	if status < 200 || status >= 300 {
		return nil, fmt.Errorf("行情返回 %d", status)
	}
	for _, part := range strings.Split(DecodeGBK(body), ";") {
		m := dataReTencent.FindStringSubmatch(part)
		if m == nil || m[2] == "" {
			continue
		}
		out[m[1]] = strings.Split(m[2], "~")
	}
	return out, nil
}

type dataQuote struct {
	Name, QuoteTime                                          *string
	Price, PrevClose, Open, High, Low, Change, ChangePercent *float64
	Volume, Amount, Turnover, MarketCap, PE, PEDynamic, PB   *float64
	EPS, DividendYield, Week52High, Week52Low                *float64
	Currency                                                 string
}

func dataAt(fields []string, i int) *float64 {
	if i >= len(fields) {
		return nil
	}
	return Num(fields[i])
}

func dataField(fields []string, i int) any {
	if i >= len(fields) {
		return nil
	}
	return fields[i]
}

func dataScale(v *float64, k float64) *float64 {
	if v == nil {
		return nil
	}
	return F(*v * k)
}

func dataParseQuote(kind MarketKind, fields []string, fallbackCurrency string) *dataQuote {
	if len(fields) < 35 {
		return nil
	}
	capYi := Coalesce(dataAt(fields, 45), dataAt(fields, 44))
	q := &dataQuote{
		Name:      Str(fields[1]),
		Price:     dataAt(fields, 3),
		PrevClose: dataAt(fields, 4),
		Open:      dataAt(fields, 5),
		High:      dataAt(fields, 33),
		Low:       dataAt(fields, 34),
		Change:    dataAt(fields, 31),
		QuoteTime: dataQuoteTime(fields[30]),
		MarketCap: dataScale(capYi, 1e8),
		Currency:  fallbackCurrency,
	}
	if cp := dataAt(fields, 32); cp != nil {
		q.ChangePercent = F(*cp / 100)
	}
	switch kind {
	case KindA:
		q.Volume = dataScale(dataAt(fields, 6), 100)
		q.Amount = dataScale(dataAt(fields, 37), 10000)
		if t := dataAt(fields, 38); t != nil {
			q.Turnover = F(*t / 100)
		}
		// 腾讯 A 股快照：39 位是滚动市盈率（TTM），52 位是按最新季报年化的“动态”市盈率
		q.PE = Coalesce(dataAt(fields, 39), dataAt(fields, 52))
		q.PEDynamic = dataAt(fields, 52)
		q.PB = dataAt(fields, 46)
		q.Week52High = dataAt(fields, 67)
		q.Week52Low = dataAt(fields, 68)
		q.Currency = dataNormCurrency(dataField(fields, 82), "CNY")
	case KindHK:
		q.Volume = dataAt(fields, 6)
		q.Amount = dataAt(fields, 37)
		q.PE = dataAt(fields, 39)
		q.PB = dataAt(fields, 58)
		if y := dataAt(fields, 47); y != nil {
			q.DividendYield = F(*y / 100)
		}
		q.Week52High = dataAt(fields, 48)
		q.Week52Low = dataAt(fields, 49)
		q.Currency = dataNormCurrency(dataField(fields, 75), "HKD")
	default:
		q.Volume = dataAt(fields, 6)
		q.Amount = dataAt(fields, 37)
		q.PE = dataAt(fields, 39)
		q.EPS = dataAt(fields, 47)
		q.Week52High = dataAt(fields, 48)
		q.Week52Low = dataAt(fields, 49)
		q.Currency = dataNormCurrency(dataField(fields, 35), "USD")
	}
	if q.PE != nil && *q.PE == 0 {
		q.PE = nil
	}
	if q.PB != nil && *q.PB == 0 {
		q.PB = nil
	}
	return q
}

func dataLoadQuote(ctx context.Context, id *Identity) (*dataQuote, error) {
	m, err := dataFetchTencent(ctx, []string{id.Symbol})
	if err != nil {
		return nil, err
	}
	return dataParseQuote(id.Kind, m[id.Symbol], dataFallbackCurrency(id.Kind)), nil
}

// ---- 日 K ----

var dataRangeLimit = map[string]int{"1mo": 22, "3mo": 66, "6mo": 132, "1y": 260, "2y": 520, "max": 2000}

// NormalizeRange 不认识的区间一律按 1y。
func NormalizeRange(r string) string {
	if _, ok := dataRangeLimit[r]; ok {
		return r
	}
	return "1y"
}

func dataRowToBar(date, open, close, high, low, volume any) *Bar {
	dateText := ""
	if s, ok := date.(string); ok {
		dateText = dataSlice(s, 0, 10)
	}
	o, c, h, l := Num(open), Num(close), Num(high), Num(low)
	if dateText == "" || o == nil || c == nil || h == nil || l == nil {
		return nil
	}
	bar := &Bar{Date: dateText, Open: *o, Close: *c, High: *h, Low: *l}
	if v := Num(volume); v != nil && *v > 0 {
		bar.Volume = *v
	}
	return bar
}

func dataIdx(a []any, i int) any {
	if i < len(a) {
		return a[i]
	}
	return nil
}

func dataEastBars(ctx context.Context, secid string, limit int) ([]Bar, error) {
	url := "https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=" + dataEncodeURIComponent(secid) +
		fmt.Sprintf("&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61&klt=101&fqt=1&end=20500101&lmt=%d", limit)
	json, err := GetJSON(ctx, url, "https://quote.eastmoney.com/")
	if err != nil {
		return nil, err
	}
	out := []Bar{}
	for _, line := range Arr(Path(json, "data", "klines")) {
		s, ok := line.(string)
		if !ok {
			continue
		}
		parts := strings.Split(s, ",")
		cells := make([]any, len(parts))
		for i, p := range parts {
			cells[i] = p
		}
		if bar := dataRowToBar(dataIdx(cells, 0), dataIdx(cells, 1), dataIdx(cells, 2), dataIdx(cells, 3), dataIdx(cells, 4), dataIdx(cells, 5)); bar != nil {
			out = append(out, *bar)
		}
	}
	return out, nil
}

func dataTencentBars(ctx context.Context, symbol string, limit int) ([]Bar, error) {
	url := fmt.Sprintf("https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=%s,day,,,%d,qfq", dataEncodeURIComponent(symbol), limit)
	json, err := GetJSON(ctx, url, "https://gu.qq.com/")
	if err != nil {
		return nil, err
	}
	node := Rec(Path(json, "data", symbol))
	var rows any
	if node != nil {
		rows = node["qfqday"]
		if rows == nil {
			rows = node["day"]
		}
	}
	out := []Bar{}
	for _, row := range Arr(rows) {
		a, ok := row.([]any)
		if !ok {
			continue
		}
		if bar := dataRowToBar(dataIdx(a, 0), dataIdx(a, 1), dataIdx(a, 2), dataIdx(a, 3), dataIdx(a, 4), dataIdx(a, 5)); bar != nil {
			out = append(out, *bar)
		}
	}
	return out, nil
}

func dataFetchBars(ctx context.Context, id *Identity, rng string) []Bar {
	limit, ok := dataRangeLimit[rng]
	if !ok {
		limit = 260
	}
	symbols := []string{id.Symbol}
	if id.Kind == KindUS {
		symbols = []string{"us" + id.Code + ".OQ", "us" + id.Code + ".N"}
	}
	var wg sync.WaitGroup
	east := []Bar{}
	lists := make([][]Bar, len(symbols))
	wg.Add(1 + len(symbols))
	go func() {
		defer wg.Done()
		bars, err := dataEastBars(ctx, id.Secid, limit)
		if err != nil {
			dataLog("east-bars", err)
			return
		}
		east = bars
	}()
	for i, symbol := range symbols {
		go func() {
			defer wg.Done()
			bars, err := dataTencentBars(ctx, symbol, limit)
			if err != nil {
				dataLog("tx-bars", err)
				bars = []Bar{}
			}
			lists[i] = bars
		}()
	}
	wg.Wait()
	tencent := []Bar{}
	for _, list := range lists {
		if len(list) > len(tencent) {
			tencent = list
		}
	}
	out := east
	if len(tencent) >= len(east) {
		out = tencent
	}
	// A 股两个源的成交量单位都是「手」，统一换成股。
	if id.Kind == KindA {
		for i := range out {
			out[i].Volume *= 100
		}
	}
	return out
}

// LoadBars 日 K。只缓存拿到数据的结果；两个源都失败时返回空数组，下次再试。
func LoadBars(ctx context.Context, secid, rng string) ([]Bar, error) {
	id := ParseSecid(secid)
	if id == nil {
		return []Bar{}, nil
	}
	bars, err := Cached(ctx, "bars:"+id.Secid+":"+rng, 60*time.Second, func(ctx context.Context) ([]Bar, error) {
		bars := dataFetchBars(ctx, id, rng)
		if len(bars) == 0 {
			return nil, errors.New("empty bars")
		}
		return bars, nil
	})
	if err != nil {
		return []Bar{}, nil
	}
	return bars, nil
}

// ---- 搜索 ----

// SearchCompanies 东方财富代码表联想搜索，只留 A 股、港股、美股正股。
func SearchCompanies(ctx context.Context, query string) ([]SearchHit, error) {
	q := dataSlice(dataTrim(query), 0, 40)
	if q == "" {
		return []SearchHit{}, nil
	}
	return Cached(ctx, "search:"+strings.ToLower(q), 20*time.Second, func(ctx context.Context) ([]SearchHit, error) {
		url := "https://search-codetable.eastmoney.com/codetable/search/web?client=web&clientType=webSuggest&clientVersion=lastest&keyword=" +
			dataEncodeURIComponent(q) + "&pageIndex=1&pageSize=12"
		json, err := GetJSON(ctx, url, "https://quote.eastmoney.com/")
		if err != nil {
			return nil, err
		}
		hits := []SearchHit{}
		seen := map[string]bool{}
		for _, item := range Arr(Path(json, "result")) {
			row := Rec(item)
			if row == nil {
				continue
			}
			code := Str(row["code"])
			name := Str(row["shortName"])
			market := Num(row["market"])
			typeName := Str(row["securityTypeName"])
			smallType := Num(row["smallType"])
			if code == nil || name == nil || market == nil || typeName == nil {
				continue
			}
			// smallType 6 在港股是涡轮（窝轮），在深 A 却是深市主板（000、002 开头），只能按港股过滤
			if (*typeName == "港股" && smallType != nil && *smallType == 6) || strings.HasSuffix(*name, "-R") || strings.HasSuffix(*name, "-WR") {
				continue
			}
			switch *typeName {
			case "沪A", "深A", "京A", "港股", "美股":
			default:
				continue
			}
			if !dataReETFQuery.MatchString(q) && dataReETFName.MatchString(*name) {
				continue
			}
			id := ParseSecid(FormatJSNumber(*market) + "." + *code)
			if id == nil || seen[id.Secid] {
				continue
			}
			seen[id.Secid] = true
			kind := KindA
			if *typeName == "港股" {
				kind = KindHK
			} else if *typeName == "美股" {
				kind = KindUS
			}
			hits = append(hits, SearchHit{Secid: id.Secid, Code: id.Code, Name: *name, Exchange: id.Exchange,
				MarketLabel: *typeName, Kind: kind})
			if len(hits) >= 8 {
				break
			}
		}
		hasUS := false
		for _, h := range hits {
			hasUS = hasUS || h.Kind == KindUS
		}
		if hasUS {
			names, err := UsEnglishNames(ctx)
			if err != nil {
				names = nil
			}
			for i := range hits {
				if hits[i].Kind != KindUS {
					continue
				}
				if en := names[strings.ReplaceAll(hits[i].Code, "_", "/")]; en != "" {
					hits[i].NameEn = en
				}
			}
		}
		return hits, nil
	})
}

// ---- 批量报价 ----

// LoadQuotes 自选列表等处的轻量报价，最多 12 只。
func LoadQuotes(ctx context.Context, secids []string) ([]QuoteLite, error) {
	ids := []*Identity{}
	for _, s := range secids {
		if id := ParseSecid(s); id != nil {
			ids = append(ids, id)
		}
	}
	if len(ids) > 12 {
		ids = ids[:12]
	}
	if len(ids) == 0 {
		return []QuoteLite{}, nil
	}
	keys := make([]string, len(ids))
	symbols := make([]string, len(ids))
	for i, id := range ids {
		keys[i], symbols[i] = id.Secid, id.Symbol
	}
	return Cached(ctx, "quotes:"+strings.Join(keys, ","), 10*time.Second, func(ctx context.Context) ([]QuoteLite, error) {
		m, err := dataFetchTencent(ctx, symbols)
		if err != nil {
			return nil, err
		}
		out := make([]QuoteLite, 0, len(ids))
		for _, id := range ids {
			fallback := dataFallbackCurrency(id.Kind)
			lite := QuoteLite{Secid: id.Secid, Name: id.Code, Currency: fallback}
			if q := dataParseQuote(id.Kind, m[id.Symbol], fallback); q != nil {
				if q.Name != nil {
					lite.Name = *q.Name
				}
				lite.Price, lite.ChangePercent, lite.Currency = q.Price, q.ChangePercent, q.Currency
			}
			out = append(out, lite)
		}
		return out, nil
	})
}

// UsQuote / PeerQuote 对应 data.ts 同名类型。
type UsQuote struct {
	Name      *string
	MarketCap *float64
	PE        *float64
	PB        *float64
}
type PeerQuote = UsQuote

// LoadUsQuotes 批量取美股快照（腾讯行情）：中文名、市值、市盈率。按代码（大写）索引。
func LoadUsQuotes(ctx context.Context, codes []string) (map[string]UsQuote, error) {
	unique := []string{}
	seen := map[string]bool{}
	for _, c := range codes {
		c = strings.ToUpper(c)
		if !seen[c] {
			seen[c] = true
			unique = append(unique, c)
		}
	}
	result := map[string]UsQuote{}
	for i := 0; i < len(unique); i += 40 {
		chunk := unique[i:min(i+40, len(unique))]
		symbols := make([]string, len(chunk))
		for j, code := range chunk {
			symbols[j] = "us" + code
		}
		m, err := dataFetchTencent(ctx, symbols)
		if err != nil {
			return nil, err
		}
		for _, code := range chunk {
			if q := dataParseQuote(KindUS, m["us"+code], "USD"); q != nil {
				result[code] = UsQuote{Name: q.Name, MarketCap: q.MarketCap, PE: q.PE, PB: q.PB}
			}
		}
	}
	return result, nil
}

// LoadPeerQuotes 批量取 A 股、港股快照（腾讯行情）：名称、市值、市盈率、市净率。按 secid 索引。
func LoadPeerQuotes(ctx context.Context, secids []string) (map[string]PeerQuote, error) {
	ids := []*Identity{}
	for _, s := range secids {
		if id := ParseSecid(s); id != nil && id.Kind != KindUS {
			ids = append(ids, id)
		}
	}
	result := map[string]PeerQuote{}
	if len(ids) == 0 {
		return result, nil
	}
	symbols := make([]string, len(ids))
	for i, id := range ids {
		symbols[i] = id.Symbol
	}
	m, err := dataFetchTencent(ctx, symbols)
	if err != nil {
		return nil, err
	}
	for _, id := range ids {
		if q := dataParseQuote(id.Kind, m[id.Symbol], dataFallbackCurrency(id.Kind)); q != nil {
			result[id.Secid] = PeerQuote{Name: q.Name, MarketCap: q.MarketCap, PE: q.PE, PB: q.PB}
		}
	}
	return result, nil
}
