// Package auth 账号与登录：邮箱 + 密码，以及可选的 Google 登录。
//
// 登录状态放在 HttpOnly Cookie（wp_session）里，值是随机令牌；库里只存令牌的 SHA-256，
// 库泄露也拿不到可用的会话。Cookie 用 SameSite=Lax，写操作只收 JSON，挡住跨站表单提交。
//
// 环境变量：
//
//	DATABASE_URL          有则存 Postgres，没有存内存（重启即丢）
//	GOOGLE_CLIENT_ID      两个都配了才开启 Google 登录
//	GOOGLE_CLIENT_SECRET
//	RESEND_API_KEY        配了才开启邮箱验证码（注册验证、忘记密码），见 email.go
//	PUBLIC_URL            站点对外地址，如 https://example.com；用来拼 Google 回调地址，不配就按请求的 Host 推断
package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"net/mail"
	"os"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

const (
	cookieName  = "wp_session"
	sessionTTL  = 30 * 24 * time.Hour
	minPassword = 8
	maxPassword = 72 // bcrypt 只看前 72 字节
)

var (
	store userStore = newMemStore()
	pool  *pgxpool.Pool
)

// Setup 启动时初始化存储。
func Setup(ctx context.Context) error {
	if url := os.Getenv("DATABASE_URL"); url != "" {
		p, err := pgxpool.New(ctx, url)
		if err != nil {
			return err
		}
		pg, err := newPgStore(ctx, p)
		if err != nil {
			p.Close()
			return err
		}
		pool, store = p, pg
		log.Printf("[auth] 账号存在 Postgres")
	} else {
		log.Printf("[auth] 未设置 DATABASE_URL，账号只存在内存里")
	}
	if googleEnabled() {
		log.Printf("[auth] Google 登录已开启")
	}
	return nil
}

// Close 退出时释放。
func Close() {
	if pool != nil {
		pool.Close()
	}
}

// Register 把 /api/auth/* 挂到 mux 上。
func Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/auth/me", handleMe)
	mux.HandleFunc("POST /api/auth/register", handleRegister)
	mux.HandleFunc("POST /api/auth/login", handleLogin)
	mux.HandleFunc("POST /api/auth/logout", handleLogout)
	mux.HandleFunc("POST /api/auth/email-code", handleEmailCode)
	mux.HandleFunc("POST /api/auth/reset-password", handleResetPassword)
	mux.HandleFunc("GET /api/auth/google", handleGoogleStart)
	mux.HandleFunc("GET /api/auth/google/callback", handleGoogleCallback)
	registerBilling(mux)
}

// ---- 给前端的结构 ----

type publicUser struct {
	ID        int64  `json:"id"`
	Email     string `json:"email"`
	Name      string `json:"name"`
	HasGoogle bool   `json:"hasGoogle"`
	CreatedAt string `json:"createdAt"`
	IsAdmin   bool   `json:"isAdmin,omitempty"`
	// 会员：member 是现在是否有效，memberUntil 是到期时间（RFC3339，不是会员时省略）
	Member      bool   `json:"member"`
	MemberUntil string `json:"memberUntil,omitempty"`
}

func toPublic(u *User) *publicUser {
	if u == nil {
		return nil
	}
	return &publicUser{
		ID: u.ID, Email: u.Email, Name: u.Name, HasGoogle: u.GoogleSub != "",
		CreatedAt: u.CreatedAt.UTC().Format(time.RFC3339), IsAdmin: IsAdmin(u),
		Member: IsMember(u, time.Now()), MemberUntil: formatUntil(u.MemberUntil),
	}
}

type meResponse struct {
	User      *publicUser `json:"user"`
	Providers struct {
		Google bool `json:"google"`
		Email  bool `json:"email"` // 开启了邮箱验证码：注册要填验证码，可以找回密码
	} `json:"providers"`
}

// 错误码给前端翻译成中英文，message 只做兜底
func fail(w http.ResponseWriter, status int, code string) {
	send(w, status, map[string]string{"error": code, "code": code})
}

