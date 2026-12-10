package market

import (
	"context"
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
)

// 公司概况、财务指标、一致预期、分红。对应 data.ts 中段。

type dataProfile struct {
	Name, FullName, EnglishName, Industry, Region, Website *string
	Employees                                              *float64
	Chairman, Founded, Profile, Business                   *string
}

func dataLoadProfile(ctx context.Context, id *Identity) (*dataProfile, error) {
	if id.Kind == KindA {
		json, err := GetJSON(ctx, "https://emweb.securities.eastmoney.com/PC_HSF10/CompanySurvey/CompanySurveyAjax?code="+id.F10,
			"https://emweb.securities.eastmoney.com/")
		if err != nil {
			return nil, err
		}
		jb := Rec(Path(json, "jbzl"))
		fx := Rec(Path(json, "fxxg"))
		if jb == nil {
			return nil, nil
		}
		return &dataProfile{
			Name:        Str(jb["agjc"]),
			FullName:    Str(jb["gsmc"]),
			EnglishName: Str(jb["ywmc"]),
			Industry:    Coalesce(Str(jb["sshy"]), Str(jb["sszjhhy"])),
			Region:      Coalesce(Str(jb["qy"]), Str(jb["zcdz"])),
			Website:     Str(jb["gswz"]),
			Employees:   Num(jb["gyrs"]),
			Chairman:    Str(jb["dsz"]),
			Founded:     Str(fx["clrq"]),
			Profile:     Str(jb["gsjj"]),
			Business:    Str(jb["jyfw"]),
		}, nil
	}
	if id.Kind == KindHK {
		json, err := GetJSON(ctx, "https://emweb.securities.eastmoney.com/PC_HKF10/CompanyProfile/PageAjax?code="+id.F10,
			"https://emweb.securities.eastmoney.com/")
		if err != nil {
			return nil, err
		}
		gs := Rec(Path(json, "gszl"))
		zq := Rec(Path(json, "zqzl"))
		if gs == nil {
			return nil, nil
		}
		return &dataProfile{
			Name:        Str(zq["zqjc"]),
			FullName:    Str(gs["gsmc"]),
			EnglishName: Str(gs["ywmc"]),
			Industry:    Str(gs["sshy"]),
			Region:      Coalesce(Str(gs["bgdz"]), Str(gs["zcd"])),
			Website:     Str(gs["gswz"]),
			Employees:   Num(gs["ygrs"]),
			Chairman:    Str(gs["dsz"]),
			Founded:     dataSlicePtr(Str(gs["gsclrq"]), 10),
			Profile:     Str(gs["gsjs"]),
		}, nil
	}
	json, err := GetJSON(ctx, "https://emweb.eastmoney.com/PC_USF10/CompanyInfo/PageAjax?fullCode="+id.F10,
		"https://emweb.eastmoney.com/")
	if err != nil {
		return nil, err
	}
	list := Path(json, "data", "gszl")
	var gs map[string]any
	if a, ok := list.([]any); ok {
		if len(a) > 0 {
			gs = Rec(a[0])
		}
	} else {
		gs = Rec(list)
	}
	if gs == nil {
		return nil, nil
	}
	return &dataProfile{
		Name:        Str(gs["SECURITYSHORTNAME"]),
		FullName:    Coalesce(Str(gs["COMPNAMECN"]), Str(gs["COMPNAME"])),
		EnglishName: Str(gs["COMPNAME"]),
		Industry:    Str(gs["INDUSTRY"]),
		Region:      Str(gs["ADDRESS"]),
		Website:     Str(gs["WEBSITE"]),
		Employees:   Num(gs["EMPLOYNUM"]),
		Chairman:    Str(gs["CHAIRMAN"]),
		Founded:     dataSlicePtr(Str(gs["FOUNDDATE"]), 10),
		Profile:     Str(gs["COMPPROFILE"]),
		Business:    Str(gs["MAINBUSIN"]),
	}, nil
}

