package auth

import (
	"context"
	"errors"
	"os"
	"sort"
	"strconv"
	"strings"
	"time"
)

// 后台管理：管理员名单、用户列表、用户统计、停用账号。
//
// 管理员由环境变量 ADMIN_EMAILS 指定（逗号分隔，不区分大小写），不存库：
// 改名单只要改配置重启，库被改也提不了权。

// IsAdmin 是否管理员。停用的账号不算。
func IsAdmin(u *User) bool {
	if u == nil || u.Disabled {
		return false
	}
	for _, email := range strings.Split(os.Getenv("ADMIN_EMAILS"), ",") {
		if e := strings.ToLower(strings.TrimSpace(email)); e != "" && e == u.Email {
			return true
		}
	}
	return false
}

// AdminUser 后台用户列表的一行。
type AdminUser struct {
	ID          int64      `json:"id"`
	Email       string     `json:"email"`
	Name        string     `json:"name"`
	HasPassword bool       `json:"hasPassword"`
	HasGoogle   bool       `json:"hasGoogle"`
	Disabled    bool       `json:"disabled"`
	IsAdmin     bool       `json:"isAdmin"`
	CreatedAt   time.Time  `json:"createdAt"`
	LastLogin   *time.Time `json:"lastLogin"`   // 最近一次建立会话的时间
	Sessions    int        `json:"sessions"`    // 未过期的会话数（大致等于登录着的设备数）
	MemberUntil *time.Time `json:"memberUntil"` // 会员到期时间，可能已过期
	Member      bool       `json:"member"`      // 现在是否有效会员
}

// UserStats 用户概况。
type UserStats struct {
	Total    int `json:"total"`
	New7     int `json:"new7"`
	New30    int `json:"new30"`
	Active7  int `json:"active7"` // 7 天内登录过
	Online   int `json:"online"`  // 有未过期会话
	Disabled int `json:"disabled"`
	Google   int `json:"google"`
	Members  int `json:"members"` // 有效会员
	// 最近 30 天每天的新注册数，按日期升序（UTC）
	Daily []DayCount `json:"daily"`
}

type DayCount struct {
	Date  string `json:"date"`
	Count int    `json:"count"`
}

// UserPage 分页结果。
type UserPage struct {
	Items []AdminUser `json:"items"`
	Total int         `json:"total"`
}

// UserFilter 用户列表筛选：all / member（有效会员）/ disabled
type UserFilter string

func ListUsers(ctx context.Context, q string, filter UserFilter, offset, limit int) (*UserPage, error) {
	items, total, err := store.listUsers(ctx, strings.ToLower(strings.TrimSpace(q)), filter, offset, limit)
	if err != nil {
		return nil, err
	}
	now := time.Now()
	for i := range items {
		u := &User{Email: items[i].Email, Disabled: items[i].Disabled, MemberUntil: items[i].MemberUntil}
		items[i].IsAdmin = IsAdmin(u)
		items[i].Member = IsMember(u, now)
	}
	return &UserPage{Items: items, Total: total}, nil
}

func Stats(ctx context.Context) (UserStats, error) {
	st, err := store.userStats(ctx)
	if err != nil {
		return st, err
	}
	st.Daily = fillDays(st.Daily, 30)
	return st, nil
}

var ErrSelf = errors.New("不能停用自己")

// SetDisabled 停用 / 启用账号。by 是执行操作的管理员。
func SetDisabled(ctx context.Context, by *User, id int64, disabled bool) error {
	if by != nil && by.ID == id && disabled {
		return ErrSelf
	}
	return store.setDisabled(ctx, id, disabled)
}

// fillDays 补齐没有注册的日期（计数为 0）。
func fillDays(in []DayCount, days int) []DayCount {
	got := map[string]int{}
	for _, d := range in {
		got[d.Date] = d.Count
	}
	out := make([]DayCount, 0, days)
	today := time.Now().UTC()
	for i := days - 1; i >= 0; i-- {
		date := today.AddDate(0, 0, -i).Format("2006-01-02")
		out = append(out, DayCount{Date: date, Count: got[date]})
	}
	return out
}

// ---- Postgres ----

