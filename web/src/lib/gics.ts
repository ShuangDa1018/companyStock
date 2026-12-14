import { GICS_REPS } from './gicsReps'
import { type Text } from './stocks'

/**
 * GICS 全球行业分类标准（MSCI 与标普道琼斯联合制定，2023 年 3 月版）：
 * 11 个一级行业（Sector）→ 25 个行业组（Industry Group）→ 74 个行业（Industry）→ 163 个子行业（Sub-Industry）。
 * 代码逐级加两位（个别为 25、30 等），子行业是 8 位。按公司主营业务归类；投资主题（themes.ts）是另一套口径。
 * 这里只有分类和代表公司，不含行情与评分（数据分析在 /industry）。
 */

export type Level = 1 | 2 | 3 | 4

export type GicsNode = {
  code: string
  level: Level
  name: Text
  children: GicsNode[]
  parent?: GicsNode
}

type Raw = [code: string, zh: string, en: string, children?: Raw[]]

/** 与官方结构表逐条一致：只有一个子行业的行业也写出子行业 */
const RAW: Raw[] = [
  ['10', '能源', 'Energy', [
    ['1010', '能源', 'Energy', [
      ['101010', '能源设备与服务', 'Energy Equipment & Services', [
        ['10101010', '石油天然气钻井', 'Oil & Gas Drilling'],
        ['10101020', '石油天然气设备与服务', 'Oil & Gas Equipment & Services'],
      ]],
      ['101020', '石油、天然气与消费用燃料', 'Oil, Gas & Consumable Fuels', [
        ['10102010', '综合性石油天然气', 'Integrated Oil & Gas'],
        ['10102020', '石油天然气勘探与生产', 'Oil & Gas Exploration & Production'],
        ['10102030', '石油天然气炼制与销售', 'Oil & Gas Refining & Marketing'],
        ['10102040', '石油天然气储运', 'Oil & Gas Storage & Transportation'],
        ['10102050', '煤炭与消费用燃料', 'Coal & Consumable Fuels'],
      ]],
    ]],
  ]],
  ['15', '原材料', 'Materials', [
    ['1510', '原材料', 'Materials', [
      ['151010', '化工', 'Chemicals', [
        ['15101010', '基础化工', 'Commodity Chemicals'],
        ['15101020', '多元化工', 'Diversified Chemicals'],
        ['15101030', '化肥与农用化学品', 'Fertilizers & Agricultural Chemicals'],
        ['15101040', '工业气体', 'Industrial Gases'],
        ['15101050', '特种化工', 'Specialty Chemicals'],
      ]],
      ['151020', '建筑材料', 'Construction Materials', [['15102010', '建筑材料', 'Construction Materials']]],
      ['151030', '容器与包装', 'Containers & Packaging', [
        ['15103010', '金属、玻璃与塑料容器', 'Metal, Glass & Plastic Containers'],
        ['15103020', '纸质与塑料包装产品及材料', 'Paper & Plastic Packaging Products & Materials'],
      ]],
      ['151040', '金属与采矿', 'Metals & Mining', [
        ['15104010', '铝', 'Aluminum'],
        ['15104020', '多元金属与采矿', 'Diversified Metals & Mining'],
        ['15104025', '铜', 'Copper'],
        ['15104030', '黄金', 'Gold'],
        ['15104040', '贵金属与矿物', 'Precious Metals & Minerals'],
        ['15104045', '白银', 'Silver'],
        ['15104050', '钢铁', 'Steel'],
      ]],
      ['151050', '纸与林产品', 'Paper & Forest Products', [
        ['15105010', '林产品', 'Forest Products'],
        ['15105020', '纸制品', 'Paper Products'],
      ]],
    ]],
  ]],
  ['20', '工业', 'Industrials', [
    ['2010', '资本品', 'Capital Goods', [
      ['201010', '航空航天与国防', 'Aerospace & Defense', [['20101010', '航空航天与国防', 'Aerospace & Defense']]],
      ['201020', '建筑产品', 'Building Products', [['20102010', '建筑产品', 'Building Products']]],
      ['201030', '建筑与工程', 'Construction & Engineering', [['20103010', '建筑与工程', 'Construction & Engineering']]],
      ['201040', '电气设备', 'Electrical Equipment', [
        ['20104010', '电气部件与设备', 'Electrical Components & Equipment'],
        ['20104020', '重型电气设备', 'Heavy Electrical Equipment'],
      ]],
      ['201050', '工业集团', 'Industrial Conglomerates', [['20105010', '工业集团', 'Industrial Conglomerates']]],
      ['201060', '机械', 'Machinery', [
        ['20106010', '工程机械与重型运输设备', 'Construction Machinery & Heavy Transportation Equipment'],
        ['20106015', '农业机械', 'Agricultural & Farm Machinery'],
        ['20106020', '工业机械、用品与零部件', 'Industrial Machinery & Supplies & Components'],
      ]],
      ['201070', '贸易公司与经销商', 'Trading Companies & Distributors', [['20107010', '贸易公司与经销商', 'Trading Companies & Distributors']]],
    ]],
    ['2020', '商业与专业服务', 'Commercial & Professional Services', [
      ['202010', '商业服务与用品', 'Commercial Services & Supplies', [
        ['20201010', '商业印刷', 'Commercial Printing'],
        ['20201050', '环境与设施服务', 'Environmental & Facilities Services'],
        ['20201060', '办公服务与用品', 'Office Services & Supplies'],
        ['20201070', '综合支持服务', 'Diversified Support Services'],
        ['20201080', '安保与报警服务', 'Security & Alarm Services'],
      ]],
      ['202020', '专业服务', 'Professional Services', [
        ['20202010', '人力资源与就业服务', 'Human Resource & Employment Services'],
        ['20202020', '研究与咨询服务', 'Research & Consulting Services'],
        ['20202030', '数据处理与外包服务', 'Data Processing & Outsourced Services'],
      ]],
    ]],
    ['2030', '运输', 'Transportation', [
      ['203010', '航空货运与物流', 'Air Freight & Logistics', [['20301010', '航空货运与物流', 'Air Freight & Logistics']]],
      ['203020', '客运航空', 'Passenger Airlines', [['20302010', '客运航空', 'Passenger Airlines']]],
      ['203030', '海运', 'Marine Transportation', [['20303010', '海运', 'Marine Transportation']]],
      ['203040', '地面运输', 'Ground Transportation', [
        ['20304010', '铁路运输', 'Rail Transportation'],
        ['20304030', '地面货运', 'Cargo Ground Transportation'],
        ['20304040', '地面客运', 'Passenger Ground Transportation'],
      ]],
      ['203050', '交通基础设施', 'Transportation Infrastructure', [
        ['20305010', '机场服务', 'Airport Services'],
        ['20305020', '公路与铁路设施', 'Highways & Railtracks'],
        ['20305030', '港口与海运服务', 'Marine Ports & Services'],
      ]],
    ]],
  ]],
  ['25', '非必需消费', 'Consumer Discretionary', [
    ['2510', '汽车与零部件', 'Automobiles & Components', [
      ['251010', '汽车零部件', 'Automobile Components', [
        ['25101010', '汽车零部件与设备', 'Automotive Parts & Equipment'],
        ['25101020', '轮胎与橡胶', 'Tires & Rubber'],
      ]],
      ['251020', '汽车', 'Automobiles', [
        ['25102010', '汽车制造', 'Automobile Manufacturers'],
        ['25102020', '摩托车制造', 'Motorcycle Manufacturers'],
      ]],
    ]],
    ['2520', '耐用消费品与服装', 'Consumer Durables & Apparel', [
      ['252010', '家庭耐用品', 'Household Durables', [
        ['25201010', '消费电子', 'Consumer Electronics'],
        ['25201020', '家居装饰', 'Home Furnishings'],
        ['25201030', '住宅建筑', 'Homebuilding'],
        ['25201040', '家用电器', 'Household Appliances'],
        ['25201050', '家居用品与特色商品', 'Housewares & Specialties'],
      ]],
      ['252020', '休闲产品', 'Leisure Products', [['25202010', '休闲产品', 'Leisure Products']]],
      ['252030', '纺织、服装与奢侈品', 'Textiles, Apparel & Luxury Goods', [
        ['25203010', '服装、配饰与奢侈品', 'Apparel, Accessories & Luxury Goods'],
        ['25203020', '鞋类', 'Footwear'],
        ['25203030', '纺织品', 'Textiles'],
      ]],
    ]],
    ['2530', '消费者服务', 'Consumer Services', [
      ['253010', '酒店、餐饮与休闲', 'Hotels, Restaurants & Leisure', [
        ['25301010', '赌场与博彩', 'Casinos & Gaming'],
        ['25301020', '酒店、度假村与邮轮', 'Hotels, Resorts & Cruise Lines'],
        ['25301030', '休闲设施', 'Leisure Facilities'],
        ['25301040', '餐饮', 'Restaurants'],
      ]],
      ['253020', '综合消费者服务', 'Diversified Consumer Services', [
        ['25302010', '教育服务', 'Education Services'],
        ['25302020', '专业消费者服务', 'Specialized Consumer Services'],
      ]],
    ]],
    ['2550', '非必需消费品经销与零售', 'Consumer Discretionary Distribution & Retail', [
      ['255010', '经销商', 'Distributors', [['25501010', '经销商', 'Distributors']]],
      ['255030', '综合零售', 'Broadline Retail', [['25503030', '综合零售', 'Broadline Retail']]],
      ['255040', '专业零售', 'Specialty Retail', [
        ['25504010', '服装零售', 'Apparel Retail'],
        ['25504020', '电脑与电子产品零售', 'Computer & Electronics Retail'],
        ['25504030', '家装零售', 'Home Improvement Retail'],
        ['25504040', '其他专业零售', 'Other Specialty Retail'],
        ['25504050', '汽车零售', 'Automotive Retail'],
        ['25504060', '家居零售', 'Homefurnishing Retail'],
      ]],
    ]],
  ]],
  ['30', '必需消费', 'Consumer Staples', [
    ['3010', '必需消费品经销与零售', 'Consumer Staples Distribution & Retail', [
      ['301010', '必需消费品经销与零售', 'Consumer Staples Distribution & Retail', [
        ['30101010', '药品零售', 'Drug Retail'],
        ['30101020', '食品分销', 'Food Distributors'],
        ['30101030', '食品零售', 'Food Retail'],
        ['30101040', '必需消费品综合零售', 'Consumer Staples Merchandise Retail'],
      ]],
    ]],
    ['3020', '食品、饮料与烟草', 'Food, Beverage & Tobacco', [
      ['302010', '饮料', 'Beverages', [
        ['30201010', '啤酒', 'Brewers'],
        ['30201020', '烈酒与葡萄酒', 'Distillers & Vintners'],
        ['30201030', '软饮料与无酒精饮料', 'Soft Drinks & Non-alcoholic Beverages'],
      ]],
      ['302020', '食品', 'Food Products', [
        ['30202010', '农产品与服务', 'Agricultural Products & Services'],
        ['30202030', '包装食品与肉类', 'Packaged Foods & Meats'],
      ]],
      ['302030', '烟草', 'Tobacco', [['30203010', '烟草', 'Tobacco']]],
    ]],
    ['3030', '家庭与个人用品', 'Household & Personal Products', [
      ['303010', '家庭用品', 'Household Products', [['30301010', '家庭用品', 'Household Products']]],
      ['303020', '个人护理用品', 'Personal Care Products', [['30302010', '个人护理用品', 'Personal Care Products']]],
    ]],
  ]],
  ['35', '医疗保健', 'Health Care', [
    ['3510', '医疗设备与服务', 'Health Care Equipment & Services', [
      ['351010', '医疗设备与用品', 'Health Care Equipment & Supplies', [
        ['35101010', '医疗设备', 'Health Care Equipment'],
        ['35101020', '医疗用品', 'Health Care Supplies'],
      ]],
      ['351020', '医疗服务提供商', 'Health Care Providers & Services', [
        ['35102010', '医疗产品分销', 'Health Care Distributors'],
        ['35102015', '医疗服务', 'Health Care Services'],
        ['35102020', '医疗机构', 'Health Care Facilities'],
        ['35102030', '管理式医疗', 'Managed Health Care'],
      ]],
      ['351030', '医疗科技', 'Health Care Technology', [['35103010', '医疗科技', 'Health Care Technology']]],
    ]],
    ['3520', '制药、生物科技与生命科学', 'Pharmaceuticals, Biotechnology & Life Sciences', [
      ['352010', '生物科技', 'Biotechnology', [['35201010', '生物科技', 'Biotechnology']]],
      ['352020', '制药', 'Pharmaceuticals', [['35202010', '制药', 'Pharmaceuticals']]],
      ['352030', '生命科学工具与服务', 'Life Sciences Tools & Services', [['35203010', '生命科学工具与服务', 'Life Sciences Tools & Services']]],
    ]],
  ]],
  ['40', '金融', 'Financials', [
    ['4010', '银行', 'Banks', [
      ['401010', '银行', 'Banks', [
        ['40101010', '综合性银行', 'Diversified Banks'],
        ['40101015', '区域性银行', 'Regional Banks'],
      ]],
    ]],
    ['4020', '金融服务', 'Financial Services', [
      ['402010', '金融服务', 'Financial Services', [
        ['40201020', '多元金融服务', 'Diversified Financial Services'],
        ['40201030', '多元化控股', 'Multi-Sector Holdings'],
        ['40201040', '专业金融', 'Specialized Finance'],
        ['40201050', '商业与住房抵押贷款', 'Commercial & Residential Mortgage Finance'],
        ['40201060', '交易与支付处理服务', 'Transaction & Payment Processing Services'],
      ]],
      ['402020', '消费金融', 'Consumer Finance', [['40202010', '消费金融', 'Consumer Finance']]],
      ['402030', '资本市场', 'Capital Markets', [
        ['40203010', '资产管理与托管银行', 'Asset Management & Custody Banks'],
        ['40203020', '投资银行与经纪', 'Investment Banking & Brokerage'],
        ['40203030', '多元资本市场', 'Diversified Capital Markets'],
        ['40203040', '金融交易所与数据', 'Financial Exchanges & Data'],
      ]],
      ['402040', '抵押贷款 REIT', 'Mortgage Real Estate Investment Trusts (REITs)', [['40204010', '抵押贷款 REIT', 'Mortgage REITs']]],
    ]],
    ['4030', '保险', 'Insurance', [
      ['403010', '保险', 'Insurance', [
        ['40301010', '保险经纪', 'Insurance Brokers'],
        ['40301020', '人寿与健康保险', 'Life & Health Insurance'],
        ['40301030', '多元保险', 'Multi-line Insurance'],
        ['40301040', '财产与意外险', 'Property & Casualty Insurance'],
        ['40301050', '再保险', 'Reinsurance'],
      ]],
    ]],
  ]],
  ['45', '信息技术', 'Information Technology', [
    ['4510', '软件与服务', 'Software & Services', [
      ['451020', 'IT 服务', 'IT Services', [
        ['45102010', 'IT 咨询与其他服务', 'IT Consulting & Other Services'],
        ['45102030', '互联网服务与基础设施', 'Internet Services & Infrastructure'],
      ]],
      ['451030', '软件', 'Software', [
        ['45103010', '应用软件', 'Application Software'],
        ['45103020', '系统软件', 'Systems Software'],
      ]],
    ]],
    ['4520', '技术硬件与设备', 'Technology Hardware & Equipment', [
      ['452010', '通信设备', 'Communications Equipment', [['45201020', '通信设备', 'Communications Equipment']]],
      ['452020', '技术硬件、存储与外设', 'Technology Hardware, Storage & Peripherals', [
        ['45202030', '技术硬件、存储与外设', 'Technology Hardware, Storage & Peripherals'],
      ]],
      ['452030', '电子设备、仪器与元件', 'Electronic Equipment, Instruments & Components', [
        ['45203010', '电子设备与仪器', 'Electronic Equipment & Instruments'],
        ['45203015', '电子元件', 'Electronic Components'],
        ['45203020', '电子制造服务', 'Electronic Manufacturing Services'],
        ['45203030', '科技产品经销', 'Technology Distributors'],
      ]],
    ]],
    ['4530', '半导体与半导体设备', 'Semiconductors & Semiconductor Equipment', [
      ['453010', '半导体与半导体设备', 'Semiconductors & Semiconductor Equipment', [
        ['45301010', '半导体材料与设备', 'Semiconductor Materials & Equipment'],
        ['45301020', '半导体', 'Semiconductors'],
      ]],
    ]],
  ]],
  ['50', '通信服务', 'Communication Services', [
    ['5010', '电信服务', 'Telecommunication Services', [
      ['501010', '综合电信服务', 'Diversified Telecommunication Services', [
        ['50101010', '替代运营商', 'Alternative Carriers'],
        ['50101020', '综合电信运营', 'Integrated Telecommunication Services'],
      ]],
      ['501020', '无线电信服务', 'Wireless Telecommunication Services', [['50102010', '无线电信服务', 'Wireless Telecommunication Services']]],
    ]],
    ['5020', '媒体与娱乐', 'Media & Entertainment', [
      ['502010', '媒体', 'Media', [
        ['50201010', '广告', 'Advertising'],
        ['50201020', '广播', 'Broadcasting'],
        ['50201030', '有线与卫星', 'Cable & Satellite'],
        ['50201040', '出版', 'Publishing'],
      ]],
      ['502020', '娱乐', 'Entertainment', [
        ['50202010', '电影与娱乐', 'Movies & Entertainment'],
        ['50202020', '互动家庭娱乐', 'Interactive Home Entertainment'],
      ]],
      ['502030', '互动媒体与服务', 'Interactive Media & Services', [['50203010', '互动媒体与服务', 'Interactive Media & Services']]],
    ]],
  ]],
  ['55', '公用事业', 'Utilities', [
    ['5510', '公用事业', 'Utilities', [
      ['551010', '电力', 'Electric Utilities', [['55101010', '电力', 'Electric Utilities']]],
      ['551020', '燃气', 'Gas Utilities', [['55102010', '燃气', 'Gas Utilities']]],
      ['551030', '综合公用事业', 'Multi-Utilities', [['55103010', '综合公用事业', 'Multi-Utilities']]],
      ['551040', '水务', 'Water Utilities', [['55104010', '水务', 'Water Utilities']]],
      ['551050', '独立发电商与可再生电力', 'Independent Power and Renewable Electricity Producers', [
        ['55105010', '独立发电商与能源交易商', 'Independent Power Producers & Energy Traders'],
        ['55105020', '可再生电力', 'Renewable Electricity'],
      ]],
    ]],
  ]],
  ['60', '房地产', 'Real Estate', [
    ['6010', '股权型 REIT', 'Equity Real Estate Investment Trusts (REITs)', [
      ['601010', '多元化 REIT', 'Diversified REITs', [['60101010', '多元化 REIT', 'Diversified REITs']]],
      ['601025', '工业 REIT', 'Industrial REITs', [['60102510', '工业 REIT', 'Industrial REITs']]],
      ['601030', '酒店与度假村 REIT', 'Hotel & Resort REITs', [['60103010', '酒店与度假村 REIT', 'Hotel & Resort REITs']]],
      ['601040', '办公 REIT', 'Office REITs', [['60104010', '办公 REIT', 'Office REITs']]],
      ['601050', '医疗 REIT', 'Health Care REITs', [['60105010', '医疗 REIT', 'Health Care REITs']]],
      ['601060', '住宅 REIT', 'Residential REITs', [
        ['60106010', '多户住宅 REIT', 'Multi-Family Residential REITs'],
        ['60106020', '单户住宅 REIT', 'Single-Family Residential REITs'],
      ]],
      ['601070', '零售 REIT', 'Retail REITs', [['60107010', '零售 REIT', 'Retail REITs']]],
      ['601080', '专业 REIT', 'Specialized REITs', [
        ['60108010', '其他专业 REIT', 'Other Specialized REITs'],
        ['60108020', '自助仓储 REIT', 'Self-Storage REITs'],
        ['60108030', '通信铁塔 REIT', 'Telecom Tower REITs'],
        ['60108040', '林地 REIT', 'Timber REITs'],
        ['60108050', '数据中心 REIT', 'Data Center REITs'],
      ]],
    ]],
    ['6020', '房地产管理与开发', 'Real Estate Management & Development', [
      ['602010', '房地产管理与开发', 'Real Estate Management & Development', [
        ['60201010', '多元房地产活动', 'Diversified Real Estate Activities'],
        ['60201020', '房地产运营公司', 'Real Estate Operating Companies'],
        ['60201030', '房地产开发', 'Real Estate Development'],
        ['60201040', '房地产服务', 'Real Estate Services'],
      ]],
    ]],
  ]],
]

