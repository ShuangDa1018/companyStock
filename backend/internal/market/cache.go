package market

import (
	"container/list"
	"context"
	"sync"
	"time"
)

// 服务端内存缓存，对应 server/lib/cache.ts：
//   - TTL 过期
//   - 条目上限，淘汰最久未用的
//   - 同 key 并发请求合并，上游只请求一次
//   - 失败结果不缓存

const maxEntries = 500

type entry struct {
	key  string
	at   time.Time
	ttl  time.Duration
	data any
}

type call struct {
	done chan struct{}
	data any
	err  error
}

var (
	cacheMu  sync.Mutex
	lru      = list.New()
	index    = map[string]*list.Element{}
	inflight = map[string]*call{}
)

// Cached 命中返回缓存；否则调用 load，成功后缓存 ttl。
// load 使用独立的 context，避免第一个请求方取消时连累其他等待者。
func Cached[T any](ctx context.Context, key string, ttl time.Duration, load func(ctx context.Context) (T, error)) (T, error) {
	cacheMu.Lock()
	if el, ok := index[key]; ok {
		e := el.Value.(*entry)
		if time.Since(e.at) < e.ttl {
			lru.MoveToBack(el)
			cacheMu.Unlock()
			return e.data.(T), nil
		}
	}
	if c, ok := inflight[key]; ok {
		cacheMu.Unlock()
		return wait[T](ctx, c)
	}
	c := &call{done: make(chan struct{})}
	inflight[key] = c
	cacheMu.Unlock()

	go func() {
		loadCtx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
		defer cancel()
		data, err := load(loadCtx)
		c.data, c.err = data, err
		cacheMu.Lock()
		delete(inflight, key)
		if err == nil {
			if el, ok := index[key]; ok {
				lru.Remove(el)
			}
			index[key] = lru.PushBack(&entry{key: key, at: time.Now(), ttl: ttl, data: data})
			for lru.Len() > maxEntries {
				oldest := lru.Front()
				lru.Remove(oldest)
				delete(index, oldest.Value.(*entry).key)
			}
		}
		cacheMu.Unlock()
		close(c.done)
	}()
	return wait[T](ctx, c)
}

func wait[T any](ctx context.Context, c *call) (T, error) {
	select {
	case <-c.done:
		if c.err != nil {
			var z T
			return z, c.err
		}
		return c.data.(T), nil
	case <-ctx.Done():
		var z T
		return z, ctx.Err()
	}
}
