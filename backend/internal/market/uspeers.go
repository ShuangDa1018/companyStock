package market

// 美股同行：用 Nasdaq 股票筛选器里的细分行业（如 Semiconductors、Auto Manufacturing）。
// 东方财富的美股板块只有“信息技术”这种大类，英特尔会和苹果、Meta 排在一起，不能当同行看。
// 由 server/usPeers.ts 迁移而来。

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

// Listing Nasdaq 列表里的一条普通股交易线。
type Listing struct {
	Symbol    string
	Name      string
	Industry  string
	Sector    string // Nasdaq 大类板块（Technology、Finance…），可能为空
	MarketCap *float64
	Market    string // 105 | 106 | 107
}

// jsWS JS 正则 \s 的字符集（比 Go 的 \s 宽）。
const uspJSWS = `\t\n\x0b\f\r \x{00a0}\x{1680}\x{2000}-\x{200a}\x{2028}\x{2029}\x{202f}\x{205f}\x{3000}\x{feff}`

// uspIsJSSpace 与 JS 的 \s / String.prototype.trim 使用的空白一致。
func uspIsJSSpace(r rune) bool {
	switch r {
	case '\t', '\n', '\v', '\f', '\r', ' ', 0x00a0, 0x1680, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff:
		return true
	}
	return r >= 0x2000 && r <= 0x200a
}

func uspTrim(s string) string { return strings.TrimFunc(s, uspIsJSSpace) }

var (
	// 不是普通股的交易线：权证、优先股、单位、配股权、债券
	// ZONES：可交换次级债（如 CCZ “Comcast Holdings ZONES”），几乎不成交、市值是按正股算的，不是股票
	uspNotCommon = regexp.MustCompile(`(?i)warrant|preferred|\bunits?\b|\brights?\b|notes due|debenture|\bzones\b|depositary shares representing`)
	uspCleanName = regexp.MustCompile(`(?i)[` + uspJSWS + `]+(class [a-z]\b.*|common stock.*|capital stock.*|ordinary shares.*|american depositary shares.*|sponsored adr.*|common shares.*|subordinate voting shares.*)$`)
	uspKeySuffix = regexp.MustCompile(`(?i)\b(class [a-z]\b.*|common stock.*|capital stock.*|ordinary shares.*|american depositary shares.*|sponsored adr.*)$`)
	uspPunct     = regexp.MustCompile(`[.,]`)
	uspCorpTail  = regexp.MustCompile(`(?i)[` + uspJSWS + `]+(Inc|Corporation|Corp|Ltd|plc|Holdings?|Company|Co)\b.*$`)
)

// 常见行业的中文名；没收录的显示英文原名
var uspIndustryZh = map[string]string{
	"Semiconductors":                                 "半导体",
	"Computer Manufacturing":                         "计算机硬件",
	"Auto Manufacturing":                             "汽车制造",
	"Major Banks":                                    "大型银行",
	"Beverages (Production/Distribution)":            "饮料",
	"Computer Software: Prepackaged Software":        "软件",
	"Computer Software: Programming Data Processing": "软件与数据服务",
	"EDP Services":                                   "信息技术服务",
	"Business Services":                              "商业服务",
	"Catalog/Specialty Distribution":                 "电商与零售",
	"Internet and Information Services":              "互联网信息服务",
	"Biotechnology: Pharmaceutical Preparations":     "制药",
	"Pharmaceuticals and Biotechnology":              "医药生物",
	"Medical/Dental Instruments":                     "医疗器械",
	"Oil & Gas Production":                           "油气开采",
	"Integrated oil Companies":                       "综合石油",
	"Electric Utilities: Central":                    "电力",
	"Aerospace":                                      "航空航天",
	"Telecommunications Equipment":                   "通信设备",
	"Radio And Television Broadcasting And Communications Equipment": "通信设备",
	"Investment Bankers/Brokers/Service":                             "投资银行与券商",
	"Property-Casualty Insurers":                                     "财产保险",
	"Life Insurance":                                                 "人寿保险",
	"Restaurants":                                                    "餐饮",
	"Department/Specialty Retail Stores":                             "零售",
	"Industrial Machinery/Components":                                "工业机械",
	"Electronic Components":                                          "电子元件",
	"Real Estate Investment Trusts":                                  "房地产信托",
	"Packaged Foods":                                                 "包装食品",
	"Movies/Entertainment":                                           "影视娱乐",
}

