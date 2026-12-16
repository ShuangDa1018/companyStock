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

// 长线排行榜（美股、A 股各一份）：市值前 N 家（默认 500），每个交易日收盘后逐家抓公司数据、用 score.go 打分，
// 整份结果存库（每个市场只留最新一份）。页面读的是存好的结果，不现算。
//
// 环境变量：
//   RANKING=off      不跑排行任务（本地开发不想每次重启都抓 500 家时用）
//   RANKING_POOL=500 股票池大小

const (
	rankMarketUS = "us"
	rankMarketCN = "cn"
	rankWorkers  = 3
)

// rankSpec 一个市场的排行榜怎么算：什么时候算（当地时间，收盘后留出时间等收盘价落定）、股票池从哪来。
type rankSpec struct {
	market       string
	loc          func() *time.Location
	hour, minute int
	pool         func(ctx context.Context, n int) ([]rankCandidate, error)
}

// rankState 一个市场的当前榜单和计算进度。
type rankState struct {
	spec    rankSpec
	mu      sync.RWMutex
	current *Ranking // 最近一份算好的
	busy    atomic.Bool
	queued  atomic.Bool // 后台手动重算已排队
	done    atomic.Int64
	total   atomic.Int64
}

var (
	usRankSpec = rankSpec{market: rankMarketUS, loc: newYork, hour: 17, minute: 0, pool: usRankPool}
	cnRankSpec = rankSpec{market: rankMarketCN, loc: shanghai, hour: 16, minute: 0, pool: cnRankPool}
	rankStates = map[string]*rankState{
		rankMarketUS: {spec: usRankSpec},
		rankMarketCN: {spec: cnRankSpec},
	}
	// 同一时间只算一个市场，避免两边同时抓数据把数据源打到限流
	rankBuildMu sync.Mutex
)

// RankItem 排行榜的一行。
type RankItem struct {
	Secid         string          `json:"secid"`
	Code          string          `json:"code"`
	Name          string          `json:"name"`   // 中文简称（东方财富）
	NameEn        string          `json:"nameEn"` // 英文名（Nasdaq）；A 股为空
	Sector        string          `json:"sector"` // Nasdaq 大类板块英文原文（A 股由申万行业归类）；前端按语言翻译
	Industry      string          `json:"industry"`
	IndustryZh    string          `json:"industryZh"`
	MarketCap     *float64        `json:"marketCap"`
	Price         *float64        `json:"price"`
	ChangePercent *float64        `json:"changePercent"`
	Currency      string          `json:"currency"`
	Score         *int            `json:"score"`
	Factors       map[string]*int `json:"factors"`
	Rank          int             `json:"rank"` // 在整份榜单里的名次，从 1 开始；返回时按顺序填
	// 行业分析用的原始指标：存库，但 /api/ranking 不返回（见 LoadRanking）
	Metrics *RankMetrics `json:"metrics,omitempty"`
}

// RankProgress 正在计算时的进度。
type RankProgress struct {
	Done  int `json:"done"`
	Total int `json:"total"`
}

// Ranking 一个市场的排行榜。Items 按总分从高到低，没有总分的排在最后。
type Ranking struct {
	Market    string        `json:"market"`
	AsOf      string        `json:"asOf"`      // 对应的交易日（当地时间）YYYY-MM-DD
	UpdatedAt string        `json:"updatedAt"` // 算完的时间，RFC3339
	Pool      int           `json:"pool"`      // 股票池大小
	Failed    int           `json:"failed"`    // 抓不到数据、没进榜的家数
	Items     []RankItem    `json:"items"`
	Building  *RankProgress `json:"building,omitempty"`
	Total     int           `json:"total"`               // 整份榜单的家数
	Locked    bool          `json:"locked,omitempty"`    // 未登录的预览：Items 只有末尾几家
	LockedTop int           `json:"lockedTop,omitempty"` // 登录但不是会员：前几名不给，Items 从第 LockedTop+1 名开始
	// 存库格式的版本；低于 rankingVersion 的旧榜启动时重算（例如旧榜没有 Metrics）
	Version int `json:"version,omitempty"`
}

