package market

import (
	"context"
	"errors"
	"log"
	"os"
	"sort"
	"strconv"
	"sync"
	"sync/atomic"
	"time"
)

// 美股长线排行榜：市值前 N 家（默认 300），每个交易日收盘后逐家抓公司数据、用 score.go 打分，
// 整份结果存库（每个市场只留最新一份）。页面读的是存好的结果，不现算。
//
// 环境变量：
//   RANKING=off      不跑排行任务（本地开发不想每次重启都抓 300 家时用）
//   RANKING_POOL=300 股票池大小

const (
	rankMarketUS = "us"
	// 收盘后多久开始算：等行情源把收盘价落定
	rankRunHour, rankRunMinute = 17, 0
	rankWorkers                = 3
)

// RankItem 排行榜的一行。
type RankItem struct {
	Secid         string          `json:"secid"`
	Code          string          `json:"code"`
	Name          string          `json:"name"`   // 中文简称（东方财富）
	NameEn        string          `json:"nameEn"` // 英文名（Nasdaq）
	Sector        string          `json:"sector"` // Nasdaq 大类板块，英文原文；前端按语言翻译
	Industry      string          `json:"industry"`
	IndustryZh    string          `json:"industryZh"`
	MarketCap     *float64        `json:"marketCap"`
	Price         *float64        `json:"price"`
	ChangePercent *float64        `json:"changePercent"`
	Currency      string          `json:"currency"`
	Score         *int            `json:"score"`
	Factors       map[string]*int `json:"factors"`
	Rank          int             `json:"rank"` // 在整份榜单里的名次，从 1 开始；返回时按顺序填
}

// RankProgress 正在计算时的进度。
type RankProgress struct {
	Done  int `json:"done"`
	Total int `json:"total"`
}

// Ranking 一个市场的排行榜。Items 按总分从高到低，没有总分的排在最后。
type Ranking struct {
	Market    string        `json:"market"`
	AsOf      string        `json:"asOf"`      // 对应的美股交易日（纽约时间）YYYY-MM-DD
	UpdatedAt string        `json:"updatedAt"` // 算完的时间，RFC3339
	Pool      int           `json:"pool"`      // 股票池大小
	Failed    int           `json:"failed"`    // 抓不到数据、没进榜的家数
	Items     []RankItem    `json:"items"`
	Building  *RankProgress `json:"building,omitempty"`
	Total     int           `json:"total"`            // 整份榜单的家数
	Locked    bool          `json:"locked,omitempty"` // 未登录的预览：Items 只有末尾几家
}

var (
	rankMu      sync.RWMutex
	rankCurrent *Ranking // 最近一份算好的
	rankBusy    atomic.Bool
	rankDone    atomic.Int64
	rankTotal   atomic.Int64
)

var (
	nyOnce sync.Once
	nyLoc  *time.Location
)

func newYork() *time.Location {
	nyOnce.Do(func() {
		loc, err := time.LoadLocation("America/New_York")
		if err != nil {
			loc = time.FixedZone("EST", -5*3600)
		}
		nyLoc = loc
	})
	return nyLoc
}

func rankPoolSize() int {
	if n, err := strconv.Atoi(os.Getenv("RANKING_POOL")); err == nil && n > 0 {
		return n
	}
	return 300
}

// latestSession 最近一个已经过了计算时间的交易日（只跳过周末，不处理节假日：节假日多算一次也无妨）。
func latestSession(now time.Time) time.Time {
	t := now.In(newYork())
	day := time.Date(t.Year(), t.Month(), t.Day(), rankRunHour, rankRunMinute, 0, 0, t.Location())
	if t.Before(day) {
		day = day.AddDate(0, 0, -1)
	}
	for day.Weekday() == time.Saturday || day.Weekday() == time.Sunday {
		day = day.AddDate(0, 0, -1)
	}
	return day
}

// nextRun 下一次计算时间：下一个工作日的 17:00（纽约）。
func nextRun(now time.Time) time.Time {
	day := latestSession(now).AddDate(0, 0, 1)
	for day.Weekday() == time.Saturday || day.Weekday() == time.Sunday {
		day = day.AddDate(0, 0, 1)
	}
	return day
}

