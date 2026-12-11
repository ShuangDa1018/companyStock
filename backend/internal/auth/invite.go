package auth

import (
	"context"
	"crypto/rand"
	"errors"
	"log"
	"math/big"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

// 邀请：每个账号有一个邀请码（第一次打开邀请页时生成），分享链接 /?ref=邀请码。
// 前端看到 ?ref= 就写进 Cookie wp_ref（30 天）；之后谁用这个浏览器新注册（邮箱或 Google），
// 就记为被邀请，邀请人会员 +7 天。老账号再登录不算，一个新账号只算一次。

const (
	refCookie        = "wp_ref"
	InviteRewardDays = 7
	inviteAlphabet   = "23456789abcdefghjkmnpqrstuvwxyz" // 去掉 0 1 i l o 这类容易看错的
	inviteCodeLen    = 8
)

// Invitee 我邀请的人（邮箱打码）。
type Invitee struct {
	Email     string    `json:"email"`
	CreatedAt time.Time `json:"createdAt"`
}

// InviteInfo 邀请页数据。
type InviteInfo struct {
	Code       string    `json:"code"`
	Count      int       `json:"count"`      // 一共邀请成功几人
	RewardDays int       `json:"rewardDays"` // 每邀请一人奖励天数
	Recent     []Invitee `json:"recent"`     // 最近 20 个
}

func newInviteCode() string {
	b := make([]byte, inviteCodeLen)
	n := big.NewInt(int64(len(inviteAlphabet)))
	for i := range b {
		k, _ := rand.Int(rand.Reader, n)
		b[i] = inviteAlphabet[k.Int64()]
	}
	return string(b)
}

func validInviteCode(code string) bool {
	if len(code) != inviteCodeLen {
		return false
	}
	for _, c := range code {
		if !strings.ContainsRune(inviteAlphabet, c) {
			return false
		}
	}
	return true
}

// maskEmail ab***@gmail.com
func maskEmail(email string) string {
	name, domain, ok := strings.Cut(email, "@")
	if !ok {
		return "***"
	}
	keep := min(2, len(name))
	return name[:keep] + "***@" + domain
}

// GetInvite 取（必要时生成）自己的邀请码和邀请记录。
func GetInvite(ctx context.Context, userID int64) (*InviteInfo, error) {
	code, err := store.inviteCode(ctx, userID)
	if err != nil {
		return nil, err
	}
	count, recent, err := store.invitees(ctx, userID, 20)
	if err != nil {
		return nil, err
	}
	for i := range recent {
		recent[i].Email = maskEmail(recent[i].Email)
	}
	if recent == nil {
		recent = []Invitee{}
	}
	return &InviteInfo{Code: code, Count: count, RewardDays: InviteRewardDays, Recent: recent}, nil
}

// rewardInviter 新账号刚建好时调用：有有效邀请码就记下邀请人并给他加会员。失败只记日志，不影响注册。
func rewardInviter(ctx context.Context, w http.ResponseWriter, r *http.Request, invitee *User) {
	c, err := r.Cookie(refCookie)
	if err != nil {
		return
	}
	http.SetCookie(w, &http.Cookie{Name: refCookie, Path: "/", MaxAge: -1})
	code := strings.ToLower(strings.TrimSpace(c.Value))
	if !validInviteCode(code) {
		return
	}
	inviter, err := store.userByInviteCode(ctx, code)
	if err != nil || inviter == nil || inviter.ID == invitee.ID || inviter.Disabled {
		if err != nil {
			log.Printf("[invite] 查邀请码: %v", err)
		}
		return
	}
	ok, err := store.setInvitedBy(ctx, invitee.ID, inviter.ID)
	if err != nil || !ok {
		if err != nil {
			log.Printf("[invite] 记录邀请: %v", err)
		}
		return
	}
	until, err := store.extendMember(ctx, inviter.ID, 0, InviteRewardDays)
	if err != nil {
		log.Printf("[invite] 给 %d 加会员: %v", inviter.ID, err)
		return
	}
	log.Printf("[invite] 用户 %d 邀请了 %d，会员延到 %s", inviter.ID, invitee.ID, formatUntil(until))
}

// ---- Postgres ----

func (s *pgStore) inviteCode(ctx context.Context, id int64) (string, error) {
	for range 5 {
		var code string
		err := s.pool.QueryRow(ctx,
			`UPDATE users SET invite_code = coalesce(invite_code, $2) WHERE id = $1 RETURNING invite_code`,
			id, newInviteCode()).Scan(&code)
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			continue // 撞码了，换一个
		}
		if errors.Is(err, pgx.ErrNoRows) {
			return "", ErrNoUser
		}
		return code, err
	}
	return "", errors.New("生成邀请码失败")
}

