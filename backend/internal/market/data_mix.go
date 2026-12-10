package market

import (
	"context"
	"math"
	"regexp"
	"sort"
	"strings"
	"sync"
)

// 营收构成（分部）以及用财报总营收核对分部数据。对应 data.ts 后段。

type dataSegRow struct {
	Date, Period string
	Annual       bool
	Kind         string // product | region
	Name         string
	Revenue      *float64
	Ratio        *float64
	Margin       *float64
	Currency     *string
}

var dataSegmentTotals = map[string]bool{"合计": true, "总计": true, "合并": true, "抵消": true, "合并抵消": true}

const (
	dataSegmentLimit = 7
	// 当期构成最多列多少项，再多的合并成“其他”
	dataDetailLimit = 20
)

var (
	dataSubPrefix   = regexp.MustCompile(`^其中[:：]` + dataWS + `*`)
	dataSubSepStart = regexp.MustCompile(`^[-—－:：、]`)
)

func dataDatacenterRows(ctx context.Context, report, filter string, pageSize string) ([]map[string]any, error) {
	return dataDatacenter(ctx, [][2]string{
		{"reportName", report},
		{"columns", "ALL"},
		{"filter", filter},
		{"pageNumber", "1"},
		{"pageSize", pageSize},
		{"sortTypes", "-1"},
		{"sortColumns", "REPORT_DATE"},
		{"source", "HSF10"},
		{"client", "PC"},
	})
}

func dataQuarterPeriod(date string) string {
	suffix := map[string]string{"03-31": "一季报", "06-30": "中报", "09-30": "三季报", "12-31": "年报"}
	md := dataSlice(date, 5, 10)
	if s, ok := suffix[md]; ok {
		md = s
	}
	return dataSlice(date, 0, 4) + md
}

func dataSegmentMargin(row map[string]any, revenue *float64) *float64 {
	if ratio := dataRowNum(row, "GROSS_RPOFIT_RATIO"); ratio != nil {
		return ratio
	}
	gross := dataRowNum(row, "GROSS_RPOFIT")
	if gross != nil && revenue != nil && *revenue > 0 {
		return F(*gross / *revenue)
	}
	return nil
}

func dataLoadSegmentRows(ctx context.Context, id *Identity) ([]dataSegRow, error) {
	out := []dataSegRow{}
	if id.Kind == KindA {
		rows, err := dataDatacenterRows(ctx, "RPT_F10_FN_MAINOP", `(SECUCODE="`+id.Secucode+`")`, "200")
		if err != nil {
			return nil, err
		}
		for _, row := range rows {
			typ := Deref(AsText(row["MAINOP_TYPE"]))
			date := dataReportDate(row)
			name := Str(row["ITEM_NAME"])
			if (typ != "2" && typ != "3") || date == nil || *date == "" || name == nil {
				continue
			}
			revenue := dataRowNum(row, "MAIN_BUSINESS_INCOME")
			kind := "region"
			if typ == "2" {
				kind = "product"
			}
			out = append(out, dataSegRow{
				Date: *date, Period: dataQuarterPeriod(*date), Annual: strings.HasSuffix(*date, "12-31"),
				Kind: kind, Name: *name, Revenue: revenue, Ratio: dataRowNum(row, "MBI_RATIO"),
				Margin: dataSegmentMargin(row, revenue), Currency: S("CNY"),
			})
		}
		return out, nil
	}
	prefix := "RPT_USF10_INFO_"
	fallback := "USD"
	if id.Kind == KindHK {
		prefix, fallback = "RPT_HKF10_INFO_", "HKD"
	}
	filter := `(SECUCODE="` + id.Secucode + `")`
	var products, regions []map[string]any
	var perr, rerr error
	var wg sync.WaitGroup
	wg.Add(2)
	go func() {
		defer wg.Done()
		products, perr = dataDatacenterRows(ctx, prefix+"PRODUCTSTRUCTURE", filter, "80")
	}()
	go func() {
		defer wg.Done()
		regions, rerr = dataDatacenterRows(ctx, prefix+"REGIONSTRUCTURE", filter, "80")
	}()
	wg.Wait()
	if perr != nil {
		return nil, perr
	}
	if rerr != nil {
		return nil, rerr
	}
	add := func(rows []map[string]any, kind string) {
		for _, row := range rows {
			date := dataReportDate(row)
			var name *string
			if kind == "product" {
				name = Coalesce(Str(row["PRODUCT_NAME_SIMPLE"]), Str(row["PRODUCT_NAME"]))
			} else {
				name = Coalesce(Str(row["REGION_NAME_SIMPLE"]), Str(row["REGION_NAME"]))
			}
			if date == nil || *date == "" || name == nil || Deref(AsText(row["IS_TOTAL"])) == "1" {
				continue
			}
			period := dataQuarterPeriod(*date)
			if rn := Str(row["REPORT_NAME"]); rn != nil {
				period = dataStripWS(*rn)
			}
			revenue := dataRowNum(row, "MAIN_BUSINESS_INCOME")
			out = append(out, dataSegRow{
				Date: *date, Period: period, Annual: strings.Contains(period, "年报"),
				Kind: kind, Name: *name, Revenue: revenue, Ratio: dataRowNum(row, "MBI_RATIO"),
				Margin: dataSegmentMargin(row, revenue), Currency: S(dataNormCurrency(row["CURRENCY"], fallback)),
			})
		}
	}
	add(products, "product")
	add(regions, "region")
	return out, nil
}

