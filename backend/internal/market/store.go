package market

import (
	"context"
	"encoding/json"
	"errors"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// rivalRecord 一家公司的 AI 竞品结果。Key 与人工表一致：美股是代码，A 股、港股是 secid。
type rivalRecord struct {
	Key       string
	Kind      MarketKind
	Status    string  // ok：有结果；empty：AI 给的都没通过校验；failed：调用失败
	Items     []Rival // Status 为 ok 时非空
	Model     string
	Basis     string // 依据，例如 “10-K 2026-02-25”；没有年报时为空
	Error     string
	UpdatedAt time.Time
}

// 结果多久后重新生成：竞争格局变化慢，按季度刷新；失败的隔天重试。
func (r *rivalRecord) stale(now time.Time) bool {
	age := now.Sub(r.UpdatedAt)
	switch r.Status {
	case "ok":
		return age > 90*24*time.Hour
	case "empty":
		return age > 30*24*time.Hour
	default:
		return age > 24*time.Hour
	}
}

type rivalStore interface {
	get(ctx context.Context, key string) (*rivalRecord, error)
	put(ctx context.Context, rec *rivalRecord) error
	close()
}

// rankingStore 每个市场只存最新一份排行榜。
type rankingStore interface {
	getRanking(ctx context.Context, market string) (*Ranking, error)
	putRanking(ctx context.Context, r *Ranking) error
}

// ---- Postgres ----

type pgStore struct{ pool *pgxpool.Pool }

const rivalTableSQL = `
CREATE TABLE IF NOT EXISTS ai_rivals (
	key        text PRIMARY KEY,
	kind       text NOT NULL,
	status     text NOT NULL,
	items      jsonb NOT NULL DEFAULT '[]',
	model      text NOT NULL DEFAULT '',
	basis      text NOT NULL DEFAULT '',
	error      text NOT NULL DEFAULT '',
	updated_at timestamptz NOT NULL DEFAULT now()
)`

func newPgStore(ctx context.Context, url string) (*pgStore, error) {
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		return nil, err
	}
	ping, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	if err := pool.Ping(ping); err != nil {
		pool.Close()
		return nil, err
	}
	for _, sql := range []string{rivalTableSQL, rankingTableSQL, chainTableSQL} {
		if _, err := pool.Exec(ctx, sql); err != nil {
			pool.Close()
			return nil, err
		}
	}
	return &pgStore{pool: pool}, nil
}

func (s *pgStore) get(ctx context.Context, key string) (*rivalRecord, error) {
	rec := &rivalRecord{Key: key}
	var items []byte
	var kind string
	err := s.pool.QueryRow(ctx,
		`SELECT kind, status, items, model, basis, error, updated_at FROM ai_rivals WHERE key = $1`, key,
	).Scan(&kind, &rec.Status, &items, &rec.Model, &rec.Basis, &rec.Error, &rec.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	rec.Kind = MarketKind(kind)
	if err := json.Unmarshal(items, &rec.Items); err != nil {
		return nil, err
	}
	return rec, nil
}

func (s *pgStore) put(ctx context.Context, rec *rivalRecord) error {
	items := rec.Items
	if items == nil {
		items = []Rival{}
	}
	data, err := json.Marshal(items)
	if err != nil {
		return err
	}
	_, err = s.pool.Exec(ctx, `
		INSERT INTO ai_rivals (key, kind, status, items, model, basis, error, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		ON CONFLICT (key) DO UPDATE SET kind = $2, status = $3, items = $4, model = $5, basis = $6, error = $7, updated_at = $8`,
		rec.Key, string(rec.Kind), rec.Status, data, rec.Model, rec.Basis, rec.Error, rec.UpdatedAt)
	return err
}

func (s *pgStore) close() { s.pool.Close() }

const rankingTableSQL = `
CREATE TABLE IF NOT EXISTS rankings (
	market     text PRIMARY KEY,
	data       jsonb NOT NULL,
	updated_at timestamptz NOT NULL DEFAULT now()
)`

func (s *pgStore) getRanking(ctx context.Context, market string) (*Ranking, error) {
	var data []byte
	err := s.pool.QueryRow(ctx, `SELECT data FROM rankings WHERE market = $1`, market).Scan(&data)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var r Ranking
	if err := json.Unmarshal(data, &r); err != nil {
		return nil, err
	}
	return &r, nil
}

func (s *pgStore) putRanking(ctx context.Context, r *Ranking) error {
	data, err := json.Marshal(r)
	if err != nil {
		return err
	}
	_, err = s.pool.Exec(ctx, `
		INSERT INTO rankings (market, data, updated_at) VALUES ($1, $2, now())
		ON CONFLICT (market) DO UPDATE SET data = $2, updated_at = now()`, r.Market, data)
	return err
}

// ---- 内存（没配 DATABASE_URL 时用，重启即丢） ----

type memStore struct {
	mu       sync.Mutex
	data     map[string]rivalRecord
	rankings map[string]*Ranking
	chains   map[string]chainRecord
}

func newMemStore() *memStore {
	return &memStore{data: map[string]rivalRecord{}, rankings: map[string]*Ranking{}, chains: map[string]chainRecord{}}
}

func (s *memStore) get(_ context.Context, key string) (*rivalRecord, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	rec, ok := s.data[key]
	if !ok {
		return nil, nil
	}
	return &rec, nil
}

func (s *memStore) put(_ context.Context, rec *rivalRecord) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.data[rec.Key] = *rec
	return nil
}

func (s *memStore) close() {}

func (s *memStore) getRanking(_ context.Context, market string) (*Ranking, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.rankings[market], nil
}

func (s *memStore) putRanking(_ context.Context, r *Ranking) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.rankings[r.Market] = r
	return nil
}