func send(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

// ---- 会话 ----

func newToken() string {
	b := make([]byte, 32)
	_, _ = rand.Read(b)
	return base64.RawURLEncoding.EncodeToString(b)
}

func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// secure 在 HTTPS 下给 Cookie 加 Secure；本地 http 开发时不加，否则浏览器不存
func secure(r *http.Request) bool {
	return r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https") ||
		strings.HasPrefix(os.Getenv("PUBLIC_URL"), "https://")
}

func startSession(ctx context.Context, w http.ResponseWriter, r *http.Request, u *User) error {
	token := newToken()
	expires := time.Now().Add(sessionTTL)
	if err := store.createSession(ctx, hashToken(token), u.ID, expires); err != nil {
		return err
	}
	http.SetCookie(w, &http.Cookie{
		Name: cookieName, Value: token, Path: "/", Expires: expires, MaxAge: int(sessionTTL.Seconds()),
		HttpOnly: true, Secure: secure(r), SameSite: http.SameSiteLaxMode,
	})
	return nil
}

func clearCookie(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{
		Name: cookieName, Value: "", Path: "/", MaxAge: -1,
		HttpOnly: true, Secure: secure(r), SameSite: http.SameSiteLaxMode,
	})
}

// CurrentUser 读请求里的会话，没登录返回 nil。以后会员接口用它判断权限。
func CurrentUser(r *http.Request) (*User, error) {
	c, err := r.Cookie(cookieName)
	if err != nil || c.Value == "" {
		return nil, nil
	}
	id, err := store.sessionUser(r.Context(), hashToken(c.Value))
	if err != nil || id == 0 {
		return nil, err
	}
	u, err := store.userByID(r.Context(), id)
	if err != nil || u == nil || u.Disabled {
		return nil, err
	}
	return u, nil
}

type ctxKey struct{}

// WithUser 把当前用户（可以是 nil）放进 context，给不直接拿 *http.Request 的处理函数用。
func WithUser(ctx context.Context, u *User) context.Context {
	return context.WithValue(ctx, ctxKey{}, u)
}

// UserFrom 取 WithUser 放进去的用户；没登录返回 nil。
func UserFrom(ctx context.Context) *User {
	u, _ := ctx.Value(ctxKey{}).(*User)
	return u
}

// ---- 处理函数 ----

func handleMe(w http.ResponseWriter, r *http.Request) {
	u, err := CurrentUser(r)
	if err != nil {
		log.Printf("[auth] me: %v", err)
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	var res meResponse
	res.User = toPublic(u)
	res.Providers.Google = googleEnabled()
	res.Providers.Email = emailEnabled()
	send(w, http.StatusOK, res)
}

type credentials struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Name     string `json:"name"`
	Code     string `json:"code"` // 注册时的邮箱验证码（开启邮箱验证时必填）
}

// readJSON 只收 application/json：跨站的 HTML 表单发不出这种请求，配合 SameSite 防 CSRF
func readJSON(w http.ResponseWriter, r *http.Request, out any) bool {
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		fail(w, http.StatusUnsupportedMediaType, "badRequest")
		return false
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4<<10)).Decode(out); err != nil {
		fail(w, http.StatusBadRequest, "badRequest")
		return false
	}
	return true
}

func normalizeEmail(raw string) (string, bool) {
	email := strings.ToLower(strings.TrimSpace(raw))
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || len(email) > 254 || !strings.Contains(email[strings.LastIndex(email, "@"):], ".") {
		return "", false
	}
	return email, true
}

