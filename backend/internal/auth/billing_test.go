package auth

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"
	"time"
)

func TestAmountText(t *testing.T) {
	for v, want := range map[int64]string{10_043_700: "10.0437", 100_000_000: "100", 10_000_100: "10.0001"} {
		if got := amountText(v); got != want {
			t.Errorf("amountText(%d) = %s, want %s", v, got, want)
		}
	}
}

func TestOrderFlow(t *testing.T) {
	ctx := context.Background()
	store = newMemStore()
	t.Setenv("PAY_USDT_TRC20_ADDRESS", "TTestAddress")
	u := &User{Email: "a@b.com"}
	_ = store.createUser(ctx, u)

	o, err := CreateOrder(ctx, u.ID, "month")
	if err != nil {
		t.Fatal(err)
	}
	if o.Amount <= 10*usdtUnit || o.Amount >= 10*usdtUnit+100_000 {
		t.Fatalf("金额尾巴不对: %s", o.AmountText)
	}
	again, _ := CreateOrder(ctx, u.ID, "month")
	if again.ID != o.ID {
		t.Fatal("同套餐待支付订单应复用")
	}
	y, _ := CreateOrder(ctx, u.ID, "year")
	if _, err := CreateOrder(ctx, u.ID, "nope"); err != ErrBadPlan {
		t.Fatal("坏套餐应报错")
	}

	// 链上：一笔金额对不上的、一笔别的币、一笔对得上月卡的
	fetchTransfers = func(context.Context, string, time.Time) ([]tronTransfer, error) {
		mk := func(id, value, token string) tronTransfer {
			tr := tronTransfer{TxID: id, To: "TTestAddress", Type: "Transfer", Value: value, Timestamp: time.Now().UnixMilli()}
			tr.TokenInfo.Address = token
			return tr
		}
		return []tronTransfer{
			mk("tx1", "10000000", usdtTRC20Contract),
			mk("tx2", strconv.FormatInt(o.Amount, 10), "TFakeToken"),
			mk("tx3", strconv.FormatInt(o.Amount, 10), usdtTRC20Contract),
		}, nil
	}
	defer func() { fetchTransfers = tronTransfers }()
	for range 2 { // 跑两遍，第二遍不能重复加
		if err := checkPayments(ctx, "TTestAddress"); err != nil {
			t.Fatal(err)
		}
	}
	got, _ := UserOrder(ctx, u.ID, o.ID)
	if got.Status != OrderPaid || got.TxHash != "tx3" {
		t.Fatalf("月卡应已支付: %+v", got)
	}
	if yo, _ := UserOrder(ctx, u.ID, y.ID); yo.Status != OrderPending {
		t.Fatal("年卡不该被确认")
	}
	me, _ := store.userByID(ctx, u.ID)
	days := time.Until(*me.MemberUntil).Hours() / 24
	if days < 27 || days > 32 {
		t.Fatalf("会员应约 1 个月，实际 %.1f 天", days)
	}
	// 手动确认年卡：在现有到期日上再加 12 个月；同一交易不能用两次
	if _, err := ConfirmOrder(ctx, y.ID, "tx3", "admin"); err != ErrTxUsed {
		t.Fatalf("重复交易应报错: %v", err)
	}
	if _, err := ConfirmOrder(ctx, y.ID, "", "admin"); err != nil {
		t.Fatal(err)
	}
	if _, err := ConfirmOrder(ctx, y.ID, "", "admin"); err != ErrOrderPaid {
		t.Fatal("已支付订单不能再确认")
	}
	me, _ = store.userByID(ctx, u.ID)
	if d := time.Until(*me.MemberUntil).Hours() / 24; d < 390 || d > 400 {
		t.Fatalf("月+年应约 13 个月，实际 %.1f 天", d)
	}
	if _, err := UserOrder(ctx, u.ID+1, o.ID); err != ErrNoOrder {
		t.Fatal("别人的订单不能看")
	}
}

func TestInviteReward(t *testing.T) {
	ctx := context.Background()
	store = newMemStore()
	inviter := &User{Email: "boss@b.com"}
	_ = store.createUser(ctx, inviter)
	info, err := GetInvite(ctx, inviter.ID)
	if err != nil || !validInviteCode(info.Code) {
		t.Fatalf("邀请码: %+v %v", info, err)
	}
	join := func(email, code string) {
		u := &User{Email: email}
		_ = store.createUser(ctx, u)
		r := httptest.NewRequest("POST", "/", nil)
		r.AddCookie(&http.Cookie{Name: refCookie, Value: code})
		rewardInviter(ctx, httptest.NewRecorder(), r, u)
	}
	join("x@b.com", info.Code)
	join("y@b.com", info.Code)
	join("z@b.com", "zzzzzzzz") // 不存在的码
	me, _ := store.userByID(ctx, inviter.ID)
	if d := time.Until(*me.MemberUntil).Hours() / 24; d < 13.9 || d > 14.1 {
		t.Fatalf("邀请 2 人应得 14 天，实际 %.1f", d)
	}
	info, _ = GetInvite(ctx, inviter.ID)
	if info.Count != 2 || info.Recent[0].Email != "y***@b.com" {
		t.Fatalf("邀请记录: %+v", info)
	}
	// 永久会员邀请不变
	_ = store.setMemberUntil(ctx, inviter.ID, &MemberForever)
	join("w@b.com", info.Code)
	me, _ = store.userByID(ctx, inviter.ID)
	if !me.MemberUntil.Equal(MemberForever) {
		t.Fatal("永久会员不该被改")
	}
}
