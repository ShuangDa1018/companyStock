// chainrivals 把“对手 → 本公司业务”的标注补进已存的公司产业链（ai_chains 表），公司页的产业链图据此在各业务上挂出对手。
//
//	DATABASE_URL=... go run ./cmd/chainrivals map1.json map2.json ...
//
// 文件格式：{"105.AAPL": {"GOOGL": ["iphone"], "SPOT": ["services"]}, ...}，外层是 secid，里层是对手代码 → 业务 id。
package main

import (
	"context"
	"encoding/json"
	"log"
	"os"

	"companystock/backend/internal/market"
)

func main() {
	ctx := context.Background()
	if err := market.UseDatabase(ctx); err != nil {
		log.Fatal(err)
	}
	defer market.Close()
	failed := 0
	for _, file := range os.Args[1:] {
		data, err := os.ReadFile(file)
		if err != nil {
			log.Fatal(err)
		}
		var all map[string]map[string][]string
		if err := json.Unmarshal(data, &all); err != nil {
			log.Fatalf("%s: %v", file, err)
		}
		for key, rivals := range all {
			n, err := market.SetChainRivals(ctx, key, rivals)
			if err != nil {
				failed++
				log.Printf("%s 失败：%v", key, err)
				continue
			}
			log.Printf("%s 完成，%d 块业务挂上对手", key, n)
		}
	}
	if failed > 0 {
		os.Exit(1)
	}
}
