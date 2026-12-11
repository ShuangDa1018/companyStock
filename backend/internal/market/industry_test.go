package market

import "testing"

func fp(v float64) *float64 { return &v }

func rankItemFor(secid, sector, industry string, cap float64, score int, growth, netMargin, ret6m float64) RankItem {
	above := ret6m > 0
	return RankItem{
		Secid: secid, Code: secid, Name: secid, NameEn: secid, Sector: sector, Industry: industry,
		MarketCap: fp(cap), ChangePercent: fp(1), Score: intPtr(score),
		Factors: map[string]*int{"valuation": intPtr(score), "profit": intPtr(score), "growth": intPtr(score), "health": intPtr(score), "entry": intPtr(50), "consensus": intPtr(score)},
		Metrics: &RankMetrics{PE: fp(20), RevenueGrowth: fp(growth), ProfitGrowth: fp(growth), NetMargin: fp(netMargin), Ret6M: fp(ret6m), Ret3M: fp(ret6m / 2), AboveMA200: &above},
	}
}

func TestIndustryReport(t *testing.T) {
	items := []RankItem{
		rankItemFor("A1", "Technology", "Semis", 300, 80, 0.3, 0.3, 0.4),
		rankItemFor("A2", "Technology", "Semis", 200, 75, 0.2, 0.2, 0.3),
		rankItemFor("A3", "Technology", "Software", 100, 70, 0.15, 0.15, 0.2),
		rankItemFor("B1", "Energy", "Oil", 100, 40, -0.1, 0.05, -0.2),
		rankItemFor("B2", "Energy", "Oil", 80, 35, -0.2, -0.02, -0.25),
		rankItemFor("B3", "Energy", "Oil", 50, 30, -0.15, 0.01, -0.3),
		rankItemFor("C1", "Utilities", "Power", 50, 55, 0.05, 0.1, 0.05),
	}
	out := &IndustryReport{}
	buildIndustryReport(out, items)
	if len(out.Sectors) != 3 {
		t.Fatalf("板块数 %d，应为 3", len(out.Sectors))
	}
	tech, energy := out.Sectors[0], out.Sectors[1]
	if tech.Key != "Technology" || tech.Rank != 1 || tech.Score == nil {
		t.Fatalf("科技应排第一：%+v", tech.IndustryGroup)
	}
	if energy.Key != "Energy" || *energy.Score >= *tech.Score {
		t.Fatalf("能源分应低于科技：%v vs %v", *energy.Score, *tech.Score)
	}
	if out.Sectors[2].Key != "Utilities" || !out.Sectors[2].Thin || out.Sectors[2].Rank != 0 {
		t.Fatalf("单家的公用事业应为 thin 且不排名：%+v", out.Sectors[2].IndustryGroup)
	}
	if *tech.Dims["momentum"] <= *energy.Dims["momentum"] {
		t.Errorf("动能：科技 %d 应高于能源 %d", *tech.Dims["momentum"], *energy.Dims["momentum"])
	}
	if len(tech.Subs) != 2 || tech.Subs[0].Key != "Semis" {
		t.Errorf("科技的细分行业应按市值排，Semis 在前：%v", tech.Subs)
	}
	if v := *tech.Stats["top3Share"]; v < 0.999 {
		t.Errorf("三家的前三占比应为 1，得到 %v", v)
	}
	if v := *energy.Stats["lossShare"]; v < 0.33 || v > 0.34 {
		t.Errorf("能源亏损占比应为 1/3，得到 %v", v)
	}
	if out.Overall.Count != 7 || out.Overall.Score == nil {
		t.Errorf("全市场汇总不对：%+v", out.Overall)
	}
}
