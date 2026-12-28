package market

import (
	"context"
	"encoding/json"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
)

// chainRecord 一家公司的 AI 产业链分析。Key 是 secid。
type chainRecord struct {
	Key       string
	Status    string          // ok：有结果；failed：调用失败
	Data      json.RawMessage // CompanyChain 的 JSON，Status 为 ok 时有
	Model     string
	Basis     string // 依据，例如 “10-K 2026-02-25 · 联网搜索”
	Error     string
	UpdatedAt time.Time
}

// 多久后重新生成：供应商、客户、业务占比按财报变化，按季度刷新；失败的隔天重试。
func (r *chainRecord) stale(now time.Time) bool {
	age := now.Sub(r.UpdatedAt)
	if r.Status == "ok" {
		return age > 90*24*time.Hour
	}
	return age > 24*time.Hour
}

type chainStore interface {
	getChain(ctx context.Context, key string) (*chainRecord, error)
	putChain(ctx context.Context, rec *chainRecord) error
}

const chainTableSQL = `
CREATE TABLE IF NOT EXISTS ai_chains (
	key        text PRIMARY KEY,
	status     text NOT NULL,
	data       jsonb,
	model      text NOT NULL DEFAULT '',
	basis      text NOT NULL DEFAULT '',
	error      text NOT NULL DEFAULT '',
	updated_at timestamptz NOT NULL DEFAULT now()
)`

func (s *pgStore) getChain(ctx context.Context, key string) (*chainRecord, error) {
	rec := &chainRecord{Key: key}
	var data []byte
	err := s.pool.QueryRow(ctx,
		`SELECT status, data, model, basis, error, updated_at FROM ai_chains WHERE key = $1`, key,
	).Scan(&rec.Status, &data, &rec.Model, &rec.Basis, &rec.Error, &rec.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	rec.Data = data
	return rec, nil
}

func (s *pgStore) putChain(ctx context.Context, rec *chainRecord) error {
	var data any
	if len(rec.Data) > 0 {
		data = []byte(rec.Data)
	}
	_, err := s.pool.Exec(ctx, `
		INSERT INTO ai_chains (key, status, data, model, basis, error, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		ON CONFLICT (key) DO UPDATE SET status = $2, data = $3, model = $4, basis = $5, error = $6, updated_at = $7`,
		rec.Key, rec.Status, data, rec.Model, rec.Basis, rec.Error, rec.UpdatedAt)
	return err
}

func (s *memStore) getChain(_ context.Context, key string) (*chainRecord, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	rec, ok := s.chains[key]
	if !ok {
		return nil, nil
	}
	return &rec, nil
}

func (s *memStore) putChain(_ context.Context, rec *chainRecord) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.chains[rec.Key] = *rec
	return nil
}
