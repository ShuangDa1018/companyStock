package market

// A 股：同花顺 F10“经营分析”页里公司披露的两块结构化信息
//   - 主营介绍：主营业务、产品类型、产品名称
//   - 运营业务数据：产量、销量、产能、市占率等（公司在定期报告里披露的经营指标）
// 只取页面上的原值，不做推算。对应 server/products.ts。

import (
	"context"
	"fmt"
	"regexp"
	"strings"
	"time"
)

var (
	prodReTag        = regexp.MustCompile(`<[^>]+>`)
	prodReDashes     = regexp.MustCompile(`^-+$`)
	prodReNameSep    = regexp.MustCompile(dataWS + `+、` + dataWS + `*`)
	prodReEmptyParen = regexp.MustCompile(`[(（]` + dataWS + `*[)）]`)
	prodReDoubleOpen = regexp.MustCompile(`[(（]{2}`)
	prodReDoubleEnd  = regexp.MustCompile(`[)）]{2}`)
	prodReUnit       = regexp.MustCompile(`[(（]([^()（）]+)[)）]` + dataWS + `*$`)
	prodReQuotes     = regexp.MustCompile(`[“”"]`)
	prodReColon      = regexp.MustCompile(`[:：]`)
	prodReZeroTail   = regexp.MustCompile(`\.00([万亿]?)$`)
	prodReYuanTail   = regexp.MustCompile(` 元$`)
	prodReTab        = regexp.MustCompile(`class="operateTab"[^>]*>([^<]+)<`)
	prodReTable      = regexp.MustCompile(`(?s)<table[^>]*>(.*?)</table>`)
	prodReThead      = regexp.MustCompile(`(?s)<thead>(.*?)</thead>`)
	prodReTh         = regexp.MustCompile(`<th[^>]*>([^<]*)</th>`)
	prodReTr         = regexp.MustCompile(`(?s)<tr>(.*?)</tr>`)
	prodReTd         = regexp.MustCompile(`(?s)<td[^>]*>(.*?)</td>`)
	prodReIntro      = regexp.MustCompile(`(?s)<span[^>]*>([^<]+)</span>` + dataWS + `*<p>(.*?)</p>`)
	prodReIntroKey   = regexp.MustCompile(`[：:]|` + dataWS)
)

func prodText(html string) string {
	s := prodReTag.ReplaceAllString(html, " ")
	s = strings.ReplaceAll(s, "&nbsp;", " ")
	s = strings.ReplaceAll(s, "&amp;", "&")
	s = dataReWS.ReplaceAllString(s, " ")
	return dataTrim(s)
}

// prodNames 产品名称之间用前后带空白的“、”隔开；名称内部的“、”不拆。
func prodNames(value string) []string {
	out := []string{}
	if value == "" || prodReDashes.MatchString(dataTrim(value)) {
		return out
	}
	seen := map[string]bool{}
	for _, item := range prodReNameSep.Split(value, -1) {
		item = dataTrim(item)
		if item != "" && !seen[item] {
			seen[item] = true
			out = append(out, item)
		}
	}
	return out
}

// prodPeriodOf 报告期截止日 + 口径 → “2026 前三季度”“2026-06 末”这类说法。
func prodPeriodOf(date, tab string) string {
	year := dataSlice(date, 0, 4)
	md := dataSlice(date, 5, 10)
	month := dataNumText(dataSlice(date, 5, 7))
	if strings.Contains(tab, "期末") {
		return year + "-" + dataSlice(date, 5, 7) + " 末"
	}
	if strings.Contains(tab, "当月") {
		return year + " 年 " + month + " 月"
	}
	if strings.Contains(tab, "当季") {
		quarter := map[string]string{"03-31": "Q1", "06-30": "Q2", "09-30": "Q3", "12-31": "Q4"}
		if q, ok := quarter[md]; ok {
			return year + " " + q
		}
		return year + " " + md
	}
	span := map[string]string{"03-31": "一季度", "06-30": "上半年", "09-30": "前三季度", "12-31": "全年"}
	if s, ok := span[md]; ok {
		return year + " " + s
	}
	return year + " 1–" + month + " 月"
}

// 同一天同一指标有几种口径时，优先看累计（全年 / 年初至今），其次期末、当季、当月
var prodTabRankKeys = []string{"累计", "期末", "当季", "当月"}

func prodTabRank(tab string) int {
	for i, key := range prodTabRankKeys {
		if strings.Contains(tab, key) {
			return i
		}
	}
	return len(prodTabRankKeys)
}

// prodSplitName “产能:实际产能:电池系统(GWh)” → 名称“实际产能 · 电池系统”，单位 GWh。
func prodSplitName(raw string) (string, string) {
	// 源数据里有“((只、套))”“()”这类括号
	raw = prodReEmptyParen.ReplaceAllString(raw, "")
	raw = prodReDoubleOpen.ReplaceAllString(raw, "(")
	raw = prodReDoubleEnd.ReplaceAllString(raw, ")")
	unit := ""
	if m := prodReUnit.FindStringSubmatch(raw); m != nil {
		unit = m[1]
	}
	unit = strings.Replace(unit, "、", "/", 1)
	body := prodReQuotes.ReplaceAllString(prodReUnit.ReplaceAllString(raw, ""), "")
	parts := []string{}
	for _, p := range prodReColon.Split(body, -1) {
		if p != "" {
			parts = append(parts, p)
		}
	}
	// 第一段是大类（产能、产量……），第二段若以它开头就是重复说法
	if len(parts) >= 2 && strings.Contains(parts[1], parts[0]) {
		parts = parts[1:]
	}
	return strings.Join(parts, " · "), unit
}