func dataSortByRatioDesc(items []Segment) {
	sort.SliceStable(items, func(i, j int) bool { return items[i].Ratio > items[j].Ratio })
}

func dataToGroup(rows []dataSegRow, limit int, withSubs bool) *SegmentGroup {
	usable := []dataSegRow{}
	for _, row := range rows {
		if dataSegmentTotals[row.Name] {
			continue
		}
		if (row.Revenue != nil && *row.Revenue > 0) || (row.Revenue == nil && Deref(row.Ratio) > 0) {
			usable = append(usable, row)
		}
	}
	// “其中：XX-YY”是上一级的明细，不能和上一级一起加总
	top := []dataSegRow{}
	for _, row := range usable {
		if !dataSubPrefix.MatchString(row.Name) {
			top = append(top, row)
		}
	}
	if len(top) == 0 {
		return nil
	}
	allRevenue := true
	for _, row := range top {
		allRevenue = allRevenue && row.Revenue != nil
	}
	total := 0.0
	if allRevenue {
		for _, row := range top {
			total += Deref(row.Revenue)
		}
	}
	toItem := func(row dataSegRow, name string) Segment {
		ratio := Deref(row.Ratio)
		if allRevenue && total > 0 {
			ratio = Deref(row.Revenue) / total
		}
		return Segment{Name: name, Revenue: row.Revenue, Ratio: ratio, Margin: row.Margin}
	}
	items := make([]Segment, 0, len(top))
	for _, row := range top {
		items = append(items, toItem(row, row.Name))
	}
	dataSortByRatioDesc(items)
	if len(items) > limit {
		kept := append([]Segment{}, items[:limit-1]...)
		rest := items[limit-1:]
		other := Segment{Name: "其他"}
		restRevenue := true
		sum := 0.0
		for _, item := range rest {
			restRevenue = restRevenue && item.Revenue != nil
			sum += Deref(item.Revenue)
		}
		if restRevenue {
			other.Revenue = F(sum)
		}
		for _, item := range rest {
			other.Ratio += item.Ratio
		}
		items = append(kept, other)
	}
	if withSubs {
		// 明细挂到所属的上一级下面，名字去掉“其中：上一级-”前缀
		nested := []Segment{}
		for _, parent := range items {
			nested = append(nested, parent)
			children := []Segment{}
			for _, row := range usable {
				if !dataSubPrefix.MatchString(row.Name) {
					continue
				}
				name := dataSubPrefix.ReplaceAllString(row.Name, "")
				if !strings.HasPrefix(name, parent.Name) || len(name) <= len(parent.Name) {
					continue
				}
				child := toItem(row, dataSubSepStart.ReplaceAllString(name[len(parent.Name):], ""))
				child.Sub = true
				children = append(children, child)
			}
			dataSortByRatioDesc(children)
			nested = append(nested, children...)
		}
		items = nested
	}
	return &SegmentGroup{Period: rows[0].Period, Date: rows[0].Date, Items: items}
}

func dataSegDates(rows []dataSegRow, keep func(dataSegRow) bool) []string {
	dates := []string{}
	seen := map[string]bool{}
	for _, row := range rows {
		if keep != nil && !keep(row) {
			continue
		}
		if !seen[row.Date] {
			seen[row.Date] = true
			dates = append(dates, row.Date)
		}
	}
	sort.Sort(sort.Reverse(sort.StringSlice(dates)))
	return dates
}

func dataSegOn(rows []dataSegRow, date string) []dataSegRow {
	out := []dataSegRow{}
	for _, row := range rows {
		if row.Date == date {
			out = append(out, row)
		}
	}
	return out
}

