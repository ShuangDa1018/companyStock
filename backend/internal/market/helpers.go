package market

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"golang.org/x/text/encoding/simplifiedchinese"
	"golang.org/x/text/transform"
)

// UA 与原 TS 版一致：部分数据源会拒绝非浏览器 UA。
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"

// 行情客户端直连（与原 Node fetch 一致，不走 HTTP_PROXY）；AI 接口另用 SDK 默认客户端。
var httpClient = &http.Client{
	Timeout:   12 * time.Second,
	Transport: &http.Transport{Proxy: nil, MaxIdleConnsPerHost: 8, IdleConnTimeout: 90 * time.Second},
}

// Opt 表示 TS 里 `x?: T | null` 这种“可省略、也可为 null”的字段：
// 字段类型写 *Opt[T] 并加 omitempty —— nil 时省略，&Opt{} 时输出 null。
type Opt[T any] struct{ V *T }

func (o Opt[T]) MarshalJSON() ([]byte, error) {
	if o.V == nil {
		return []byte("null"), nil
	}
	return json.Marshal(*o.V)
}

func (o *Opt[T]) UnmarshalJSON(data []byte) error {
	if string(data) == "null" {
		o.V = nil
		return nil
	}
	var v T
	if err := json.Unmarshal(data, &v); err != nil {
		return err
	}
	o.V = &v
	return nil
}

// BadRequest 参数不合法时返回，HTTP 层转成 400 而不是 502。
type BadRequest struct{ Msg string }

func (e *BadRequest) Error() string { return e.Msg }

func badRequest(msg string) error { return &BadRequest{Msg: msg} }

// IsBadRequest 判断错误是否是参数错误。
func IsBadRequest(err error) bool {
	var br *BadRequest
	return errors.As(err, &br)
}

// Fetch 发起 GET，返回原始字节。headers 里没给 User-Agent 时自动补上。
func Fetch(ctx context.Context, url string, headers map[string]string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", UA)
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	res, err := httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	body, err := io.ReadAll(res.Body)
	if err != nil {
		return nil, err
	}
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, fmt.Errorf("数据源返回 %d", res.StatusCode)
	}
	return body, nil
}

// GetJSON 对应 TS 的 getJson：带 Referer，去 BOM，兼容 JSONP（取第一个 { 到最后一个 }）。
func GetJSON(ctx context.Context, url, referer string) (any, error) {
	h := map[string]string{"Accept": "application/json,text/plain,*/*"}
	if referer != "" {
		h["Referer"] = referer
	}
	body, err := Fetch(ctx, url, h)
	if err != nil {
		return nil, err
	}
	return ParseLoose(body)
}

// ParseLoose 解析 JSON 或 JSONP 包裹的 JSON。数字统一解成 float64。
func ParseLoose(body []byte) (any, error) {
	text := bytes.TrimSpace(bytes.TrimPrefix(body, []byte("\uFEFF")))
	if len(text) > 0 && (text[0] == '{' || text[0] == '[') {
		return decode(text)
	}
	start := bytes.IndexByte(text, '{')
	end := bytes.LastIndexByte(text, '}')
	if start >= 0 && end > start {
		return decode(text[start : end+1])
	}
	return nil, errors.New("数据源返回了无法解析的内容")
}

func decode(b []byte) (any, error) {
	var v any
	if err := json.Unmarshal(b, &v); err != nil {
		return nil, err
	}
	return v, nil
}

// DecodeGBK 腾讯、同花顺等老接口返回 GBK。
func DecodeGBK(b []byte) string {
	out, _, err := transform.Bytes(simplifiedchinese.GBK.NewDecoder(), b)
	if err != nil {
		return string(b)
	}
	return string(out)
}

// ---- 动态 JSON 取值，对应 TS 的 asRecord / rows / num / str ----

// Rec 把任意值当对象；不是对象返回 nil。
func Rec(v any) map[string]any {
	m, _ := v.(map[string]any)
	return m
}

// Arr 把任意值当数组；不是数组返回 nil。
func Arr(v any) []any {
	a, _ := v.([]any)
	return a
}

// Rows 取数组里的对象元素。
func Rows(v any) []map[string]any {
	out := []map[string]any{}
	for _, item := range Arr(v) {
		if m := Rec(item); m != nil {
			out = append(out, m)
		}
	}
	return out
}

