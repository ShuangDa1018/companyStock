package main

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"companystock/backend/internal/auth"
	"companystock/backend/internal/market"
)

// 后台管理接口 /api/admin/*：只有 ADMIN_EMAILS 里的账号能用。
// 没登录 401，登录了但不是管理员 403。写操作只收 JSON（跨站表单发不出），配合 SameSite Cookie 防 CSRF。

func registerAdmin(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/admin/overview", admin(func(w http.ResponseWriter, r *http.Request, _ *auth.User) {
		users, err := auth.Stats(r.Context())
		if err != nil {
			adminFail(w, err)
			return
		}
		send(w, http.StatusOK, map[string]any{"users": users, "ranking": market.RankJobs()}, 0)
	}))
	mux.HandleFunc("GET /api/admin/users", admin(func(w http.ResponseWriter, r *http.Request, _ *auth.User) {
		q := r.URL.Query()
		page, _ := strconv.Atoi(q.Get("page"))
		size, _ := strconv.Atoi(q.Get("size"))
		page = max(page, 1)
		if size <= 0 || size > 200 {
			size = 50
		}
		res, err := auth.ListUsers(r.Context(), q.Get("q"), auth.UserFilter(q.Get("filter")), (page-1)*size, size)
		if err != nil {
			adminFail(w, err)
			return
		}
		send(w, http.StatusOK, res, 0)
	}))
	mux.HandleFunc("POST /api/admin/users/disable", admin(func(w http.ResponseWriter, r *http.Request, me *auth.User) {
		var in struct {
			ID       int64 `json:"id"`
			Disabled bool  `json:"disabled"`
		}
		if !adminJSON(w, r, &in) {
			return
		}
		if err := auth.SetDisabled(r.Context(), me, in.ID, in.Disabled); err != nil {
			adminFail(w, err)
			return
		}
		log.Printf("[admin] %s 把用户 %d 设为 disabled=%v", me.Email, in.ID, in.Disabled)
		send(w, http.StatusOK, map[string]bool{"ok": true}, 0)
	}))
	// 设置会员。三种写法任选其一：
	//   {"id":1,"months":3}            从“现在”或“现有到期日”（取较晚的）起延长 N 个月
	//   {"id":1,"until":"2027-06-30"}  到期日（北京时间当天 23:59:59）；"forever" 为永久
	//   {"id":1,"until":null}           取消会员
	mux.HandleFunc("POST /api/admin/users/member", admin(func(w http.ResponseWriter, r *http.Request, me *auth.User) {
		var in struct {
			ID     int64   `json:"id"`
			Months int     `json:"months"`
			Until  *string `json:"until"`
		}
		if !adminJSON(w, r, &in) {
			return
		}
		until, err := memberUntil(r, in.ID, in.Months, in.Until)
		if err != nil {
			adminFail(w, err)
			return
		}
		if err := auth.SetMemberUntil(r.Context(), in.ID, until); err != nil {
			adminFail(w, err)
			return
		}
		log.Printf("[admin] %s 把用户 %d 的会员设为 %v", me.Email, in.ID, untilText(until))
		send(w, http.StatusOK, map[string]any{"ok": true, "memberUntil": until}, 0)
	}))
	mux.HandleFunc("GET /api/admin/orders", admin(func(w http.ResponseWriter, r *http.Request, _ *auth.User) {
		q := r.URL.Query()
		page, _ := strconv.Atoi(q.Get("page"))
		page = max(page, 1)
		const size = 50
		res, err := auth.ListOrders(r.Context(), q.Get("status"), (page-1)*size, size)
		if err != nil {
			adminFail(w, err)
			return
		}
		send(w, http.StatusOK, res, 0)
	}))
	// 手动确认到账（链上没自动对上时用，比如用户转错金额、订单已过期才付）。txHash 选填
	mux.HandleFunc("POST /api/admin/orders/confirm", admin(func(w http.ResponseWriter, r *http.Request, me *auth.User) {
		var in struct {
			ID     int64  `json:"id"`
			TxHash string `json:"txHash"`
		}
		if !adminJSON(w, r, &in) {
			return
		}
		o, err := auth.ConfirmOrder(r.Context(), in.ID, in.TxHash, me.Email)
		if err != nil {
			adminFail(w, err)
			return
		}
		log.Printf("[admin] %s 手动确认订单 %d（用户 %d，%s USDT）", me.Email, o.ID, o.UserID, o.AmountText)
		send(w, http.StatusOK, map[string]any{"ok": true, "order": o}, 0)
	}))
	mux.HandleFunc("POST /api/admin/ranking/rebuild", admin(func(w http.ResponseWriter, r *http.Request, me *auth.User) {
		var in struct {
			Market string `json:"market"`
		}
		if !adminJSON(w, r, &in) {
			return
		}
		if err := market.RebuildRanking(in.Market); err != nil {
			adminFail(w, err)
			return
		}
		log.Printf("[admin] %s 手动重算排行榜 %s", me.Email, in.Market)
		send(w, http.StatusOK, map[string]bool{"ok": true}, 0)
	}))
	mux.HandleFunc("GET /api/admin/quality", admin(func(w http.ResponseWriter, r *http.Request, _ *auth.User) {
		m := r.URL.Query().Get("market")
		if m == "" {
			m = "us"
		}
		res, err := market.DataQuality(m)
		if err != nil {
			adminFail(w, err)
			return
		}
		send(w, http.StatusOK, res, 0)
	}))
}

