package market

import (
	"context"
	"errors"
	"sync"
	"time"
)

// LoadCompany 公司页的全部数据：行情、概况、财务、预期、营收构成、日 K、分红、产品（A 股）。
// 各数据源并行，单个失败只记日志、按缺失处理（对应 TS 的 settle）。
func LoadCompany(ctx context.Context, secid string) (*Company, error) {
	id := ParseSecid(secid)
	if id == nil {
		return nil, errors.New("代码格式不正确")
	}
	return Cached(ctx, "company:"+id.Secid, 45*time.Second, func(ctx context.Context) (*Company, error) {
		return dataBuildCompany(ctx, id)
	})
}

func dataBuildCompany(ctx context.Context, id *Identity) (*Company, error) {
	var (
		wg        sync.WaitGroup
		quote     *dataQuote
		profile   *dataProfile
		rows      []map[string]any
		rowsOK    bool
		forecast  *Forecast
		mix       *BusinessMix
		series    []Bar
		dividends []Dividend
		products  *ProductInfo
	)
	run := func(label string, task func() error) {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if err := task(); err != nil {
				dataLog(label, err)
			}
		}()
	}
	run("quote", func() (err error) { quote, err = dataLoadQuote(ctx, id); return })
	run("profile", func() (err error) { profile, err = dataLoadProfile(ctx, id); return })
	run("financials", func() error {
		r, err := dataLoadFinancialRows(ctx, id)
		if err == nil {
			rows, rowsOK = r, true
		}
		return err
	})
	run("forecast", func() (err error) { forecast, err = dataLoadForecast(ctx, id); return })
	run("mix", func() (err error) { mix, err = dataLoadMix(ctx, id); return })
	run("bars", func() (err error) { series, err = LoadBars(ctx, id.Secid, "1y"); return })
	run("dividends", func() (err error) { dividends, err = dataLoadDividends(ctx, id); return })
	if id.Kind == KindA {
		run("products", func() (err error) { products, err = prodLoadProducts(ctx, id.Code); return })
	}
	wg.Wait()

	var financials *dataFinancials
	if rowsOK {
		financials = dataMapFinancials(id.Kind, rows)
	}
	if financials != nil && id.Kind == KindHK && rowsOK {
		if c := dataHkReportCurrency(mix, rows); c != nil {
			financials.ReportCurrency = c
		}
	}
	checkedMix := mix
	if mix != nil && rowsOK {
		var rc *string
		if financials != nil {
			rc = financials.ReportCurrency
		}
		checkedMix = dataCheckMix(id.Kind, mix, rows, rc)
	}
	if series == nil {
		series = []Bar{}
	}
	if dividends == nil {
		dividends = []Dividend{}
	}
	var last *Bar
	if len(series) > 0 {
		last = &series[len(series)-1]
	}
	q := quote
	if q == nil {
		q = &dataQuote{}
	}
	p := profile
	if p == nil {
		p = &dataProfile{}
	}
	f := financials
	if f == nil {
		f = &dataFinancials{Annual: []YearPoint{}}
	}
	var lastClose, lastOpen, lastHigh, lastLow *float64
	var lastTime *string
	if last != nil {
		lastClose, lastOpen, lastHigh, lastLow = F(last.Close), F(last.Open), F(last.High), F(last.Low)
		lastTime = S(last.Date + " 收盘")
	}
	price := Coalesce(q.Price, lastClose)
	name := *dataPickStr(p.Name, q.Name, S(id.Code))
	if price == nil && profile == nil && financials == nil {
		return nil, errors.New("没有找到这家公司的公开数据")
	}
	weekHigh, weekLow := q.Week52High, q.Week52Low
	if len(series) >= 60 {
		hi, lo := series[0].High, series[0].Low
		for _, b := range series {
			hi, lo = max(hi, b.High), min(lo, b.Low)
		}
		weekHigh, weekLow = F(hi), F(lo)
	}
	currency := dataFallbackCurrency(id.Kind)
	if quote != nil {
		currency = quote.Currency
	}
	return &Company{
		Secid:             id.Secid,
		Code:              id.Code,
		Name:              name,
		FullName:          p.FullName,
		EnglishName:       p.EnglishName,
		Kind:              id.Kind,
		Exchange:          id.Exchange,
		Currency:          currency,
		ReportCurrency:    f.ReportCurrency,
		Industry:          p.Industry,
		Region:            p.Region,
		Website:           p.Website,
		Employees:         Coalesce(p.Employees, f.Employees),
		Chairman:          p.Chairman,
		Founded:           p.Founded,
		Profile:           p.Profile,
		Business:          p.Business,
		Price:             price,
		PrevClose:         q.PrevClose,
		Open:              Coalesce(q.Open, lastOpen),
		High:              Coalesce(q.High, lastHigh),
		Low:               Coalesce(q.Low, lastLow),
		Change:            q.Change,
		ChangePercent:     q.ChangePercent,
		Volume:            q.Volume,
		Amount:            q.Amount,
		Turnover:          q.Turnover,
		QuoteTime:         Coalesce(q.QuoteTime, lastTime),
		MarketCap:         q.MarketCap,
		PE:                Coalesce(q.PE, f.PE),
		PEDynamic:         q.PEDynamic,
		PB:                Coalesce(q.PB, f.PB),
		EPS:               Coalesce(f.EPS, q.EPS),
		BPS:               f.BPS,
		DividendYield:     Coalesce(f.DividendYield, q.DividendYield),
		Week52High:        weekHigh,
		Week52Low:         weekLow,
		ReportName:        f.ReportName,
		PeriodMonths:      f.PeriodMonths,
		Revenue:           f.Revenue,
		Profit:            f.Profit,
		RevenueGrowth:     f.RevenueGrowth,
		ProfitGrowth:      f.ProfitGrowth,
		GrossMargin:       f.GrossMargin,
		NetMargin:         f.NetMargin,
		ROE:               f.ROE,
		ROA:               f.ROA,
		DebtAsset:         f.DebtAsset,
		CurrentRatio:      f.CurrentRatio,
		QuickRatio:        f.QuickRatio,
		OperatingCashflow: f.OperatingCashflow,
		Cash:              f.Cash,
		Annual:            f.Annual,
		Forecast:          forecast,
		Dividends:         dividends,
		Products:          products,
		Mix:               checkedMix,
		Bars:              series,
	}, nil
}