func prodFormatValue(value, unit string) string {
	trimmed := prodReZeroTail.ReplaceAllString(value, "${1}")
	if unit == "%" {
		return trimmed + "%"
	}
	if unit != "" {
		return prodReYuanTail.ReplaceAllString(trimmed+" "+unit, "元")
	}
	return trimmed
}

type prodBest struct {
	ProductMetric
	date, tab string
}

func prodParseMetrics(html string) []ProductMetric {
	out := []ProductMetric{}
	start := strings.Index(html, `id="invest"`)
	if start < 0 {
		return out
	}
	section := html[start:]
	if end := dataIndexFrom(html, "<!--", dataAdvanceUTF16(html, start, 50)); end > 0 {
		section = html[start:end]
	}
	tabs := []string{}
	for _, m := range prodReTab.FindAllStringSubmatch(section, -1) {
		tabs = append(tabs, dataTrim(m[1]))
	}
	best := map[string]*prodBest{}
	order := []string{}
	for index, tm := range prodReTable.FindAllStringSubmatch(section, -1) {
		table := tm[1]
		tab := "累计值"
		if index < len(tabs) {
			tab = tabs[index]
		}
		head := ""
		if m := prodReThead.FindStringSubmatch(table); m != nil {
			head = m[1]
		}
		dates := []string{}
		for i, m := range prodReTh.FindAllStringSubmatch(head, -1) {
			if i > 0 {
				dates = append(dates, dataTrim(m[1]))
			}
		}
		for _, row := range prodReTr.FindAllStringSubmatch(table, -1) {
			cells := []string{}
			for _, m := range prodReTd.FindAllStringSubmatch(row[1], -1) {
				cells = append(cells, prodText(m[1]))
			}
			if len(cells) < 2 {
				continue
			}
			at := -1
			for i, cell := range cells[1:] {
				if cell != "" && cell != "-" && cell != "--" {
					at = i
					break
				}
			}
			if at < 0 || at >= len(dates) || dates[at] == "" {
				continue
			}
			name, unit := prodSplitName(cells[0])
			date := dates[at]
			prev := best[name]
			if prev != nil && (prev.date > date || (prev.date == date && prodTabRank(prev.tab) <= prodTabRank(tab))) {
				continue
			}
			if prev == nil {
				order = append(order, name)
			}
			best[name] = &prodBest{
				ProductMetric: ProductMetric{Name: name, Value: prodFormatValue(cells[at+1], unit), Period: prodPeriodOf(date, tab)},
				date:          date, tab: tab,
			}
		}
	}
	all := make([]*prodBest, 0, len(order))
	newest := ""
	for _, name := range order {
		item := best[name]
		all = append(all, item)
		if item.date > newest {
			newest = item.date
		}
	}
	// 好几年前停更的指标不列
	cutoff := "NaN"
	if y := parseJSNumber(dataSlice(newest, 0, 4)); y != nil {
		cutoff = FormatJSNumber(*y - 1)
	}
	cutoff += dataSlice(newest, 4, 1<<30)
	for _, item := range all {
		if item.date < cutoff {
			continue
		}
		// “产量”和唯一的子项“产量 · 新能源汽车”数字相同时，上一级是重复行
		dup := false
		for _, other := range all {
			if strings.HasPrefix(other.Name, item.Name+" · ") && other.Value == item.Value && other.Period == item.Period {
				dup = true
				break
			}
		}
		if !dup {
			out = append(out, item.ProductMetric)
		}
	}
	return out
}

func prodLoadProducts(ctx context.Context, code string) (*ProductInfo, error) {
	return Cached(ctx, "products:"+code, 6*time.Hour, func(ctx context.Context) (*ProductInfo, error) {
		url := "https://basic.10jqka.com.cn/" + code + "/operate.html"
		body, status, err := dataFetch(ctx, url, map[string]string{"Referer": "https://basic.10jqka.com.cn/"}, 10*time.Second)
		if err != nil {
			return nil, err
		}
		if status < 200 || status >= 300 {
			return nil, fmt.Errorf("同花顺返回 %d", status)
		}
		html := DecodeGBK(body)
		intro := map[string]string{}
		box := prodIntroBox(html)
		for _, m := range prodReIntro.FindAllStringSubmatch(box, -1) {
			intro[prodReIntroKey.ReplaceAllString(m[1], "")] = prodText(m[2])
		}
		info := &ProductInfo{
			Names:   prodNames(intro["产品名称"]),
			Metrics: prodParseMetrics(html),
			URL:     url,
		}
		if v := intro["主营业务"]; v != "" && v != "-" {
			info.Business = S(v)
		}
		if v := intro["产品类型"]; v != "" && v != "-" {
			info.Types = S(v)
		}
		if info.Business != nil || len(info.Names) > 0 || info.Types != nil || len(info.Metrics) > 0 {
			return info, nil
		}
		return nil, nil
	})
}

// prodIntroBox 对应 html.slice(i, html.indexOf('</ul>', i))，i = indexOf('main_intro_list')，含 JS 负下标语义。
func prodIntroBox(html string) string {
	i := strings.Index(html, "main_intro_list")
	j := dataIndexFrom(html, "</ul>", i)
	norm := func(k int) int {
		if k < 0 {
			// 负数从末尾数：-1 即去掉最后一个字符
			r := []rune(html)
			if len(r) == 0 {
				return 0
			}
			return len(html) - len(string(r[len(r)-1]))
		}
		return k
	}
	a, b := norm(i), norm(j)
	if a >= b {
		return ""
	}
	return html[a:b]
}