func admin(next func(http.ResponseWriter, *http.Request, *auth.User)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		u, err := auth.CurrentUser(r)
		if err != nil {
			send(w, http.StatusInternalServerError, map[string]string{"error": "登录状态读取失败"}, 0)
			return
		}
		if u == nil {
			send(w, http.StatusUnauthorized, map[string]string{"error": "请先登录"}, 0)
			return
		}
		if !auth.IsAdmin(u) {
			send(w, http.StatusForbidden, map[string]string{"error": "没有后台权限"}, 0)
			return
		}
		next(w, r, u)
	}
}

func adminJSON(w http.ResponseWriter, r *http.Request, out any) bool {
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		send(w, http.StatusUnsupportedMediaType, map[string]string{"error": "只收 JSON"}, 0)
		return false
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4<<10)).Decode(out); err != nil {
		send(w, http.StatusBadRequest, map[string]string{"error": "请求格式不正确"}, 0)
		return false
	}
	return true
}

func adminFail(w http.ResponseWriter, err error) {
	status := http.StatusInternalServerError
	switch {
	case market.IsBadRequest(err), errors.Is(err, auth.ErrSelf):
		status = http.StatusBadRequest
	case errors.Is(err, auth.ErrOrderPaid), errors.Is(err, auth.ErrTxUsed), errors.Is(err, auth.ErrBadPlan):
		status = http.StatusBadRequest
	case errors.Is(err, auth.ErrNoUser), errors.Is(err, auth.ErrNoOrder):
		status = http.StatusNotFound
	case errors.Is(err, market.ErrRankBusy):
		status = http.StatusConflict
	default:
		log.Printf("[admin] %v", err)
	}
	send(w, status, map[string]string{"error": err.Error()}, 0)
}

// memberUntil 把请求换算成到期时间；nil 表示取消会员。
func memberUntil(r *http.Request, id int64, months int, until *string) (*time.Time, error) {
	switch {
	case months > 0:
		if months > 120 {
			return nil, &market.BadRequest{Msg: "一次最多延长 120 个月"}
		}
		base := time.Now()
		if u, err := auth.UserByID(r.Context(), id); err != nil {
			return nil, err
		} else if u == nil {
			return nil, auth.ErrNoUser
		} else if u.MemberUntil != nil && u.MemberUntil.After(base) {
			base = *u.MemberUntil
		}
		if !base.Before(auth.MemberForever) {
			return &auth.MemberForever, nil
		}
		t := base.AddDate(0, months, 0)
		return &t, nil
	case until == nil:
		return nil, nil
	case *until == "forever":
		return &auth.MemberForever, nil
	default:
		loc, err := time.LoadLocation("Asia/Shanghai")
		if err != nil {
			loc = time.FixedZone("CST", 8*3600)
		}
		day, err := time.ParseInLocation("2006-01-02", *until, loc)
		if err != nil {
			return nil, &market.BadRequest{Msg: "到期日格式应为 YYYY-MM-DD"}
		}
		t := day.Add(24*time.Hour - time.Second)
		if !t.After(time.Now()) {
			return nil, &market.BadRequest{Msg: "到期日必须晚于今天"}
		}
		return &t, nil
	}
}

func untilText(t *time.Time) string {
	if t == nil {
		return "非会员"
	}
	return t.Format(time.RFC3339)
}
