package auth

// 邮箱验证码：注册时确认邮箱是本人的，忘记密码时用来重置。
//
// 发信走 Resend 的 HTTP 接口（https://resend.com，免费额度每月约 3000 封）。
//
//	RESEND_API_KEY  Resend 后台生成的 API Key；配了才开启邮箱验证
//	MAIL_FROM       发件人，如 "投研社 <no-reply@example.com>"，域名要先在 Resend 验证
//	MAIL_LOG=1      本地开发用：不真的发信，把验证码打到日志里（同样开启邮箱验证）
//
// 两个都没配时，注册不要验证码（和以前一样），也不提供“忘记密码”。
// 验证码只存在内存里，服务重启后没用完的验证码作废，重新发一次即可。

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math/big"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"golang.org/x/crypto/bcrypt"
)

const (
	codeTTL      = 10 * time.Minute
	codeCooldown = 60 * time.Second // 同一邮箱两次发码的最短间隔
	codeMaxTries = 5                // 输错这么多次验证码作废
)

type codePurpose string

const (
	purposeRegister codePurpose = "register"
	purposeReset    codePurpose = "reset"
)

func mailLogOnly() bool { return os.Getenv("MAIL_LOG") == "1" }

func resendKey() string { return strings.TrimSpace(os.Getenv("RESEND_API_KEY")) }

// emailEnabled 是否开启邮箱验证码（注册验证、忘记密码）
func emailEnabled() bool { return resendKey() != "" || mailLogOnly() }

// ---- 验证码存储 ----

type pendingCode struct {
	hash    string // 验证码的 SHA-256，不存明文
	expires time.Time
	sentAt  time.Time
	tries   int
}

type codeBook struct {
	mu    sync.Mutex
	codes map[string]*pendingCode
}

var codes = &codeBook{codes: map[string]*pendingCode{}}

func codeKey(p codePurpose, email string) string { return string(p) + ":" + email }

// issue 生成新验证码；离上次发送不到 codeCooldown 时返回空串
func (b *codeBook) issue(p codePurpose, email string, now time.Time) string {
	b.mu.Lock()
	defer b.mu.Unlock()
	key := codeKey(p, email)
	if old := b.codes[key]; old != nil && now.Sub(old.sentAt) < codeCooldown {
		return ""
	}
	n, _ := rand.Int(rand.Reader, big.NewInt(1_000_000))
	code := fmt.Sprintf("%06d", n.Int64())
	b.codes[key] = &pendingCode{hash: hashToken(code), expires: now.Add(codeTTL), sentAt: now}
	// 偶尔清掉过期的
	if len(b.codes) > 10000 {
		for k, v := range b.codes {
			if now.After(v.expires) {
				delete(b.codes, k)
			}
		}
	}
	return code
}

// forget 发信失败时撤掉刚生成的验证码，让用户能马上重试
func (b *codeBook) forget(p codePurpose, email string) {
	b.mu.Lock()
	defer b.mu.Unlock()
	delete(b.codes, codeKey(p, email))
}

// check 核对验证码，对了就作废（一次性）。
func (b *codeBook) check(p codePurpose, email, code string, now time.Time) bool {
	b.mu.Lock()
	defer b.mu.Unlock()
	key := codeKey(p, email)
	c := b.codes[key]
	if c == nil || now.After(c.expires) {
		delete(b.codes, key)
		return false
	}
	got := hashToken(strings.TrimSpace(code))
	if subtle.ConstantTimeCompare([]byte(got), []byte(c.hash)) != 1 {
		c.tries++
		if c.tries >= codeMaxTries {
			delete(b.codes, key)
		}
		return false
	}
	delete(b.codes, key)
	return true
}

// ---- 发信 ----

var mailClient = &http.Client{Timeout: 10 * time.Second}

func sendCodeMail(ctx context.Context, to string, p codePurpose, code string) error {
	if mailLogOnly() {
		log.Printf("[mail] (MAIL_LOG) %s 验证码 → %s：%s", p, to, code)
		return nil
	}
	subject, text := codeMailText(p, code)
	from := strings.TrimSpace(os.Getenv("MAIL_FROM"))
	if from == "" {
		from = "Invest Hub <onboarding@resend.dev>" // Resend 的测试发件人，只能发给自己的 Resend 账号邮箱
	}
	body, _ := json.Marshal(map[string]any{"from": from, "to": []string{to}, "subject": subject, "text": text})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.resend.com/emails", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+resendKey())
	req.Header.Set("Content-Type", "application/json")
	res, err := mailClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		msg, _ := io.ReadAll(io.LimitReader(res.Body, 500))
		return fmt.Errorf("resend %d: %s", res.StatusCode, msg)
	}
	return nil
}

