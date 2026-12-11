package market

import (
	"testing"
	"time"
)

func TestLatestSessionAndNextRun(t *testing.T) {
	ny := newYork()
	cases := []struct {
		now, session, next string
	}{
		{"2026-12-10 16:59", "2026-12-09", "2026-12-10"}, // 周四收盘计算前：还是周三
		{"2026-12-10 17:00", "2026-12-10", "2026-12-11"}, // 周四 17:00 起算周四
		{"2026-12-12 10:00", "2026-12-11", "2026-12-14"}, // 周六：上一个是周五，下一个是周一
		{"2026-12-14 09:00", "2026-12-11", "2026-12-14"}, // 周一早上：还是周五
	}
	for _, c := range cases {
		now, err := time.ParseInLocation("2006-01-02 15:04", c.now, ny)
		if err != nil {
			t.Fatal(err)
		}
		if got := usRankSpec.latestSession(now).Format("2006-01-02"); got != c.session {
			t.Errorf("latestSession(%s) = %s，应为 %s", c.now, got, c.session)
		}
		next := usRankSpec.nextRun(now)
		if got := next.Format("2006-01-02"); got != c.next || next.Hour() != usRankSpec.hour {
			t.Errorf("nextRun(%s) = %s，应为 %s 17:00", c.now, next.Format("2006-01-02 15:04"), c.next)
		}
	}
}

func TestCNRankSchedule(t *testing.T) {
	sh := shanghai()
	cases := []struct{ now, session, next string }{
		{"2026-12-10 15:59", "2026-12-09", "2026-12-10"}, // 周四 16:00 前：还是周三
		{"2026-12-10 16:00", "2026-12-10", "2026-12-11"},
		{"2026-12-13 12:00", "2026-12-11", "2026-12-14"}, // 周日
	}
	for _, c := range cases {
		now, err := time.ParseInLocation("2006-01-02 15:04", c.now, sh)
		if err != nil {
			t.Fatal(err)
		}
		if got := cnRankSpec.latestSession(now).Format("2006-01-02"); got != c.session {
			t.Errorf("A 股 latestSession(%s) = %s，应为 %s", c.now, got, c.session)
		}
		if got := cnRankSpec.nextRun(now).Format("2006-01-02 15:04"); got != c.next+" 16:00" {
			t.Errorf("A 股 nextRun(%s) = %s，应为 %s 16:00", c.now, got, c.next)
		}
	}
}

func TestCNSectorMapping(t *testing.T) {
	for industry, want := range map[string]string{
		"半导体": "Technology", "银行": "Finance", "电力": "Utilities", "白酒": "Consumer Staples",
		"乘用车": "Consumer Discretionary", "军工电子": "Industrials", "煤炭开采": "Energy", "工业金属": "Basic Materials",
	} {
		if got := cnSectorOf[industry]; got != want {
			t.Errorf("%s 归到 %q，应为 %q", industry, got, want)
		}
	}
}

func TestRankPoolDedupesShareClasses(t *testing.T) {
	f := func(v float64) *float64 { return &v }
	listings := []Listing{
		{Symbol: "GOOG", Name: "Alphabet Inc. Class C Capital Stock", MarketCap: f(2e12), Market: "105"},
		{Symbol: "AAPL", Name: "Apple Inc. Common Stock", MarketCap: f(3e12), Market: "105"},
		{Symbol: "GOOGL", Name: "Alphabet Inc. Class A Common Stock", MarketCap: f(2.1e12), Market: "105"},
		{Symbol: "ZERO", Name: "No Cap Inc. Common Stock", MarketCap: nil, Market: "106"},
		{Symbol: "JPM", Name: "JP Morgan Chase & Co. Common Stock", MarketCap: f(7e11), Market: "106"},
	}
	pool := rankPool(listings, 10)
	got := []string{}
	for _, c := range pool {
		got = append(got, c.secid)
	}
	want := []string{"105.AAPL", "105.GOOGL", "106.JPM"}
	if len(got) != len(want) {
		t.Fatalf("pool = %v，应为 %v", got, want)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("pool = %v，应为 %v", got, want)
		}
	}
	if n := len(rankPool(listings, 2)); n != 2 {
		t.Fatalf("限 2 家却返回 %d 家", n)
	}
}

func TestSortRanking(t *testing.T) {
	f := func(v float64) *float64 { return &v }
	items := []RankItem{
		{Code: "NONE", Score: nil, MarketCap: f(9e12)},
		{Code: "LOW", Score: intPtr(50), MarketCap: f(1e12)},
		{Code: "HIGH_SMALL", Score: intPtr(80), MarketCap: f(1e11)},
		{Code: "HIGH_BIG", Score: intPtr(80), MarketCap: f(2e12)},
	}
	sortRanking(items)
	want := []string{"HIGH_BIG", "HIGH_SMALL", "LOW", "NONE"}
	for i, code := range want {
		if items[i].Code != code {
			t.Fatalf("第 %d 名是 %s，应为 %s", i+1, items[i].Code, code)
		}
	}
}

func TestListingFilterSkipsNonCommon(t *testing.T) {
	skip := []string{
		"Comcast Holdings ZONES",
		"AT&T Inc. 5.350% Global Notes due 2066",
		"BitMine Immersion Technologies Inc. 9.5% Series A Perpetual Preferred Stock",
		"Occidental Petroleum Corporation Warrants ",
	}
	keep := []string{"Comcast Corporation Class A Common Stock", "Verizon Communications Inc. Common Stock"}
	for _, name := range skip {
		if !uspNotCommon.MatchString(name) {
			t.Errorf("%q 应被过滤", name)
		}
	}
	for _, name := range keep {
		if uspNotCommon.MatchString(name) {
			t.Errorf("%q 不该被过滤", name)
		}
	}
}

func TestHideTopRanking(t *testing.T) {
	r := &Ranking{Items: make([]RankItem, 30), Total: 30}
	for i := range r.Items {
		r.Items[i].Rank = i + 1
	}
	out := HideTopRanking(r, 10)
	if out.LockedTop != 10 || len(out.Items) != 20 || out.Items[0].Rank != 11 || out.Total != 30 {
		t.Fatalf("lockedTop=%d items=%d first=%d", out.LockedTop, len(out.Items), out.Items[0].Rank)
	}
	if len(r.Items) != 30 {
		t.Fatal("不能改原榜单")
	}
	if empty := HideTopRanking(&Ranking{}, 10); empty.LockedTop != 0 || len(empty.Items) != 0 {
		t.Fatal("空榜单")
	}
}