type dataFinancials struct {
	ReportName                                                             *string
	PeriodMonths                                                           *float64 // 最新报告覆盖的月数（一季报 3、中报 6、三季报 9、年报 12）
	ReportCurrency                                                         *string
	Revenue, Profit, RevenueGrowth, ProfitGrowth, GrossMargin, NetMargin   *float64
	ROE, ROA, DebtAsset, CurrentRatio, QuickRatio, OperatingCashflow, Cash *float64
	EPS, BPS, PE, PB, DividendYield, Employees                             *float64
	Annual                                                                 []YearPoint
}

func dataReportLabel(row map[string]any) *string {
	raw := Coalesce(Str(row["REPORT_DATE_NAME"]), Str(row["REPORT_DATA_TYPE"]), Str(row["REPORT_TYPE"]))
	if raw == nil {
		return nil
	}
	return S(dataStripWS(*raw))
}

func dataIsAnnual(row map[string]any, kind MarketKind) bool {
	report := Deref(Str(row["REPORT_TYPE"]))
	dateType := Deref(Str(row["DATE_TYPE"]))
	if kind == KindUS {
		return dateType == "年报" || strings.Contains(report, "/FY")
	}
	return strings.Contains(report, "年报") && !strings.Contains(report, "季")
}

func dataYearLabel(row map[string]any) string {
	return dataSlice(Deref(Coalesce(Str(row["REPORT_DATE"]), Str(row["STD_REPORT_DATE"]))), 0, 4)
}

func dataFetchIndicatorRows(ctx context.Context, report, secucode string) ([]map[string]any, error) {
	return dataDatacenter(ctx, [][2]string{
		{"reportName", report},
		{"columns", "ALL"},
		{"filter", `(SECUCODE="` + secucode + `")`},
		{"pageNumber", "1"},
		{"pageSize", "30"},
		{"sortTypes", "-1"},
		{"sortColumns", "REPORT_DATE"},
		{"source", "HSF10"},
		{"client", "PC"},
	})
}

// dataAsGeneralUsRow 美股银行、保险用单独的指标表，补上通用表的字段名。
func dataAsGeneralUsRow(row map[string]any) map[string]any {
	income := Num(row["TOTAL_INCOME"])
	profit := Num(row["PARENT_HOLDER_NETPROFIT"])
	out := make(map[string]any, len(row)+5)
	for k, v := range row {
		out[k] = v
	}
	or := func(a, b string) any {
		if v := row[a]; v != nil {
			return v
		}
		return row[b]
	}
	out["OPERATE_INCOME"] = or("OPERATE_INCOME", "TOTAL_INCOME")
	out["OPERATE_INCOME_YOY"] = or("OPERATE_INCOME_YOY", "TOTAL_INCOME_YOY")
	out["ROE_AVG"] = or("ROE_AVG", "ROE")
	out["BASIC_EPS"] = or("BASIC_EPS", "BASIC_EPS_CS")
	if row["NET_PROFIT_RATIO"] != nil {
		out["NET_PROFIT_RATIO"] = row["NET_PROFIT_RATIO"]
	} else if income != nil && *income != 0 && profit != nil {
		out["NET_PROFIT_RATIO"] = *profit / *income * 100
	} else {
		out["NET_PROFIT_RATIO"] = nil
	}
	return out
}

func dataLoadFinancialRows(ctx context.Context, id *Identity) ([]map[string]any, error) {
	switch id.Kind {
	case KindA:
		return dataFetchIndicatorRows(ctx, "RPT_F10_FINANCE_MAINFINADATA", id.Secucode)
	case KindHK:
		return dataFetchIndicatorRows(ctx, "RPT_HKF10_FN_MAININDICATOR", id.Secucode)
	}
	general, err := dataFetchIndicatorRows(ctx, "RPT_USF10_FN_GMAININDICATOR", id.Secucode)
	if err != nil {
		return nil, err
	}
	if len(general) > 0 {
		return general, nil
	}
	for _, report := range []string{"RPT_USF10_FN_BMAININDICATOR", "RPT_USF10_FN_IMAININDICATOR"} {
		rows, err := dataFetchIndicatorRows(ctx, report, id.Secucode)
		if err != nil {
			return nil, err
		}
		if len(rows) > 0 {
			out := make([]map[string]any, len(rows))
			for i, r := range rows {
				out[i] = dataAsGeneralUsRow(r)
			}
			return out, nil
		}
	}
	return []map[string]any{}, nil
}