func (s *pgStore) listUsers(ctx context.Context, q string, filter UserFilter, offset, limit int) ([]AdminUser, int, error) {
	conds, args := []string{}, []any{}
	if q != "" {
		args = append(args, "%"+likeEscape(q)+"%")
		conds = append(conds, `(u.email LIKE $1 OR lower(u.name) LIKE $1)`)
	}
	switch filter {
	case "member":
		conds = append(conds, `NOT u.disabled AND u.member_until > now()`)
	case "disabled":
		conds = append(conds, `u.disabled`)
	}
	where := ""
	if len(conds) > 0 {
		where = "WHERE " + strings.Join(conds, " AND ")
	}
	var total int
	if err := s.pool.QueryRow(ctx, `SELECT count(*) FROM users u `+where, args...).Scan(&total); err != nil {
		return nil, 0, err
	}
	n := len(args)
	rows, err := s.pool.Query(ctx, `
		SELECT u.id, u.email, u.name, u.password_hash <> '', u.google_sub IS NOT NULL, u.disabled, u.created_at, u.member_until,
		       max(se.created_at), count(se.token_hash) FILTER (WHERE se.expires_at > now())
		FROM users u LEFT JOIN sessions se ON se.user_id = u.id
		`+where+`
		GROUP BY u.id
		ORDER BY u.created_at DESC
		OFFSET $`+strconv.Itoa(n+1)+` LIMIT $`+strconv.Itoa(n+2), append(args, offset, limit)...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	items := []AdminUser{}
	for rows.Next() {
		var u AdminUser
		if err := rows.Scan(&u.ID, &u.Email, &u.Name, &u.HasPassword, &u.HasGoogle, &u.Disabled, &u.CreatedAt, &u.MemberUntil, &u.LastLogin, &u.Sessions); err != nil {
			return nil, 0, err
		}
		items = append(items, u)
	}
	return items, total, rows.Err()
}

func (s *pgStore) userStats(ctx context.Context) (UserStats, error) {
	var st UserStats
	err := s.pool.QueryRow(ctx, `
		SELECT count(*),
		       count(*) FILTER (WHERE created_at > now() - interval '7 days'),
		       count(*) FILTER (WHERE created_at > now() - interval '30 days'),
		       count(*) FILTER (WHERE disabled),
		       count(*) FILTER (WHERE google_sub IS NOT NULL),
		       count(*) FILTER (WHERE NOT disabled AND member_until > now()),
		       (SELECT count(DISTINCT user_id) FROM sessions WHERE created_at > now() - interval '7 days'),
		       (SELECT count(DISTINCT user_id) FROM sessions WHERE expires_at > now())
		FROM users`).Scan(&st.Total, &st.New7, &st.New30, &st.Disabled, &st.Google, &st.Members, &st.Active7, &st.Online)
	if err != nil {
		return st, err
	}
	rows, err := s.pool.Query(ctx, `
		SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD'), count(*)
		FROM users WHERE created_at > now() - interval '30 days' GROUP BY 1`)
	if err != nil {
		return st, err
	}
	defer rows.Close()
	for rows.Next() {
		var d DayCount
		if err := rows.Scan(&d.Date, &d.Count); err != nil {
			return st, err
		}
		st.Daily = append(st.Daily, d)
	}
	return st, rows.Err()
}

func (s *pgStore) setDisabled(ctx context.Context, id int64, disabled bool) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	tag, err := tx.Exec(ctx, `UPDATE users SET disabled = $2 WHERE id = $1`, id, disabled)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNoUser
	}
	if disabled {
		if _, err := tx.Exec(ctx, `DELETE FROM sessions WHERE user_id = $1`, id); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

var ErrNoUser = errors.New("没有这个用户")

func likeEscape(s string) string {
	return strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(s)
}

// ---- 内存 ----

func (s *memStore) listUsers(_ context.Context, q string, filter UserFilter, offset, limit int) ([]AdminUser, int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	all := []AdminUser{}
	now := time.Now()
	for _, u := range s.users {
		if q != "" && !strings.Contains(u.Email, q) && !strings.Contains(strings.ToLower(u.Name), q) {
			continue
		}
		if (filter == "member" && !IsMember(u, now)) || (filter == "disabled" && !u.Disabled) {
			continue
		}
		row := AdminUser{
			ID: u.ID, Email: u.Email, Name: u.Name, HasPassword: u.PasswordHash != "", HasGoogle: u.GoogleSub != "",
			Disabled: u.Disabled, CreatedAt: u.CreatedAt, MemberUntil: u.MemberUntil,
		}
		for _, sess := range s.sessions {
			if sess.userID == u.ID && now.Before(sess.expires) {
				row.Sessions++
				created := sess.expires.Add(-sessionTTL)
				if row.LastLogin == nil || created.After(*row.LastLogin) {
					row.LastLogin = &created
				}
			}
		}
		all = append(all, row)
	}
	sort.Slice(all, func(i, j int) bool { return all[i].CreatedAt.After(all[j].CreatedAt) })
	total := len(all)
	if offset > total {
		offset = total
	}
	end := min(total, offset+limit)
	return all[offset:end], total, nil
}

func (s *memStore) userStats(_ context.Context) (UserStats, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	var st UserStats
	now := time.Now()
	days := map[string]int{}
	for _, u := range s.users {
		st.Total++
		age := now.Sub(u.CreatedAt)
		if age < 7*24*time.Hour {
			st.New7++
		}
		if age < 30*24*time.Hour {
			st.New30++
			days[u.CreatedAt.UTC().Format("2006-01-02")]++
		}
		if u.Disabled {
			st.Disabled++
		}
		if u.GoogleSub != "" {
			st.Google++
		}
		if IsMember(u, now) {
			st.Members++
		}
	}
	online, active := map[int64]bool{}, map[int64]bool{}
	for _, sess := range s.sessions {
		if now.Before(sess.expires) {
			online[sess.userID] = true
			if now.Sub(sess.expires.Add(-sessionTTL)) < 7*24*time.Hour {
				active[sess.userID] = true
			}
		}
	}
	st.Online, st.Active7 = len(online), len(active)
	for date, n := range days {
		st.Daily = append(st.Daily, DayCount{date, n})
	}
	return st, nil
}

func (s *memStore) setDisabled(_ context.Context, id int64, disabled bool) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	u := s.users[id]
	if u == nil {
		return ErrNoUser
	}
	u.Disabled = disabled
	if disabled {
		for token, sess := range s.sessions {
			if sess.userID == id {
				delete(s.sessions, token)
			}
		}
	}
	return nil
}
