// 文票后端：/api/* 行情与公司数据接口，并托管前端静态文件（dist/）。
package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	_ "time/tzdata" // 镜像里没有时区库，内嵌一份（Asia/Shanghai、America/New_York）

	"companystock/backend/internal/auth"
	"companystock/backend/internal/market"
)

type route struct {
	// 浏览器缓存秒数：短缓存让来回切页更快，又不会让行情过旧
	maxAge int
	handle func(ctx context.Context, q map[string]string) (any, error)
}

func requireSecid(q map[string]string) (*market.Identity, error) {
	id := market.ParseSecid(q["secid"])
	if id == nil {
		return nil, &market.BadRequest{Msg: "代码格式不正确"}
	}
	return id, nil
}

// 内容随登录状态变化的接口：处理前读出当前用户放进 context（auth.UserFrom 取）
var userAware = map[string]bool{
	"/api/ranking":    true,
	"/api/industries": true,
	"/api/chain":      true,
}

// 排行榜分三档：没登录只给最后 rankingPreview 名；登录但不是会员，前 rankingMemberTop 名锁住、其余都给；会员看全榜
const (
	rankingPreview   = 10
	rankingMemberTop = 10
)

// canSeeScores 买入评分（排行榜全榜、行业里的个股分数）只给有效会员和管理员看
func canSeeScores(ctx context.Context) bool {
	u := auth.UserFrom(ctx)
	return auth.IsMember(u, time.Now()) || auth.IsAdmin(u)
}

var routes = map[string]route{
	"/api/search": {60, func(ctx context.Context, q map[string]string) (any, error) {
		hits, err := market.SearchCompanies(ctx, q["q"])
		return map[string]any{"hits": hits}, err
	}},
	"/api/quotes": {10, func(ctx context.Context, q map[string]string) (any, error) {
		secids := []string{}
		for _, s := range strings.Split(q["secids"], ",") {
			if s = strings.TrimSpace(s); s != "" {
				secids = append(secids, s)
			}
		}
		if len(secids) == 0 {
			return nil, &market.BadRequest{Msg: "缺少 secids"}
		}
		quotes, err := market.LoadQuotes(ctx, secids)
		return map[string]any{"quotes": quotes}, err
	}},
	"/api/chart": {60, func(ctx context.Context, q map[string]string) (any, error) {
		id, err := requireSecid(q)
		if err != nil {
			return nil, err
		}
		bars, err := market.LoadBars(ctx, id.Secid, market.NormalizeRange(q["range"]))
		return map[string]any{"bars": bars}, err
	}},
	"/api/company": {30, func(ctx context.Context, q map[string]string) (any, error) {
		id, err := requireSecid(q)
		if err != nil {
			return nil, err
		}
		return market.LoadCompany(ctx, id.Secid)
	}},
	"/api/insight": {300, func(ctx context.Context, q map[string]string) (any, error) {
		id, err := requireSecid(q)
		if err != nil {
			return nil, err
		}
		return market.LoadInsight(ctx, id.Secid)
	}},
	"/api/news": {120, func(ctx context.Context, q map[string]string) (any, error) {
		id, err := requireSecid(q)
		if err != nil {
			return nil, err
		}
		// 美股英文模式用 Nasdaq 新闻，其余用东方财富个股资讯
		var items []market.NewsItem
		if q["lang"] == "en" && id.Kind == market.KindUS {
			items, err = market.LoadEnglishNews(ctx, id.Code)
		} else {
			items, err = market.LoadNews(ctx, id.Secid)
		}
		return map[string]any{"items": items}, err
	}},
	// AI 产业链分析：有缓存直接返回；没有时只有登录用户打开才在后台生成（防止匿名访问刷 API 费用）。状态会变，不让浏览器缓存
	"/api/chain": {0, func(ctx context.Context, q map[string]string) (any, error) {
		id, err := requireSecid(q)
		if err != nil {
			return nil, err
		}
		return market.LoadChain(ctx, id.Secid, auth.UserFrom(ctx) != nil)
	}},
	"/api/english": {3600, func(ctx context.Context, q map[string]string) (any, error) {
		id, err := requireSecid(q)
		if err != nil {
			return nil, err
		}
		if id.Kind != market.KindUS {
			return nil, &market.BadRequest{Msg: "英文资料只支持美股"}
		}
		return market.LoadUsEnglish(ctx, strings.ReplaceAll(id.Code, "_", "."))
	}},
	// 会员看全榜；登录用户看第 11 名起；没登录只看最后几名。内容随登录 / 会员状态变化，不让浏览器缓存
	"/api/ranking": {0, func(ctx context.Context, q map[string]string) (any, error) {
		m := q["market"]
		if m == "" {
			m = "us"
		}
		r, err := market.LoadRanking(m)
		if err != nil || canSeeScores(ctx) {
			return r, err
		}
		if auth.UserFrom(ctx) != nil {
			return market.HideTopRanking(r, rankingMemberTop), nil
		}
		return market.PreviewRanking(r, rankingPreview), nil
	}},
	// 行业涨跌、热力图：与排行榜同源，只给行情和板块，不要求登录
	"/api/heatmap": {60, func(_ context.Context, q map[string]string) (any, error) {
		m := q["market"]
		if m == "" {
			m = "us"
		}
		return market.LoadHeatmap(m)
	}},
	// 行业分析：行业分数公开；个股分数和名次只给会员（和排行榜一致）。内容随会员状态变化，不让浏览器缓存
	"/api/industries": {0, func(ctx context.Context, q map[string]string) (any, error) {
		m := q["market"]
		if m == "" {
			m = "us"
		}
		return market.LoadIndustries(m, canSeeScores(ctx))
	}},
	"/api/options": {0, func(ctx context.Context, q map[string]string) (any, error) {
		// 前端会定时刷新，不让浏览器缓存
		symbol := market.NormalizeSymbol(q["symbol"])
		if symbol == "" {
			return nil, &market.BadRequest{Msg: "美股代码格式不正确"}
		}
		month := market.NormalizeMonth(q["month"])
		if q["month"] != "" && month == "" {
			return nil, &market.BadRequest{Msg: "到期月份格式不正确"}
		}
		return market.LoadOptionChain(ctx, symbol, month)
	}},
}