/** 一级行业的一句话说明 */
export const SECTOR_DESC: Record<string, Text> = {
  '10': { zh: '石油天然气的开采、炼化、油服与管道，以及煤炭和铀等燃料，跟随大宗商品价格。', en: 'Oil & gas production, refining, services and pipelines, plus coal and uranium — follows commodity prices.' },
  '15': { zh: '化工、建材、包装、金属矿产与纸业，强周期。', en: 'Chemicals, construction materials, packaging, metals & mining and paper — highly cyclical.' },
  '20': { zh: '航空国防、电气设备、机械、商业服务与运输，跟随资本开支和政府订单。', en: 'Aerospace & defense, electrical gear, machinery, business services and transport — tied to capex and government orders.' },
  '25': { zh: '汽车、耐用品与服装、酒店餐饮与零售，跟随居民可支配收入和消费信心。', en: 'Autos, durables & apparel, hotels & restaurants and retail — moves with disposable income and confidence.' },
  '30': { zh: '食品饮料、烟草、日用品与超市，需求稳定，偏防御。', en: 'Food, beverages, tobacco, household goods and grocers — steady demand, defensive.' },
  '35': { zh: '医疗设备与服务、制药、生物科技与生命科学工具，受药品周期和医保政策影响。', en: 'Medical devices & services, pharma, biotech and life-science tools — driven by drug cycles and reimbursement.' },
  '40': { zh: '银行、支付与金融服务、资本市场与保险，利率和信用周期是主要变量。', en: 'Banks, payments & financial services, capital markets and insurance — rates and credit cycles drive the group.' },
  '45': { zh: '软件与 IT 服务、技术硬件、半导体，美股市值占比最大的板块。', en: 'Software & IT services, hardware and semiconductors — the largest US sector by market cap.' },
  '50': { zh: '电信运营商、媒体娱乐与互联网平台，收入主要来自广告和订阅。', en: 'Telecom carriers, media & entertainment and internet platforms, funded mostly by ads and subscriptions.' },
  '55': { zh: '电力、燃气、水务与独立发电商，受监管、高分红。', en: 'Electric, gas and water utilities and independent power producers — regulated, high dividends.' },
  '60': { zh: '股权型 REIT 与房地产开发管理，对利率敏感。', en: 'Equity REITs and real estate management & development — rate-sensitive.' },
}