func startRanking() {
	if os.Getenv("RANKING") == "off" {
		log.Printf("[ranking] RANKING=off，不计算排行榜")
		return
	}
	go func() {
		ctx := bgCtx
		if r, err := ranks.getRanking(ctx, rankMarketUS); err != nil {
			log.Printf("[ranking] 读取已存排行榜失败：%v", err)
		} else if r != nil {
			rankMu.Lock()
			rankCurrent = r
			rankMu.Unlock()
		}
		for {
			due := latestSession(time.Now()).Format("2006-01-02")
			rankMu.RLock()
			stale := rankCurrent == nil || rankCurrent.AsOf < due
			rankMu.RUnlock()
			if stale {
				buildRanking(ctx, due)
			}
			wait := time.Until(nextRun(time.Now()))
			log.Printf("[ranking] 下次计算 %s 后", wait.Round(time.Minute))
			select {
			case <-ctx.Done():
				return
			case <-time.After(wait):
			}
		}
	}()
}

type rankCandidate struct {
	listing Listing
	secid   string
}

// rankPool 市值前 n 家；同一家公司的多类股（GOOG / GOOGL）只留市值最大的一条。
func rankPool(listings []Listing, n int) []rankCandidate {
	sorted := append([]Listing(nil), listings...)
	sort.SliceStable(sorted, func(i, j int) bool { return capOrZero(sorted[i].MarketCap) > capOrZero(sorted[j].MarketCap) })
	seen := map[string]bool{}
	out := []rankCandidate{}
	for _, l := range sorted {
		if len(out) >= n || capOrZero(l.MarketCap) <= 0 {
			break
		}
		key := uspCompanyKey(CleanListingName(l.Name))
		if seen[key] {
			continue
		}
		seen[key] = true
		out = append(out, rankCandidate{listing: l, secid: l.Market + "." + l.Symbol})
	}
	return out
}

func capOrZero(p *float64) float64 {
	if p == nil {
		return 0
	}
	return *p
}

func buildRanking(ctx context.Context, asOf string) {
	if !rankBusy.CompareAndSwap(false, true) {
		return
	}
	defer rankBusy.Store(false)
	started := time.Now()

	listings, err := LoadListings(ctx)
	if err != nil {
		log.Printf("[ranking] 取不到 Nasdaq 股票列表：%v", err)
		return
	}
	pool := rankPool(listings, rankPoolSize())
	rankDone.Store(0)
	rankTotal.Store(int64(len(pool)))
	log.Printf("[ranking] 开始计算 %s，股票池 %d 家", asOf, len(pool))

	items := make([]*RankItem, len(pool))
	jobs := make(chan int)
	var wg sync.WaitGroup
	for range rankWorkers {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := range jobs {
				items[i] = rankOne(ctx, pool[i])
				rankDone.Add(1)
			}
		}()
	}
	for i := range pool {
		select {
		case jobs <- i:
		case <-ctx.Done():
		}
	}
	close(jobs)
	wg.Wait()
	if ctx.Err() != nil {
		return
	}

	r := &Ranking{Market: rankMarketUS, AsOf: asOf, UpdatedAt: time.Now().UTC().Format(time.RFC3339), Pool: len(pool), Items: []RankItem{}}
	for _, item := range items {
		if item == nil {
			r.Failed++
			continue
		}
		r.Items = append(r.Items, *item)
	}
	sortRanking(r.Items)

	// 大面积失败多半是数据源限流或故障：有旧榜时保留旧榜，不拿残缺结果覆盖
	rankMu.RLock()
	hasOld := rankCurrent != nil
	rankMu.RUnlock()
	if hasOld && len(r.Items) < len(pool)*8/10 {
		log.Printf("[ranking] 只算出 %d / %d 家，保留旧榜", len(r.Items), len(pool))
		return
	}
	if err := ranks.putRanking(ctx, r); err != nil {
		log.Printf("[ranking] 保存失败：%v", err)
	}
	rankMu.Lock()
	rankCurrent = r
	rankMu.Unlock()
	log.Printf("[ranking] %s 完成：%d 家进榜，%d 家失败，用时 %s", asOf, len(r.Items), r.Failed, time.Since(started).Round(time.Second))
}