var (
	dataReUsQuarter = regexp.MustCompile(`/Q(\d)$`)
	dataReUsQ1      = regexp.MustCompile(`/Q1$`)
	dataReFY        = regexp.MustCompile(`^(\d{4})`)
)

// dataPeriodMonthsOf 报告覆盖几个月：用来把累计口径的收益率年化。
func dataPeriodMonthsOf(kind MarketKind, row map[string]any) *float64 {
	report := Deref(Str(row["REPORT_TYPE"]))
	if kind == KindUS {
		if strings.HasSuffix(report, "/FY") {
			return F(12)
		}
		m := dataReUsQuarter.FindStringSubmatch(report)
		if m == nil {
			return nil
		}
		n, _ := strconv.Atoi(m[1])
		// 美股：Q6/Q9 为累计，Q1–Q4 为单季
		if n == 6 || n == 9 {
			return F(float64(n))
		}
		return F(3)
	}
	label := report + Deref(Str(row["REPORT_DATE_NAME"]))
	switch {
	case strings.Contains(label, "一季"):
		return F(3)
	case strings.Contains(label, "中报") || strings.Contains(label, "半年"):
		return F(6)
	case strings.Contains(label, "三季"):
		return F(9)
	case strings.Contains(label, "年报"):
		return F(12)
	}
	if kind == KindA {
		if month := parseJSNumber(dataSlice(Deref(Str(row["REPORT_DATE"])), 5, 7)); month != nil {
			switch *month {
			case 3, 6, 9, 12:
				return F(*month)
			}
		}
	}
	return nil
}

func dataReportDate(row map[string]any) *string { return dataSlicePtr(Str(row["REPORT_DATE"]), 10) }

// dataLatestUsRow 美股：取最新报告日里覆盖最长的那一行（年报 > 累计季报 > 一季度单季）。
func dataLatestUsRow(rows []map[string]any) map[string]any {
	dates := []string{}
	seen := map[string]bool{}
	for _, row := range rows {
		if d := dataReportDate(row); d != nil && *d != "" && !seen[*d] {
			seen[*d] = true
			dates = append(dates, *d)
		}
	}
	sort.Sort(sort.Reverse(sort.StringSlice(dates)))
	type ranked struct {
		row    map[string]any
		months float64
	}
	for _, date := range dates {
		list := []ranked{}
		for _, row := range rows {
			if d := dataReportDate(row); d == nil || *d != date {
				continue
			}
			single := Deref(Str(row["DATE_TYPE"])) == "单季报"
			// 单季报只有在它本身就是财年第一季时才等于累计口径
			if single && !dataReUsQ1.MatchString(Deref(Str(row["REPORT_TYPE"]))) {
				continue
			}
			list = append(list, ranked{row, Deref(dataPeriodMonthsOf(KindUS, row))})
		}
		sort.SliceStable(list, func(i, j int) bool { return list[i].months > list[j].months })
		if len(list) > 0 {
			return list[0].row
		}
	}
	for _, row := range rows {
		if dataIsAnnual(row, KindUS) {
			return row
		}
	}
	return nil
}

func dataAnnualize(value, months *float64) *float64 {
	if value == nil || months == nil || *months >= 12 || *months <= 0 {
		return value
	}
	return F(*value * 12 / *months)
}

