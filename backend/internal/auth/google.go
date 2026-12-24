package auth

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

// Google 登录（OAuth 2.0 授权码流程）。
// 在 Google Cloud Console 建一个 “Web 应用” 类型的 OAuth 客户端，
// 授权回调地址填 {PUBLIC_URL}/api/auth/google/callback。

const oauthCookie = "wp_oauth"

var httpClient = &http.Client{Timeout: 15 * time.Second}

func googleEnabled() bool {
	return os.Getenv("GOOGLE_CLIENT_ID") != "" && os.Getenv("GOOGLE_CLIENT_SECRET") != ""
}

func baseURL(r *http.Request) string {
	if u := strings.TrimRight(os.Getenv("PUBLIC_URL"), "/"); u != "" {
		return u
	}
	scheme := "http"
	if secure(r) {
		scheme = "https"
	}
	return scheme + "://" + r.Host
}

func redirectURI(r *http.Request) string { return baseURL(r) + "/api/auth/google/callback" }

// safeNext 登录后跳回的站内路径；只接受 / 开头的相对路径，防止开放重定向
func safeNext(next string) string {
	if !strings.HasPrefix(next, "/") || strings.HasPrefix(next, "//") || strings.HasPrefix(next, "/\\") {
		return "/"
	}
	return next
}

func handleGoogleStart(w http.ResponseWriter, r *http.Request) {
	if !googleEnabled() {
		http.Redirect(w, r, "/login?error=googleDisabled", http.StatusFound)
		return
	}
	state := newToken()
	next := safeNext(r.URL.Query().Get("next"))
	http.SetCookie(w, &http.Cookie{
		Name: oauthCookie, Value: state + "|" + url.QueryEscape(next), Path: "/api/auth/google",
		MaxAge: 600, HttpOnly: true, Secure: secure(r), SameSite: http.SameSiteLaxMode,
	})
	q := url.Values{
		"client_id":     {os.Getenv("GOOGLE_CLIENT_ID")},
		"redirect_uri":  {redirectURI(r)},
		"response_type": {"code"},
		"scope":         {"openid email profile"},
		"state":         {state},
		"prompt":        {"select_account"},
	}
	http.Redirect(w, r, "https://accounts.google.com/o/oauth2/v2/auth?"+q.Encode(), http.StatusFound)
}

func handleGoogleCallback(w http.ResponseWriter, r *http.Request) {
	failTo := func(code string) {
		http.Redirect(w, r, "/login?error="+code, http.StatusFound)
	}
	c, err := r.Cookie(oauthCookie)
	http.SetCookie(w, &http.Cookie{Name: oauthCookie, Path: "/api/auth/google", MaxAge: -1})
	if err != nil {
		failTo("google")
		return
	}
	state, nextEsc, _ := strings.Cut(c.Value, "|")
	next, _ := url.QueryUnescape(nextEsc)
	if r.URL.Query().Get("error") != "" {
		failTo("googleCancelled")
		return
	}
	if state == "" || r.URL.Query().Get("state") != state {
		failTo("google")
		return
	}

	info, err := googleUser(r.Context(), r.URL.Query().Get("code"), redirectURI(r))
	if err != nil {
		log.Printf("[auth] google: %v", err)
		failTo("google")
		return
	}
	u, created, err := findOrCreateGoogleUser(r.Context(), info)
	if err != nil {
		log.Printf("[auth] google user: %v", err)
		failTo("google")
		return
	}
	if created {
		rewardInviter(r.Context(), w, r, u)
	}
	if u.Disabled {
		failTo("disabled")
		return
	}
	if err := startSession(r.Context(), w, r, u); err != nil {
		log.Printf("[auth] session: %v", err)
		failTo("google")
		return
	}
	http.Redirect(w, r, safeNext(next), http.StatusFound)
}

type googleInfo struct {
	Sub           string `json:"sub"`
	Email         string `json:"email"`
	EmailVerified bool   `json:"email_verified"`
	Name          string `json:"name"`
}

func googleUser(ctx context.Context, code, redirect string) (*googleInfo, error) {
	if code == "" {
		return nil, errors.New("缺少 code")
	}
	form := url.Values{
		"code":          {code},
		"client_id":     {os.Getenv("GOOGLE_CLIENT_ID")},
		"client_secret": {os.Getenv("GOOGLE_CLIENT_SECRET")},
		"redirect_uri":  {redirect},
		"grant_type":    {"authorization_code"},
	}
	req, _ := http.NewRequestWithContext(ctx, http.MethodPost, "https://oauth2.googleapis.com/token", strings.NewReader(form.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	var tok struct {
		AccessToken string `json:"access_token"`
	}
	if err := doJSON(req, &tok); err != nil {
		return nil, fmt.Errorf("换 token：%w", err)
	}
	req, _ = http.NewRequestWithContext(ctx, http.MethodGet, "https://openidconnect.googleapis.com/v1/userinfo", nil)
	req.Header.Set("Authorization", "Bearer "+tok.AccessToken)
	var info googleInfo
	if err := doJSON(req, &info); err != nil {
		return nil, fmt.Errorf("取用户信息：%w", err)
	}
	if info.Sub == "" {
		return nil, errors.New("Google 没返回用户 ID")
	}
	return &info, nil
}

func doJSON(req *http.Request, out any) error {
	res, err := httpClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("HTTP %d", res.StatusCode)
	}
	return json.NewDecoder(res.Body).Decode(out)
}

// findOrCreateGoogleUser 先按 Google ID 找；找不到时，邮箱已验证且已注册过的账号直接绑定；否则新建。
// created 表示是新建的账号（用来算邀请）。
func findOrCreateGoogleUser(ctx context.Context, info *googleInfo) (u *User, created bool, err error) {
	if u, err := store.userByGoogle(ctx, info.Sub); err != nil || u != nil {
		return u, false, err
	}
	email, ok := normalizeEmail(info.Email)
	if !ok || !info.EmailVerified {
		return nil, false, errors.New("Google 邮箱缺失或未验证")
	}
	if u, err := store.userByEmail(ctx, email); err != nil {
		return nil, false, err
	} else if u != nil {
		if err := store.setGoogle(ctx, u.ID, info.Sub); err != nil {
			return nil, false, err
		}
		u.GoogleSub = info.Sub
		return u, false, nil
	}
	u = &User{Email: email, Name: strings.TrimSpace(info.Name), GoogleSub: info.Sub}
	withSignupTrial(u, time.Now())
	if err := store.createUser(ctx, u); err != nil {
		return nil, false, err
	}
	return u, true, nil
}
