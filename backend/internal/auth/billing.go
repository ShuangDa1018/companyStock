package auth

import (
	"context"
	"errors"
	"fmt"
	"math/rand/v2"
	"os"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

// 充值会员：USDT（TRC20）转账。
//
// 下单时给金额加一个随机小尾巴（10.0001～10.0999），同一时间待支付的订单金额互不相同，
// 链上看到这个金额打进收款地址，就能对上是哪张订单，不用用户填交易哈希。
// tron.go 定时查链上到账自动确认；查不到（没配地址、TronGrid 挂了、用户转错金额）时管理员在后台手动确认。
//
// 环境变量：
//
//	PAY_USDT_TRC20_ADDRESS  收款地址（T 开头）。不配就不开放充值
//	TRONGRID_API_KEY        可选，TronGrid 的 API Key，不配也能用但限流更严

// Plan 会员套餐。
type Plan struct {
	ID     string `json:"id"`
	Price  int    `json:"price"` // USDT
	Months int    `json:"months"`
}

var Plans = []Plan{
	{ID: "month", Price: 10, Months: 1},
	{ID: "year", Price: 100, Months: 12},
}

func planByID(id string) (Plan, bool) {
	for _, p := range Plans {
		if p.ID == id {
			return p, true
		}
	}
	return Plan{}, false
}

const (
	usdtUnit      = 1_000_000 // USDT 6 位小数，金额都存最小单位
	orderTTL      = 30 * time.Minute
	orderGrace    = 15 * time.Minute // 过期后再留一会儿，等链上确认慢的转账
	maxPendingPer = 3                // 每人同时最多几张待支付订单
)

// 订单状态
const (
	OrderPending = "pending"
	OrderPaid    = "paid"
	OrderExpired = "expired"
)

var (
	ErrPayDisabled  = errors.New("还没配置收款地址，暂不能充值")
	ErrBadPlan      = errors.New("套餐不存在")
	ErrNoOrder      = errors.New("订单不存在")
	ErrOrderPaid    = errors.New("订单已支付")
	ErrTxUsed       = errors.New("这笔交易已经用于别的订单")
	ErrTooManyOrder = errors.New("待支付订单太多，请先完成或等它们过期")
)

// Order 一张充值订单。
type Order struct {
	ID          int64      `json:"id"`
	UserID      int64      `json:"userId"`
	Email       string     `json:"email,omitempty"` // 只在后台列表里有
	Plan        string     `json:"plan"`
	Amount      int64      `json:"-"`      // 最小单位
	AmountText  string     `json:"amount"` // "10.0437"
	Status      string     `json:"status"`
	TxHash      string     `json:"txHash,omitempty"`
	CreatedAt   time.Time  `json:"createdAt"`
	ExpiresAt   time.Time  `json:"expiresAt"`
	PaidAt      *time.Time `json:"paidAt,omitempty"`
	ConfirmedBy string     `json:"confirmedBy,omitempty"` // chain 或管理员邮箱
}

// PayInfo 收款信息。
type PayInfo struct {
	Enabled bool   `json:"enabled"`
	Network string `json:"network"`
	Token   string `json:"token"`
	Address string `json:"address,omitempty"`
	Plans   []Plan `json:"plans"`
}

func payAddress() string { return strings.TrimSpace(os.Getenv("PAY_USDT_TRC20_ADDRESS")) }

func GetPayInfo() PayInfo {
	addr := payAddress()
	return PayInfo{Enabled: addr != "", Network: "TRC20", Token: "USDT", Address: addr, Plans: Plans}
}

func amountText(v int64) string {
	s := fmt.Sprintf("%d.%06d", v/usdtUnit, v%usdtUnit)
	s = strings.TrimRight(s, "0")
	return strings.TrimSuffix(s, ".")
}

func (o *Order) fill() {
	o.AmountText = amountText(o.Amount)
	// 到期了但后台还没来得及标记，对前端直接显示过期
	if o.Status == OrderPending && time.Now().After(o.ExpiresAt.Add(orderGrace)) {
		o.Status = OrderExpired
	}
}

// CreateOrder 下单。同一套餐已有没过期的待支付订单就直接返回它。
func CreateOrder(ctx context.Context, userID int64, planID string) (*Order, error) {
	if payAddress() == "" {
		return nil, ErrPayDisabled
	}
	plan, ok := planByID(planID)
	if !ok {
		return nil, ErrBadPlan
	}
	_ = store.expireOrders(ctx)
	mine, err := store.userOrders(ctx, userID, 20)
	if err != nil {
		return nil, err
	}
	pending := 0
	for _, o := range mine {
		if o.Status != OrderPending {
			continue
		}
		pending++
		if o.Plan == plan.ID && time.Until(o.ExpiresAt) > 5*time.Minute {
			o.fill()
			return &o, nil
		}
	}
	if pending >= maxPendingPer {
		return nil, ErrTooManyOrder
	}
	for range 10 {
		o := &Order{
			UserID: userID, Plan: plan.ID, Status: OrderPending,
			Amount:    int64(plan.Price)*usdtUnit + int64(rand.IntN(999)+1)*100, // +0.0001～0.0999
			ExpiresAt: time.Now().Add(orderTTL),
		}
		err := store.createOrder(ctx, o)
		if errors.Is(err, errAmountTaken) {
			continue
		}
		if err != nil {
			return nil, err
		}
		o.fill()
		return o, nil
	}
	return nil, errors.New("现在下单的人太多，请稍后再试")
}

// UserOrder 取自己的一张订单。
func UserOrder(ctx context.Context, userID, id int64) (*Order, error) {
	o, err := store.orderByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if o == nil || o.UserID != userID {
		return nil, ErrNoOrder
	}
	o.fill()
	return o, nil
}

// UserOrders 自己最近的订单。
func UserOrders(ctx context.Context, userID int64) ([]Order, error) {
	list, err := store.userOrders(ctx, userID, 20)
	for i := range list {
		list[i].fill()
	}
	if list == nil {
		list = []Order{}
	}
	return list, err
}

// OrderPage 后台订单列表。
type OrderPage struct {
	Items   []Order `json:"items"`
	Total   int     `json:"total"`
	Paid    int     `json:"paid"`    // 全部已支付订单数
	Revenue string  `json:"revenue"` // 已支付总额 USDT
	Pending int     `json:"pending"`
}

func ListOrders(ctx context.Context, status string, offset, limit int) (*OrderPage, error) {
	_ = store.expireOrders(ctx)
	page, err := store.listOrders(ctx, status, offset, limit)
	if err != nil {
		return nil, err
	}
	for i := range page.Items {
		page.Items[i].fill()
	}
	if page.Items == nil {
		page.Items = []Order{}
	}
	return page, nil
}

// ConfirmOrder 标记已付款并加会员。by 是 "chain" 或管理员邮箱；txHash 可为空（手动确认时）。
func ConfirmOrder(ctx context.Context, id int64, txHash, by string) (*Order, error) {
	o, err := store.orderByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if o == nil {
		return nil, ErrNoOrder
	}
	plan, ok := planByID(o.Plan)
	if !ok {
		return nil, ErrBadPlan
	}
	if err := store.payOrder(ctx, o, strings.TrimSpace(txHash), by, plan.Months); err != nil {
		return nil, err
	}
	return UserOrder(ctx, o.UserID, id)
}

var errAmountTaken = errors.New("amount taken")

// ---- Postgres ----

const billingSchemaSQL = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_code text UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS invited_by bigint REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS users_invited_by_idx ON users(invited_by);
CREATE TABLE IF NOT EXISTS orders (
	id           bigserial PRIMARY KEY,
	user_id      bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	plan         text NOT NULL,
	amount       bigint NOT NULL,
	status       text NOT NULL DEFAULT 'pending',
	tx_hash      text UNIQUE,
	created_at   timestamptz NOT NULL DEFAULT now(),
	expires_at   timestamptz NOT NULL,
	paid_at      timestamptz,
	confirmed_by text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS orders_pending_amount_idx ON orders(amount) WHERE status = 'pending';`

const orderCols = `o.id, o.user_id, o.plan, o.amount, o.status, coalesce(o.tx_hash, ''), o.created_at, o.expires_at, o.paid_at, o.confirmed_by`

func scanOrder(row pgx.Row, extra ...any) (Order, error) {
	var o Order
	dest := append([]any{&o.ID, &o.UserID, &o.Plan, &o.Amount, &o.Status, &o.TxHash, &o.CreatedAt, &o.ExpiresAt, &o.PaidAt, &o.ConfirmedBy}, extra...)
	return o, row.Scan(dest...)
}

func (s *pgStore) createOrder(ctx context.Context, o *Order) error {
	err := s.pool.QueryRow(ctx,
		`INSERT INTO orders (user_id, plan, amount, status, expires_at) VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at`,
		o.UserID, o.Plan, o.Amount, o.Status, o.ExpiresAt).Scan(&o.ID, &o.CreatedAt)
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return errAmountTaken
	}
	return err
}

func (s *pgStore) orderByID(ctx context.Context, id int64) (*Order, error) {
	o, err := scanOrder(s.pool.QueryRow(ctx, `SELECT `+orderCols+` FROM orders o WHERE o.id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	return &o, err
}

func (s *pgStore) userOrders(ctx context.Context, userID int64, limit int) ([]Order, error) {
	rows, err := s.pool.Query(ctx, `SELECT `+orderCols+` FROM orders o WHERE o.user_id = $1 ORDER BY o.created_at DESC LIMIT $2`, userID, limit)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(row pgx.CollectableRow) (Order, error) { return scanOrder(row) })
}

