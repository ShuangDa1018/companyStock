package auth

import (
	"context"
	"time"
)

// 会员：users.member_until 记录到期时间，到期自动失效，不需要定时任务。
// 目前只能由管理员在后台设置（以后接支付时，付款成功也调 SetMemberUntil）。

// SignupTrial 新注册账号（邮箱注册或第一次用 Google 登录）送的会员时长，从注册那一刻算起
const SignupTrial = 24 * time.Hour

// withSignupTrial 给即将创建的新账号填上试用会员到期时间
func withSignupTrial(u *User, now time.Time) {
	until := now.Add(SignupTrial)
	u.MemberUntil = &until
}

// MemberForever 永久会员存成这个时间，前端显示“永久”
var MemberForever = time.Date(2099, 12, 31, 23, 59, 59, 0, time.UTC)

// IsMember 现在是否会员。停用的账号不算。
func IsMember(u *User, now time.Time) bool {
	return u != nil && !u.Disabled && u.MemberUntil != nil && u.MemberUntil.After(now)
}

// SetMemberUntil 设置会员到期时间；until 为 nil 表示取消会员。
func SetMemberUntil(ctx context.Context, id int64, until *time.Time) error {
	return store.setMemberUntil(ctx, id, until)
}

func formatUntil(t *time.Time) string {
	if t == nil {
		return ""
	}
	return t.UTC().Format(time.RFC3339)
}

func (s *pgStore) setMemberUntil(ctx context.Context, id int64, until *time.Time) error {
	tag, err := s.pool.Exec(ctx, `UPDATE users SET member_until = $2 WHERE id = $1`, id, until)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNoUser
	}
	return nil
}

func (s *memStore) setMemberUntil(_ context.Context, id int64, until *time.Time) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	u := s.users[id]
	if u == nil {
		return ErrNoUser
	}
	u.MemberUntil = until
	return nil
}

// UserByID 按 ID 取账号（后台延长会员时要读现有到期日）。
func UserByID(ctx context.Context, id int64) (*User, error) {
	return store.userByID(ctx, id)
}
