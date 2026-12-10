package auth

import (
	"context"
	"errors"
	"strconv"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

// User 一个账号。PasswordHash 为空表示只用第三方登录、没设过密码。
type User struct {
	ID           int64
	Email        string // 小写
	Name         string
	PasswordHash string
	GoogleSub    string // Google 账号的唯一 ID，没绑定时为空
	CreatedAt    time.Time
}

var errEmailTaken = errors.New("email taken")

type userStore interface {
	userByEmail(ctx context.Context, email string) (*User, error)
	userByID(ctx context.Context, id int64) (*User, error)
	userByGoogle(ctx context.Context, sub string) (*User, error)
	createUser(ctx context.Context, u *User) error // 邮箱已存在时返回 errEmailTaken
	setGoogle(ctx context.Context, id int64, sub string) error
	createSession(ctx context.Context, tokenHash string, userID int64, expires time.Time) error
	sessionUser(ctx context.Context, tokenHash string) (int64, error) // 不存在或过期返回 0
	deleteSession(ctx context.Context, tokenHash string) error
}

// ---- Postgres ----

const schemaSQL = `
CREATE TABLE IF NOT EXISTS users (
	id            bigserial PRIMARY KEY,
	email         text NOT NULL UNIQUE,
	name          text NOT NULL DEFAULT '',
	password_hash text NOT NULL DEFAULT '',
	google_sub    text UNIQUE,
	created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
	token_hash text PRIMARY KEY,
	user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	expires_at timestamptz NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
DELETE FROM sessions WHERE expires_at < now();`

type pgStore struct{ pool *pgxpool.Pool }

func newPgStore(ctx context.Context, pool *pgxpool.Pool) (*pgStore, error) {
	if _, err := pool.Exec(ctx, schemaSQL); err != nil {
		return nil, err
	}
	return &pgStore{pool: pool}, nil
}

const userCols = `id, email, name, password_hash, coalesce(google_sub, ''), created_at`

func (s *pgStore) one(ctx context.Context, where string, arg any) (*User, error) {
	u := &User{}
	err := s.pool.QueryRow(ctx, `SELECT `+userCols+` FROM users WHERE `+where, arg).
		Scan(&u.ID, &u.Email, &u.Name, &u.PasswordHash, &u.GoogleSub, &u.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	return u, err
}

func (s *pgStore) userByEmail(ctx context.Context, email string) (*User, error) {
	return s.one(ctx, "email = $1", email)
}
func (s *pgStore) userByID(ctx context.Context, id int64) (*User, error) {
	return s.one(ctx, "id = $1", id)
}
func (s *pgStore) userByGoogle(ctx context.Context, sub string) (*User, error) {
	return s.one(ctx, "google_sub = $1", sub)
}

func (s *pgStore) createUser(ctx context.Context, u *User) error {
	var google any
	if u.GoogleSub != "" {
		google = u.GoogleSub
	}
	err := s.pool.QueryRow(ctx,
		`INSERT INTO users (email, name, password_hash, google_sub) VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
		u.Email, u.Name, u.PasswordHash, google,
	).Scan(&u.ID, &u.CreatedAt)
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return errEmailTaken
	}
	return err
}

func (s *pgStore) setGoogle(ctx context.Context, id int64, sub string) error {
	_, err := s.pool.Exec(ctx, `UPDATE users SET google_sub = $2 WHERE id = $1`, id, sub)
	return err
}

func (s *pgStore) createSession(ctx context.Context, tokenHash string, userID int64, expires time.Time) error {
	_, err := s.pool.Exec(ctx, `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
		tokenHash, userID, expires)
	return err
}

func (s *pgStore) sessionUser(ctx context.Context, tokenHash string) (int64, error) {
	var id int64
	err := s.pool.QueryRow(ctx, `SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now()`, tokenHash).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil
	}
	return id, err
}

func (s *pgStore) deleteSession(ctx context.Context, tokenHash string) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM sessions WHERE token_hash = $1`, tokenHash)
	return err
}

// ---- 内存（没配 DATABASE_URL 时用，重启即丢） ----

type memSession struct {
	userID  int64
	expires time.Time
}

type memStore struct {
	mu       sync.Mutex
	nextID   int64
	users    map[int64]*User
	sessions map[string]memSession
}

func newMemStore() *memStore {
	return &memStore{users: map[int64]*User{}, sessions: map[string]memSession{}}
}

func (s *memStore) find(match func(*User) bool) *User {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, u := range s.users {
		if match(u) {
			copy := *u
			return &copy
		}
	}
	return nil
}

func (s *memStore) userByEmail(_ context.Context, email string) (*User, error) {
	return s.find(func(u *User) bool { return u.Email == email }), nil
}
func (s *memStore) userByID(_ context.Context, id int64) (*User, error) {
	return s.find(func(u *User) bool { return u.ID == id }), nil
}
func (s *memStore) userByGoogle(_ context.Context, sub string) (*User, error) {
	return s.find(func(u *User) bool { return u.GoogleSub != "" && u.GoogleSub == sub }), nil
}

func (s *memStore) createUser(_ context.Context, u *User) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, other := range s.users {
		if other.Email == u.Email {
			return errEmailTaken
		}
	}
	s.nextID++
	u.ID, u.CreatedAt = s.nextID, time.Now()
	copy := *u
	s.users[u.ID] = &copy
	return nil
}

func (s *memStore) setGoogle(_ context.Context, id int64, sub string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if u := s.users[id]; u != nil {
		u.GoogleSub = sub
		return nil
	}
	return errors.New("no user " + strconv.FormatInt(id, 10))
}

func (s *memStore) createSession(_ context.Context, tokenHash string, userID int64, expires time.Time) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.sessions[tokenHash] = memSession{userID, expires}
	return nil
}

func (s *memStore) sessionUser(_ context.Context, tokenHash string) (int64, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sess, ok := s.sessions[tokenHash]
	if !ok || time.Now().After(sess.expires) {
		return 0, nil
	}
	return sess.userID, nil
}

func (s *memStore) deleteSession(_ context.Context, tokenHash string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.sessions, tokenHash)
	return nil
}