func (s *pgStore) pendingOrders(ctx context.Context) ([]Order, error) {
	rows, err := s.pool.Query(ctx, `SELECT `+orderCols+` FROM orders o WHERE o.status = 'pending' ORDER BY o.created_at`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(row pgx.CollectableRow) (Order, error) { return scanOrder(row) })
}

func (s *pgStore) expireOrders(ctx context.Context) error {
	_, err := s.pool.Exec(ctx, `UPDATE orders SET status = 'expired' WHERE status = 'pending' AND expires_at < $1`, time.Now().Add(-orderGrace))
	return err
}

func (s *pgStore) listOrders(ctx context.Context, status string, offset, limit int) (*OrderPage, error) {
	page := &OrderPage{}
	var revenue int64
	if err := s.pool.QueryRow(ctx, `SELECT
			count(*) FILTER (WHERE status = 'paid'),
			coalesce(sum(amount) FILTER (WHERE status = 'paid'), 0),
			count(*) FILTER (WHERE status = 'pending'),
			count(*) FILTER (WHERE $1 = '' OR status = $1)
		FROM orders`, status).Scan(&page.Paid, &revenue, &page.Pending, &page.Total); err != nil {
		return nil, err
	}
	page.Revenue = amountText(revenue)
	rows, err := s.pool.Query(ctx, `SELECT `+orderCols+`, u.email FROM orders o JOIN users u ON u.id = o.user_id
		WHERE $1 = '' OR o.status = $1 ORDER BY o.created_at DESC OFFSET $2 LIMIT $3`, status, offset, limit)
	if err != nil {
		return nil, err
	}
	page.Items, err = pgx.CollectRows(rows, func(row pgx.CollectableRow) (Order, error) {
		var email string
		o, err := scanOrder(row, &email)
		o.Email = email
		return o, err
	})
	return page, err
}

