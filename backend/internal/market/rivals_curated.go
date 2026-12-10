package market

// 人工整理的直接竞争对手，由 server/rivals.ts 迁移而来。
// 约束：对手须和自己同一市场（同一币种）；美股写代码，A 股、港股写 secid；顺序即竞争的直接程度。
// 这张表优先级最高，用来纠正 AI 生成的结果。

type Rival struct {
	ID string `json:"id"`
	Zh string `json:"zh"`
	En string `json:"en"`
}

var curatedRivals = map[string][]Rival{
	// ---------- 美股 ----------
	"NVDA": {
		{ID: "AMD", Zh: "数据中心 GPU（Instinct）、游戏显卡", En: "Data-center GPUs (Instinct), gaming GPUs"},
		{ID: "GOOGL", Zh: "自研 TPU 芯片，谷歌云对外出租", En: "In-house TPU chips rented out on Google Cloud"},
		{ID: "AVGO", Zh: "为谷歌、Meta 等定制 AI 芯片（ASIC）、数据中心网络", En: "Custom AI chips (ASICs) for Google, Meta and others; data-center networking"},
		{ID: "AMZN", Zh: "AWS 自研 Trainium / Inferentia 芯片", En: "AWS in-house Trainium / Inferentia chips"},
		{ID: "INTC", Zh: "Gaudi AI 加速卡", En: "Gaudi AI accelerators"},
	},
	"AMD": {
		{ID: "NVDA", Zh: "数据中心 GPU、游戏显卡", En: "Data-center GPUs, gaming GPUs"},
		{ID: "INTC", Zh: "PC 与服务器 CPU（x86）", En: "PC and server CPUs (x86)"},
		{ID: "AVGO", Zh: "定制 AI 芯片（ASIC）", En: "Custom AI chips (ASICs)"},
		{ID: "QCOM", Zh: "ARM 架构 PC 处理器（骁龙 X）", En: "Arm-based PC processors (Snapdragon X)"},
	},
	"INTC": {
		{ID: "AMD", Zh: "PC 与服务器 CPU（x86）", En: "PC and server CPUs (x86)"},
		{ID: "NVDA", Zh: "数据中心 AI 算力", En: "Data-center AI compute"},
		{ID: "TSM", Zh: "晶圆代工（Intel Foundry）", En: "Contract chip manufacturing (Intel Foundry)"},
		{ID: "QCOM", Zh: "ARM 架构 PC 处理器（骁龙 X）", En: "Arm-based PC processors (Snapdragon X)"},
	},
	"AVGO": {
		{ID: "MRVL", Zh: "定制 AI 芯片（ASIC）、数据中心网络芯片", En: "Custom AI chips (ASICs), data-center networking chips"},
		{ID: "NVDA", Zh: "AI 集群网络（以太网 / InfiniBand 交换）", En: "AI cluster networking (Ethernet / InfiniBand switching)"},
		{ID: "QCOM", Zh: "Wi-Fi、蓝牙、射频芯片", En: "Wi-Fi, Bluetooth and RF chips"},
	},
	"AAPL": {
		{ID: "GOOGL", Zh: "Android 系统与 Pixel 手机、应用商店", En: "Android and Pixel phones, app store"},
		{ID: "MSFT", Zh: "Windows 电脑与平板", En: "Windows PCs and tablets"},
		{ID: "SPOT", Zh: "音乐流媒体（Apple Music）", En: "Music streaming (Apple Music)"},
	},
	"MSFT": {
		{ID: "AMZN", Zh: "云计算（AWS 对 Azure）", En: "Cloud computing (AWS vs. Azure)"},
		{ID: "GOOGL", Zh: "云计算、办公软件（Workspace）、AI 模型", En: "Cloud, productivity software (Workspace), AI models"},
		{ID: "ORCL", Zh: "云计算与数据库", En: "Cloud and databases"},
		{ID: "CRM", Zh: "企业 CRM 软件（Dynamics）", En: "Enterprise CRM software (Dynamics)"},
	},
	"GOOGL": {
		{ID: "META", Zh: "数字广告", En: "Digital advertising"},
		{ID: "MSFT", Zh: "搜索（Bing）、云计算、AI 模型", En: "Search (Bing), cloud, AI models"},
		{ID: "AMZN", Zh: "云计算、电商搜索广告", En: "Cloud, e-commerce search ads"},
	},
	"AMZN": {
		{ID: "WMT", Zh: "零售与电商", En: "Retail and e-commerce"},
		{ID: "COST", Zh: "会员制零售", En: "Membership retail"},
		{ID: "MSFT", Zh: "云计算（Azure 对 AWS）", En: "Cloud computing (Azure vs. AWS)"},
		{ID: "GOOGL", Zh: "云计算、数字广告", En: "Cloud, digital advertising"},
	},
	"META": {
		{ID: "GOOGL", Zh: "数字广告、短视频（YouTube Shorts）", En: "Digital advertising, short video (YouTube Shorts)"},
		{ID: "SNAP", Zh: "社交应用与广告", En: "Social apps and advertising"},
		{ID: "PINS", Zh: "社交内容与广告", En: "Social content and advertising"},
		{ID: "RDDT", Zh: "社区与广告", En: "Online communities and advertising"},
	},
	"TSLA": {
		{ID: "GM", Zh: "电动车", En: "Electric vehicles"},
		{ID: "F", Zh: "电动车、皮卡", En: "Electric vehicles, pickups"},
		{ID: "RIVN", Zh: "电动车", En: "Electric vehicles"},
		{ID: "GOOGL", Zh: "自动驾驶出租车（Waymo）", En: "Robotaxis (Waymo)"},
	},
	// ---------- A 股 ----------
	"1.600519": {
		{ID: "0.000858", Zh: "高端白酒", En: "Premium baijiu"},
		{ID: "0.000568", Zh: "高端白酒", En: "Premium baijiu"},
		{ID: "1.600809", Zh: "次高端白酒", En: "Upper-mid baijiu"},
		{ID: "0.002304", Zh: "次高端白酒", En: "Upper-mid baijiu"},
	},
	"0.300750": {
		{ID: "0.002594", Zh: "动力电池（弗迪电池）", En: "EV batteries (FinDreams)"},
		{ID: "0.300014", Zh: "动力与储能电池", En: "EV and energy-storage batteries"},
		{ID: "0.002074", Zh: "动力与储能电池", En: "EV and energy-storage batteries"},
		{ID: "0.300207", Zh: "动力电池", En: "EV batteries"},
	},
	"0.002594": {
		{ID: "1.601633", Zh: "燃油与新能源汽车", En: "Combustion and new-energy vehicles"},
		{ID: "1.601127", Zh: "新能源汽车（问界）", En: "New-energy vehicles (AITO)"},
		{ID: "0.000625", Zh: "燃油与新能源汽车", En: "Combustion and new-energy vehicles"},
		{ID: "1.600104", Zh: "燃油与新能源汽车", En: "Combustion and new-energy vehicles"},
		{ID: "0.300750", Zh: "动力电池", En: "EV batteries"},
	},
	"1.600036": {
		{ID: "0.000001", Zh: "零售银行", En: "Retail banking"},
		{ID: "1.601166", Zh: "股份制商业银行", En: "Joint-stock commercial banking"},
		{ID: "1.601998", Zh: "股份制商业银行", En: "Joint-stock commercial banking"},
		{ID: "0.002142", Zh: "零售与公司银行", En: "Retail and corporate banking"},
	},
	// ---------- 港股 ----------
	"116.00700": {
		{ID: "116.09999", Zh: "游戏", En: "Games"},
		{ID: "116.01024", Zh: "短视频与广告", En: "Short video and advertising"},
		{ID: "116.09988", Zh: "云计算", En: "Cloud computing"},
		{ID: "116.09888", Zh: "云计算与 AI 模型", En: "Cloud and AI models"},
	},
	"116.03690": {
		{ID: "116.09988", Zh: "外卖与即时零售（饿了么、淘宝闪购）", En: "Food delivery and instant retail (Ele.me, Taobao Instant Commerce)"},
		{ID: "116.09618", Zh: "外卖与即时零售", En: "Food delivery and instant retail"},
		{ID: "116.09961", Zh: "酒店与旅游预订", En: "Hotel and travel booking"},
	},
	"116.09988": {
		{ID: "116.09618", Zh: "电商", En: "E-commerce"},
		{ID: "116.03690", Zh: "即时零售与本地生活", En: "Instant retail and local services"},
		{ID: "116.00700", Zh: "云计算", En: "Cloud computing"},
		{ID: "116.09888", Zh: "云计算与 AI 模型", En: "Cloud and AI models"},
	},
	"116.01810": {
		{ID: "116.01211", Zh: "新能源汽车", En: "New-energy vehicles"},
		{ID: "116.02015", Zh: "新能源汽车", En: "New-energy vehicles"},
		{ID: "116.09868", Zh: "新能源汽车", En: "New-energy vehicles"},
	},
}
