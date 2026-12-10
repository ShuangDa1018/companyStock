package market

// 美股英文模式的数据，对应 server/english.ts：东方财富给的是中文翻译，英文模式改用 Nasdaq 的原文。
//   - 公司简介、行业、板块：Nasdaq company-profile
//   - 新闻：Nasdaq 个股新闻（标题、来源、日期、原文链接）

import (
	"context"
	"fmt"
	"net/url"
	"regexp"
	"strings"
	"time"
)

const engUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"

func engGetJSON(ctx context.Context, u string) (any, error) {
	return optGetJSON(ctx, u, map[string]string{"User-Agent": engUA, "Accept": "application/json"}, 10*time.Second,
		func(status int) string { return fmt.Sprintf("Nasdaq %d", status) })
}

// engText 取 {value: "..."} 里的非空字符串。
func engText(v any) *string {
	raw, ok := Rec(v)["value"].(string)
	if !ok || engTrim(raw) == "" {
		return nil
	}
	return S(engTrim(raw))
}

// LoadUsEnglish 公司英文简介，缓存 24 小时。
func LoadUsEnglish(ctx context.Context, symbol string) (*UsEnglish, error) {
	return Cached(ctx, "en:profile:"+symbol, 24*time.Hour, func(ctx context.Context) (*UsEnglish, error) {
		json, err := engGetJSON(ctx, "https://api.nasdaq.com/api/company/"+engEncodeURIComponent(symbol)+"/company-profile")
		if err != nil {
			return nil, err
		}
		data := Rec(Path(json, "data"))
		return &UsEnglish{
			Name:        engText(data["CompanyName"]),
			Description: engText(data["CompanyDescription"]),
			Industry:    engText(data["Industry"]),
			Sector:      engText(data["Sector"]),
			URL:         engText(data["CompanyUrl"]),
		}, nil
	})
}

var engMonths = map[string]string{
	"Jan": "01", "Feb": "02", "Mar": "03", "Apr": "04", "May": "05", "Jun": "06",
	"Jul": "07", "Aug": "08", "Sep": "09", "Oct": "10", "Nov": "11", "Dec": "12",
}

var engDateRe = regexp.MustCompile(`^([A-Z][a-z]{2})\w*` + engJSSpace + `+(\d{1,2}),` + engJSSpace + `*(\d{4})`)

// engISODate “Dec 8, 2026” → “2026-12-08”
func engISODate(created string) string {
	m := engDateRe.FindStringSubmatch(engTrim(created))
	if m == nil || engMonths[m[1]] == "" {
		return ""
	}
	day := m[2]
	if len(day) < 2 {
		day = "0" + day
	}
	return m[3] + "-" + engMonths[m[1]] + "-" + day
}

// LoadEnglishNews Nasdaq 个股英文新闻，缓存 5 分钟。
func LoadEnglishNews(ctx context.Context, symbol string) ([]NewsItem, error) {
	return Cached(ctx, "en:news:"+symbol, 5*time.Minute, func(ctx context.Context) ([]NewsItem, error) {
		json, err := engGetJSON(ctx, "https://www.nasdaq.com/api/news/topic/articlebysymbol?q="+
			engEncodeURIComponent(strings.ToLower(symbol))+"|stocks&offset=0&limit=30&fallback=true")
		if err != nil {
			return nil, err
		}
		seen := map[string]bool{}
		items := []NewsItem{}
		for _, row := range Rows(Path(json, "data", "rows")) {
			title, _ := row["title"].(string)
			title = engTrim(title)
			path, _ := row["url"].(string)
			date := ""
			if created, ok := row["created"].(string); ok {
				date = engISODate(created)
			}
			if title == "" || path == "" || date == "" || seen[title] {
				continue
			}
			seen[title] = true
			id := path
			if v, ok := row["id"]; ok && v != nil {
				id = JSString(v)
			}
			link := path
			if !strings.HasPrefix(path, "http") {
				link = "https://www.nasdaq.com" + path
			}
			source, _ := row["publisher"].(string)
			items = append(items, NewsItem{ID: id, Title: title, Time: date, URL: link, Source: source})
		}
		return items, nil
	})
}

// ---- JS 字符串语义的小工具（options/news/english 共用） ----

// engJSSpace JS 正则 \s 对应的字符类（Go 的 \s 只含 ASCII）。
const engJSSpace = `[\t\n\v\f\r \x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]`

// engIsJSSpace 对应 JS String.prototype.trim 去掉的字符。
func engIsJSSpace(r rune) bool {
	switch r {
	case '\t', '\n', '\v', '\f', '\r', ' ', 0xA0, 0x1680, 0x2028, 0x2029, 0x202F, 0x205F, 0x3000, 0xFEFF:
		return true
	}
	return r >= 0x2000 && r <= 0x200A
}

func engTrim(s string) string { return strings.TrimFunc(s, engIsJSSpace) }

// engEncodeURIComponent 对应 JS encodeURIComponent（不转义 A–Z a–z 0–9 - _ . ! ~ * ' ( )）。
func engEncodeURIComponent(s string) string {
	return strings.NewReplacer("+", "%20", "%21", "!", "%27", "'", "%28", "(", "%29", ")", "%2A", "*", "%7E", "~").
		Replace(url.QueryEscape(s))
}