// rankingVersion 2：每家公司带上行业分析用的 Metrics
const rankingVersion = 2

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
	return 500
}

// latestSession 最近一个已经过了计算时间的交易日（只跳过周末，不处理节假日：节假日多算一次也无妨）。
func (spec rankSpec) latestSession(now time.Time) time.Time {
	t := now.In(spec.loc())
	day := time.Date(t.Year(), t.Month(), t.Day(), spec.hour, spec.minute, 0, 0, t.Location())
	if t.Before(day) {
		day = day.AddDate(0, 0, -1)
	}
	for day.Weekday() == time.Saturday || day.Weekday() == time.Sunday {
		day = day.AddDate(0, 0, -1)
	}
	return day
}

// nextRun 下一次计算时间：下一个工作日的计算时刻（当地时间）。
func (spec rankSpec) nextRun(now time.Time) time.Time {
	day := spec.latestSession(now).AddDate(0, 0, 1)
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
	for _, market := range []string{rankMarketUS, rankMarketCN} {
		go rankStates[market].run(bgCtx)
	}
}

// run 一个市场的定时任务：启动时读库里的旧榜，过期就重算，之后每个交易日收盘后算一次。
func (st *rankState) run(ctx context.Context) {
	if r, err := ranks.getRanking(ctx, st.spec.market); err != nil {
		log.Printf("[ranking:%s] 读取已存排行榜失败：%v", st.spec.market, err)
	} else if r != nil {
		st.mu.Lock()
		st.current = r
		st.mu.Unlock()
	}
	for {
		due := st.spec.latestSession(time.Now()).Format("2006-01-02")
		st.mu.RLock()
		// 股票池调大（RANKING_POOL 或默认值）后，旧榜不等下一个交易日，启动时就重算
		stale := st.current == nil || st.current.AsOf < due || st.current.Version < rankingVersion ||
			st.current.Pool < rankPoolSize()
		st.mu.RUnlock()
		if stale {
			st.build(ctx, due)
		}
		wait := time.Until(st.spec.nextRun(time.Now()))
		log.Printf("[ranking:%s] 下次计算 %s 后", st.spec.market, wait.Round(time.Minute))
		select {
		case <-ctx.Done():
			return
		case <-time.After(wait):
		}
	}
}

// rankCandidate 股票池里的一家：secid 加上列表里带来的名称、板块、市值（公司数据缺的时候兜底）。
type rankCandidate struct {
	secid      string
	nameEn     string
	sector     string // 统一用 Nasdaq 的大类板块英文名，A 股按申万行业归过来
	industry   string
	industryZh string
	marketCap  *float64
}

func usRankPool(ctx context.Context, n int) ([]rankCandidate, error) {
	listings, err := LoadListings(ctx)
	if err != nil {
		return nil, err
	}
	return rankPool(listings, n), nil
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
		out = append(out, rankCandidate{
			secid: l.Market + "." + l.Symbol, nameEn: CleanListingName(l.Name),
			sector: l.Sector, industry: l.Industry, industryZh: uspIndustryZh[l.Industry], marketCap: l.MarketCap,
		})
	}
	return out
}

func capOrZero(p *float64) float64 {
	if p == nil {
		return 0
	}
	return *p
}

