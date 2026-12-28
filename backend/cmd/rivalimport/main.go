// rivalimport 把离线整理好的直接竞争对手导入数据库（ai_rivals 表）。
//
//	DATABASE_URL=... go run ./cmd/rivalimport [-model 名称] dir/105.AAPL.json dir/106.TSM.json ...
//
// 文件名（去掉 .json）就是 secid；内容 {"basis": "...", "rivals": [{"code","name","zh","en"}]}。
// 每个对手都会用东方财富搜索校验：须真实存在、和本公司同一市场。人工表（rivals_curated.go）里有的公司仍以人工表为准。
package main

import (
	"context"
	"flag"
	"log"
	"os"
	"path/filepath"
	"strings"

	"companystock/backend/internal/market"
)

func main() {
	model := flag.String("model", "claude-code", "记在库里的生成来源")
	flag.Parse()
	ctx := context.Background()
	if err := market.UseDatabase(ctx); err != nil {
		log.Fatal(err)
	}
	defer market.Close()
	failed := 0
	for _, file := range flag.Args() {
		secid := strings.TrimSuffix(filepath.Base(file), ".json")
		data, err := os.ReadFile(file)
		if err == nil {
			var kept, dropped int
			kept, dropped, err = market.ImportRivals(ctx, secid, data, *model)
			if err == nil {
				log.Printf("%s 导入完成，保留 %d 家，未通过校验 %d 家", secid, kept, dropped)
				continue
			}
		}
		failed++
		log.Printf("%s 导入失败：%v", secid, err)
	}
	if failed > 0 {
		os.Exit(1)
	}
}
