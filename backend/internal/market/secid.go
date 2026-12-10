package market

import (
	"regexp"
	"strings"
)

// Identity 对应 data.ts 的 Identity。
type Identity struct {
	Secid    string
	Kind     MarketKind
	Code     string
	Symbol   string
	Exchange string
	F10      string
	Secucode string
	Board    string // SH | SZ | BJ | HK | US
}

var (
	reSecid = regexp.MustCompile(`^(\d+)\.([A-Za-z0-9._-]{1,16})$`)
	reBJ    = regexp.MustCompile(`^(8|4|92)`)
)

// ParseSecid 东方财富 secid（市场号.代码）→ 各数据源需要的代码形式。
func ParseSecid(secid string) *Identity {
	m := reSecid.FindStringSubmatch(strings.TrimSpace(secid))
	if m == nil {
		return nil
	}
	market, raw := m[1], m[2]
	switch market {
	case "1":
		return &Identity{Secid: "1." + raw, Kind: KindA, Code: raw, Symbol: "sh" + raw, Exchange: "上交所",
			F10: "SH" + raw, Secucode: raw + ".SH", Board: "SH"}
	case "0":
		bj := reBJ.MatchString(raw)
		id := &Identity{Secid: "0." + raw, Kind: KindA, Code: raw, Symbol: "sz" + raw, Exchange: "深交所",
			F10: "SZ" + raw, Secucode: raw + ".SZ", Board: "SZ"}
		if bj {
			id.Symbol, id.Exchange, id.F10, id.Secucode, id.Board = "bj"+raw, "北交所", "BJ"+raw, raw+".BJ", "BJ"
		}
		return id
	case "116":
		code := raw
		for len(code) < 5 {
			code = "0" + code
		}
		return &Identity{Secid: "116." + code, Kind: KindHK, Code: code, Symbol: "hk" + code, Exchange: "港交所",
			F10: code, Secucode: code + ".HK", Board: "HK"}
	}
	var suffix, exchange string
	switch market {
	case "105":
		suffix, exchange = "O", "纳斯达克"
	case "106":
		suffix, exchange = "N", "纽交所"
	case "107":
		suffix, exchange = "A", "美交所"
	default:
		return nil
	}
	up := strings.ToUpper(raw)
	return &Identity{Secid: market + "." + up, Kind: KindUS, Code: up, Symbol: "us" + up, Exchange: exchange,
		F10: up + "." + suffix, Secucode: up + "." + suffix, Board: "US"}
}