func handleRegister(w http.ResponseWriter, r *http.Request) {
	var in credentials
	if !readJSON(w, r, &in) {
		return
	}
	email, ok := normalizeEmail(in.Email)
	if !ok {
		fail(w, http.StatusBadRequest, "invalidEmail")
		return
	}
	if utf8.RuneCountInString(in.Password) < minPassword || len(in.Password) > maxPassword {
		fail(w, http.StatusBadRequest, "weakPassword")
		return
	}
	if !limiter.allow("register:" + clientIP(r)) {
		fail(w, http.StatusTooManyRequests, "tooManyAttempts")
		return
	}
	if emailEnabled() && !codes.check(purposeRegister, email, in.Code, time.Now()) {
		fail(w, http.StatusBadRequest, "badCode")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	name := strings.TrimSpace(in.Name)
	if utf8.RuneCountInString(name) > 40 {
		name = string([]rune(name)[:40])
	}
	u := &User{Email: email, Name: name, PasswordHash: string(hash)}
	withSignupTrial(u, time.Now())
	if err := store.createUser(r.Context(), u); err != nil {
		if errors.Is(err, errEmailTaken) {
			fail(w, http.StatusConflict, "emailTaken")
			return
		}
		log.Printf("[auth] register: %v", err)
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	rewardInviter(r.Context(), w, r, u)
	if err := startSession(r.Context(), w, r, u); err != nil {
		log.Printf("[auth] session: %v", err)
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	send(w, http.StatusOK, map[string]any{"user": toPublic(u)})
}

// 邮箱不存在时也跑一次 bcrypt，响应时间不泄露邮箱是否注册过
var dummyHash, _ = bcrypt.GenerateFromPassword([]byte("wenpiao-dummy-password"), bcrypt.DefaultCost)

func handleLogin(w http.ResponseWriter, r *http.Request) {
	var in credentials
	if !readJSON(w, r, &in) {
		return
	}
	email, _ := normalizeEmail(in.Email)
	key := "login:" + clientIP(r) + ":" + email
	if !limiter.allow(key) {
		fail(w, http.StatusTooManyRequests, "tooManyAttempts")
		return
	}
	var u *User
	var err error
	if email != "" {
		if u, err = store.userByEmail(r.Context(), email); err != nil {
			log.Printf("[auth] login: %v", err)
			fail(w, http.StatusInternalServerError, "server")
			return
		}
	}
	hash := dummyHash
	if u != nil && u.PasswordHash != "" {
		hash = []byte(u.PasswordHash)
	}
	if bcrypt.CompareHashAndPassword(hash, []byte(in.Password)) != nil || u == nil || u.PasswordHash == "" {
		if u != nil && u.PasswordHash == "" && u.GoogleSub != "" {
			fail(w, http.StatusUnauthorized, "useGoogle")
			return
		}
		fail(w, http.StatusUnauthorized, "wrongCredentials")
		return
	}
	limiter.reset(key)
	if u.Disabled {
		fail(w, http.StatusForbidden, "disabled")
		return
	}
	if err := startSession(r.Context(), w, r, u); err != nil {
		log.Printf("[auth] session: %v", err)
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	send(w, http.StatusOK, map[string]any{"user": toPublic(u)})
}

func handleLogout(w http.ResponseWriter, r *http.Request) {
	if c, err := r.Cookie(cookieName); err == nil && c.Value != "" {
		_ = store.deleteSession(r.Context(), hashToken(c.Value))
	}
	clearCookie(w, r)
	send(w, http.StatusOK, map[string]bool{"ok": true})
}

// ---- 简单限流：同一键 15 分钟内最多 10 次 ----

type rateLimiter struct {
	mu   sync.Mutex
	hits map[string][]time.Time
}

var limiter = &rateLimiter{hits: map[string][]time.Time{}}

const (
	rateWindow = 15 * time.Minute
	rateMax    = 10
)

func (l *rateLimiter) allow(key string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now()
	kept := l.hits[key][:0]
	for _, t := range l.hits[key] {
		if now.Sub(t) < rateWindow {
			kept = append(kept, t)
		}
	}
	if len(kept) >= rateMax {
		l.hits[key] = kept
		return false
	}
	l.hits[key] = append(kept, now)
	// 防止表无限长：偶尔清一次过期的键
	if len(l.hits) > 10000 {
		for k, v := range l.hits {
			if len(v) == 0 || now.Sub(v[len(v)-1]) > rateWindow {
				delete(l.hits, k)
			}
		}
	}
	return true
}

func (l *rateLimiter) reset(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.hits, key)
}

func clientIP(r *http.Request) string {
	// 部署在反向代理后面时取第一跳
	if fwd := r.Header.Get("X-Forwarded-For"); fwd != "" {
		return strings.TrimSpace(strings.Split(fwd, ",")[0])
	}
	host := r.RemoteAddr
	if i := strings.LastIndex(host, ":"); i > 0 {
		host = host[:i]
	}
	return host
}
