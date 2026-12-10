package market

import (
	"context"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode/utf16"
	"unicode/utf8"
)

// data.ts / products.ts 共用的小工具（JS 语义的字符串、编码、日期处理）。

// dataWS 等价于 JS 正则里的 \s（Go RE2 的 \s 只含 ASCII 空白）。
const dataWS = `[\t\n\v\f\r \x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]`

var dataReWS = regexp.MustCompile(dataWS + `+`)

func dataIsJSSpace(r rune) bool {
	switch r {
	case '\t', '\n', '\v', '\f', '\r', ' ', 0xA0, 0x1680, 0x2028, 0x2029, 0x202F, 0x205F, 0x3000, 0xFEFF:
		return true
	}
	return r >= 0x2000 && r <= 0x200A
}

// dataTrim 对应 JS 的 String.prototype.trim。
func dataTrim(s string) string { return strings.TrimFunc(s, dataIsJSSpace) }

// dataStripWS 对应 s.replace(/\s+/g, ”)。
func dataStripWS(s string) string { return dataReWS.ReplaceAllString(s, "") }

// dataSlice 对应 JS 的 s.slice(start, end)（非负下标，按字符计，越界截断）。
func dataSlice(s string, start, end int) string {
	u := utf16.Encode([]rune(s))
	if end > len(u) {
		end = len(u)
	}
	if start > end {
		return ""
	}
	return string(utf16.Decode(u[start:end]))
}

// dataSlicePtr 对应 str(x)?.slice(0, n)。
func dataSlicePtr(p *string, n int) *string {
	if p == nil {
		return nil
	}
	return S(dataSlice(*p, 0, n))
}

// dataAdvanceUTF16 从字节位置 pos 往后走 n 个 UTF-16 码元，返回新的字节位置。
func dataAdvanceUTF16(s string, pos, n int) int {
	for n > 0 && pos < len(s) {
		r, size := utf8.DecodeRuneInString(s[pos:])
		pos += size
		if r >= 0x10000 {
			n -= 2
		} else {
			n--
		}
	}
	if n > 0 {
		pos += n // 超出末尾：保持“越界”语义
	}
	return pos
}

// dataIndexFrom 对应 JS 的 s.indexOf(sub, from)（字节下标）。
func dataIndexFrom(s, sub string, from int) int {
	if from < 0 {
		from = 0
	}
	if from > len(s) {
		if sub == "" {
			return len(s)
		}
		return -1
	}
	i := strings.Index(s[from:], sub)
	if i < 0 {
		return -1
	}
	return from + i
}

// dataNumText 对应模板字符串里的 `${Number(s)}`。
func dataNumText(s string) string {
	n := parseJSNumber(s)
	if n == nil {
		return "NaN"
	}
	return FormatJSNumber(*n)
}

// dataEncodeURIComponent 对应 JS 的 encodeURIComponent。
func dataEncodeURIComponent(s string) string {
	var b strings.Builder
	for i := 0; i < len(s); i++ {
		c := s[i]
		if c >= 'A' && c <= 'Z' || c >= 'a' && c <= 'z' || c >= '0' && c <= '9' || strings.IndexByte("-_.!~*'()", c) >= 0 {
			b.WriteByte(c)
		} else {
			fmt.Fprintf(&b, "%%%02X", c)
		}
	}
	return b.String()
}

// dataFormEncode 对应 new URLSearchParams({...}).toString()：保持参数顺序。
func dataFormEncode(pairs [][2]string) string {
	enc := func(s string) string {
		var b strings.Builder
		for i := 0; i < len(s); i++ {
			c := s[i]
			switch {
			case c >= 'A' && c <= 'Z' || c >= 'a' && c <= 'z' || c >= '0' && c <= '9' || strings.IndexByte("*-._", c) >= 0:
				b.WriteByte(c)
			case c == ' ':
				b.WriteByte('+')
			default:
				fmt.Fprintf(&b, "%%%02X", c)
			}
		}
		return b.String()
	}
	parts := make([]string, 0, len(pairs))
	for _, p := range pairs {
		parts = append(parts, enc(p[0])+"="+enc(p[1]))
	}
	return strings.Join(parts, "&")
}

// dataFetch 取原始字节并带回状态码，用于需要自定义错误文案的数据源。
func dataFetch(ctx context.Context, url string, headers map[string]string, timeout time.Duration) ([]byte, int, error) {
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("User-Agent", UA)
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	res, err := httpClient.Do(req)
	if err != nil {
		return nil, 0, err
	}
	defer res.Body.Close()
	body, err := io.ReadAll(res.Body)
	if err != nil {
		return nil, res.StatusCode, err
	}
	return body, res.StatusCode, nil
}

// dataParseDate 对应 Date.parse("YYYY-MM-DD")（按 UTC 解析，返回毫秒）。
func dataParseDate(s string) float64 {
	t, err := time.Parse("2006-01-02", s)
	if err != nil {
		return math.NaN()
	}
	return float64(t.UnixMilli())
}

// dataJSRound 对应 Math.round。
func dataJSRound(x float64) float64 { return math.Floor(x + 0.5) }

func dataLog(label string, err error) {
	log.Printf("[%s] %v", label, err)
}

func dataNormCurrency(value any, fallback string) string {
	s := strings.ToUpper(JSString(value))
	switch {
	case strings.Contains(s, "USD") || strings.Contains(s, "美元"):
		return "USD"
	case strings.Contains(s, "HKD") || strings.Contains(s, "港"):
		return "HKD"
	case strings.Contains(s, "CNY") || strings.Contains(s, "RMB") || strings.Contains(s, "人民"):
		return "CNY"
	}
	return fallback
}

func dataRowNum(row map[string]any, key string) *float64 { return Num(row[key]) }

func dataPct(row map[string]any, key string) *float64 {
	n := dataRowNum(row, key)
	if n == nil {
		return nil
	}
	return F(*n / 100)
}

func dataFallbackCurrency(kind MarketKind) string {
	switch kind {
	case KindA:
		return "CNY"
	case KindHK:
		return "HKD"
	}
	return "USD"
}

// dataPickStr / dataPickNum 对应 pick()：跳过 null 和空串。
func dataPickStr(values ...*string) *string {
	for _, v := range values {
		if v != nil && *v != "" {
			return v
		}
	}
	return nil
}

// dataDatacenter 东方财富 datacenter 接口，按给定参数顺序拼查询串，返回 result.data 里的对象行。
func dataDatacenter(ctx context.Context, params [][2]string) ([]map[string]any, error) {
	json, err := GetJSON(ctx, "https://datacenter.eastmoney.com/securities/api/data/v1/get?"+dataFormEncode(params),
		"https://data.eastmoney.com/")
	if err != nil {
		return nil, err
	}
	return Rows(Path(json, "result", "data")), nil
}
