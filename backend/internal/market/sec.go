package market

import (
	"context"
	"fmt"
	"html"
	"os"
	"regexp"
	"sort"
	"strings"
	"time"
)

// SEC EDGAR：取美股公司最新年报（10-K，外国公司是 20-F）里讲竞争的段落，作为 AI 整理竞品的依据。
// SEC 要求请求带可联系的 User-Agent（https://www.sec.gov/os/accessing-edgar-data），用 SEC_USER_AGENT 配置。

func secUA() string {
	if ua := os.Getenv("SEC_USER_AGENT"); ua != "" {
		return ua
	}
	return "companyStock research contact@example.com"
}

func secGet(ctx context.Context, url string) ([]byte, error) {
	return Fetch(ctx, url, map[string]string{"User-Agent": secUA(), "Accept-Encoding": "identity"})
}

// secCIKs 代码 → CIK，整张表缓存一天。
func secCIKs(ctx context.Context) (map[string]int, error) {
	return Cached(ctx, "sec:tickers", 24*time.Hour, func(ctx context.Context) (map[string]int, error) {
		body, err := secGet(ctx, "https://www.sec.gov/files/company_tickers.json")
		if err != nil {
			return nil, err
		}
		data, err := ParseLoose(body)
		if err != nil {
			return nil, err
		}
		out := map[string]int{}
		for _, v := range Rec(data) {
			row := Rec(v)
			cik, ticker := Num(row["cik_str"]), JSString(row["ticker"])
			if cik != nil && ticker != "" {
				out[strings.ToUpper(ticker)] = int(*cik)
			}
		}
		return out, nil
	})
}

// SecFiling 最新年报的基本信息和竞争段落。
type SecFiling struct {
	Form        string // 10-K / 20-F
	FiledAt     string // YYYY-MM-DD
	URL         string
	Competition string // 摘出的竞争相关段落；找不到为空
}

// LatestAnnualFiling 取美股代码的最新 10-K / 20-F。代码里的 "_"（如 BRK_B）按 SEC 习惯换成 "-"。
func LatestAnnualFiling(ctx context.Context, ticker string) (*SecFiling, error) {
	ticker = strings.ToUpper(strings.ReplaceAll(ticker, "_", "-"))
	return Cached(ctx, "sec:filing:"+ticker, 24*time.Hour, func(ctx context.Context) (*SecFiling, error) {
		ciks, err := secCIKs(ctx)
		if err != nil {
			return nil, err
		}
		cik, ok := ciks[ticker]
		if !ok {
			cik, ok = ciks[strings.ReplaceAll(ticker, "-", ".")]
		}
		if !ok {
			return nil, fmt.Errorf("SEC 没有 %s", ticker)
		}
		body, err := secGet(ctx, fmt.Sprintf("https://data.sec.gov/submissions/CIK%010d.json", cik))
		if err != nil {
			return nil, err
		}
		data, err := ParseLoose(body)
		if err != nil {
			return nil, err
		}
		recent := Rec(Path(data, "filings", "recent"))
		forms, accs, docs, dates := Arr(recent["form"]), Arr(recent["accessionNumber"]), Arr(recent["primaryDocument"]), Arr(recent["filingDate"])
		for i := range forms {
			form := JSString(forms[i])
			if form != "10-K" && form != "20-F" || i >= len(accs) || i >= len(docs) {
				continue
			}
			acc := strings.ReplaceAll(JSString(accs[i]), "-", "")
			f := &SecFiling{
				Form: form,
				URL:  fmt.Sprintf("https://www.sec.gov/Archives/edgar/data/%d/%s/%s", cik, acc, JSString(docs[i])),
			}
			if i < len(dates) {
				f.FiledAt = JSString(dates[i])
			}
			doc, err := secGet(ctx, f.URL)
			if err != nil {
				return nil, err
			}
			f.Competition = competitionText(htmlText(string(doc)))
			return f, nil
		}
		return nil, fmt.Errorf("%s 没有 10-K / 20-F", ticker)
	})
}

var (
	reScript  = regexp.MustCompile(`(?is)<(script|style)[^>]*>.*?</(script|style)>`)
	reHidden  = regexp.MustCompile(`(?is)<ix:header>.*?</ix:header>`)
	reTag     = regexp.MustCompile(`<[^>]+>`)
	reSpaces  = regexp.MustCompile(`\s+`)
	reCompete = regexp.MustCompile(`\b(Competition|competitors?|compete[sd]?|competing|competitive landscape)\b`)
)

func htmlText(doc string) string {
	doc = reScript.ReplaceAllString(doc, " ")
	doc = reHidden.ReplaceAllString(doc, " ")
	doc = reTag.ReplaceAllString(doc, " ")
	return reSpaces.ReplaceAllString(html.UnescapeString(doc), " ")
}

// competitionText 摘出年报里讲竞争的段落：以 “Competition” 等词为中心取窗口，
// 合并重叠部分，优先保留点了公司名的窗口，总长不超过约 12000 字符。
// 年报正文常有十几万字符，整份送给模型既贵又稀释重点。
func competitionText(text string) string {
	const before, after, budget = 300, 1800, 12000
	type span struct{ from, to, score int }
	var spans []span
	for _, m := range reCompete.FindAllStringIndex(text, -1) {
		from, to := max(0, m[0]-before), min(len(text), m[1]+after)
		if n := len(spans); n > 0 && from <= spans[n-1].to {
			spans[n-1].to = to
			continue
		}
		spans = append(spans, span{from: from, to: to})
	}
	if len(spans) == 0 {
		return ""
	}
	for i := range spans {
		s := text[spans[i].from:spans[i].to]
		spans[i].score = strings.Count(s, "Inc.") + strings.Count(s, "Corporation") + strings.Count(s, "Ltd") +
			strings.Count(s, "Co.") + 3*strings.Count(s, "Competition")
	}
	sort.SliceStable(spans, func(a, b int) bool { return spans[a].score > spans[b].score })
	var picked []span
	total := 0
	for _, s := range spans {
		if total >= budget {
			break
		}
		if s.to-s.from > budget-total {
			s.to = s.from + budget - total
		}
		picked = append(picked, s)
		total += s.to - s.from
	}
	sort.Slice(picked, func(a, b int) bool { return picked[a].from < picked[b].from })
	parts := make([]string, 0, len(picked))
	for _, s := range picked {
		parts = append(parts, strings.ToValidUTF8(text[s.from:s.to], ""))
	}
	return strings.Join(parts, "\n…\n")
}