func (s *pgStore) userByInviteCode(ctx context.Context, code string) (*User, error) {
	return s.one(ctx, "invite_code = $1", code)
}

func (s *pgStore) setInvitedBy(ctx context.Context, id, inviter int64) (bool, error) {
	tag, err := s.pool.Exec(ctx, `UPDATE users SET invited_by = $2 WHERE id = $1 AND invited_by IS NULL AND id <> $2`, id, inviter)
	return tag.RowsAffected() == 1, err
}

func (s *pgStore) invitees(ctx context.Context, id int64, limit int) (int, []Invitee, error) {
	var count int
	if err := s.pool.QueryRow(ctx, `SELECT count(*) FROM users WHERE invited_by = $1`, id).Scan(&count); err != nil {
		return 0, nil, err
	}
	rows, err := s.pool.Query(ctx, `SELECT email, created_at FROM users WHERE invited_by = $1 ORDER BY created_at DESC LIMIT $2`, id, limit)
	if err != nil {
		return 0, nil, err
	}
	list, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (Invitee, error) {
		var v Invitee
		return v, row.Scan(&v.Email, &v.CreatedAt)
	})
	return count, list, err
}

// extendMember 原子地延长会员：从“现在”和“现有到期日”中较晚的一个起算；永久会员不变。
func (s *pgStore) extendMember(ctx context.Context, id int64, months, days int) (*time.Time, error) {
	return extendMemberTx(ctx, s.pool, id, months, days)
}

type querier interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

func extendMemberTx(ctx context.Context, q querier, id int64, months, days int) (*time.Time, error) {
	var until *time.Time
	err := q.QueryRow(ctx, `
		UPDATE users SET member_until = CASE
			WHEN member_until >= $4 THEN member_until
			ELSE greatest(coalesce(member_until, now()), now()) + make_interval(months => $2, days => $3)
		END
		WHERE id = $1 RETURNING member_until`, id, months, days, MemberForever).Scan(&until)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNoUser
	}
	return until, err
}

// ---- 内存 ----

func (s *memStore) inviteCode(_ context.Context, id int64) (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	u := s.users[id]
	if u == nil {
		return "", ErrNoUser
	}
	for u.InviteCode == "" {
		code, taken := newInviteCode(), false
		for _, o := range s.users {
			taken = taken || o.InviteCode == code
		}
		if !taken {
			u.InviteCode = code
		}
	}
	return u.InviteCode, nil
}

func (s *memStore) userByInviteCode(_ context.Context, code string) (*User, error) {
	return s.find(func(u *User) bool { return u.InviteCode == code }), nil
}

func (s *memStore) setInvitedBy(_ context.Context, id, inviter int64) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	u := s.users[id]
	if u == nil || u.InvitedBy != 0 || id == inviter {
		return false, nil
	}
	u.InvitedBy = inviter
	return true, nil
}

func (s *memStore) invitees(_ context.Context, id int64, limit int) (int, []Invitee, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	var list []Invitee
	for _, u := range s.users {
		if u.InvitedBy == id {
			list = append(list, Invitee{Email: u.Email, CreatedAt: u.CreatedAt})
		}
	}
	count := len(list)
	sortByTimeDesc(list, func(v Invitee) time.Time { return v.CreatedAt })
	if len(list) > limit {
		list = list[:limit]
	}
	return count, list, nil
}

func (s *memStore) extendMember(_ context.Context, id int64, months, days int) (*time.Time, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	u := s.users[id]
	if u == nil {
		return nil, ErrNoUser
	}
	u.MemberUntil = extendFrom(u.MemberUntil, months, days)
	t := *u.MemberUntil
	return &t, nil
}

func extendFrom(cur *time.Time, months, days int) *time.Time {
	base := time.Now()
	if cur != nil && !cur.Before(MemberForever) {
		t := *cur
		return &t
	}
	if cur != nil && cur.After(base) {
		base = *cur
	}
	t := base.AddDate(0, months, days)
	return &t
}
