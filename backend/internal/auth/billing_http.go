package auth

import (
	"errors"
	"log"
	"net/http"
	"strconv"
)

// 用户侧接口：邀请信息、充值下单、查订单。都要登录。
func registerBilling(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/invite", withLogin(func(w http.ResponseWriter, r *http.Request, u *User) {
		info, err := GetInvite(r.Context(), u.ID)
		if err != nil {
			billingFail(w, err)
			return
		}
		send(w, http.StatusOK, info)
	}))
	mux.HandleFunc("GET /api/billing", withLogin(func(w http.ResponseWriter, r *http.Request, u *User) {
		orders, err := UserOrders(r.Context(), u.ID)
		if err != nil {
			billingFail(w, err)
			return
		}
		send(w, http.StatusOK, map[string]any{"pay": GetPayInfo(), "orders": orders})
	}))
	mux.HandleFunc("POST /api/billing/orders", withLogin(func(w http.ResponseWriter, r *http.Request, u *User) {
		var in struct {
			Plan string `json:"plan"`
		}
		if !readJSON(w, r, &in) {
			return
		}
		if !limiter.allow("order:" + strconv.FormatInt(u.ID, 10)) {
			fail(w, http.StatusTooManyRequests, "tooManyAttempts")
			return
		}
		o, err := CreateOrder(r.Context(), u.ID, in.Plan)
		if err != nil {
			billingFail(w, err)
			return
		}
		send(w, http.StatusOK, map[string]any{"order": o, "pay": GetPayInfo()})
	}))
	mux.HandleFunc("GET /api/billing/orders/{id}", withLogin(func(w http.ResponseWriter, r *http.Request, u *User) {
		id, _ := strconv.ParseInt(r.PathValue("id"), 10, 64)
		o, err := UserOrder(r.Context(), u.ID, id)
		if err != nil {
			billingFail(w, err)
			return
		}
		send(w, http.StatusOK, map[string]any{"order": o})
	}))
}

func withLogin(next func(http.ResponseWriter, *http.Request, *User)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		u, err := CurrentUser(r)
		if err != nil {
			fail(w, http.StatusInternalServerError, "server")
			return
		}
		if u == nil {
			fail(w, http.StatusUnauthorized, "loginRequired")
			return
		}
		next(w, r, u)
	}
}

func billingFail(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, ErrPayDisabled):
		fail(w, http.StatusServiceUnavailable, "payDisabled")
	case errors.Is(err, ErrBadPlan):
		fail(w, http.StatusBadRequest, "badPlan")
	case errors.Is(err, ErrNoOrder):
		fail(w, http.StatusNotFound, "noOrder")
	case errors.Is(err, ErrTooManyOrder):
		fail(w, http.StatusTooManyRequests, "tooManyOrders")
	default:
		log.Printf("[pay] %v", err)
		fail(w, http.StatusInternalServerError, "server")
	}
}