// Path 按 key 逐层取对象字段。
func Path(v any, keys ...string) any {
	for _, k := range keys {
		m := Rec(v)
		if m == nil {
			return nil
		}
		v = m[k]
	}
	return v
}

// Num 对应 TS num()：有限数字或可解析的数字字符串（去逗号，“--”视为空）。
func Num(v any) *float64 {
	switch x := v.(type) {
	case float64:
		if math.IsNaN(x) || math.IsInf(x, 0) {
			return nil
		}
		return &x
	case string:
		s := strings.TrimSpace(strings.ReplaceAll(x, ",", ""))
		if s == "" || s == "--" {
			return nil
		}
		return parseJSNumber(s)
	}
	return nil
}

// parseJSNumber 尽量贴近 JS 的 Number(str)：允许前后空白、十六进制、Infinity 视为无效。
func parseJSNumber(s string) *float64 {
	s = strings.TrimSpace(s)
	if s == "" {
		return F(0)
	}
	if strings.HasPrefix(s, "0x") || strings.HasPrefix(s, "0X") {
		n, err := strconv.ParseInt(s[2:], 16, 64)
		if err != nil {
			return nil
		}
		f := float64(n)
		return &f
	}
	// JS 允许 ".5"、"5."、"+5"，ParseFloat 也都接受；但 ParseFloat 接受 "inf"/"nan"，需排除
	lower := strings.ToLower(s)
	if strings.Contains(lower, "inf") || strings.Contains(lower, "nan") || strings.ContainsAny(s, "_") {
		return nil
	}
	f, err := strconv.ParseFloat(s, 64)
	if err != nil || math.IsNaN(f) || math.IsInf(f, 0) {
		return nil
	}
	return &f
}

var (
	reTrailingSpace = regexp.MustCompile(`[ \t]+\n`)
	reMultiSpace    = regexp.MustCompile(`[ \t]{2,}`)
)

// Str 对应 TS str()：只接受字符串；规整空白；空、“--”、“-”视为 null。
func Str(v any) *string {
	s, ok := v.(string)
	if !ok {
		return nil
	}
	s = strings.ReplaceAll(s, " ", " ")
	s = reTrailingSpace.ReplaceAllString(s, "\n")
	s = reMultiSpace.ReplaceAllString(s, " ")
	s = strings.TrimSpace(s)
	if s == "" || s == "--" || s == "-" {
		return nil
	}
	return &s
}

// AsText 对应 TS asText()：数字取整转字符串，否则同 Str。
func AsText(v any) *string {
	if f, ok := v.(float64); ok && !math.IsNaN(f) && !math.IsInf(f, 0) {
		s := strconv.FormatFloat(math.Trunc(f), 'f', -1, 64)
		return &s
	}
	return Str(v)
}

// JSString 近似 JS 的 String(value)，用于拼 key、比较等。
func JSString(v any) string {
	switch x := v.(type) {
	case nil:
		return ""
	case string:
		return x
	case float64:
		return FormatJSNumber(x)
	case bool:
		if x {
			return "true"
		}
		return "false"
	}
	b, _ := json.Marshal(v)
	return string(b)
}

// FormatJSNumber 与 JS 的数字转字符串一致（最短表示）。
func FormatJSNumber(f float64) string {
	if f == math.Trunc(f) && math.Abs(f) < 1e21 {
		return strconv.FormatFloat(f, 'f', -1, 64)
	}
	return strconv.FormatFloat(f, 'g', -1, 64)
}

// ---- 指针小工具 ----

func F(v float64) *float64 { return &v }
func S(v string) *string   { return &v }

// FiniteOrNil NaN/Inf 转 nil，避免 JSON 序列化失败。
func FiniteOrNil(v float64) *float64 {
	if math.IsNaN(v) || math.IsInf(v, 0) {
		return nil
	}
	return &v
}

// Deref 取值，nil 返回零值。
func Deref[T any](p *T) T {
	if p == nil {
		var z T
		return z
	}
	return *p
}

// Coalesce 返回第一个非 nil 指针（对应 TS 的 a ?? b ?? null）。
func Coalesce[T any](values ...*T) *T {
	for _, v := range values {
		if v != nil {
			return v
		}
	}
	return nil
}