// Nasdaq 全量列表较大，原版超时 40 秒；共用直连 Transport。
var uspClient = &http.Client{Timeout: 40 * time.Second, Transport: httpClient.Transport}

// uspNum 对应 usPeers.ts 的 num：字符串去掉 $ 和逗号后转数字；只接受正数。
func uspNum(v any) *float64 {
	var n *float64
	switch x := v.(type) {
	case string:
		n = parseJSNumber(strings.NewReplacer("$", "", ",", "").Replace(x))
	case float64:
		n = FiniteOrNil(x)
	}
	if n == nil || *n <= 0 {
		return nil
	}
	return n
}

// 按交易所分别拉，才知道每只股票的东方财富市场号（纳斯达克 105、纽交所 106、美交所 107）
var uspExchanges = []struct{ exchange, market string }{
	{"nasdaq", "105"},
	{"nyse", "106"},
	{"amex", "107"},
}

func uspLoadExchange(ctx context.Context, exchange, market string) ([]Listing, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet,
		"https://api.nasdaq.com/api/screener/stocks?tableonly=true&download=true&exchange="+exchange, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", UA)
	req.Header.Set("Accept", "application/json")
	res, err := uspClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, errors.New("Nasdaq 返回 " + FormatJSNumber(float64(res.StatusCode)))
	}
	var body any
	if err := json.NewDecoder(res.Body).Decode(&body); err != nil {
		return nil, err
	}
	out := []Listing{}
	for _, row := range Rows(Path(body, "data", "rows")) {
		str := func(k string) string {
			s, _ := row[k].(string)
			return uspTrim(s)
		}
		symbol, name, industry := str("symbol"), str("name"), str("industry")
		if symbol == "" || name == "" || industry == "" || strings.ContainsAny(symbol, ".^/") || uspNotCommon.MatchString(name) {
			continue
		}
		out = append(out, Listing{Symbol: symbol, Name: name, Industry: industry, Sector: str("sector"), MarketCap: uspNum(row["marketCap"]), Market: market})
	}
	return out, nil
}

// LoadListings 三个交易所的普通股列表，缓存 12 小时。
func LoadListings(ctx context.Context) ([]Listing, error) {
	return Cached(ctx, "nasdaq:listings", 12*time.Hour, func(ctx context.Context) ([]Listing, error) {
		lists := make([][]Listing, len(uspExchanges))
		errs := make([]error, len(uspExchanges))
		var wg sync.WaitGroup
		for i, ex := range uspExchanges {
			wg.Add(1)
			go func() {
				defer wg.Done()
				lists[i], errs[i] = uspLoadExchange(ctx, ex.exchange, ex.market)
			}()
		}
		wg.Wait()
		list := []Listing{}
		for i := range lists {
			if errs[i] != nil {
				return nil, errs[i]
			}
			list = append(list, lists[i]...)
		}
		if len(list) < 3000 {
			return nil, errors.New("Nasdaq 列表不完整")
		}
		return list, nil
	})
}

// CleanListingName “Apple Inc. Common Stock”“Alphabet Inc. Class A Common Stock” → 公司英文名
func CleanListingName(name string) string {
	return uspTrim(uspCleanName.ReplaceAllString(name, ""))
}

// UsEnglishNames 美股代码 → 英文名（搜索结果、首页在英文模式下用）
func UsEnglishNames(ctx context.Context) (map[string]string, error) {
	return Cached(ctx, "nasdaq:names", 12*time.Hour, func(ctx context.Context) (map[string]string, error) {
		listings, err := LoadListings(ctx)
		if err != nil {
			return nil, err
		}
		m := make(map[string]string, len(listings))
		for _, item := range listings {
			m[item.Symbol] = CleanListingName(item.Name)
		}
		return m, nil
	})
}

// uspCompanyKey 同一家公司的多类股（GOOG / GOOGL）只留市值最大的一条
func uspCompanyKey(name string) string {
	s := uspKeySuffix.ReplaceAllString(name, "")
	s = uspPunct.ReplaceAllString(s, "")
	return strings.ToLower(uspTrim(s))
}