func dataMapFinancials(kind MarketKind, rows []map[string]any) *dataFinancials {
	var latest map[string]any
	if kind == KindUS {
		latest = dataLatestUsRow(rows)
	}
	if latest == nil && len(rows) > 0 {
		latest = rows[0]
	}
	if latest == nil {
		return nil
	}
	periodMonths := dataPeriodMonthsOf(kind, latest)
	annual := []YearPoint{}
	for _, row := range rows {
		if !dataIsAnnual(row, kind) {
			continue
		}
		p := YearPoint{Year: dataYearLabel(row)}
		switch kind {
		case KindA:
			p.Revenue, p.Profit = dataRowNum(row, "TOTALOPERATEREVE"), dataRowNum(row, "PARENTNETPROFIT")
		case KindHK:
			p.Revenue, p.Profit = dataRowNum(row, "OPERATE_INCOME"), dataRowNum(row, "HOLDER_PROFIT")
		default:
			p.Revenue, p.Profit = dataRowNum(row, "OPERATE_INCOME"), dataRowNum(row, "PARENT_HOLDER_NETPROFIT")
		}
		if p.Year != "" {
			annual = append(annual, p)
		}
	}
	for i, j := 0, len(annual)-1; i < j; i, j = i+1, j-1 {
		annual[i], annual[j] = annual[j], annual[i]
	}
	if len(annual) > 5 {
		annual = annual[len(annual)-5:]
	}

	if kind == KindA {
		return &dataFinancials{
			ReportName:        dataReportLabel(latest),
			PeriodMonths:      periodMonths,
			ReportCurrency:    S(dataNormCurrency(latest["CURRENCY"], "CNY")),
			Revenue:           dataRowNum(latest, "TOTALOPERATEREVE"),
			Profit:            dataRowNum(latest, "PARENTNETPROFIT"),
			RevenueGrowth:     dataPct(latest, "TOTALOPERATEREVETZ"),
			ProfitGrowth:      dataPct(latest, "PARENTNETPROFITTZ"),
			GrossMargin:       dataPct(latest, "XSMLL"),
			NetMargin:         dataPct(latest, "XSJLL"),
			ROE:               dataAnnualize(dataPct(latest, "ROEJQ"), periodMonths),
			ROA:               dataAnnualize(dataPct(latest, "ZZCJLL"), periodMonths),
			DebtAsset:         dataPct(latest, "ZCFZL"),
			CurrentRatio:      dataRowNum(latest, "LD"),
			QuickRatio:        dataRowNum(latest, "SD"),
			OperatingCashflow: dataRowNum(latest, "NETCASH_OPERATE_PK"),
			EPS:               dataRowNum(latest, "EPSJB"),
			BPS:               dataRowNum(latest, "BPS"),
			Employees:         dataRowNum(latest, "STAFF_NUM"),
			Annual:            annual,
		}
	}
	if kind == KindHK {
		return &dataFinancials{
			ReportName:        dataReportLabel(latest),
			PeriodMonths:      periodMonths,
			ReportCurrency:    S(dataNormCurrency(latest["CURRENCY"], "HKD")),
			Revenue:           dataRowNum(latest, "OPERATE_INCOME"),
			Profit:            dataRowNum(latest, "HOLDER_PROFIT"),
			RevenueGrowth:     dataPct(latest, "OPERATE_INCOME_YOY"),
			ProfitGrowth:      dataPct(latest, "HOLDER_PROFIT_YOY"),
			GrossMargin:       dataPct(latest, "GROSS_PROFIT_RATIO"),
			NetMargin:         dataPct(latest, "NET_PROFIT_RATIO"),
			ROE:               dataAnnualize(dataPct(latest, "ROE_AVG"), periodMonths),
			ROA:               dataAnnualize(dataPct(latest, "ROA"), periodMonths),
			DebtAsset:         dataPct(latest, "DEBT_ASSET_RATIO"),
			CurrentRatio:      dataRowNum(latest, "CURRENT_RATIO"),
			OperatingCashflow: dataRowNum(latest, "NETCASH_OPERATE"),
			Cash:              dataRowNum(latest, "END_CASH"),
			EPS:               Coalesce(dataRowNum(latest, "EPS_TTM"), dataRowNum(latest, "BASIC_EPS")),
			BPS:               dataRowNum(latest, "BPS"),
			PE:                dataRowNum(latest, "PE_TTM"),
			PB:                dataRowNum(latest, "PB_TTM"),
			DividendYield:     dataPct(latest, "DIVIDEND_RATE"),
			Annual:            annual,
		}
	}
	cur := latest["CURRENCY_ABBR"]
	if cur == nil {
		cur = latest["CURRENCY"]
	}
	return &dataFinancials{
		ReportName:        dataUsReportName(latest, periodMonths),
		PeriodMonths:      periodMonths,
		ReportCurrency:    S(dataNormCurrency(cur, "USD")),
		Revenue:           dataRowNum(latest, "OPERATE_INCOME"),
		Profit:            dataRowNum(latest, "PARENT_HOLDER_NETPROFIT"),
		RevenueGrowth:     dataPct(latest, "OPERATE_INCOME_YOY"),
		ProfitGrowth:      dataPct(latest, "PARENT_HOLDER_NETPROFIT_YOY"),
		GrossMargin:       dataPct(latest, "GROSS_PROFIT_RATIO"),
		NetMargin:         dataPct(latest, "NET_PROFIT_RATIO"),
		ROE:               dataAnnualize(dataPct(latest, "ROE_AVG"), periodMonths),
		ROA:               dataAnnualize(dataPct(latest, "ROA"), periodMonths),
		DebtAsset:         dataPct(latest, "DEBT_ASSET_RATIO"),
		CurrentRatio:      dataRowNum(latest, "CURRENT_RATIO"),
		QuickRatio:        dataRowNum(latest, "SPEED_RATIO"),
		OperatingCashflow: dataRowNum(latest, "NETCASH_OPERATE"),
		EPS:               dataRowNum(latest, "BASIC_EPS"),
		Annual:            annual,
	}
}

