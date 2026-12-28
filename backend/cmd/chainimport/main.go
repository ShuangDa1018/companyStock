// chainimport 把离线写好的公司产业链分析导入数据库（ai_chains 表）。
//
//	DATABASE_URL=... go run ./cmd/chainimport [-model 名称] dir/105.NVDA.json dir/106.TSM.json ...
//
// 文件名（去掉 .json）就是 secid；内容格式同 AI 生成的原始输出，另带 basis。公司代码会用东方财富搜索校验。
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
			var dropped int
			dropped, err = market.ImportChain(ctx, secid, data, *model)
			if err == nil {
				log.Printf("%s 导入完成，未通过校验的公司 %d 家", secid, dropped)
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