func dataLatestGroup(rows []dataSegRow, limit int, withSubs bool) *SegmentGroup {
	for _, date := range dataSegDates(rows, nil) {
		if g := dataToGroup(dataSegOn(rows, date), limit, withSubs); g != nil && len(g.Items) >= 1 {
			return g
		}
	}
	return nil
}

func dataLoadMix(ctx context.Context, id *Identity) (*BusinessMix, error) {
	rows, err := dataLoadSegmentRows(ctx, id)
	if err != nil {
		return nil, err
	}
	products, regions := []dataSegRow{}, []dataSegRow{}
	for _, row := range rows {
		if row.Kind == "product" {
			products = append(products, row)
		} else if row.Kind == "region" {
			regions = append(regions, row)
		}
	}
	// 产品和地区尽量取同一期；地区没有同期（常见：只在年报披露）就用它自己最新的一期
	regionDates := map[string]bool{}
	for _, d := range dataSegDates(regions, nil) {
		regionDates[d] = true
	}
	product := dataLatestGroup(products, dataDetailLimit, true)
	var region *SegmentGroup
	if product != nil && regionDates[product.Date] {
		region = dataToGroup(dataSegOn(regions, product.Date), dataDetailLimit, false)
	}
	if region == nil {
		region = dataLatestGroup(regions, dataDetailLimit, false)
	}
	if product == nil && region == nil {
		return nil, nil
	}

	var marginPeriod *string
	productDate := ""
	if product != nil {
		for _, row := range products {
			if row.Period == product.Period {
				productDate = row.Date
				break
			}
		}
	}
	if product != nil && productDate != "" {
		allNil := true
		for _, item := range product.Items {
			allNil = allNil && item.Margin == nil
		}
		if allNil {
			oldest := dataParseDate(productDate) - 400*86_400_000
			dates := dataSegDates(products, func(row dataSegRow) bool {
				return row.Margin != nil && dataParseDate(row.Date) >= oldest
			})
			source := []dataSegRow{}
			if len(dates) > 0 {
				source = dataSegOn(products, dates[0])
			}
			if len(source) > 0 {
				byName := map[string]*float64{}
				for _, row := range source {
					byName[row.Name] = row.Margin
				}
				items := make([]Segment, len(product.Items))
				any := false
				for i, item := range product.Items {
					item.Margin = byName[item.Name]
					items[i] = item
					any = any || item.Margin != nil
				}
				product.Items = items
				if any {
					marginPeriod = S(source[0].Period)
				}
			}
		}
	}

	annualDates := dataSegDates(products, func(row dataSegRow) bool { return row.Annual })
	if len(annualDates) > 5 {
		annualDates = annualDates[:5]
	}
	history := []SegmentGroup{}
	for _, date := range annualDates {
		g := dataToGroup(dataSegOn(products, date), dataSegmentLimit, false)
		if g == nil {
			continue
		}
		// 历年结构图里不到 0.5% 的项目只是噪音
		items := []Segment{}
		for _, item := range g.Items {
			if item.Ratio >= 0.005 {
				items = append(items, item)
			}
		}
		g.Items = items
		history = append(history, *g)
	}
	for i, j := 0, len(history)-1; i < j; i, j = i+1, j-1 {
		history[i], history[j] = history[j], history[i]
	}
	if len(history) < 2 {
		history = []SegmentGroup{}
	}

	var currency *string
	for _, row := range rows {
		if row.Currency != nil && *row.Currency != "" {
			currency = row.Currency
			break
		}
	}
	return &BusinessMix{Currency: currency, Product: product, Region: region, History: history, MarginPeriod: marginPeriod}, nil
}

// dataRevenueAt 某个报告期截止日的公司总营收（美股取该日覆盖最长的累计口径）。
func dataRevenueAt(kind MarketKind, rows []map[string]any, date string) *float64 {
	day := dataParseDate(date)
	near := []map[string]any{}
	for _, row := range rows {
		d := dataParseDate(Deref(dataReportDate(row)))
		// 美股分部和指标表的财季截止日偶尔差几天
		if !math.IsNaN(d) && math.Abs(d-day) <= 10*86_400_000 {
			near = append(near, row)
		}
	}
	var row map[string]any
	if kind == KindUS {
		row = dataLatestUsRow(near)
	} else if len(near) > 0 {
		row = near[0]
	}
	if row == nil {
		return nil
	}
	if kind == KindA {
		return dataRowNum(row, "TOTALOPERATEREVE")
	}
	return dataRowNum(row, "OPERATE_INCOME")
}

