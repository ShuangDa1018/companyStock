package market

import (
	"context"
	"errors"
	"log"
	"os"
	"sync"
	"time"
)

var (
	mem                  = newMemStore()
	store   rivalStore   = mem
	ranks   rankingStore = mem
	chains  chainStore   = mem
	genMu   sync.Mutex
	genBusy = map[string]bool{}
	// 同时只跑一个生成任务：每个都要查 SEC、调模型、再逐个搜索校验，并发高了容易被数据源限流
	genSlot = make(chan struct{}, 1)
	// 后台任务的根 context，Close 时取消
	bgCtx, bgCancel = context.WithCancel(context.Background())
)

// Setup 启动时初始化：有 DATABASE_URL 用 Postgres 存 AI 竞品，否则存内存（重启即丢）。
func Setup(ctx context.Context) error {
	if url := os.Getenv("DATABASE_URL"); url != "" {
		pg, err := newPgStore(ctx, url)
		if err != nil {
			return err
		}
		store, ranks, chains = pg, pg, pg
		log.Printf("[rivals] 使用 Postgres 存储")
	} else {
		log.Printf("[rivals] 未设置 DATABASE_URL，AI 竞品只存在内存里")
	}
	if !aiEnabled() {
		log.Printf("[rivals] 未设置 ANTHROPIC_API_KEY / GEMINI_API_KEY，不生成 AI 竞品和产业链，只用人工整理表和行业分类")
	} else {
		log.Printf("[rivals] AI 竞品已开启，模型 %s", rivalModel())
	}
	startRanking()
	return nil
}

// UseDatabase 只连 Postgres、不启动排行榜等后台任务，给命令行工具用。
func UseDatabase(ctx context.Context) error {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		return errors.New("没有设置 DATABASE_URL")
	}
	pg, err := newPgStore(ctx, url)
	if err != nil {
		return err
	}
	store, ranks, chains = pg, pg, pg
	return nil
}

// Close 退出时释放。
func Close() {
	bgCancel()
	store.close()
}

// RivalSet 竞品列表与来源。Items 为空表示没有，调用方退回行业分类。
type RivalSet struct {
	Items     []Rival
	Source    string // 写到 Board.Source
	Generated string // 写到 Board.Generated（AI 生成日期，人工整理为空）
}

// RivalsFor 返回一家公司的直接竞争对手。
// 顺序：人工整理表 → 已存的 AI 结果 → 都没有时返回空（调用方退回行业分类），
// 并在后台生成一次，下次访问即可用。AI 结果过期时照常返回旧的，同时后台刷新。
// 美股对手 ID 是代码（AMD），A 股、港股是 secid（0.300014）。
func RivalsFor(ctx context.Context, id *Identity, company *Company) RivalSet {
	key := id.Secid
	if id.Kind == KindUS {
		key = id.Code
	}
	if list, ok := curatedRivals[key]; ok && len(list) > 0 {
		return RivalSet{Items: list, Source: "按主营业务整理"}
	}
	rec, err := store.get(ctx, key)
	if err != nil {
		log.Printf("[rivals] 读取 %s 失败：%v", key, err)
		return RivalSet{}
	}
	if rec == nil || rec.stale(time.Now()) {
		startGenerate(key, id, company)
	}
	if rec == nil || rec.Status != "ok" || len(rec.Items) == 0 {
		return RivalSet{}
	}
	return RivalSet{
		Items:     rec.Items,
		Source:    "AI 整理",
		Generated: rec.UpdatedAt.In(shanghai()).Format("2006-01-02"),
	}
}

// startGenerate 后台生成；同一家公司同时只有一个任务。公司资料取不到时不生成（没有可依据的信息）。
func startGenerate(key string, id *Identity, company *Company) {
	if !aiEnabled() || company == nil {
		return
	}
	genMu.Lock()
	if genBusy[key] {
		genMu.Unlock()
		return
	}
	genBusy[key] = true
	genMu.Unlock()

	go func() {
		defer func() {
			genMu.Lock()
			delete(genBusy, key)
			genMu.Unlock()
		}()
		select {
		case genSlot <- struct{}{}:
			defer func() { <-genSlot }()
		case <-bgCtx.Done():
			return
		}
		ctx, cancel := context.WithTimeout(bgCtx, 5*time.Minute)
		defer cancel()
		started := time.Now()
		rec := generateRivals(ctx, key, id, company)
		if err := store.put(ctx, rec); err != nil {
			log.Printf("[rivals] 保存 %s 失败：%v", key, err)
			return
		}
		ids := make([]string, 0, len(rec.Items))
		for _, r := range rec.Items {
			ids = append(ids, r.ID)
		}
		log.Printf("[rivals] %s 生成完成 status=%s %v basis=%q err=%q 用时 %s",
			key, rec.Status, ids, rec.Basis, rec.Error, time.Since(started).Round(time.Second))
	}()
}

var (
	shanghaiOnce sync.Once
	shanghaiLoc  *time.Location
)

func shanghai() *time.Location {
	shanghaiOnce.Do(func() {
		loc, err := time.LoadLocation("Asia/Shanghai")
		if err != nil {
			loc = time.FixedZone("CST", 8*3600)
		}
		shanghaiLoc = loc
	})
	return shanghaiLoc
}