// payOrder 同一个事务里：订单改成已支付 + 延长会员。已支付的订单再确认会报 ErrOrderPaid，不会重复加。
func (s *pgStore) payOrder(ctx context.Context, o *Order, txHash, by string, months int) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var hash any
	if txHash != "" {
		hash = txHash
	}
	tag, err := tx.Exec(ctx, `UPDATE orders SET status = 'paid', tx_hash = $2, paid_at = now(), confirmed_by = $3
		WHERE id = $1 AND status <> 'paid'`, o.ID, hash, by)
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return ErrTxUsed
	}
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrOrderPaid
	}
	if _, err := extendMemberTx(ctx, tx, o.UserID, months, 0); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

// ---- 内存 ----

type memOrders struct {
	mu     sync.Mutex
	nextID int64
	list   []*Order
}

func (s *memStore) createOrder(_ context.Context, o *Order) error {
	s.orders.mu.Lock()
	defer s.orders.mu.Unlock()
	for _, x := range s.orders.list {
		if x.Status == OrderPending && x.Amount == o.Amount {
			return errAmountTaken
		}
	}
	s.orders.nextID++
	o.ID, o.CreatedAt = s.orders.nextID, time.Now()
	c := *o
	s.orders.list = append(s.orders.list, &c)
	return nil
}

