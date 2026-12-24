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
	Disabled     bool       // 被管理员停用：登录不了，已有会话失效
	MemberUntil  *time.Time // 会员到期时间；nil 表示不是会员（见 member.go）
	InviteCode   string     // 只有内存存储用；Postgres 里按需查
	InvitedBy    int64      // 只有内存存储用
}

var errEmailTaken = errors.New("email taken")

type userStore interface {
	userByEmail(ctx context.Context, email string) (*User, error)
	userByID(ctx context.Context, id int64) (*User, error)
	userByGoogle(ctx context.Context, sub string) (*User, error)
	createUser(ctx context.Context, u *User) error // 邮箱已存在时返回 errEmailTaken
	setGoogle(ctx context.Context, id int64, sub string) error
	setPassword(ctx context.Context, id int64, hash string) error // 同时删掉该用户所有会话
	createSession(ctx context.Context, tokenHash string, userID int64, expires time.Time) error
	sessionUser(ctx context.Context, tokenHash string) (int64, error) // 不存在或过期返回 0
	deleteSession(ctx context.Context, tokenHash string) error

	// 后台管理用（admin.go）
	listUsers(ctx context.Context, q string, filter UserFilter, offset, limit int) ([]AdminUser, int, error)
	userStats(ctx context.Context) (UserStats, error)
	setDisabled(ctx context.Context, id int64, disabled bool) error // 停用时同时删掉该用户的会话
	setMemberUntil(ctx context.Context, id int64, until *time.Time) error
	extendMember(ctx context.Context, id int64, months, days int) (*time.Time, error)

	// 邀请（invite.go）
	inviteCode(ctx context.Context, id int64) (string, error) // 没有就生成
	userByInviteCode(ctx context.Context, code string) (*User, error)
	setInvitedBy(ctx context.Context, id, inviter int64) (bool, error) // 已有邀请人时返回 false
	invitees(ctx context.Context, id int64, limit int) (int, []Invitee, error)

	// 充值订单（billing.go）
	createOrder(ctx context.Context, o *Order) error // 金额和别的待支付订单撞了返回 errAmountTaken
	orderByID(ctx context.Context, id int64) (*Order, error)
	userOrders(ctx context.Context, userID int64, limit int) ([]Order, error)
	pendingOrders(ctx context.Context) ([]Order, error) // 按下单时间升序
	expireOrders(ctx context.Context) error
	listOrders(ctx context.Context, status string, offset, limit int) (*OrderPage, error)
	payOrder(ctx context.Context, o *Order, txHash, by string, months int) error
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
ALTER TABLE users ADD COLUMN IF NOT EXISTS disabled boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS member_until timestamptz;
DELETE FROM sessions WHERE expires_at < now();`

type pgStore struct{ pool *pgxpool.Pool }

func newPgStore(ctx context.Context, pool *pgxpool.Pool) (*pgStore, error) {
	if _, err := pool.Exec(ctx, schemaSQL); err != nil {
		return nil, err
	}
	if _, err := pool.Exec(ctx, billingSchemaSQL); err != nil {
		return nil, err
	}
	return &pgStore{pool: pool}, nil
}

const userCols = `id, email, name, password_hash, coalesce(google_sub, ''), created_at, disabled, member_until`

func (s *pgStore) one(ctx context.Context, where string, arg any) (*User, error) {
	u := &User{}
	err := s.pool.QueryRow(ctx, `SELECT `+userCols+` FROM users WHERE `+where, arg).
		Scan(&u.ID, &u.Email, &u.Name, &u.PasswordHash, &u.GoogleSub, &u.CreatedAt, &u.Disabled, &u.MemberUntil)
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
		`INSERT INTO users (email, name, password_hash, google_sub, member_until) VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at`,
		u.Email, u.Name, u.PasswordHash, google, u.MemberUntil,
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

func (s *pgStore) setPassword(ctx context.Context, id int64, hash string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if _, err := tx.Exec(ctx, `UPDATE users SET password_hash = $2 WHERE id = $1`, id, hash); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `DELETE FROM sessions WHERE user_id = $1`, id); err != nil {
		return err
	}
	return tx.Commit(ctx)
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
	orders   memOrders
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

func (s *memStore) setPassword(_ context.Context, id int64, hash string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	u := s.users[id]
	if u == nil {
		return errors.New("no user " + strconv.FormatInt(id, 10))
	}
	u.PasswordHash = hash
	for k, sess := range s.sessions {
		if sess.userID == id {
			delete(s.sessions, k)
		}
	}
	return nil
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