// rankOne 抓一家公司并打分；失败重试两次（东方财富连续请求偶尔断连）。
func rankOne(ctx context.Context, cand rankCandidate) *RankItem {
	var c *Company
	var err error
	for attempt := range 3 {
		if attempt > 0 {
			select {
			case <-ctx.Done():
				return nil
			case <-time.After(time.Duration(attempt) * 3 * time.Second):
			}
		}
		one, cancel := context.WithTimeout(ctx, time.Minute)
		c, err = LoadCompany(one, cand.secid)
		cancel()
		if err == nil && c != nil && c.Price != nil {
			break
		}
		if err == nil {
			err = errors.New("没有行情")
		}
	}
	if err != nil {
		log.Printf("[ranking] 跳过 %s：%v", cand.secid, err)
		return nil
	}
	l := cand.listing
	score := ScoreCompany(c, time.Now())
	item := &RankItem{
		Secid: c.Secid, Code: c.Code, Name: c.Name, NameEn: CleanListingName(l.Name),
		Sector: l.Sector, Industry: l.Industry,
		MarketCap: c.MarketCap, Price: c.Price, ChangePercent: c.ChangePercent, Currency: c.Currency,
		Score: score.Score, Factors: score.Factors,
	}
	if c.Industry != nil {
		item.IndustryZh = *c.Industry
	} else if zh, ok := uspIndustryZh[l.Industry]; ok {
		item.IndustryZh = zh
	}
	if item.MarketCap == nil {
		item.MarketCap = l.MarketCap
	}
	return item
}

// sortRanking 总分降序；同分按市值大的在前；没有总分的排最后。
func sortRanking(items []RankItem) {
	sort.SliceStable(items, func(i, j int) bool {
		a, b := items[i].Score, items[j].Score
		if (a == nil) != (b == nil) {
			return a != nil
		}
		if a != nil && *a != *b {
			return *a > *b
		}
		return capOrZero(items[i].MarketCap) > capOrZero(items[j].MarketCap)
	})
}

// LoadRanking 给 /api/ranking：返回最近一份排行榜；正在计算时附上进度。
func LoadRanking(market string) (*Ranking, error) {
	if market != rankMarketUS {
		return nil, &BadRequest{Msg: "目前只有美股排行榜"}
	}
	rankMu.RLock()
	cur := rankCurrent
	rankMu.RUnlock()
	out := &Ranking{Market: market, Items: []RankItem{}}
	if cur != nil {
		snapshot := *cur
		// 复制一份再填名次，不改共享的那份
		snapshot.Items = append([]RankItem(nil), cur.Items...)
		for i := range snapshot.Items {
			snapshot.Items[i].Rank = i + 1
		}
		out = &snapshot
	}
	out.Total = len(out.Items)
	if rankBusy.Load() {
		out.Building = &RankProgress{Done: int(rankDone.Load()), Total: int(rankTotal.Load())}
	}
	return out, nil
}

// HeatItem 行业热力图的一格：只有行情和板块，不含评分（评分是登录后才能看的排行榜内容）。
type HeatItem struct {
	Secid         string   `json:"secid"`
	Code          string   `json:"code"`
	Name          string   `json:"name"`
	NameEn        string   `json:"nameEn"`
	Sector        string   `json:"sector"`
	MarketCap     *float64 `json:"marketCap"`
	ChangePercent *float64 `json:"changePercent"`
}

// Heatmap 给 /api/heatmap：与排行榜同一批股票、同一个交易日，公开可看。
type Heatmap struct {
	Market   string        `json:"market"`
	AsOf     string        `json:"asOf"`
	Items    []HeatItem    `json:"items"`
	Building *RankProgress `json:"building,omitempty"`
}

func LoadHeatmap(market string) (*Heatmap, error) {
	r, err := LoadRanking(market)
	if err != nil {
		return nil, err
	}
	out := &Heatmap{Market: r.Market, AsOf: r.AsOf, Items: make([]HeatItem, 0, len(r.Items)), Building: r.Building}
	for _, it := range r.Items {
		out.Items = append(out.Items, HeatItem{
			Secid: it.Secid, Code: it.Code, Name: it.Name, NameEn: it.NameEn, Sector: it.Sector,
			MarketCap: it.MarketCap, ChangePercent: it.ChangePercent,
		})
	}
	return out, nil
}

// PreviewRanking 未登录时的预览：只给整份榜单的最后 n 家（名次保留，如共 300 家时给 291–300），其余要登录才能看。
func PreviewRanking(r *Ranking, n int) *Ranking {
	out := *r
	out.Locked = true
	start := max(0, len(r.Items)-n)
	out.Items = append([]RankItem(nil), r.Items[start:]...)
	return &out
}
