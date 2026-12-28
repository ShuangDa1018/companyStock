package market

// 公司画像：主营、核心竞争力、概念标签、同行对比。由 server/insight.ts 迁移而来。

import (
	"context"
	"encoding/json"
	"log"
	"math"
	"net/url"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

// 同行最多拉多少家：用于算名次，前端只画前面一部分
const (
	insPeerFetch = 100
	insPeerLimit = 30
)

// f12 代码 f13 市场 f14 名称 f20 总市值 f115 市盈率TTM f9 动态市盈率 f23 市净率
// f37 ROE（累计） f40 营收 f41 营收同比 f129 净利率
const insFields = "f12,f13,f14,f20,f115,f9,f23,f37,f40,f41,f129"

var (
	// 这些板块是指数成分、资金、技术形态之类，不说明公司做什么
	insGenericTag = regexp.MustCompile(`融资融券|沪股通|深股通|港股通|HS300|上证|深证|中证|创业板|科创|MSCI|富时|标准普尔|标普|机构重仓|基金|股东户数|券商金股|趋势股|热股|新高|新低|百元股|低价股|大盘|中盘|小盘|权重|风格|预盈|预增|破净|昨日|次新|AH股|板块$|_$|央视50|茅指数|宁组合|行业龙头|恒生|国企|蓝筹|红筹|高股息|中特估|ETF|专精特新|养老金|社保|QFII|信托重仓|保险重仓|转债标的|长期破净|高送转|彭博|道琼斯|纳斯达克|^中概股$|^美股|低市盈率|证金|汇金|红利|风险提示|增发|预案|指数$|回购|举牌|解禁|摘帽|^ST|股权转让|送转|业绩预|分拆|重组`)
	insRoman      = regexp.MustCompile(`Ⅰ|Ⅱ|Ⅲ`)
	insDupName    = regexp.MustCompile(`-R$|-WR$|-RW$`)
	insDupSecid   = regexp.MustCompile(`^(0\.200|1\.900)`)
	insShanghai   = func() *time.Location {
		loc, err := time.LoadLocation("Asia/Shanghai")
		if err != nil {
			return time.FixedZone("CST", 8*3600)
		}
		return loc
	}()
)

// insGetJSON push2 偶尔直接断开连接，重试一次通常就好（间隔 300ms，单次 10 秒超时，严格 JSON）。
func insGetJSON(ctx context.Context, u, referer string) (any, error) {
	var lastErr error
	for attempt := 0; attempt < 2; attempt++ {
		if attempt > 0 {
			select {
			case <-time.After(300 * time.Millisecond):
			case <-ctx.Done():
				return nil, ctx.Err()
			}
		}
		v, err := insGetJSONOnce(ctx, u, referer)
		if err == nil {
			return v, nil
		}
		lastErr = err
	}
	return nil, lastErr
}

func insGetJSONOnce(ctx context.Context, u, referer string) (any, error) {
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	body, err := Fetch(ctx, u, map[string]string{"Referer": referer, "Accept": "application/json,text/plain,*/*"})
	if err != nil {
		return nil, err
	}
	s := strings.TrimFunc(strings.TrimPrefix(string(body), "\uFEFF"), uspIsJSSpace)
	var v any
	if err := json.Unmarshal([]byte(s), &v); err != nil {
		return nil, err
	}
	return v, nil
}

// insRows 数组，或对象的各个值（Object.values 顺序：整数键升序在前，其余键按字典序近似插入顺序）。
func insRows(v any) []map[string]any {
	if m := Rec(v); m != nil {
		var ints []string
		var others []string
		for k := range m {
			if insIsIndexKey(k) {
				ints = append(ints, k)
			} else {
				others = append(others, k)
			}
		}
		sort.Slice(ints, func(i, j int) bool {
			a, _ := strconv.ParseUint(ints[i], 10, 64)
			b, _ := strconv.ParseUint(ints[j], 10, 64)
			return a < b
		})
		sort.Strings(others)
		out := []map[string]any{}
		for _, k := range append(ints, others...) {
			if r := Rec(m[k]); r != nil {
				out = append(out, r)
			}
		}
		return out
	}
	return Rows(v)
}

func insIsIndexKey(k string) bool {
	if k == "" || (len(k) > 1 && k[0] == '0') {
		return false
	}
	n, err := strconv.ParseUint(k, 10, 32)
	return err == nil && n < math.MaxUint32
}

// insNum 只接受有限数字。
func insNum(v any) *float64 {
	if f, ok := v.(float64); ok {
		return FiniteOrNil(f)
	}
	return nil
}

// insText 只接受字符串；空白折叠成一个空格；空、“-”、“--”视为 null。
func insText(v any) *string {
	s, ok := v.(string)
	if !ok {
		return nil
	}
	var b strings.Builder
	inSpace := false
	for _, r := range s {
		if uspIsJSSpace(r) {
			if !inSpace {
				b.WriteByte(' ')
			}
			inSpace = true
			continue
		}
		inSpace = false
		b.WriteRune(r)
	}
	t := strings.Trim(b.String(), " ")
	if t == "" || t == "-" || t == "--" {
		return nil
	}
	return &t
}

type insSlistResult struct {
	total *float64
	list  []map[string]any
}

func insSlist(ctx context.Context, secid string, spt, pz int, fields string) (*insSlistResult, error) {
	u := "https://push2.eastmoney.com/api/qt/slist/get?spt=" + strconv.Itoa(spt) + "&secid=" + url.QueryEscape(secid) +
		"&fields=" + fields + "&pi=0&pz=" + strconv.Itoa(pz) + "&po=1&fid=f20&fltt=2&invt=2"
	v, err := insGetJSON(ctx, u, "https://quote.eastmoney.com/")
	if err != nil {
		return nil, err
	}
	data := Rec(Rec(v)["data"])
	return &insSlistResult{total: insNum(data["total"]), list: insRows(data["diff"])}, nil
}

// insSelfPeer 自己那一行用公司页已经拿到的数据，口径与评分一致，也少一次请求。
func insSelfPeer(c *Company) Peer {
	a := c.Kind == KindA
	p := Peer{
		Secid:     c.Secid,
		Code:      c.Code,
		Name:      c.Name,
		NameEn:    Deref(c.EnglishName),
		Self:      true,
		MarketCap: c.MarketCap,
		PE:        c.PE,
		PB:        c.PB,
	}
	if a {
		p.Revenue, p.RevenueGrowth, p.NetMargin, p.ROE = c.Revenue, c.RevenueGrowth, c.NetMargin, c.ROE
	}
	return p
}

// insReportMonths 报告期累计月数：A 股同一季报季里同行口径一致，用当前季度推算
func insReportMonths(now time.Time) float64 {
	// 一季报 4 月底、中报 8 月底、三季报 10 月底、年报次年 4 月底前披露
	m := int(now.In(insShanghai).Month())
	switch {
	case m >= 11:
		return 9
	case m >= 9:
		return 6
	case m >= 5:
		return 3
	}
	return 9 // 1–4 月：年报未出齐，多数仍是三季报
}

func insIsHan(r rune) bool { return r >= 0x4e00 && r <= 0x9fa5 }

// insJoinHan 只去掉汉字之间的填充空格（“五 粮 液”），保留英文名里的空格
func insJoinHan(s string) string {
	runes := []rune(s)
	var b strings.Builder
	for i := 0; i < len(runes); i++ {
		if uspIsJSSpace(runes[i]) && i > 0 && insIsHan(runes[i-1]) {
			j := i
			for j < len(runes) && uspIsJSSpace(runes[j]) {
				j++
			}
			if j < len(runes) && insIsHan(runes[j]) {
				i = j - 1
				continue
			}
		}
		b.WriteRune(runes[i])
	}
	return b.String()
}

func insToPeer(row map[string]any, kind MarketKind, self bool, months float64) *Peer {
	code := insText(row["f12"])
	market := insNum(row["f13"])
	var name string
	if t := insText(row["f14"]); t != nil {
		name = insJoinHan(*t)
	}
	if code == nil || market == nil || name == "" {
		return nil
	}
	id := ParseSecid(FormatJSNumber(*market) + "." + *code)
	if id == nil {
		return nil
	}
	a := kind == KindA
	// HK/US 的这些字段数据源填 0 表示没有
	real := func(v any) *float64 {
		n := insNum(v)
		if n == nil || (!a && *n == 0) {
			return nil
		}
		return n
	}
	pct := func(v any) *float64 {
		n := real(v)
		if n == nil {
			return nil
		}
		return F(*n / 100)
	}
	p := &Peer{
		Secid:     id.Secid,
		Code:      id.Code,
		Name:      name,
		Self:      self,
		MarketCap: real(row["f20"]),
		PE:        Coalesce(real(row["f115"]), real(row["f9"])),
		PB:        real(row["f23"]),
	}
	if a {
		p.Revenue = real(row["f40"])
		p.RevenueGrowth = pct(row["f41"])
		if nm := real(row["f129"]); nm != nil && *nm != 0 {
			p.NetMargin = F(*nm / 100)
		}
		if roe := pct(row["f37"]); roe != nil {
			p.ROE = F(*roe * 12 / months)
		}
	}
	return p
}

// 单只 A 股、港股的行情行，字段名换成 slist 的，好直接交给 toPeer。
// （批量的 ulist 接口对服务端请求直接断开，只能逐只取）
var insStockFields = [][2]string{
	{"f57", "f12"},   // 代码
	{"f107", "f13"},  // 市场
	{"f58", "f14"},   // 名称
	{"f116", "f20"},  // 总市值
	{"f164", "f115"}, // 市盈率 TTM
	{"f162", "f9"},   // 动态市盈率
	{"f167", "f23"},  // 市净率
	{"f173", "f37"},  // ROE（累计）
	{"f183", "f40"},  // 营收
	{"f184", "f41"},  // 营收同比
	{"f187", "f129"}, // 净利率
}

func insStockRow(ctx context.Context, secid string) (map[string]any, error) {
	keys := make([]string, len(insStockFields))
	for i, f := range insStockFields {
		keys[i] = f[0]
	}
	u := "https://push2.eastmoney.com/api/qt/stock/get?secid=" + url.QueryEscape(secid) +
		"&fields=" + strings.Join(keys, ",") + "&fltt=2&invt=2"
	v, err := insGetJSON(ctx, u, "https://quote.eastmoney.com/")
	if err != nil {
		return nil, err
	}
	data := Rec(Rec(v)["data"])
	if data == nil {
		return nil, nil
	}
	row := map[string]any{}
	for _, f := range insStockFields {
		row[f[1]] = data[f[0]]
	}
	return row, nil
}

// insLoadCnRivals A 股、港股对手的行情：东方财富字段全（含营收、利润率），但 push2 常对连续请求断开；
// 取不到的用腾讯快照补上市值、市盈率、市净率。
func insLoadCnRivals(ctx context.Context, secids []string, kind MarketKind, months float64) []Peer {
	rows := make([]map[string]any, len(secids))
	var quotes map[string]PeerQuote
	var wg sync.WaitGroup
	for i, secid := range secids {
		wg.Add(1)
		go func() {
			defer wg.Done()
			rows[i], _ = insStockRow(ctx, secid)
		}()
	}
	wg.Add(1)
	go func() {
		defer wg.Done()
		q, err := LoadPeerQuotes(ctx, secids)
		if err == nil {
			quotes = q
		}
	}()
	wg.Wait()
	out := []Peer{}
	for i, secid := range secids {
		if rows[i] != nil {
			if p := insToPeer(rows[i], kind, false, months); p != nil {
				out = append(out, *p)
				continue
			}
		}
		quote, ok := quotes[secid]
		id := ParseSecid(secid)
		if !ok || id == nil {
			continue
		}
		name := id.Code
		if quote.Name != nil {
			name = *quote.Name
		}
		out = append(out, Peer{Secid: secid, Code: id.Code, Name: name, MarketCap: quote.MarketCap, PE: quote.PE, PB: quote.PB})
	}
	return out
}

type insRivalResult struct {
	peers []Peer
	rank  int
	set   RivalSet
}

// insLoadRivals 直接对手（人工整理或 AI 生成，见 rivals.go）。没有、或一家都取不到时返回 nil，退回行业分类。
// 和自己一起按市值排序，rank 是自己在这组里的名次。
func insLoadRivals(ctx context.Context, id *Identity, company *Company, me Peer, months float64) (*insRivalResult, error) {
	us := id.Kind == KindUS
	set := RivalsFor(ctx, id, company)
	list := set.Items
	if len(list) == 0 {
		return nil, nil
	}
	ids := make([]string, len(list))
	for i, item := range list {
		ids[i] = item.ID
	}
	var found []Peer
	if us {
		var err error
		if found, err = uspLoadRivals(ctx, ids); err != nil {
			return nil, err
		}
	} else {
		found = insLoadCnRivals(ctx, ids, id.Kind, months)
	}
	byKey := map[string]Peer{}
	for _, p := range found {
		if us {
			byKey[p.Code] = p
		} else {
			byKey[p.Secid] = p
		}
	}
	peers := []Peer{}
	for _, item := range list {
		if p, ok := byKey[item.ID]; ok {
			p.Rivalry = &Rivalry{Zh: item.Zh, En: item.En}
			peers = append(peers, p)
		}
	}
	if len(peers) == 0 {
		return nil, nil
	}
	peers = append(peers, me)
	uspSortByCap(peers)
	rank := 0
	for i, p := range peers {
		if p.Self {
			rank = i + 1
			break
		}
	}
	return &insRivalResult{peers: peers, rank: rank, set: set}, nil
}

// insIsDuplicateLine 港股人民币柜台、权证，A 股的 B 股，都是同一家公司的另一条交易线
func insIsDuplicateLine(p Peer) bool {
	return insDupName.MatchString(p.Name) || insDupSecid.MatchString(p.Secid)
}

type insCore struct {
	headline     *string
	summary      *string
	industryNote *InsightPoint
	strengths    []InsightPoint
}

func insLoadCore(ctx context.Context, prefix string) (*insCore, error) {
	v, err := insGetJSON(ctx, "https://emweb.securities.eastmoney.com/PC_HSF10/CoreConception/PageAjax?code="+prefix,
		"https://emweb.securities.eastmoney.com/")
	if err != nil {
		return nil, err
	}
	points := insRows(Rec(v)["hxtc"])
	of := func(kind string) []map[string]any {
		out := []map[string]any{}
		for _, row := range points {
			if t := insText(row["KEY_CLASSIF"]); t != nil && *t == kind {
				out = append(out, row)
			}
		}
		return out
	}
	first := func(rows []map[string]any) map[string]any {
		if len(rows) > 0 {
			return rows[0]
		}
		return nil
	}
	main := first(of("主营业务"))
	industry := first(of("行业背景"))
	if industry == nil {
		industry = first(of("行业地位"))
	}
	strengths := []InsightPoint{}
	for _, row := range append(of("核心竞争力"), of("竞争优势")...) {
		title, text := Deref(insText(row["KEYWORD"])), Deref(insText(row["MAINPOINT_CONTENT"]))
		if title != "" && text != "" && len(strengths) < 6 {
			strengths = append(strengths, InsightPoint{Title: title, Text: text})
		}
	}
	core := &insCore{strengths: strengths}
	if main != nil {
		core.headline = insText(main["KEYWORD"])
		core.summary = insText(main["MAINPOINT_CONTENT"])
	}
	if industry != nil {
		if t := insText(industry["MAINPOINT_CONTENT"]); t != nil {
			title := "行业背景"
			if k := insText(industry["KEYWORD"]); k != nil {
				title = *k
			}
			core.industryNote = &InsightPoint{Title: title, Text: *t}
		}
	}
	return core, nil
}

// insSettle 出错只记日志，返回 nil。
func insSettle[T any](label string, v *T, err error) *T {
	if err != nil {
		log.Printf("[insight:%s] %s", label, err.Error())
		return nil
	}
	return v
}

// LoadInsight 公司画像，缓存 10 分钟。
func LoadInsight(ctx context.Context, secid string) (*Insight, error) {
	id := ParseSecid(secid)
	if id == nil {
		return nil, badRequest("代码格式不正确")
	}
	return Cached(ctx, "insight:"+id.Secid, 10*time.Minute, func(ctx context.Context) (*Insight, error) {
		return insBuild(ctx, id)
	})
}

func insBuild(ctx context.Context, id *Identity) (*Insight, error) {
	var (
		core                   *insCore
		board, concepts, peers *insSlistResult
		self                   *Company
		wg                     sync.WaitGroup
	)
	run := func(f func()) {
		wg.Add(1)
		go func() { defer wg.Done(); f() }()
	}
	if id.Kind == KindA {
		run(func() { v, err := insLoadCore(ctx, id.F10); core = insSettle("core", v, err) })
	}
	run(func() { v, err := insSlist(ctx, id.Secid, 1, 3, "f12,f13,f14"); board = insSettle("board", v, err) })
	run(func() { v, err := insSlist(ctx, id.Secid, 3, 60, "f12,f14"); concepts = insSettle("concepts", v, err) })
	run(func() {
		v, err := insSlist(ctx, id.Secid, 2, insPeerFetch, insFields)
		peers = insSettle("peers", v, err)
	})
	run(func() { v, err := LoadCompany(ctx, id.Secid); self = insSettle("self", v, err) })
	wg.Wait()

	var boardInfo *Board
	if board != nil {
		for _, row := range board.list {
			code := insText(row["f12"])
			m := insNum(row["f13"])
			if (code == nil || *code != id.Code) && m != nil && *m >= 90 {
				// 美股只有“信息技术”这类大类板块，不是严格意义上的同行
				boardInfo = &Board{Code: Deref(insText(row["f12"])), Name: Deref(insText(row["f14"])), Broad: id.Kind == KindUS}
				break
			}
		}
	}

	months := insReportMonths(time.Now())
	var me *Peer
	if self != nil {
		p := insSelfPeer(self)
		me = &p
	}
	others := []Peer{}
	if peers != nil {
		for _, row := range peers.list {
			p := insToPeer(row, id.Kind, false, months)
			if p != nil && p.Secid != id.Secid && !insIsDuplicateLine(*p) {
				others = append(others, *p)
			}
		}
	}
	all := append([]Peer{}, others...)
	if me != nil {
		all = append(all, *me)
	}
	uspSortByCap(all)

	var rank *float64
	if me != nil && me.MarketCap != nil {
		fetchedAll := peers == nil || peers.total == nil || float64(len(others)+1) >= *peers.total
		smallest := math.Inf(1)
		for _, p := range others {
			c := math.Inf(1)
			if p.MarketCap != nil {
				c = *p.MarketCap
			}
			smallest = math.Min(smallest, c)
		}
		// 自己比拉到的最小一家还小、且板块没拉全时，名次算不准
		if fetchedAll || *me.MarketCap >= smallest {
			for i, p := range all {
				if p.Self {
					rank = F(float64(i + 1))
					break
				}
			}
		}
	}
	list := all
	if len(list) > insPeerLimit {
		list = list[:insPeerLimit]
	}
	hasSelf := false
	for _, p := range list {
		if p.Self {
			hasSelf = true
		}
	}
	if me != nil && !hasSelf {
		list = append(append([]Peer{}, list[:min(len(list), insPeerLimit-1)]...), *me)
	}

	base := func() *Insight {
		boardName := ""
		if boardInfo != nil {
			boardName = boardInfo.Name
		}
		a := id.Kind == KindA
		tags := []string{}
		if concepts != nil {
			for _, row := range concepts.list {
				name := strings.TrimFunc(Deref(insText(row["f14"])), uspIsJSSpace)
				if name != "" && name != boardName && !insGenericTag.MatchString(name) && !insRoman.MatchString(name) && len(tags) < 10 {
					tags = append(tags, name)
				}
			}
		}
		out := &Insight{Strengths: []InsightPoint{}, Tags: tags, Fields: PeerFields{Growth: a, Margin: a, ROE: a, Revenue: a}}
		if core != nil {
			out.Headline, out.Summary, out.IndustryNote, out.Strengths = core.headline, core.summary, core.industryNote, core.strengths
		}
		return out
	}

	// 有直接对手（人工整理或 AI 生成）就用它，行业分类里的公司未必在抢同一块生意
	if me != nil {
		v, err := insLoadRivals(ctx, id, self, *me, months)
		if rivals := insSettle("rivals", v, err); rivals != nil {
			out := base()
			out.Board = &Board{Code: "rivals", Name: "直接竞争对手", Broad: false, Source: rivals.set.Source, Generated: rivals.set.Generated}
			out.Peers = rivals.peers
			out.Fields = insEnrichPeers(ctx, out.Peers)
			out.PeerTotal = F(float64(len(rivals.peers)))
			out.Rank = F(float64(rivals.rank))
			return out, nil
		}
	}

	// 美股：东方财富只有大类板块，改用 Nasdaq 细分行业；失败时退回大类板块
	if id.Kind == KindUS && me != nil {
		v, err := uspLoadPeers(ctx, id.Code, *me, insPeerLimit)
		if us := insSettle("us-peers", v, err); us != nil {
			out := base()
			out.Board = &Board{Code: "nasdaq:" + us.Industry, Name: us.Label, Broad: false, Source: "Nasdaq 行业分类"}
			out.Peers = us.Peers
			out.PeerTotal = F(float64(us.Total))
			out.Rank = us.Rank
			return out, nil
		}
	}

	out := base()
	if boardInfo != nil {
		b := *boardInfo
		b.Source = "东方财富行业板块"
		out.Board = &b
	}
	out.Peers = list
	if peers != nil && peers.total != nil {
		out.PeerTotal = F(*peers.total + 1)
	}
	out.Rank = rank
	return out, nil
}
