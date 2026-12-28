package market

import (
	"context"
	"sync"
	"time"
)

// peerFin 对手卡片要用的几项财务：营收规模（最近一个完整财年）、增速、净利率、ROE。
type peerFin struct {
	Revenue, RevenueGrowth, NetMargin, ROE *float64
	Currency                               string
}

// peerLoadFin 取一家公司的财务（和公司页同一套财报接口），缓存 6 小时：财报一季才变一次。
func peerLoadFin(ctx context.Context, secid string) (*peerFin, error) {
	id := ParseSecid(secid)
	if id == nil {
		return nil, badRequest("代码格式不正确")
	}
	return Cached(ctx, "peerfin:"+id.Secid, 6*time.Hour, func(ctx context.Context) (*peerFin, error) {
		rows, err := dataLoadFinancialRows(ctx, id)
		if err != nil {
			return nil, err
		}
		f := dataMapFinancials(id.Kind, rows)
		if f == nil {
			return &peerFin{}, nil
		}
		out := &peerFin{RevenueGrowth: f.RevenueGrowth, NetMargin: f.NetMargin, ROE: f.ROE, Currency: Deref(f.ReportCurrency)}
		// 营收取最近完整财年，季报累计数和别家年报没法比
		for i := len(f.Annual) - 1; i >= 0; i-- {
			if f.Annual[i].Revenue != nil {
				out.Revenue = f.Annual[i].Revenue
				break
			}
		}
		return out, nil
	})
}

// insEnrichPeers 给直接对手补上财务（行情接口只给市值和市盈率）。各家统一用同一套财报口径，覆盖原有值。
// 比率（增速、净利率、ROE）各币种通用；营收只在和本公司同币种时填，换算汇率会让规模对比失真。
// 返回各项是否至少有两家（含本公司）拿到，前端据此决定画不画这一项。
func insEnrichPeers(ctx context.Context, peers []Peer) PeerFields {
	fins := make([]*peerFin, len(peers))
	var wg sync.WaitGroup
	for i := range peers {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			fin, err := peerLoadFin(ctx, peers[i].Secid)
			if err != nil {
				dataLog("peerfin "+peers[i].Secid, err)
				return
			}
			fins[i] = fin
		}(i)
	}
	wg.Wait()

	selfCurrency := ""
	for i, p := range peers {
		if p.Self && fins[i] != nil {
			selfCurrency = fins[i].Currency
		}
	}
	var n peerCounts
	for i := range peers {
		fin := fins[i]
		if fin == nil {
			continue
		}
		p := &peers[i]
		p.RevenueGrowth, p.NetMargin, p.ROE = fin.RevenueGrowth, fin.NetMargin, fin.ROE
		p.Revenue = nil
		if fin.Currency == selfCurrency {
			p.Revenue = fin.Revenue
		}
		n.add(p)
	}
	return PeerFields{Growth: n.growth >= 2, Margin: n.margin >= 2, ROE: n.roe >= 2, Revenue: n.revenue >= 2}
}

// peerCounts 每项指标有值的家数
type peerCounts struct{ growth, margin, roe, revenue int }

func (n *peerCounts) add(p *Peer) {
	if p.RevenueGrowth != nil {
		n.growth++
	}
	if p.NetMargin != nil {
		n.margin++
	}
	if p.ROE != nil {
		n.roe++
	}
	if p.Revenue != nil {
		n.revenue++
	}
}
