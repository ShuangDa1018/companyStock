package auth

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"time"
)

// 链上到账检查：有待支付订单时每 20 秒问一次 TronGrid，收款地址最近收到的 USDT 转账里
// 金额和某张待支付订单一致、时间在下单之后的，就确认那张订单。

const (
	usdtTRC20Contract = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t" // USDT 官方 TRC20 合约
	tronPollEvery     = 20 * time.Second
)

type tronTransfer struct {
	TxID      string `json:"transaction_id"`
	To        string `json:"to"`
	Type      string `json:"type"`
	Value     string `json:"value"`
	Timestamp int64  `json:"block_timestamp"` // 毫秒
	TokenInfo struct {
		Address string `json:"address"`
	} `json:"token_info"`
}

// WatchPayments 后台循环，ctx 取消时退出。没配收款地址就什么都不做。
func WatchPayments(ctx context.Context) {
	addr := payAddress()
	if addr == "" {
		log.Printf("[pay] 未设置 PAY_USDT_TRC20_ADDRESS，充值关闭")
		return
	}
	log.Printf("[pay] USDT(TRC20) 收款已开启，自动检查到账")
	tick := time.NewTicker(tronPollEvery)
	defer tick.Stop()
	for {
		if err := checkPayments(ctx, addr); err != nil && !errors.Is(err, context.Canceled) {
			log.Printf("[pay] 检查到账: %v", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
		}
	}
}

func checkPayments(ctx context.Context, addr string) error {
	if err := store.expireOrders(ctx); err != nil {
		return err
	}
	pending, err := store.pendingOrders(ctx)
	if err != nil || len(pending) == 0 {
		return err
	}
	since := pending[0].CreatedAt.Add(-time.Minute)
	transfers, err := fetchTransfers(ctx, addr, since)
	if err != nil {
		return err
	}
	for _, tr := range transfers {
		if tr.To != addr || tr.Type != "Transfer" || tr.TokenInfo.Address != usdtTRC20Contract {
			continue
		}
		value, err := strconv.ParseInt(tr.Value, 10, 64)
		if err != nil {
			continue
		}
		at := time.UnixMilli(tr.Timestamp)
		for i, o := range pending {
			if o.Status != OrderPending || o.Amount != value || at.Before(o.CreatedAt.Add(-time.Minute)) {
				continue
			}
			plan, ok := planByID(o.Plan)
			if !ok {
				continue
			}
			err := store.payOrder(ctx, &o, tr.TxID, "chain", plan.Months)
			switch {
			case err == nil:
				log.Printf("[pay] 订单 %d 到账 %s USDT，交易 %s", o.ID, amountText(value), tr.TxID)
				pending[i].Status = OrderPaid
			case errors.Is(err, ErrTxUsed), errors.Is(err, ErrOrderPaid):
				// 这笔交易之前已经处理过
			default:
				log.Printf("[pay] 确认订单 %d: %v", o.ID, err)
			}
			break
		}
	}
	return nil
}

// fetchTransfers 测试里换成假数据
var fetchTransfers = tronTransfers

// tronTransfers 收款地址 since 之后收到的已确认 USDT 转账（最多翻 5 页）。
func tronTransfers(ctx context.Context, addr string, since time.Time) ([]tronTransfer, error) {
	var all []tronTransfer
	fingerprint := ""
	for range 5 {
		q := url.Values{
			"only_to":          {"true"},
			"only_confirmed":   {"true"},
			"limit":            {"200"},
			"contract_address": {usdtTRC20Contract},
			"min_timestamp":    {strconv.FormatInt(since.UnixMilli(), 10)},
		}
		if fingerprint != "" {
			q.Set("fingerprint", fingerprint)
		}
		req, _ := http.NewRequestWithContext(ctx, http.MethodGet,
			"https://api.trongrid.io/v1/accounts/"+url.PathEscape(addr)+"/transactions/trc20?"+q.Encode(), nil)
		if key := os.Getenv("TRONGRID_API_KEY"); key != "" {
			req.Header.Set("TRON-PRO-API-KEY", key)
		}
		var res struct {
			Success bool           `json:"success"`
			Data    []tronTransfer `json:"data"`
			Meta    struct {
				Fingerprint string `json:"fingerprint"`
			} `json:"meta"`
		}
		if err := doJSON(req, &res); err != nil {
			return nil, fmt.Errorf("TronGrid: %w", err)
		}
		if !res.Success {
			return nil, errors.New("TronGrid 返回失败")
		}
		all = append(all, res.Data...)
		if res.Meta.Fingerprint == "" || len(res.Data) == 0 {
			break
		}
		fingerprint = res.Meta.Fingerprint
	}
	return all, nil
}
