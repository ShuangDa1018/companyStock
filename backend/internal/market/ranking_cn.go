package market

import (
	"context"
	"errors"
	"log"
	"strconv"
	"strings"
)

// A 股排行榜的股票池：东方财富“估值分析”日表（沪深京全部 A 股，带申万二级行业和总市值），取最近一个交易日的市值前 n 家。
// 北交所不进榜：市值普遍很小，前 300 里本来也没有。

const cnValuationURL = "https://datacenter-web.eastmoney.com/api/data/v1/get?"

func cnValuationRows(ctx context.Context, params [][2]string) ([]map[string]any, error) {
	base := [][2]string{{"reportName", "RPT_VALUEANALYSIS_DET"}, {"source", "WEB"}, {"client", "WEB"}}
	json, err := GetJSON(ctx, cnValuationURL+dataFormEncode(append(base, params...)), "https://data.eastmoney.com/")
	if err != nil {
		return nil, err
	}
	return Rows(Path(json, "result", "data")), nil
}

func cnRankPool(ctx context.Context, n int) ([]rankCandidate, error) {
	// 先找表里最新的交易日，再取这一天的市值排名
	latest, err := cnValuationRows(ctx, [][2]string{
		{"columns", "TRADE_DATE"}, {"pageSize", "1"}, {"pageNumber", "1"},
		{"sortColumns", "TRADE_DATE"}, {"sortTypes", "-1"},
	})
	if err != nil {
		return nil, err
	}
	if len(latest) == 0 {
		return nil, errors.New("估值表没有数据")
	}
	date := strings.SplitN(Deref(Str(latest[0]["TRADE_DATE"])), " ", 2)[0]
	rows, err := cnValuationRows(ctx, [][2]string{
		{"columns", "SECUCODE,SECURITY_CODE,SECURITY_NAME_ABBR,BOARD_NAME,TOTAL_MARKET_CAP"},
		{"pageSize", strconv.Itoa(n + 20)}, {"pageNumber", "1"},
		{"sortColumns", "TOTAL_MARKET_CAP"}, {"sortTypes", "-1"},
		{"filter", "(TRADE_DATE='" + date + "')"},
	})
	if err != nil {
		return nil, err
	}
	out := []rankCandidate{}
	unknown := map[string]bool{}
	for _, row := range rows {
		if len(out) >= n {
			break
		}
		code := Deref(Str(row["SECURITY_CODE"]))
		var prefix string
		switch {
		case strings.HasSuffix(Deref(Str(row["SECUCODE"])), ".SH"):
			prefix = "1."
		case strings.HasSuffix(Deref(Str(row["SECUCODE"])), ".SZ"):
			prefix = "0."
		default:
			continue
		}
		cap := Num(row["TOTAL_MARKET_CAP"])
		if code == "" || cap == nil || *cap <= 0 {
			continue
		}
		industry := strings.TrimSuffix(Deref(Str(row["BOARD_NAME"])), "Ⅱ")
		sector, ok := cnSectorOf[industry]
		if !ok && industry != "" {
			unknown[industry] = true
		}
		out = append(out, rankCandidate{
			secid: prefix + code, sector: sector, industry: industry, industryZh: industry, marketCap: cap,
		})
	}
	if len(unknown) > 0 {
		names := make([]string, 0, len(unknown))
		for name := range unknown {
			names = append(names, name)
		}
		log.Printf("[ranking:cn] 这些申万行业没有归到板块，按“其他”显示：%s", strings.Join(names, "、"))
	}
	return out, nil
}

// cnSectorOf 申万二级行业（去掉“Ⅱ”后缀）→ 与美股一致的 Nasdaq 大类板块，两个市场共用一套板块名和翻译。
var cnSectorOf = func() map[string]string {
	groups := map[string][]string{
		"Technology": {
			"半导体", "元件", "光学光电子", "消费电子", "电子化学品", "其他电子",
			"计算机设备", "IT服务", "软件开发", "通信设备", "游戏",
		},
		"Telecommunications": {"通信服务", "数字媒体", "社交", "电视广播"},
		"Finance":            {"银行", "国有大型银行", "股份制银行", "城商行", "农商行", "证券", "保险", "多元金融"},
		"Health Care":        {"化学制药", "中药", "生物制品", "医药商业", "医疗器械", "医疗服务", "医疗美容"},
		"Consumer Staples": {
			"白酒", "非白酒", "饮料乳品", "休闲食品", "调味发酵品", "食品加工",
			"种植业", "渔业", "林业", "饲料", "农产品加工", "养殖业", "动物保健", "农业综合",
			"个护用品", "化妆品",
		},
		"Consumer Discretionary": {
			"乘用车", "汽车零部件", "汽车服务", "摩托车及其他",
			"白色家电", "黑色家电", "小家电", "厨卫电器", "照明设备", "家电零部件", "其他家电",
			"纺织制造", "服装家纺", "饰品", "家居用品", "文娱用品",
			"贸易", "一般零售", "专业连锁", "互联网电商", "旅游零售",
			"体育", "本地生活服务", "酒店餐饮", "旅游及景区", "教育",
			"广告营销", "影视院线", "出版",
		},
		"Industrials": {
			"商用车", "物流", "铁路公路", "航空机场", "航运港口",
			"房屋建设", "装修装饰", "基础建设", "专业工程", "工程咨询服务",
			"电机", "其他电源设备", "光伏设备", "风电设备", "电池", "电网设备",
			"通用设备", "专用设备", "轨交设备", "工程机械", "自动化设备",
			"航天装备", "航空装备", "地面兵装", "航海装备", "军工电子",
			"环境治理", "环保设备", "专业服务",
		},
		"Basic Materials": {
			"化学原料", "化学制品", "化学纤维", "塑料", "橡胶", "农化制品", "非金属材料",
			"冶钢原料", "普钢", "特钢", "工业金属", "贵金属", "小金属", "能源金属", "金属新材料",
			"水泥", "玻璃玻纤", "装修建材", "造纸", "包装印刷",
		},
		"Energy":        {"煤炭开采", "焦炭", "油气开采", "油服工程", "炼化及贸易"},
		"Utilities":     {"电力", "燃气"},
		"Real Estate":   {"房地产开发", "房地产服务"},
		"Miscellaneous": {"综合"},
	}
	out := map[string]string{}
	for sector, industries := range groups {
		for _, industry := range industries {
			out[industry] = sector
		}
	}
	return out
}()