// 粗略汇率（每 1 美元），只用来核对分部合计和总营收是否对得上，不用于展示
var dataPerUSD = map[string]float64{"USD": 1, "CNY": 7.1, "HKD": 7.8}

func dataFxFactor(from, to *string) float64 {
	if from == nil || to == nil || *from == "" || *to == "" || *from == *to {
		return 1
	}
	a, b := dataPerUSD[*from], dataPerUSD[*to]
	if a != 0 && b != 0 {
		return b / a
	}
	return 1
}

func dataSegmentTotal(group *SegmentGroup) *float64 {
	sum := 0.0
	for _, item := range group.Items {
		if item.Sub {
			continue
		}
		if item.Revenue == nil {
			return nil
		}
		sum += *item.Revenue
	}
	return &sum
}

// dataCheckMix 用财报总营收核对营收构成。
func dataCheckMix(kind MarketKind, mix *BusinessMix, rows []map[string]any, reportCurrency *string) *BusinessMix {
	// 分部币种和报表币种不同时先换算
	fx := dataFxFactor(mix.Currency, reportCurrency)
	totalOf := func(g *SegmentGroup) *float64 {
		t := dataSegmentTotal(g)
		if t == nil {
			return nil
		}
		return F(*t * fx)
	}
	history := []SegmentGroup{}
	for i := range mix.History {
		g := &mix.History[i]
		total := totalOf(g)
		revenue := dataRevenueAt(kind, rows, g.Date)
		if total == nil {
			continue
		}
		if revenue == nil || *revenue <= 0 {
			history = append(history, *g)
			continue
		}
		if ratio := *total / *revenue; ratio >= 0.85 && ratio <= 1.2 {
			history = append(history, *g)
		}
	}
	var note *string
	var internal *Internal
	group := mix.Product
	product := group
	if group != nil {
		total := totalOf(group)
		revenue := dataRevenueAt(kind, rows, group.Date)
		if total != nil && revenue != nil && *revenue > 0 {
			ratio := *total / *revenue
			if ratio > 1.1 {
				// 分部合计含集团内部交易：占比改按合并营收算，并单列抵消额
				consolidated := *revenue / fx
				internal = &Internal{Gross: *total / fx, Revenue: consolidated}
				items := make([]Segment, len(group.Items))
				for i, item := range group.Items {
					item.Ratio = Deref(item.Revenue) / consolidated
					items[i] = item
				}
				product = &SegmentGroup{Period: group.Period, Date: group.Date, Items: items}
				note = S("各分部营收加起来比合并营收多 " + FormatJSNumber(dataJSRound((ratio-1)*100)) +
					"%，多出的是分部之间的内部交易（例如给自家业务代工、内部采购），合并报表时会抵消掉。下面列出各分部披露的营收（含内部交易），并单列抵消额。")
			} else if ratio < 0.8 {
				note = S("列出的分部只覆盖公司同期总营收的 " + FormatJSNumber(dataJSRound(ratio*100)) + "%，其余是未单独披露的业务。")
			}
		}
	}
	out := *mix
	out.Product = product
	if len(history) < 2 {
		history = []SegmentGroup{}
	}
	out.History = history
	out.Note = note
	out.Internal = internal
	return &out
}

// dataHkReportCurrency 港股主要指标表的 CURRENCY 字段不可信，以分部表币种为准；
// 美元公司再用两表的比值判断折成了什么。
func dataHkReportCurrency(mix *BusinessMix, rows []map[string]any) *string {
	if mix == nil || mix.Currency == nil || *mix.Currency == "" {
		return nil
	}
	if *mix.Currency != "USD" {
		return mix.Currency
	}
	group := mix.Product
	if group == nil {
		group = mix.Region
	}
	if group == nil {
		return nil
	}
	total := dataSegmentTotal(group)
	revenue := dataRevenueAt(KindHK, rows, group.Date)
	if total == nil || *total == 0 || revenue == nil || *revenue == 0 {
		return nil
	}
	ratio := *revenue / *total
	type cand struct {
		code string
		rate float64
	}
	candidates := []cand{{"USD", 1}, {"CNY", 7.1}, {"HKD", 7.8}}
	best := candidates[0]
	for _, b := range candidates[1:] {
		if !(math.Abs(math.Log(ratio/best.rate)) <= math.Abs(math.Log(ratio/b.rate))) {
			best = b
		}
	}
	if math.Abs(math.Log(ratio/best.rate)) < 0.1 {
		return S(best.code)
	}
	return nil
}