// uspToPeers Nasdaq 列表条目 + 腾讯快照 → 同行行（美股同行数据源没有营收、利润率）
func uspToPeers(ctx context.Context, items []Listing) []Peer {
	symbols := make([]string, len(items))
	for i, item := range items {
		symbols[i] = item.Symbol
	}
	quotes, err := LoadUsQuotes(ctx, symbols)
	if err != nil || quotes == nil {
		quotes = map[string]UsQuote{}
	}
	out := make([]Peer, 0, len(items))
	for _, item := range items {
		quote, ok := quotes[item.Symbol]
		name := uspCorpTail.ReplaceAllString(item.Name, "")
		if ok && quote.Name != nil && *quote.Name != "" {
			name = *quote.Name
		}
		p := Peer{
			Secid:     item.Market + "." + item.Symbol,
			Code:      item.Symbol,
			NameEn:    CleanListingName(item.Name),
			Name:      name,
			MarketCap: item.MarketCap,
		}
		if ok {
			p.MarketCap = Coalesce(quote.MarketCap, item.MarketCap)
			p.PE = quote.PE
			p.PB = quote.PB
		}
		out = append(out, p)
	}
	return out
}

func uspFind(listings []Listing, symbol string) *Listing {
	for i := range listings {
		if listings[i].Symbol == symbol {
			return &listings[i]
		}
	}
	return nil
}

// uspLoadRivals 按代码取美股直接对手；交易所（secid 前缀）从 Nasdaq 列表里查，列表里没有的代码跳过。
// Nasdaq 列表取不到（这个接口在部分网络下连不上）时，改用东方财富搜索逐个查代码，不再整组退回行业分类。
func uspLoadRivals(ctx context.Context, symbols []string) ([]Peer, error) {
	items := []Listing{}
	listings, err := LoadListings(ctx)
	if err != nil {
		log.Printf("[insight:rivals] Nasdaq 列表取不到，改用东方财富查代码：%v", err)
		for _, symbol := range symbols {
			if hit := findListing(ctx, KindUS, symbol, ""); hit != nil {
				market, _, _ := strings.Cut(hit.Secid, ".")
				items = append(items, Listing{Symbol: hit.Code, Name: hit.NameEn, Market: market})
			}
		}
		return uspToPeers(ctx, items), nil
	}
	for _, symbol := range symbols {
		if item := uspFind(listings, symbol); item != nil {
			items = append(items, *item)
		}
	}
	return uspToPeers(ctx, items), nil
}

type uspPeerResult struct {
	Industry string
	Label    string
	Total    int
	Rank     *float64
	Peers    []Peer
}

// uspSortByCap 按市值降序（缺失记作 -1），稳定排序，同 TS 的 (b ?? -1) - (a ?? -1)。
func uspSortByCap(peers []Peer) {
	mc := func(p Peer) float64 {
		if p.MarketCap == nil {
			return -1
		}
		return *p.MarketCap
	}
	sort.SliceStable(peers, func(i, j int) bool { return mc(peers[j])-mc(peers[i]) < 0 })
}

func uspLoadPeers(ctx context.Context, code string, self Peer, limit int) (*uspPeerResult, error) {
	listings, err := LoadListings(ctx)
	if err != nil {
		return nil, err
	}
	symbol := strings.ReplaceAll(strings.ToUpper(code), "_", "/")
	me := uspFind(listings, symbol)
	if me == nil {
		return nil, nil
	}
	same := []Listing{}
	for _, item := range listings {
		if item.Industry == me.Industry {
			same = append(same, item)
		}
	}
	capOf := func(l Listing) float64 { return Deref(l.MarketCap) }
	sort.SliceStable(same, func(i, j int) bool { return capOf(same[j])-capOf(same[i]) < 0 })
	seen := map[string]bool{}
	dedup := []Listing{}
	for _, item := range same {
		key := uspCompanyKey(item.Name)
		if seen[key] {
			if item.Symbol == symbol {
				dedup = append(dedup, item)
			}
			continue
		}
		seen[key] = true
		dedup = append(dedup, item)
	}
	total := len(dedup)
	var rank *float64
	top := []Listing{}
	for i, item := range dedup {
		if item.Symbol == symbol {
			if rank == nil {
				rank = F(float64(i + 1))
			}
			continue
		}
		if len(top) < limit-1 {
			top = append(top, item)
		}
	}
	all := append(uspToPeers(ctx, top), self)
	uspSortByCap(all)
	label, ok := uspIndustryZh[me.Industry]
	if !ok {
		label = me.Industry
	}
	return &uspPeerResult{Industry: me.Industry, Label: label, Total: total, Rank: rank, Peers: all}, nil
}
