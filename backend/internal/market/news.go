package market

// 个股最新新闻：东方财富个股资讯列表（A 股 / 港股 / 美股通用，按 secid 查），对应 server/news.ts。
// 只取标题、时间、链接，不做摘要或解读。

import (
	"context"
	"fmt"
	"regexp"
	"strconv"
	"time"
)

const newsUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"

// newsPunctRe 对应 /[\s\p{P}\p{S}]/gu
var newsPunctRe = regexp.MustCompile(`(?:` + engJSSpace + `|[\p{P}\p{S}])`)

// LoadNews 个股资讯，缓存 5 分钟。
func LoadNews(ctx context.Context, secid string) ([]NewsItem, error) {
	return Cached(ctx, "news:"+secid, 5*time.Minute, func(ctx context.Context) ([]NewsItem, error) {
		u := "https://np-listapi.eastmoney.com/comm/web/getListInfo?client=web&biz=web_voice&type=1&pageSize=40" +
			"&mTypeAndCode=" + engEncodeURIComponent(secid) + "&req_trace=" + strconv.FormatInt(time.Now().UnixMilli(), 10)
		body, err := optGetJSON(ctx, u, map[string]string{"User-Agent": newsUA}, 8*time.Second,
			func(status int) string { return fmt.Sprintf("新闻源返回 %d", status) })
		if err != nil {
			return nil, err
		}
		seen := map[string]bool{}
		items := []NewsItem{}
		for _, row := range Rows(Path(body, "data", "list")) {
			rawTitle, _ := row["Art_Title"].(string)
			title := engTrim(rawTitle)
			artURL, _ := row["Art_Url"].(string)
			showTime, _ := row["Art_ShowTime"].(string)
			if title == "" || artURL == "" || showTime == "" {
				continue
			}
			// 同一件事常被几家改个字重发，按去掉标点后的标题去重
			key := newsPunctRe.ReplaceAllString(title, "")
			if seen[key] {
				continue
			}
			seen[key] = true
			id := artURL
			if code, ok := row["Art_Code"].(string); ok {
				id = code
			}
			items = append(items, NewsItem{ID: id, Title: title, Time: showTime, URL: artURL})
		}
		return items, nil
	})
}