// 中英双语写在同一封信里：发信时不知道用户界面是哪种语言
func codeMailText(p codePurpose, code string) (subject, text string) {
	mins := int(codeTTL.Minutes())
	if p == purposeReset {
		return fmt.Sprintf("重置密码验证码 / Password reset code: %s", code), fmt.Sprintf(
			"你的重置密码验证码是：%s\n%d 分钟内有效。如果不是你本人操作，请忽略这封邮件，你的密码不会改变。\n\n"+
				"Your password reset code is: %s\nIt expires in %d minutes. If you didn't ask for this, ignore this email; your password stays the same.\n",
			code, mins, code, mins)
	}
	return fmt.Sprintf("注册验证码 / Verification code: %s", code), fmt.Sprintf(
		"你的注册验证码是：%s\n%d 分钟内有效。如果不是你本人操作，请忽略这封邮件。\n\n"+
			"Your verification code is: %s\nIt expires in %d minutes. If you didn't ask for this, ignore this email.\n",
		code, mins, code, mins)
}

// ---- 接口 ----

type codeRequest struct {
	Email   string `json:"email"`
	Purpose string `json:"purpose"`
}

// POST /api/auth/email-code {email, purpose: "register" | "reset"}
func handleEmailCode(w http.ResponseWriter, r *http.Request) {
	if !emailEnabled() {
		fail(w, http.StatusNotFound, "emailDisabled")
		return
	}
	var in codeRequest
	if !readJSON(w, r, &in) {
		return
	}
	p := codePurpose(in.Purpose)
	if p != purposeRegister && p != purposeReset {
		fail(w, http.StatusBadRequest, "badRequest")
		return
	}
	email, ok := normalizeEmail(in.Email)
	if !ok {
		fail(w, http.StatusBadRequest, "invalidEmail")
		return
	}
	if !limiter.allow("email-code:" + clientIP(r)) {
		fail(w, http.StatusTooManyRequests, "tooManyAttempts")
		return
	}
	u, err := store.userByEmail(r.Context(), email)
	if err != nil {
		log.Printf("[auth] email-code: %v", err)
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	if p == purposeRegister && u != nil {
		fail(w, http.StatusConflict, "emailTaken")
		return
	}
	// 重置密码：邮箱没注册或被停用时假装发了，不让人借此探测哪些邮箱注册过
	if p == purposeReset && (u == nil || u.Disabled) {
		send(w, http.StatusOK, map[string]any{"ok": true, "cooldown": int(codeCooldown.Seconds())})
		return
	}
	code := codes.issue(p, email, time.Now())
	if code == "" {
		fail(w, http.StatusTooManyRequests, "codeCooldown")
		return
	}
	if err := sendCodeMail(r.Context(), email, p, code); err != nil {
		codes.forget(p, email)
		log.Printf("[mail] 发送失败 %s: %v", email, err)
		fail(w, http.StatusBadGateway, "mailFailed")
		return
	}
	send(w, http.StatusOK, map[string]any{"ok": true, "cooldown": int(codeCooldown.Seconds())})
}

type resetRequest struct {
	Email    string `json:"email"`
	Code     string `json:"code"`
	Password string `json:"password"`
}

// POST /api/auth/reset-password {email, code, password}：改密码、踢掉所有旧会话，并直接登录
func handleResetPassword(w http.ResponseWriter, r *http.Request) {
	if !emailEnabled() {
		fail(w, http.StatusNotFound, "emailDisabled")
		return
	}
	var in resetRequest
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
	if !limiter.allow("reset:" + clientIP(r)) {
		fail(w, http.StatusTooManyRequests, "tooManyAttempts")
		return
	}
	if !codes.check(purposeReset, email, in.Code, time.Now()) {
		fail(w, http.StatusBadRequest, "badCode")
		return
	}
	u, err := store.userByEmail(r.Context(), email)
	if err != nil || u == nil {
		if err != nil {
			log.Printf("[auth] reset: %v", err)
		}
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	if u.Disabled {
		fail(w, http.StatusForbidden, "disabled")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	if err := store.setPassword(r.Context(), u.ID, string(hash)); err != nil {
		log.Printf("[auth] reset: %v", err)
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	u.PasswordHash = string(hash)
	if err := startSession(r.Context(), w, r, u); err != nil {
		log.Printf("[auth] session: %v", err)
		fail(w, http.StatusInternalServerError, "server")
		return
	}
	send(w, http.StatusOK, map[string]any{"user": toPublic(u)})
}