/** 子行业的代表公司（美股，按市值取前几家），由 scripts/gics-reps.py 生成 */
export const REPS: Record<string, string[]> = GICS_REPS

function build(raw: Raw, level: Level, parent?: GicsNode): GicsNode {
  const [code, zh, en, kids] = raw
  const node: GicsNode = { code, level, name: { zh, en }, children: [], parent }
  node.children = (kids ?? []).map((child) => build(child, (level + 1) as Level, node))
  return node
}

export const SECTORS: GicsNode[] = RAW.map((raw) => build(raw, 1))

const INDEX = new Map<string, GicsNode>()
const walk = (node: GicsNode) => {
  INDEX.set(node.code, node)
  node.children.forEach(walk)
}
SECTORS.forEach(walk)

export const ALL_NODES: GicsNode[] = [...INDEX.values()]

export const findNode = (code: string) => INDEX.get(code)

/** 从一级行业到自己（含自己） */
export function lineage(node: GicsNode): GicsNode[] {
  const list: GicsNode[] = []
  for (let cur: GicsNode | undefined = node; cur; cur = cur.parent) list.unshift(cur)
  return list
}

/** 自己下面的所有子行业（子行业返回自己） */
export function leaves(node: GicsNode): GicsNode[] {
  return node.level === 4 ? [node] : node.children.flatMap(leaves)
}

/** 各级数量 */
export function countBelow(node: GicsNode): Record<Level, number> {
  const out: Record<Level, number> = { 1: 0, 2: 0, 3: 0, 4: 0 }
  const visit = (n: GicsNode) => {
    out[n.level] += 1
    n.children.forEach(visit)
  }
  node.children.forEach(visit)
  return out
}

export const TOTALS: Record<Level, number> = {
  1: ALL_NODES.filter((n) => n.level === 1).length,
  2: ALL_NODES.filter((n) => n.level === 2).length,
  3: ALL_NODES.filter((n) => n.level === 3).length,
  4: ALL_NODES.filter((n) => n.level === 4).length,
}

export const gicsPath = (node: GicsNode) => `/sectors/${node.code}`

/** 子行业的代表公司；上级节点汇总下面所有子行业的 */
export const repsOf = (node: GicsNode): string[] => [...new Set(leaves(node).flatMap((leaf) => REPS[leaf.code] ?? []))]