func (st *rankState) build(ctx context.Context, asOf string) {
	market := st.spec.market
	rankBuildMu.Lock()
	defer rankBuildMu.Unlock()
	st.busy.Store(true)
	defer st.busy.Store(false)
	st.done.Store(0)
	st.total.Store(0)
	started := time.Now()

	pool, err := st.spec.pool(ctx, rankPoolSize())
	if err != nil || len(pool) == 0 {
		log.Printf("[ranking:%s] 取不到股票池：%v", market, err)
		return
	}
	st.total.Store(int64(len(pool)))
	log.Printf("[ranking:%s] 开始计算 %s，股票池 %d 家", market, asOf, len(pool))

	items := make([]*RankItem, len(pool))
	jobs := make(chan int)
	var wg sync.WaitGroup
	for range rankWorkers {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := range jobs {
				items[i] = rankOne(ctx, pool[i])
				st.done.Add(1)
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

	r := &Ranking{Market: market, AsOf: asOf, UpdatedAt: time.Now().UTC().Format(time.RFC3339), Pool: len(pool), Items: []RankItem{}, Version: rankingVersion}
	for _, item := range items {
		if item == nil {
			r.Failed++
			continue
		}
		r.Items = append(r.Items, *item)
	}
	sortRanking(r.Items)

	// 大面积失败多半是数据源限流或故障：有旧榜时保留旧榜，不拿残缺结果覆盖
	st.mu.RLock()
	hasOld := st.current != nil
	st.mu.RUnlock()
	if hasOld && len(r.Items) < len(pool)*8/10 {
		log.Printf("[ranking:%s] 只算出 %d / %d 家，保留旧榜", market, len(r.Items), len(pool))
		return
	}
	if err := ranks.putRanking(ctx, r); err != nil {
		log.Printf("[ranking:%s] 保存失败：%v", market, err)
	}
	st.mu.Lock()
	st.current = r
	st.mu.Unlock()
	log.Printf("[ranking:%s] %s 完成：%d 家进榜，%d 家失败，用时 %s", market, asOf, len(r.Items), r.Failed, time.Since(started).Round(time.Second))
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
	score := ScoreCompany(c, time.Now())
	item := &RankItem{
		Secid: c.Secid, Code: c.Code, Name: c.Name, NameEn: cand.nameEn,
		Sector: cand.sector, Industry: cand.industry, IndustryZh: cand.industryZh,
		MarketCap: c.MarketCap, Price: c.Price, ChangePercent: c.ChangePercent, Currency: c.Currency,
		Score: score.Score, Factors: score.Factors,
		Metrics: rankMetricsOf(c, time.Now()),
	}
	if c.Industry != nil && c.Kind == KindUS {
		// 美股公司页的中文行业比 Nasdaq 行业的对照翻译准；A 股用申万二级行业，和板块归类一致
		item.IndustryZh = *c.Industry
	}
	if item.MarketCap == nil {
		item.MarketCap = cand.marketCap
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
	st := rankStates[market]
	if st == nil {
		return nil, &BadRequest{Msg: "排行榜只有美股（us）和 A 股（cn）"}
	}
	st.mu.RLock()
	cur := st.current
	st.mu.RUnlock()
	out := &Ranking{Market: market, Items: []RankItem{}}
	if cur != nil {
		snapshot := *cur
		// 复制一份再填名次，不改共享的那份
		snapshot.Items = append([]RankItem(nil), cur.Items...)
		for i := range snapshot.Items {
			snapshot.Items[i].Rank = i + 1
			snapshot.Items[i].Metrics = nil
		}
		out = &snapshot
	}
	out.Total = len(out.Items)
	if st.busy.Load() {
		out.Building = &RankProgress{Done: int(st.done.Load()), Total: int(st.total.Load())}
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

// PreviewRanking 未登录时的预览：只给整份榜单的最后 n 家（名次保留，如共 500 家时给 491–500），其余要登录才能看。
// HideTopRanking 登录但不是会员：去掉前 n 名（会员专享），其余照常给。
func HideTopRanking(r *Ranking, n int) *Ranking {
	out := *r
	out.LockedTop = min(n, len(r.Items))
	out.Items = append([]RankItem(nil), r.Items[out.LockedTop:]...)
	return &out
}

func PreviewRanking(r *Ranking, n int) *Ranking {
	out := *r
	out.Locked = true
	start := max(0, len(r.Items)-n)
	out.Items = append([]RankItem(nil), r.Items[start:]...)
	return &out
}