func dataUsReportName(row map[string]any, months *float64) *string {
	t := Str(row["REPORT_TYPE"])
	var fy string
	if t != nil {
		if m := dataReFY.FindStringSubmatch(*t); m != nil {
			fy = m[1]
		}
	}
	if fy == "" {
		return dataReportLabel(row)
	}
	tail := "一季度"
	switch Deref(months) {
	case 12:
		tail = "年报"
	case 9:
		tail = "前三季度"
	case 6:
		tail = "上半年"
	}
	return S(fy + "财年" + tail)
}

var dataMonths = map[string]int{"Jan": 1, "Feb": 2, "Mar": 3, "Apr": 4, "May": 5, "Jun": 6,
	"Jul": 7, "Aug": 8, "Sep": 9, "Oct": 10, "Nov": 11, "Dec": 12}

var dataReFiscalEnd = regexp.MustCompile(`^([A-Za-z]{3})` + dataWS + `+(\d{4})$`)

// dataLoadUsForecast 美股一致预期：Nasdaq（Zacks 汇总）的评级、目标价与年度每股收益预测。
func dataLoadUsForecast(ctx context.Context, id *Identity) *Forecast {
	base := "https://api.nasdaq.com/api/analyst/" + dataEncodeURIComponent(id.Code)
	var target, earnings any
	var wg sync.WaitGroup
	wg.Add(2)
	go func() {
		defer wg.Done()
		target, _ = GetJSON(ctx, base+"/targetprice", "https://www.nasdaq.com/")
	}()
	go func() {
		defer wg.Done()
		earnings, _ = GetJSON(ctx, base+"/earnings-forecast", "https://www.nasdaq.com/")
	}()
	wg.Wait()
	overview := Rec(Path(target, "data", "consensusOverview"))
	buy, hold, sell := Num(overview["buy"]), Num(overview["hold"]), Num(overview["sell"])
	count := Deref(buy) + Deref(hold) + Deref(sell)
	positive := func(v *float64) *float64 {
		if v != nil && *v > 0 {
			return v
		}
		return nil
	}
	years := []ForecastYear{}
	for _, item := range Arr(Path(earnings, "data", "yearlyForecast", "rows")) {
		row := Rec(item)
		m := dataReFiscalEnd.FindStringSubmatch(dataTrim(JSString(row["fiscalEnd"])))
		if m == nil {
			continue
		}
		month, ok := dataMonths[m[1]]
		if !ok {
			month = 12
		}
		fy, _ := strconv.Atoi(m[2])
		// 财年在上半年结束（如英伟达 1 月）时，大部分月份落在前一个自然年
		year := fy
		if month <= 6 {
			year = fy - 1
		}
		label := strconv.Itoa(fy)
		if month != 12 {
			label = fmt.Sprintf("财年截至 %d-%02d", fy, month)
		}
		years = append(years, ForecastYear{Year: strconv.Itoa(year), Mark: "E", EPS: Num(row["consensusEPSForecast"]), Label: label})
	}
	if count == 0 && len(years) == 0 && positive(Num(overview["priceTarget"])) == nil {
		return nil
	}
	f := &Forecast{
		TargetLow:  positive(Num(overview["lowPriceTarget"])),
		TargetHigh: positive(Num(overview["highPriceTarget"])),
		TargetMean: &Opt[float64]{V: positive(Num(overview["priceTarget"]))},
		Source:     "Nasdaq（Zacks 汇总），每股收益为调整后口径",
		Years:      years,
	}
	if count != 0 {
		f.OrgCount, f.Buy, f.Neutral, f.Sell = F(count), buy, hold, sell
	}
	return f
}