func (s *memStore) orderByID(_ context.Context, id int64) (*Order, error) {
	s.orders.mu.Lock()
	defer s.orders.mu.Unlock()
	for _, o := range s.orders.list {
		if o.ID == id {
			c := *o
			return &c, nil
		}
	}
	return nil, nil
}

func (s *memStore) filterOrders(match func(*Order) bool) []Order {
	s.orders.mu.Lock()
	defer s.orders.mu.Unlock()
	var out []Order
	for _, o := range s.orders.list {
		if match(o) {
			out = append(out, *o)
		}
	}
	sortByTimeDesc(out, func(o Order) time.Time { return o.CreatedAt })
	return out
}

func (s *memStore) userOrders(_ context.Context, userID int64, limit int) ([]Order, error) {
	out := s.filterOrders(func(o *Order) bool { return o.UserID == userID })
	return out[:min(limit, len(out))], nil
}

func (s *memStore) pendingOrders(_ context.Context) ([]Order, error) {
	out := s.filterOrders(func(o *Order) bool { return o.Status == OrderPending })
	sort.Slice(out, func(i, j int) bool { return out[i].CreatedAt.Before(out[j].CreatedAt) })
	return out, nil
}

func (s *memStore) expireOrders(_ context.Context) error {
	s.orders.mu.Lock()
	defer s.orders.mu.Unlock()
	cut := time.Now().Add(-orderGrace)
	for _, o := range s.orders.list {
		if o.Status == OrderPending && o.ExpiresAt.Before(cut) {
			o.Status = OrderExpired
		}
	}
	return nil
}

func (s *memStore) listOrders(_ context.Context, status string, offset, limit int) (*OrderPage, error) {
	all := s.filterOrders(func(*Order) bool { return true })
	page := &OrderPage{}
	var revenue int64
	var items []Order
	for _, o := range all {
		switch o.Status {
		case OrderPaid:
			page.Paid++
			revenue += o.Amount
		case OrderPending:
			page.Pending++
		}
		if status == "" || o.Status == status {
			if u, _ := s.userByID(context.Background(), o.UserID); u != nil {
				o.Email = u.Email
			}
			items = append(items, o)
		}
	}
	page.Revenue, page.Total = amountText(revenue), len(items)
	if offset < len(items) {
		page.Items = items[offset:min(offset+limit, len(items))]
	}
	return page, nil
}

func (s *memStore) payOrder(ctx context.Context, o *Order, txHash, by string, months int) error {
	s.orders.mu.Lock()
	var target *Order
	for _, x := range s.orders.list {
		if txHash != "" && x.TxHash == txHash && x.ID != o.ID {
			s.orders.mu.Unlock()
			return ErrTxUsed
		}
		if x.ID == o.ID {
			target = x
		}
	}
	if target == nil || target.Status == OrderPaid {
		s.orders.mu.Unlock()
		if target == nil {
			return ErrNoOrder
		}
		return ErrOrderPaid
	}
	now := time.Now()
	target.Status, target.TxHash, target.PaidAt, target.ConfirmedBy = OrderPaid, txHash, &now, by
	s.orders.mu.Unlock()
	_, err := s.extendMember(ctx, o.UserID, months, 0)
	return err
}

func sortByTimeDesc[T any](list []T, at func(T) time.Time) {
	sort.Slice(list, func(i, j int) bool { return at(list[i]).After(at(list[j])) })
}