func send(w http.ResponseWriter, status int, body any, maxAge int) {
	data, err := json.Marshal(body)
	if err != nil {
		status, maxAge = http.StatusInternalServerError, 0
		data, _ = json.Marshal(map[string]string{"error": "序列化失败：" + err.Error()})
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	if status == http.StatusOK && maxAge > 0 {
		w.Header().Set("Cache-Control", fmt.Sprintf("private, max-age=%d", maxAge))
	} else {
		w.Header().Set("Cache-Control", "no-store")
	}
	w.WriteHeader(status)
	_, _ = w.Write(data)
}

func api(w http.ResponseWriter, r *http.Request) {
	rt, ok := routes[r.URL.Path]
	if !ok {
		send(w, http.StatusNotFound, map[string]string{"error": "没有这个接口"}, 0)
		return
	}
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		send(w, http.StatusMethodNotAllowed, map[string]string{"error": "只支持 GET"}, 0)
		return
	}
	ctx := r.Context()
	if userAware[r.URL.Path] {
		user, err := auth.CurrentUser(r)
		if err != nil {
			send(w, http.StatusInternalServerError, map[string]string{"error": "登录状态读取失败"}, 0)
			return
		}
		ctx = auth.WithUser(ctx, user)
	}
	q := map[string]string{}
	for k, v := range r.URL.Query() {
		if len(v) > 0 {
			q[k] = v[0]
		}
	}
	started := time.Now()
	defer func() {
		if ms := time.Since(started); ms > 3*time.Second {
			log.Printf("[api] slow %s?%s %s", r.URL.Path, r.URL.RawQuery, ms.Round(time.Millisecond))
		}
	}()
	body, err := rt.handle(ctx, q)
	if err != nil {
		status := http.StatusBadGateway
		if market.IsBadRequest(err) {
			status = http.StatusBadRequest
		}
		send(w, status, map[string]string{"error": err.Error()}, 0)
		return
	}
	send(w, http.StatusOK, body, rt.maxAge)
}

// spa 托管前端构建产物；找不到的路径回退到 index.html，交给前端路由。
func spa(dir string) http.Handler {
	files := http.FileServer(http.Dir(dir))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		path := filepath.Join(dir, filepath.Clean("/"+r.URL.Path))
		if info, err := os.Stat(path); err == nil && !info.IsDir() {
			if strings.HasPrefix(r.URL.Path, "/assets/") {
				// 文件名带哈希，可以长缓存
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			}
			files.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, filepath.Join(dir, "index.html"))
	})
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// loadDotEnv 读取工作目录下的 .env（KEY=VALUE，# 开头为注释），不覆盖已经设了的环境变量。
func loadDotEnv(path string) {
	data, err := os.ReadFile(path)
	if err != nil {
		return
	}
	n := 0
	for _, line := range strings.Split(string(data), "\n") {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, value, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		key, value = strings.TrimSpace(key), strings.Trim(strings.TrimSpace(value), `"'`)
		if _, set := os.LookupEnv(key); set || key == "" {
			continue
		}
		_ = os.Setenv(key, value)
		n++
	}
	log.Printf("从 %s 读入 %d 个环境变量", path, n)
}

func main() {
	loadDotEnv(".env")
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	if err := market.Setup(ctx); err != nil {
		log.Fatal(err)
	}
	defer market.Close()
	if err := auth.Setup(ctx); err != nil {
		log.Fatal(err)
	}
	defer auth.Close()
	go auth.WatchPayments(ctx)

	mux := http.NewServeMux()
	mux.HandleFunc("/api/", api)
	auth.Register(mux)
	registerAdmin(mux)
	mux.HandleFunc("/healthz", func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte("ok")) })
	// 后台管理前端（admin/ 项目的构建产物）挂在 /admin/，和主站同域，共用登录 Cookie
	if dir := os.Getenv("ADMIN_STATIC_DIR"); dir != "" {
		adminSite := http.StripPrefix("/admin", spa(dir))
		mux.Handle("/admin/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("X-Robots-Tag", "noindex, nofollow")
			w.Header().Set("X-Frame-Options", "DENY")
			adminSite.ServeHTTP(w, r)
		}))
		mux.Handle("/admin", http.RedirectHandler("/admin/", http.StatusMovedPermanently))
	}
	if dir := os.Getenv("STATIC_DIR"); dir != "" {
		mux.Handle("/", spa(dir))
	}

	addr := env("ADDR", "127.0.0.1:8080")
	srv := &http.Server{Addr: addr, Handler: mux, ReadHeaderTimeout: 10 * time.Second}
	go func() {
		log.Printf("listening on %s", addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatal(err)
		}
	}()
	<-ctx.Done()
	shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdown)
}