func dataLoadForecast(ctx context.Context, id *Identity) (*Forecast, error) {
	if id.Kind == KindUS {
		return dataLoadUsForecast(ctx, id), nil
	}
	if id.Kind != KindA {
		return nil, nil
	}
	json, err := GetJSON(ctx, "https://datacenter.eastmoney.com/securities/api/data/v1/get?"+dataFormEncode([][2]string{
		{"reportName", "RPT_WEB_RESPREDICT"},
		{"columns", "ALL"},
		{"filter", `(SECURITY_CODE="` + id.Code + `")`},
		{"pageNumber", "1"},
		{"pageSize", "1"},
		{"source", "HSF10"},
		{"client", "PC"},
	}), "https://data.eastmoney.com/")
	if err != nil {
		return nil, err
	}
	var row map[string]any
	if a := Arr(Path(json, "result", "data")); len(a) > 0 {
		row = Rec(a[0])
	}
	if row == nil {
		return nil, nil
	}
	years := []ForecastYear{}
	for i := 1; i <= 4; i++ {
		y := ForecastYear{
			Year: Deref(AsText(row[fmt.Sprintf("YEAR%d", i)])),
			Mark: Deref(AsText(row[fmt.Sprintf("YEAR_MARK%d", i)])),
			EPS:  dataRowNum(row, fmt.Sprintf("EPS%d", i)),
		}
		if y.Year != "" {
			years = append(years, y)
		}
	}
	if len(years) == 0 && dataRowNum(row, "RATING_ORG_NUM") == nil {
		return nil, nil
	}
	return &Forecast{
		OrgCount:   dataRowNum(row, "RATING_ORG_NUM"),
		Buy:        dataRowNum(row, "RATING_BUY_NUM"),
		Overweight: dataRowNum(row, "RATING_ADD_NUM"),
		Neutral:    dataRowNum(row, "RATING_NEUTRAL_NUM"),
		Reduce:     dataRowNum(row, "RATING_REDUCE_NUM"),
		Sell:       dataRowNum(row, "RATING_SELL_NUM"),
		TargetLow:  dataRowNum(row, "DEC_AIMPRICEMIN"),
		TargetHigh: dataRowNum(row, "DEC_AIMPRICEMAX"),
		Source:     "东方财富研报一致预期",
		Years:      years,
	}, nil
}

// dataLoadDividends A 股分红方案：只留有现金派息的，预案和已实施都保留。
func dataLoadDividends(ctx context.Context, id *Identity) ([]Dividend, error) {
	out := []Dividend{}
	if id.Kind != KindA {
		return out, nil
	}
	rows, err := dataDatacenter(ctx, [][2]string{
		{"reportName", "RPT_SHAREBONUS_DET"},
		{"columns", "ALL"},
		{"filter", `(SECURITY_CODE="` + id.Code + `")`},
		{"pageNumber", "1"},
		{"pageSize", "12"},
		{"sortTypes", "-1"},
		{"sortColumns", "PLAN_NOTICE_DATE"},
		{"source", "WEB"},
		{"client", "WEB"},
	})
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		per10 := Num(row["PRETAX_BONUS_RMB"])
		period := dataReportDate(row)
		if per10 == nil || *per10 <= 0 || period == nil || *period == "" {
			continue
		}
		out = append(out, Dividend{
			Period:   *period,
			PerShare: *per10 / 10,
			Progress: Deref(Str(row["ASSIGN_PROGRESS"])),
			ExDate:   dataSlicePtr(Str(row["EX_DIVIDEND_DATE"]), 10),
		})
		if len(out) >= 5 {
			break
		}
	}
	return out, nil
}
