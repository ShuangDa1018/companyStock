import { type Text } from '../stocks'
import type { IndustryAnalysis } from '../gicsAnalysis'

/** 必需消费（30）与医疗保健（35）各行业的分析（写法见 ../gicsAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

const U = '2026-12-24'

export const STAPLES_HEALTH_ANALYSIS: Record<string, IndustryAnalysis> = {
  // ───────────── 必需消费 ─────────────
  '301010': {
    updated: U,
    style: 'defensive',
    driver: tx('客流与客单、采购规模带来的成本优势，以及会员费、广告等高毛利附加收入', 'Traffic and basket size, scale-driven buying costs, and high-margin add-ons such as membership fees and ads'),
    summary: tx(
      '这个行业把食品和日用品从厂商送到消费者手里：大卖场与仓储会员店（沃尔玛、Costco）、超市（Kroger）、折扣店，以及给餐厅供货的食品分销商（Sysco）。商品本身利润很薄，赚钱靠周转快、规模大能压低进货价，再加上会员费、零售媒体广告和第三方卖家这些高毛利收入。现在的看点是龙头借电商、配送和广告继续拉开差距，而低价折扣店和普通超市承压。药品零售子行业目前没有美股代表：沃尔格林已被私有化，CVS 的门店业务按 GICS 归在医疗服务。',
      'This industry moves food and household goods from makers to consumers: supercenters and warehouse clubs (Walmart, Costco), grocers (Kroger), dollar stores, and food distributors that supply restaurants (Sysco). Margins on goods are thin; profit comes from fast turnover, scale purchasing, and high-margin extras such as membership fees, retail-media ads and third-party marketplaces. The current story is leaders widening their lead through e-commerce, delivery and ads, while dollar stores and ordinary grocers are squeezed. The Drug Retail sub-industry has no US-listed representative now: Walgreens went private, and CVS’s stores sit under health care services in GICS.',
    ),
    logic: [
      tx('食品日用品需求稳定，消费者在经济差时会转向更便宜的大渠道。', 'Demand for food and essentials is steady, and in downturns shoppers trade down to cheaper large chains.'),
      tx('规模越大，进货价、物流成本和自有品牌优势越大，可以把价格压得更低。', 'Bigger scale means better purchasing, cheaper logistics and stronger private labels, allowing lower prices.'),
      tx('低价带来更多客流，客流又支撑会员费、广告和第三方卖家等高毛利收入。', 'Low prices draw traffic, and traffic supports high-margin income from memberships, ads and marketplace sellers.'),
      tx('这些附加收入让龙头的利润率提高，形成“越大越强”的循环。', 'These add-ons lift leaders’ margins, a loop where the biggest get stronger.'),
    ],
    chain: {
      upstream: [
        { id: 'brands', label: tx('食品与日用品品牌商', 'Food & household brands'), role: tx('供货方，和零售商博弈价格与货架', 'Suppliers that bargain over price and shelf space'), gics: '302020' },
        { id: 'logistics', label: tx('物流与配送', 'Logistics & delivery'), role: tx('仓储、干线和最后一公里', 'Warehousing, trucking and last mile'), gics: '203010' },
      ],
      core: [
        { id: 'mass', label: tx('大卖场与仓储会员店', 'Supercenters & warehouse clubs'), role: tx('规模最大，靠低价、会员费和广告', 'Largest scale; low prices, fees and ads'), stocks: ['105.WMT', '105.COST', '106.TGT'] },
        { id: 'grocery', label: tx('超市、折扣店与即时配送', 'Grocers, dollar stores & delivery'), role: tx('社区覆盖，竞争激烈', 'Neighborhood reach, intense competition'), stocks: ['106.KR', '106.DG', '105.DLTR', '105.CART'] },
        { id: 'foodsvc', label: tx('餐饮食品分销', 'Foodservice distribution'), role: tx('给餐厅和机构配送食材', 'Deliver food to restaurants and institutions'), stocks: ['106.SYY', '106.USFD', '106.PFGC'] },
      ],
      downstream: [
        { id: 'online', label: tx('电商与零售媒体', 'E-commerce & retail media'), role: tx('线上订单和广告变现，与亚马逊竞争', 'Online orders and ad sales, competing with Amazon'), gics: '255030' },
      ],
      demand: [
        { id: 'households', label: tx('家庭消费者', 'Households'), role: tx('刚需购买，对价格敏感', 'Essential, price-sensitive buying') },
        { id: 'restaurants', label: tx('餐厅与机构', 'Restaurants & institutions'), role: tx('外出就餐需求决定食材分销量', 'Dining-out demand sets distribution volume'), gics: '253010' },
      ],
      edges: [
        { from: 'brands', to: 'mass', label: tx('供货', 'Supply') },
        { from: 'brands', to: 'foodsvc', label: tx('食材', 'Food products') },
        { from: 'logistics', to: 'grocery', label: tx('配送', 'Delivery') },
        { from: 'mass', to: 'online', label: tx('线上与广告', 'Online & ads') },
        { from: 'mass', to: 'households', label: tx('低价商品', 'Low-price goods') },
        { from: 'grocery', to: 'households', label: tx('日常采购', 'Daily shopping') },
        { from: 'foodsvc', to: 'restaurants', label: tx('食材配送', 'Food delivery') },
      ],
    },
    drivers: [
      tx('消费者降级购物，流量向沃尔玛、Costco 等低价龙头集中。', 'Trade-down shopping concentrates traffic at low-price leaders such as Walmart and Costco.'),
      tx('零售媒体广告和会员费收入快速增长，抬高整体利润率。', 'Fast-growing retail-media ads and membership fees lift overall margins.'),
      tx('线上下单、门店自提和当日送达提高客户粘性。', 'Online ordering, store pickup and same-day delivery raise loyalty.'),
      tx('食品价格温和上涨时，名义销售额自然增长。', 'Mild food inflation lifts nominal sales.'),
    ],
    risks: [
      tx('亚马逊在生鲜和日用品上持续加码，价格竞争加剧。', 'Amazon keeps pushing into groceries and essentials, intensifying price competition.'),
      tx('工资、损耗（盗窃）和运费上涨挤压本来就薄的利润。', 'Higher wages, shrink (theft) and freight costs squeeze already thin margins.'),
      tx('低收入人群预算紧张、食品补贴变化会打击折扣店。', 'Strained low-income budgets and food-aid changes hurt dollar stores.'),
      tx('龙头估值已经很高，增速放缓会带来大幅回调。', 'Leaders trade at high valuations; slower growth could bring sharp pullbacks.'),
    ],
    watch: [
      tx('沃尔玛、Costco 同店销售与客流、客单', 'Walmart and Costco comparable sales, traffic and ticket'),
      tx('会员续费率与付费会员数', 'Membership renewal rates and paid members'),
      tx('零售媒体广告收入增速', 'Retail-media advertising growth'),
      tx('美国食品 CPI（在家食品）', 'US food-at-home CPI'),
      tx('餐饮客流与食品分销商的箱量增长', 'Restaurant traffic and foodservice case growth'),
    ],
  },

  '302010': {
    updated: U,
    style: 'defensive',
    driver: tx('品牌定价权与销量，以及原料、包装和汇率成本', 'Brand pricing power and volume, net of ingredient, packaging and currency costs'),
    summary: tx(
      '饮料行业包括软饮料（可口可乐、百事、Monster）、啤酒（百威英博、Molson Coors）和烈酒葡萄酒（星座品牌）。品牌公司卖浓缩液或成品，靠品牌溢价和全球渠道赚钱，装瓶商负责生产配送。过去几年主要靠提价撑收入，现在销量疲软：年轻人喝酒减少、GLP-1 减重药抑制饮食、拉美裔消费受移民政策影响。争论在于软饮料的提价和创新能否持续，以及酒类的需求下滑是周期性还是长期的。',
      'Beverages covers soft drinks (Coca-Cola, PepsiCo, Monster), brewers (AB InBev, Molson Coors) and spirits and wine (Constellation). Brand owners sell concentrate or finished drinks and profit from brand premiums and global distribution, while bottlers produce and deliver. Recent revenue leaned on price increases; volumes are now soft as young people drink less alcohol, GLP-1 drugs curb consumption, and Hispanic spending is hit by immigration policy. The debate is whether soft-drink pricing and innovation can hold up, and whether the alcohol slump is cyclical or structural.',
    ),
    logic: [
      tx('强品牌让饮料公司可以定期提价，消费者很少因为几分钱换牌子。', 'Strong brands let drink makers raise prices regularly; few consumers switch over a few cents.'),
      tx('浓缩液模式资本投入轻，品牌商拿走大部分利润，装瓶商承担工厂和车队。', 'The concentrate model is asset-light: brand owners keep most of the profit while bottlers own plants and trucks.'),
      tx('全球渠道和冰柜、货架位置形成壁垒，新品牌难以铺货。', 'Global distribution plus cooler and shelf space form a moat that new brands struggle to cross.'),
      tx('收入增长 = 价格 + 销量 + 产品结构；当提价空间收窄，销量就成为关键。', 'Growth = price + volume + mix; as pricing room narrows, volume becomes decisive.'),
    ],
    chain: {
      upstream: [
        { id: 'ingredients', label: tx('糖、谷物与农产品', 'Sugar, grains & crops'), role: tx('甜味剂、麦芽、葡萄等原料', 'Sweeteners, malt, grapes and other inputs'), gics: '302020' },
        { id: 'packaging', label: tx('铝罐与包装', 'Cans & packaging'), role: tx('铝价和关税影响成本', 'Aluminum prices and tariffs drive cost'), stocks: ['106.BALL'], gics: '151030' },
      ],
      core: [
        { id: 'soft', label: tx('软饮料与能量饮料', 'Soft & energy drinks'), role: tx('品牌商卖浓缩液，装瓶商生产配送', 'Brands sell concentrate; bottlers make and deliver'), stocks: ['106.KO', '105.PEP', '105.MNST', '105.KDP', '105.COKE'] },
        { id: 'beer', label: tx('啤酒', 'Brewers'), role: tx('规模生产，销量长期下滑', 'Scale producers facing long-run volume decline'), stocks: ['106.BUD', '106.TAP'] },
        { id: 'spirits', label: tx('烈酒与葡萄酒', 'Spirits & wine'), role: tx('高端化撑利润，库存周期明显', 'Premiumization supports margins; inventory cycles matter'), stocks: ['106.STZ'] },
      ],
      downstream: [
        { id: 'retail', label: tx('商超与便利店', 'Grocers & convenience stores'), role: tx('主要零售渠道', 'Main retail channel'), gics: '301010' },
        { id: 'onprem', label: tx('餐厅、酒吧与球场', 'Restaurants, bars & venues'), role: tx('现场饮用，利润率更高', 'On-premise consumption, higher margins'), gics: '253010' },
      ],
      demand: [
        { id: 'consumers', label: tx('全球消费者', 'Consumers worldwide'), role: tx('新兴市场贡献销量增长', 'Emerging markets drive volume growth') },
      ],
      edges: [
        { from: 'ingredients', to: 'soft', label: tx('原料', 'Inputs') },
        { from: 'packaging', to: 'beer', label: tx('罐与瓶', 'Cans & bottles') },
        { from: 'soft', to: 'retail', label: tx('铺货', 'Distribution') },
        { from: 'beer', to: 'onprem', label: tx('现场饮用', 'On-premise') },
        { from: 'spirits', to: 'retail', label: tx('经销商渠道', 'Via distributors') },
        { from: 'retail', to: 'consumers', label: tx('零售', 'Retail') },
        { from: 'onprem', to: 'consumers', label: tx('餐饮', 'Food service') },
      ],
    },
    drivers: [
      tx('品牌提价能力和产品结构升级（无糖、能量饮料、高端酒）。', 'Pricing power and mix upgrades (zero-sugar, energy drinks, premium spirits).'),
      tx('新兴市场人均消费提升带来销量增长。', 'Rising per-capita consumption in emerging markets adds volume.'),
      tx('能量饮料、功能饮料等新品类渗透率上升。', 'Growing penetration of energy and functional drinks.'),
    ],
    risks: [
      tx('年轻一代饮酒减少，啤酒和烈酒需求可能长期下行。', 'Younger generations drink less, which may mean a lasting decline for beer and spirits.'),
      tx('GLP-1 减重药普及，含糖饮料和零食消费受抑制。', 'Wider GLP-1 use could curb sugary drink consumption.'),
      tx('铝罐关税和汇率波动压缩利润。', 'Aluminum tariffs and currency swings compress margins.'),
      tx('糖税、健康法规和移民政策影响特定人群消费。', 'Sugar taxes, health rules and immigration policy hit specific consumer groups.'),
    ],
    watch: [
      tx('可口可乐、百事的销量（有机箱量）增速与提价幅度', 'Coca-Cola and PepsiCo unit-case volume versus pricing'),
      tx('尼尔森等扫描数据里的啤酒与烈酒销量', 'Scanner-data volumes for beer and spirits'),
      tx('铝价及中西部铝溢价', 'Aluminum price and Midwest premium'),
      tx('能量饮料品类增速', 'Energy-drink category growth'),
      tx('盖洛普等调查中的美国饮酒比例', 'Share of US adults who drink (Gallup and similar surveys)'),
    ],
  },

  '302020': {
    updated: U,
    style: 'defensive',
    driver: tx('包装食品看销量与提价；农产品加工看大宗商品价差', 'Packaged foods: volume and pricing; agribusiness: commodity crush and processing spreads'),
    summary: tx(
      '食品行业分两块：包装食品与肉类（亿滋、好时、卡夫亨氏、泰森、通用磨坊）把原料做成品牌产品；农产品加工与贸易（ADM、邦吉、Darling）收购谷物油籽，压榨、加工后卖给食品厂和生物燃料厂。包装食品本来是典型防御股，但近两年销量持续下滑：提价已到顶、自有品牌抢份额、GLP-1 改变饮食习惯、健康政策对添加剂施压。农产品加工更像周期股，利润取决于压榨价差和生物燃料政策。',
      'Food has two parts: packaged foods and meats (Mondelez, Hershey, Kraft Heinz, Tyson, General Mills) turn raw materials into branded products; agribusiness (ADM, Bunge, Darling) buys grains and oilseeds, crushes and processes them, and sells to food and biofuel makers. Packaged food used to be a classic defensive group, but volumes have fallen for two years: pricing has peaked, private labels are gaining, GLP-1 drugs change eating habits, and health policy is pressuring additives. Agribusiness behaves more like a cyclical, with profits tied to crush spreads and biofuel policy.',
    ),
    logic: [
      tx('农户种出谷物、油籽和牲畜，农产品加工商靠规模和物流网络赚加工价差。', 'Farmers grow grains, oilseeds and livestock; processors earn spreads through scale and logistics.'),
      tx('生物燃料政策（可再生柴油配额）决定植物油需求，进而影响压榨利润。', 'Biofuel mandates set vegetable-oil demand and thus crush margins.'),
      tx('品牌食品公司把原料做成零食、调味品和肉制品，利润来自品牌溢价和货架位置。', 'Brand owners turn inputs into snacks, sauces and meats, profiting from brand premiums and shelf space.'),
      tx('当提价空间耗尽、销量下滑，品牌商只能靠控制成本、并购或剥离业务维持利润。', 'With pricing exhausted and volumes falling, brands rely on cost cuts, deals or divestitures to hold profits.'),
    ],
    chain: {
      upstream: [
        { id: 'farm', label: tx('种子、化肥与农机', 'Seeds, fertilizer & farm equipment'), role: tx('决定农产品产量和成本', 'Set crop yields and costs'), stocks: ['106.CTVA', '106.MOS', '106.DE'], gics: '151010' },
        { id: 'cocoa', label: tx('可可、糖与牲畜', 'Cocoa, sugar & livestock'), role: tx('价格波动直接影响食品毛利', 'Price swings hit food margins directly') },
      ],
      core: [
        { id: 'agri', label: tx('农产品加工与贸易', 'Agribusiness'), role: tx('收购、压榨、加工，赚价差', 'Buy, crush and process for a spread'), stocks: ['106.ADM', '106.BG', '106.DAR', '106.INGR'] },
        { id: 'packaged', label: tx('包装食品', 'Packaged foods'), role: tx('品牌零食、调味品和速食', 'Branded snacks, sauces and convenience food'), stocks: ['105.MDLZ', '106.HSY', '106.KHC', '106.GIS'] },
        { id: 'meat', label: tx('肉类加工', 'Meat processing'), role: tx('受牛群和猪鸡周期影响大', 'Exposed to cattle, hog and chicken cycles'), stocks: ['106.TSN'] },
      ],
      downstream: [
        { id: 'retail', label: tx('商超与仓储店', 'Grocers & clubs'), role: tx('掌握货架，推自有品牌', 'Control shelves and push private labels'), gics: '301010' },
        { id: 'biofuel', label: tx('生物燃料与炼厂', 'Biofuels & refiners'), role: tx('植物油和动物油脂的大买家', 'Major buyers of vegetable oil and fats'), gics: '101020' },
      ],
      demand: [
        { id: 'consumers', label: tx('消费者', 'Consumers'), role: tx('健康意识和 GLP-1 改变购买习惯', 'Health concerns and GLP-1 shift habits'), theme: 'glp1' },
      ],
      edges: [
        { from: 'farm', to: 'agri', label: tx('谷物油籽', 'Grains & oilseeds') },
        { from: 'agri', to: 'packaged', label: tx('配料', 'Ingredients') },
        { from: 'agri', to: 'biofuel', label: tx('植物油', 'Vegetable oil') },
        { from: 'cocoa', to: 'packaged', label: tx('原料', 'Raw materials') },
        { from: 'packaged', to: 'retail', label: tx('铺货', 'Distribution') },
        { from: 'meat', to: 'retail', label: tx('肉制品', 'Meat') },
        { from: 'retail', to: 'consumers', label: tx('零售', 'Retail') },
      ],
    },
    drivers: [
      tx('原料价格回落时，包装食品毛利率修复。', 'Falling input costs restore packaged-food margins.'),
      tx('生物燃料配额提高，带动植物油需求和压榨利润。', 'Higher biofuel mandates lift vegetable-oil demand and crush margins.'),
      tx('行业并购、拆分和品牌剥离带来估值重估。', 'Mergers, spin-offs and brand sales can re-rate the group.'),
    ],
    risks: [
      tx('GLP-1 减重药普及，零食和高热量食品销量受压。', 'GLP-1 adoption weighs on snacks and calorie-dense foods.'),
      tx('自有品牌份额上升，削弱品牌定价权。', 'Rising private-label share erodes brand pricing power.'),
      tx('“让美国再次健康”等政策推动限制人工色素和添加剂，增加配方改造成本。', 'Health policy pushing limits on artificial dyes and additives raises reformulation costs.'),
      tx('可可、牛肉价格剧烈波动，关税影响农产品出口。', 'Volatile cocoa and beef prices; tariffs disrupt farm exports.'),
    ],
    watch: [
      tx('包装食品公司的销量/组合增速（剔除提价）', 'Packaged-food volume/mix growth excluding price'),
      tx('可可、牛肉、大豆和豆油期货价格', 'Cocoa, cattle, soybean and soybean-oil futures'),
      tx('EPA 可再生燃料（RVO）配额和 45Z 税收抵免细则', 'EPA renewable-fuel (RVO) volumes and 45Z tax-credit rules'),
      tx('自有品牌在商超的份额', 'Private-label share at grocers'),
      tx('FDA 对食品添加剂的监管动向', 'FDA actions on food additives'),
    ],
  },

  '302030': {
    updated: U,
    style: 'defensive',
    driver: tx('传统卷烟的提价能力抵消销量下滑，以及无烟产品的增长', 'Cigarette price increases offsetting volume decline, plus growth in smoke-free products'),
    summary: tx(
      '烟草行业由菲莫国际、奥驰亚等少数几家公司主导，另有环球烟叶这样的烟叶供应商。卷烟销量每年都在下滑，但成瘾性和极强的定价权让厂商能年年提价，现金流稳定，大部分拿来分红和回购。现在的核心是向无烟产品转型：菲莫的 IQOS 加热烟和 ZYN 尼古丁袋增长快，奥驰亚在美国的新品进展较慢。争论在于无烟产品能否在卷烟萎缩前接上来，以及监管和诉讼风险。',
      'Tobacco is dominated by a few companies such as Philip Morris International and Altria, plus leaf suppliers like Universal. Cigarette volumes fall every year, but addiction and strong pricing power let makers raise prices annually, producing steady cash that mostly goes to dividends and buybacks. The key now is the shift to smoke-free products: PMI’s IQOS heated tobacco and ZYN nicotine pouches are growing fast, while Altria’s US alternatives have moved more slowly. The debate is whether smoke-free products can scale before cigarettes shrink too far, plus regulatory and litigation risk.',
    ),
    logic: [
      tx('尼古丁成瘾让需求对价格很不敏感，厂商每年提价也流失不多。', 'Nicotine addiction makes demand insensitive to price, so annual increases cost few customers.'),
      tx('广告受限、监管严格，新进入者几乎不可能，行业高度集中。', 'Advertising bans and strict rules make entry nearly impossible, keeping the industry concentrated.'),
      tx('卷烟几乎不需要资本投入，利润大部分变成现金分给股东。', 'Cigarettes need little capital, so most profit becomes cash returned to shareholders.'),
      tx('无烟产品单价和利润率接近甚至高于卷烟，谁转型快谁的长期价值高。', 'Smoke-free products earn similar or better margins, so faster transition means more long-term value.'),
    ],
    chain: {
      upstream: [
        { id: 'leaf', label: tx('烟叶种植与收购', 'Leaf tobacco'), role: tx('烟叶加工和供应', 'Leaf processing and supply'), stocks: ['106.UVV'] },
      ],
      core: [
        { id: 'cig', label: tx('卷烟', 'Cigarettes'), role: tx('销量下滑，靠提价维持利润', 'Falling volume, profit held by pricing'), stocks: ['106.MO', '106.PM'] },
        { id: 'smokefree', label: tx('加热烟与尼古丁袋', 'Heated tobacco & nicotine pouches'), role: tx('增长引擎，监管审批是门槛', 'Growth engine; approvals are the gate'), stocks: ['106.PM'] },
      ],
      downstream: [
        { id: 'conv', label: tx('便利店与加油站', 'Convenience stores & gas stations'), role: tx('主要销售渠道', 'Main sales channel'), gics: '301010' },
      ],
      demand: [
        { id: 'adults', label: tx('成年吸烟者', 'Adult nicotine users'), role: tx('逐步从卷烟转向替代品', 'Gradually switching from cigarettes') },
      ],
      edges: [
        { from: 'leaf', to: 'cig', label: tx('烟叶', 'Leaf') },
        { from: 'leaf', to: 'smokefree', label: tx('烟草原料', 'Tobacco inputs') },
        { from: 'cig', to: 'conv', label: tx('批发铺货', 'Wholesale') },
        { from: 'smokefree', to: 'conv', label: tx('新品铺货', 'New products') },
        { from: 'conv', to: 'adults', label: tx('零售', 'Retail') },
      ],
    },
    drivers: [
      tx('ZYN 尼古丁袋和 IQOS 加热烟销量快速增长。', 'Rapid growth in ZYN pouches and IQOS heated tobacco.'),
      tx('卷烟持续提价，抵消销量下滑。', 'Ongoing cigarette price increases offset volume declines.'),
      tx('高股息和稳定回购吸引收益型资金，利率下行时更受青睐。', 'High dividends and buybacks attract income investors, especially when rates fall.'),
    ],
    risks: [
      tx('卷烟销量下滑速度可能超过提价，尤其是非法电子烟冲击美国市场。', 'Cigarette volumes may fall faster than prices rise, especially with illicit vapes in the US.'),
      tx('FDA 对薄荷醇、尼古丁含量或新品审批的监管变化。', 'FDA moves on menthol, nicotine levels or new-product approvals.'),
      tx('诉讼、消费税上调和海外监管收紧。', 'Litigation, excise-tax increases and stricter rules abroad.'),
    ],
    watch: [
      tx('美国卷烟行业销量降幅', 'US cigarette industry volume decline'),
      tx('ZYN 出货量与 IQOS 用户数', 'ZYN shipments and IQOS users'),
      tx('FDA 对新烟草产品的审批（PMTA）', 'FDA new-product (PMTA) authorizations'),
      tx('非法电子烟的执法力度', 'Enforcement against illicit vapes'),
    ],
  },

  '303010': {
    updated: U,
    style: 'defensive',
    driver: tx('品牌定价与销量，减去树脂、纸浆等原材料和运输成本', 'Brand pricing and volume, minus resin, pulp and freight costs'),
    summary: tx(
      '家庭用品包括洗涤剂、纸巾、牙膏、清洁剂、垃圾袋等，代表公司有高露洁、金佰利、丘奇&德怀特、高乐氏和 Reynolds（宝洁按 GICS 归在个人护理）。产品是日常必需品，需求稳定，靠品牌、渠道和持续的小幅创新维持溢价。近年来提价放缓，美国销量增长乏力，自有品牌和低价竞争加剧，龙头转向成本节约和新兴市场。行业波动小、分红稳定，但成长性有限，估值和利率关系较大。',
      'Household products include detergent, tissue, toothpaste, cleaners and trash bags, with Colgate, Kimberly-Clark, Church & Dwight, Clorox and Reynolds as examples (P&G is classed under personal care in GICS). These are everyday essentials with steady demand; brands, distribution and incremental innovation keep their premium. Price increases have slowed, US volume growth is weak, private labels and low-price rivals are pressing harder, and leaders are leaning on cost savings and emerging markets. The group is stable with reliable dividends but limited growth, and valuations move with interest rates.',
    ),
    logic: [
      tx('日用品消耗快、复购稳定，经济差时需求也不会明显下降。', 'Household goods are used up quickly and rebought steadily, even in downturns.'),
      tx('大品牌靠广告、货架位置和规模生产保持价格溢价。', 'Big brands keep a price premium through advertising, shelf space and scale manufacturing.'),
      tx('利润对原材料（树脂、纸浆、化学品）和运费很敏感。', 'Profits are sensitive to resin, pulp, chemicals and freight costs.'),
      tx('增长有限，价值主要来自稳定现金流、分红和回购。', 'Growth is limited; value comes mostly from steady cash, dividends and buybacks.'),
    ],
    chain: {
      upstream: [
        { id: 'chem', label: tx('化工原料与树脂', 'Chemicals & resins'), role: tx('洗涤剂、塑料包装的原料', 'Inputs for detergents and plastic packaging'), stocks: ['106.DOW'], gics: '151010' },
        { id: 'pulp', label: tx('纸浆与包装', 'Pulp & packaging'), role: tx('纸巾、尿布的主要成本', 'Main cost for tissue and diapers'), gics: '151050' },
      ],
      core: [
        { id: 'cleaning', label: tx('清洁与家居护理', 'Cleaning & home care'), role: tx('洗涤剂、消毒、垃圾袋', 'Detergent, disinfectants, trash bags'), stocks: ['106.CLX', '106.CHD', '105.REYN'] },
        { id: 'tissue', label: tx('纸品与口腔护理', 'Tissue & oral care'), role: tx('高频刚需，品牌集中', 'High-frequency staples with concentrated brands'), stocks: ['106.CL', '105.KMB'] },
      ],
      downstream: [
        { id: 'retail', label: tx('大卖场与超市', 'Mass merchants & grocers'), role: tx('沃尔玛等大客户议价能力强', 'Big customers like Walmart have bargaining power'), gics: '301010' },
        { id: 'ecom', label: tx('电商', 'E-commerce'), role: tx('订阅购买和线上份额上升', 'Subscriptions and rising online share'), gics: '255030' },
      ],
      demand: [
        { id: 'households', label: tx('家庭', 'Households'), role: tx('稳定复购，价格敏感度上升', 'Steady repurchase, more price-sensitive') },
      ],
      edges: [
        { from: 'chem', to: 'cleaning', label: tx('化学品与树脂', 'Chemicals & resin') },
        { from: 'pulp', to: 'tissue', label: tx('纸浆', 'Pulp') },
        { from: 'cleaning', to: 'retail', label: tx('铺货', 'Distribution') },
        { from: 'tissue', to: 'retail', label: tx('铺货', 'Distribution') },
        { from: 'tissue', to: 'ecom', label: tx('线上', 'Online') },
        { from: 'retail', to: 'households', label: tx('零售', 'Retail') },
        { from: 'ecom', to: 'households', label: tx('配送到家', 'Home delivery') },
      ],
    },
    drivers: [
      tx('原材料和运费下降带来毛利率改善。', 'Lower input and freight costs improve gross margins.'),
      tx('新兴市场销量增长和产品高端化。', 'Emerging-market volume growth and premiumization.'),
      tx('降息时稳定分红股的估值吸引力上升。', 'Rate cuts make steady dividend payers more attractive.'),
    ],
    risks: [
      tx('自有品牌和低价竞争压制提价能力。', 'Private labels and low-price rivals limit pricing.'),
      tx('大零售商议价能力强，促销费用上升。', 'Powerful retailers push up promotional spending.'),
      tx('汇率和关税影响海外利润及进口原料成本。', 'Currency and tariffs affect overseas profits and imported inputs.'),
    ],
    watch: [
      tx('公司有机增长中的销量与价格拆分', 'Volume versus price in organic growth'),
      tx('纸浆和聚乙烯树脂价格', 'Pulp and polyethylene resin prices'),
      tx('自有品牌份额（扫描数据）', 'Private-label share (scanner data)'),
      tx('10 年期美债收益率', '10-year Treasury yield'),
    ],
  },

  '303020': {
    updated: U,
    style: 'defensive',
    driver: tx('品牌力与渠道，美妆部分还取决于中国和旅游零售的需求', 'Brand strength and channels; for beauty, also demand from China and travel retail'),
    summary: tx(
      '个人护理用品包括洗护、剃须、护肤和彩妆，宝洁是最大的公司（覆盖洗护、剃须和家居产品），雅诗兰黛、科蒂偏高端美妆，e.l.f. 主打平价彩妆。日常洗护需求稳定，宝洁靠品牌和规模维持定价权；美妆的周期性更强，受中国消费和免税渠道影响大。当前分化明显：宝洁平稳，雅诗兰黛在重组中等待中国复苏，平价和社交媒体驱动的品牌抢走份额。',
      'Personal care covers hair and body care, shaving, skincare and makeup. P&G is the largest player (spanning personal, shaving and home products), Estée Lauder and Coty lean to prestige beauty, and e.l.f. focuses on affordable makeup. Everyday personal care is steady, and P&G holds pricing power through brands and scale; beauty is more cyclical and depends heavily on Chinese consumers and duty-free channels. The split is clear now: P&G is steady, Estée Lauder is restructuring while waiting for China to recover, and affordable, social-media-driven brands are taking share.',
    ),
    logic: [
      tx('洗护、剃须等日用品复购稳定，品牌集中度高。', 'Everyday personal care is rebought steadily and brands are concentrated.'),
      tx('研发和营销投入维持高端定位，高毛利支撑大笔广告。', 'R&D and marketing sustain premium positioning; high margins fund heavy advertising.'),
      tx('美妆销售依赖中国、旅游零售和高端百货，这部分需求波动更大。', 'Beauty sales depend on China, travel retail and department stores, which swing more.'),
      tx('社交媒体降低了新品牌的进入门槛，渠道和流量格局变化快。', 'Social media lowers barriers for new brands, so channel and traffic patterns change fast.'),
    ],
    chain: {
      upstream: [
        { id: 'ingredients', label: tx('香精与化妆品原料', 'Fragrances & cosmetic ingredients'), role: tx('配方原料供应商', 'Formula ingredient suppliers'), stocks: ['106.IFF'], gics: '151010' },
        { id: 'pack', label: tx('包装', 'Packaging'), role: tx('瓶、管和泵头', 'Bottles, tubes and pumps'), gics: '151030' },
      ],
      core: [
        { id: 'mass', label: tx('大众个人护理', 'Mass personal care'), role: tx('洗护、剃须，需求稳定', 'Hair, body and shaving; steady demand'), stocks: ['106.PG'] },
        { id: 'prestige', label: tx('高端美妆与香水', 'Prestige beauty & fragrance'), role: tx('高毛利，受中国和免税渠道影响', 'High margins, exposed to China and duty-free'), stocks: ['106.EL', '106.COTY'] },
        { id: 'indie', label: tx('平价与新锐品牌', 'Affordable & challenger brands'), role: tx('靠社交媒体快速起量', 'Scale quickly through social media'), stocks: ['106.ELF'] },
      ],
      downstream: [
        { id: 'retail', label: tx('商超与美妆零售', 'Mass & beauty retailers'), role: tx('沃尔玛、Ulta、丝芙兰等', 'Walmart, Ulta, Sephora and others'), stocks: ['105.ULTA'], gics: '255040' },
        { id: 'travel', label: tx('旅游零售与电商', 'Travel retail & e-commerce'), role: tx('免税店和线上渠道', 'Duty-free and online'), theme: 'travel' },
      ],
      demand: [
        { id: 'consumers', label: tx('全球消费者', 'Consumers worldwide'), role: tx('中国和年轻人决定美妆增长', 'China and young shoppers drive beauty growth') },
      ],
      edges: [
        { from: 'ingredients', to: 'prestige', label: tx('香精原料', 'Fragrance ingredients') },
        { from: 'pack', to: 'mass', label: tx('包装', 'Packaging') },
        { from: 'mass', to: 'retail', label: tx('铺货', 'Distribution') },
        { from: 'indie', to: 'retail', label: tx('铺货', 'Distribution') },
        { from: 'prestige', to: 'travel', label: tx('免税与线上', 'Duty-free & online') },
        { from: 'retail', to: 'consumers', label: tx('零售', 'Retail') },
        { from: 'travel', to: 'consumers', label: tx('旅客与网购', 'Travelers & online shoppers') },
      ],
    },
    drivers: [
      tx('高端化和新品推动单价提升。', 'Premiumization and new products raise average prices.'),
      tx('中国消费和旅游零售复苏会明显改善美妆公司业绩。', 'A recovery in Chinese spending and travel retail would markedly lift beauty results.'),
      tx('成本节约和重组计划释放利润。', 'Cost-cutting and restructuring release profit.'),
    ],
    risks: [
      tx('中国需求和海南免税渠道持续疲软。', 'Continued weakness in Chinese demand and Hainan duty-free.'),
      tx('新锐品牌和韩国美妆抢占份额。', 'Challenger brands and K-beauty take share.'),
      tx('美元走强和关税拖累海外收入。', 'A strong dollar and tariffs weigh on overseas revenue.'),
    ],
    watch: [
      tx('宝洁有机增长中的销量贡献', 'Volume contribution to P&G organic growth'),
      tx('中国化妆品零售额与海南免税销售', 'China cosmetics retail sales and Hainan duty-free sales'),
      tx('Ulta、丝芙兰的美妆品类增速', 'Beauty category growth at Ulta and Sephora'),
      tx('雅诗兰黛重组进度和利润率', 'Estée Lauder restructuring progress and margins'),
    ],
  },

  // ───────────── 医疗保健 ─────────────
  '351010': {
    updated: U,
    style: 'growth',
    driver: tx('手术量和新产品放量，医院资本开支和医保支付价', 'Procedure volumes and new-product uptake, hospital capex and reimbursement rates'),
    summary: tx(
      '医疗设备与用品包括手术机器人、心血管和骨科器械、诊断设备，以及注射器包装、隐形眼镜、牙科矫治器等耗材，代表公司有雅培、直觉外科、史赛克、美敦力、波士顿科学。商业模式多是“设备 + 持续耗材”，或按手术量卖植入物。人口老龄化和微创手术普及带来稳定增长，心脏电生理、减重相关需求、手术机器人是近年的亮点。主要争论是 GLP-1 是否会减少部分手术需求，以及关税、医保控费对利润的影响。',
      'Health care equipment and supplies covers surgical robots, cardiovascular and orthopedic devices, diagnostic equipment, and consumables such as injectable packaging, contact lenses and clear aligners, led by Abbott, Intuitive Surgical, Stryker, Medtronic and Boston Scientific. The model is often a system plus recurring consumables, or implants sold per procedure. Aging populations and the spread of minimally invasive surgery provide steady growth; cardiac electrophysiology, diabetes devices and surgical robots have been recent highlights. The debate is whether GLP-1 drugs reduce some procedures, and how tariffs and reimbursement pressure hit margins.',
    ),
    logic: [
      tx('老龄化让心脏、骨科、糖尿病等手术和慢病管理需求持续增长。', 'Aging populations keep raising demand for cardiac, orthopedic and diabetes care.'),
      tx('新技术（如脉冲消融、手术机器人）通过临床证据进入指南，快速替代老方法。', 'New technology such as pulsed-field ablation and robotics enters guidelines through clinical evidence and replaces older methods.'),
      tx('设备装机后，每台手术都要用耗材和器械，形成持续收入。', 'Once a system is installed, every procedure consumes instruments, creating recurring revenue.'),
      tx('医生培训和临床数据形成壁垒，龙头可以维持高毛利。', 'Physician training and clinical data create moats that keep leaders’ margins high.'),
    ],
    chain: {
      upstream: [
        { id: 'components', label: tx('电子元件与精密材料', 'Electronics & precision materials'), role: tx('传感器、芯片、医用金属与高分子', 'Sensors, chips, medical metals and polymers'), gics: '452030' },
      ],
      core: [
        { id: 'devices', label: tx('治疗器械与手术机器人', 'Therapeutic devices & surgical robots'), role: tx('心血管、骨科、微创手术', 'Cardio, ortho and minimally invasive surgery'), stocks: ['105.ISRG', '106.SYK', '106.MDT', '106.BSX'], theme: 'surgical-robots' },
        { id: 'diag', label: tx('诊断与监测设备', 'Diagnostics & monitoring'), role: tx('影像、血糖监测和检测仪器', 'Imaging, glucose monitoring and test systems'), stocks: ['106.ABT', '105.GEHC'] },
        { id: 'supplies', label: tx('医疗耗材', 'Medical supplies'), role: tx('注射剂包装、镜片、矫治器等', 'Injectable components, lenses, aligners'), stocks: ['106.WST', '105.COO', '105.ALGN'] },
      ],
      downstream: [
        { id: 'distrib', label: tx('医疗分销商', 'Medical distributors'), role: tx('耗材的仓储配送', 'Warehousing and delivery of supplies'), gics: '351020' },
        { id: 'hospitals', label: tx('医院与手术中心', 'Hospitals & surgery centers'), role: tx('采购设备并完成手术', 'Buy equipment and perform procedures'), stocks: ['106.HCA'], gics: '351020' },
      ],
      demand: [
        { id: 'payers', label: tx('医保与商业保险', 'Medicare & insurers'), role: tx('决定手术报销价格', 'Set procedure reimbursement'), gics: '351020' },
        { id: 'patients', label: tx('患者', 'Patients'), role: tx('老龄化与慢病人群', 'Aging and chronically ill populations') },
      ],
      edges: [
        { from: 'components', to: 'devices', label: tx('零部件', 'Components') },
        { from: 'devices', to: 'hospitals', label: tx('设备与器械', 'Systems & instruments') },
        { from: 'diag', to: 'hospitals', label: tx('诊断设备', 'Diagnostic systems') },
        { from: 'supplies', to: 'distrib', label: tx('耗材', 'Supplies') },
        { from: 'distrib', to: 'hospitals', label: tx('配送', 'Delivery') },
        { from: 'hospitals', to: 'patients', label: tx('手术与治疗', 'Procedures') },
        { from: 'hospitals', to: 'payers', label: tx('申请报销', 'Bill for reimbursement') },
      ],
    },
    drivers: [
      tx('手术量持续增长，老年人就医需求旺盛。', 'Procedure volumes keep growing on strong demand from older patients.'),
      tx('新产品周期：脉冲消融、心脏瓣膜、新一代手术机器人。', 'Product cycles in pulsed-field ablation, heart valves and new surgical robots.'),
      tx('手术机器人装机量增长带来持续耗材收入。', 'A growing robot installed base drives recurring instrument revenue.'),
      tx('AI 辅助影像与诊断提高设备价值。', 'AI-assisted imaging and diagnosis add value to equipment.'),
    ],
    risks: [
      tx('关税增加进口零部件和海外生产的成本。', 'Tariffs raise the cost of imported parts and overseas production.'),
      tx('中国集采大幅压低器械价格。', 'China’s volume-based procurement cuts device prices sharply.'),
      tx('GLP-1 可能减少部分减重手术和睡眠呼吸等相关需求。', 'GLP-1 drugs may reduce bariatric surgery and some related device demand.'),
      tx('产品召回或 FDA 警告信影响单个公司。', 'Recalls or FDA warning letters can hit individual companies.'),
    ],
    watch: [
      tx('医院手术量与床位利用率', 'Hospital procedure volumes and utilization'),
      tx('达芬奇手术机器人装机量和手术量增速', 'da Vinci installed base and procedure growth'),
      tx('FDA 新器械审批', 'FDA device approvals'),
      tx('美国医保（CMS）年度支付规则', 'Annual CMS payment rules'),
      tx('医疗器械关税和 232 调查进展', 'Tariff and Section 232 actions on medical devices'),
    ],
  },

  '351020': {
    updated: U,
    style: 'defensive',
    driver: tx('就医量与医疗成本趋势、政府医保的支付费率', 'Utilization and medical-cost trends, and government reimbursement rates'),
    summary: tx(
      '这是美国医疗体系里“管钱和管服务”的部分：管理式医疗保险（联合健康、Elevance、Humana、Centene）、医院和康复机构（HCA、Tenet）、药品分销商（麦克森、Cencora、卡地纳）以及药房福利管理和检测服务（CVS、信诺、LabCorp、Quest）。保险公司赚保费减理赔的差价，医院赚就医量，分销商赚极薄但稳定的流水差价。过去两年保险公司因就医量暴增、医保优势计划（MA）费率不足而利润大跌；医院和分销商则受益于就医量和药品放量（含 GLP-1）。政策是最大变量：医保费率、ACA 补贴、PBM 改革和医补削减。',
      'This is the part of US health care that manages money and services: managed-care insurers (UnitedHealth, Elevance, Humana, Centene), hospitals and post-acute providers (HCA, Tenet), drug distributors (McKesson, Cencora, Cardinal), and pharmacy-benefit and lab services (CVS, Cigna, Labcorp, Quest). Insurers earn premiums minus claims, hospitals earn on patient volume, and distributors earn razor-thin but steady spreads on huge flows. Over the past two years insurers’ profits fell sharply as utilization jumped and Medicare Advantage rates lagged, while hospitals and distributors benefited from volume and drug growth including GLP-1s. Policy is the biggest swing factor: Medicare rates, ACA subsidies, PBM reform and Medicaid cuts.',
    ),
    logic: [
      tx('政府和雇主支付大部分医疗费用，保险公司收保费、管理理赔。', 'Government and employers pay most medical costs; insurers collect premiums and manage claims.'),
      tx('保险公司的利润 = 保费 − 理赔；就医量超预期时利润被压缩，次年靠重新定价修复。', 'Insurer profit = premiums − claims; when utilization surprises, margins shrink until repricing next year.'),
      tx('同样的就医量对医院是收入，因此保险公司和医院的业绩常常此消彼长。', 'The same utilization is revenue for hospitals, so insurer and hospital results often move in opposite directions.'),
      tx('药品分销商规模大、利润率低，但药品价格和用量上升时稳定受益。', 'Distributors are huge and low-margin but benefit steadily as drug prices and volumes rise.'),
    ],
    chain: {
      upstream: [
        { id: 'drugs', label: tx('药企', 'Drug makers'), role: tx('药品供应方', 'Supply medicines'), gics: '352020' },
        { id: 'reits', label: tx('医疗地产', 'Health care real estate'), role: tx('出租医院、养老和医疗楼宇', 'Lease hospitals, senior housing and medical offices'), stocks: ['106.WELL', '106.VTR'], gics: '601050' },
      ],
      core: [
        { id: 'distrib', label: tx('药品与器械分销', 'Drug & medical distribution'), role: tx('流水大、利润薄、格局稳定', 'Huge volume, thin margins, stable structure'), stocks: ['106.MCK', '106.COR', '106.CAH'] },
        { id: 'providers', label: tx('医院与医疗服务', 'Hospitals & care services'), role: tx('医院、康复、检测和药房', 'Hospitals, rehab, labs and pharmacies'), stocks: ['106.HCA', '106.THC', '106.LH', '106.DGX'] },
        { id: 'insurers', label: tx('管理式医疗与 PBM', 'Managed care & PBMs'), role: tx('收保费、管理理赔和药品福利', 'Collect premiums, manage claims and drug benefits'), stocks: ['106.UNH', '106.ELV', '106.CVS', '106.CI', '106.HUM'] },
      ],
      downstream: [
        { id: 'brokers', label: tx('保险经纪与福利平台', 'Brokers & benefits platforms'), role: tx('帮雇主和个人选保险计划', 'Help employers and individuals pick plans'), gics: '403010' },
      ],
      demand: [
        { id: 'gov', label: tx('联邦医保与医补', 'Medicare & Medicaid'), role: tx('最大支付方，费率由政策决定', 'Largest payer; rates set by policy') },
        { id: 'employers', label: tx('雇主与个人', 'Employers & individuals'), role: tx('购买商业保险', 'Buy commercial coverage') },
      ],
      edges: [
        { from: 'drugs', to: 'distrib', label: tx('药品', 'Drugs') },
        { from: 'distrib', to: 'providers', label: tx('配送药品', 'Drug delivery') },
        { from: 'reits', to: 'providers', label: tx('楼宇租赁', 'Facility leases') },
        { from: 'insurers', to: 'providers', label: tx('理赔支付', 'Claims payments') },
        { from: 'insurers', to: 'gov', label: tx('承办医保优势与医补计划', 'Run Medicare Advantage and Medicaid plans') },
        { from: 'insurers', to: 'brokers', label: tx('保险计划', 'Health plans') },
        { from: 'brokers', to: 'employers', label: tx('员工福利', 'Employee benefits') },
      ],
    },
    drivers: [
      tx('保险公司重新定价、退出亏损市场后利润率修复。', 'Insurer margins recover after repricing and exiting unprofitable markets.'),
      tx('老龄化带来稳定的就医量增长，利好医院。', 'Aging populations support steady volume growth for hospitals.'),
      tx('GLP-1 和专科药放量带动药品分销流水。', 'GLP-1 and specialty-drug growth boost distributor volumes.'),
    ],
    risks: [
      tx('医保优势计划费率、风险调整规则收紧，监管和司法调查。', 'Tighter Medicare Advantage rates and risk-adjustment rules, plus regulatory and legal probes.'),
      tx('ACA 补贴到期和医补削减导致参保人数下降、医院坏账上升。', 'Expiring ACA subsidies and Medicaid cuts reduce enrollment and raise hospital bad debt.'),
      tx('PBM 改革可能压缩药品福利管理的利润。', 'PBM reform could squeeze pharmacy-benefit profits.'),
      tx('医疗成本趋势（就医量）持续超预期。', 'Medical cost trend keeps running above expectations.'),
    ],
    watch: [
      tx('保险公司医疗赔付率（MLR）', 'Insurers’ medical loss ratios (MLR)'),
      tx('CMS 医保优势计划年度费率公告', 'CMS Medicare Advantage annual rate notice'),
      tx('ACA 市场和医补参保人数', 'ACA marketplace and Medicaid enrollment'),
      tx('医院入院量和同店收入', 'Hospital admissions and same-facility revenue'),
      tx('PBM 改革立法进展', 'PBM reform legislation'),
    ],
  },

  '351030': {
    updated: U,
    style: 'growth',
    driver: tx('医院、药企和保险公司的数字化与 AI 投入', 'Digital and AI spending by hospitals, drug makers and insurers'),
    summary: tx(
      '医疗科技是给医疗行业卖软件和数据的公司：Veeva 给药企做客户管理和临床研发软件，Doximity 是医生的网络平台，Tempus 用基因测序数据和 AI 做精准医疗，Waystar 做医院收费和理赔流程，Solventum 的医疗信息业务也在其中。大部分是订阅或按交易收费，客户粘性高。行业规模不大，增长靠医疗机构数字化、药企营销和研发外包，以及 AI 在病历、编码和诊断上的应用。争论在于 AI 是带来新收入，还是让通用 AI 公司和大型电子病历厂商抢走价值。',
      'Health care technology sells software and data to health care: Veeva runs CRM and clinical software for drug makers, Doximity is a professional network for doctors, Tempus uses sequencing data and AI for precision medicine, Waystar handles hospital billing and claims, and Solventum’s health information business also sits here. Most revenue is subscription or per-transaction with high retention. The industry is small; growth comes from health-system digitization, pharma marketing and R&D outsourcing, and AI in documentation, coding and diagnostics. The debate is whether AI brings new revenue or lets general AI firms and big electronic-record vendors capture the value.',
    ),
    logic: [
      tx('美国医疗行政成本高、流程复杂，自动化有很大空间。', 'US health care has high administrative costs and complex workflows, leaving lots of room for automation.'),
      tx('专业软件深度嵌入客户流程，切换成本高，续约率高。', 'Specialized software is embedded in workflows, so switching costs and renewal rates are high.'),
      tx('积累的数据（基因、临床、理赔）可以卖给药企用于研发和营销。', 'Accumulated genomic, clinical and claims data can be sold to drug makers for R&D and marketing.'),
      tx('AI 让文档、编码、预授权等环节效率提升，为平台带来新的收费点。', 'AI improves documentation, coding and prior authorization, adding new fee points.'),
    ],
    chain: {
      upstream: [
        { id: 'cloud', label: tx('云与 AI 模型', 'Cloud & AI models'), role: tx('算力和基础模型', 'Compute and foundation models'), stocks: ['105.MSFT', '105.AMZN', '105.GOOGL'], theme: 'cloud-computing' },
      ],
      core: [
        { id: 'pharmasw', label: tx('药企软件与医生平台', 'Pharma software & physician networks'), role: tx('销售、临床研发和医生触达', 'Sales, clinical R&D and doctor reach'), stocks: ['106.VEEV', '106.DOCS'] },
        { id: 'precision', label: tx('精准医疗数据与 AI', 'Precision-medicine data & AI'), role: tx('测序数据加 AI 诊断', 'Sequencing data plus AI diagnostics'), stocks: ['105.TEM'], theme: 'ai-healthcare' },
        { id: 'rcm', label: tx('收费与理赔流程', 'Revenue-cycle & claims'), role: tx('医院收费、编码和理赔', 'Hospital billing, coding and claims'), stocks: ['105.WAY', '106.SOLV'] },
      ],
      downstream: [
        { id: 'pharma', label: tx('药企与生物科技', 'Pharma & biotech'), role: tx('软件和数据的最大买家', 'Largest buyers of software and data'), gics: '352020' },
        { id: 'systems', label: tx('医院与保险公司', 'Health systems & insurers'), role: tx('采购流程软件', 'Buy workflow software'), gics: '351020' },
      ],
      demand: [
        { id: 'patients', label: tx('患者与医保支付方', 'Patients & payers'), role: tx('最终受益于更低的行政成本和更精准的治疗', 'Benefit from lower admin costs and better-targeted care') },
      ],
      edges: [
        { from: 'cloud', to: 'pharmasw', label: tx('云平台', 'Cloud platform') },
        { from: 'cloud', to: 'precision', label: tx('算力', 'Compute') },
        { from: 'pharmasw', to: 'pharma', label: tx('订阅软件', 'Subscriptions') },
        { from: 'precision', to: 'pharma', label: tx('数据授权', 'Data licensing') },
        { from: 'precision', to: 'systems', label: tx('检测报告', 'Test results') },
        { from: 'rcm', to: 'systems', label: tx('理赔处理', 'Claims processing') },
        { from: 'systems', to: 'patients', label: tx('医疗服务', 'Care delivery') },
      ],
    },
    drivers: [
      tx('AI 在病历记录、编码和预授权上的落地。', 'AI adoption in documentation, coding and prior authorization.'),
      tx('药企加大研发和数字营销投入。', 'Drug makers spend more on R&D and digital marketing.'),
      tx('基因检测和多组学数据的商业化。', 'Commercialization of genomic and multi-omic data.'),
    ],
    risks: [
      tx('通用 AI 公司和 Epic 等电子病历厂商直接切入，挤压独立软件商。', 'General AI firms and EHR vendors like Epic move in directly, squeezing independents.'),
      tx('药企削减开支或合并会减少软件席位。', 'Pharma cost cuts or mergers reduce software seats.'),
      tx('数据隐私监管和高估值带来的回调风险。', 'Data-privacy rules and high valuations create pullback risk.'),
    ],
    watch: [
      tx('Veeva 等公司的订阅收入增速和净留存率', 'Subscription growth and net retention at Veeva and peers'),
      tx('Tempus 检测量与数据授权收入', 'Tempus test volumes and data-licensing revenue'),
      tx('医院 IT 预算和 AI 采购', 'Hospital IT budgets and AI purchases'),
      tx('CMS 对预授权电子化的规则', 'CMS rules on electronic prior authorization'),
    ],
  },

  '352010': {
    updated: U,
    style: 'growth',
    driver: tx('临床试验结果与新药获批放量，以及专利到期', 'Clinical-trial results, new-drug launches and patent expirations'),
    summary: tx(
      '生物科技公司用生物技术（抗体、蛋白质、基因和细胞疗法、RNA 等）开发新药。大型生物药企（艾伯维、安进、吉利德、福泰、再生元）已经有重磅药和稳定现金流，小公司大多没有收入，股价取决于临床数据。行业的价值来自少数成功的药：一旦获批，专利期内毛利率极高。当前主线是减重药（GLP-1 及后续品种）、免疫和肿瘤新疗法，以及大药企为应对专利悬崖而频繁并购；风险来自药价谈判（IRA）、利率和 FDA 审批的不确定性。',
      'Biotech companies develop medicines with biological tools such as antibodies, proteins, gene and cell therapy and RNA. Large biotechs (AbbVie, Amgen, Gilead, Vertex, Regeneron) have blockbusters and steady cash flow, while most small ones have no revenue and trade on clinical data. Value comes from the few drugs that succeed: once approved, margins are very high for the patent life. Current themes are obesity drugs (GLP-1 and successors), new immunology and cancer treatments, and frequent M&A as big drug makers face patent cliffs; risks include price negotiation under the IRA, interest rates and FDA uncertainty.',
    ),
    logic: [
      tx('新药研发失败率高、周期长，但成功的药物可以在专利期内获得极高利润。', 'Drug development is long and mostly fails, but winners earn very high profits during their patents.'),
      tx('小公司靠融资做早期研发，资金成本（利率）直接影响行业活跃度。', 'Small companies fund early research with outside capital, so interest rates shape sector activity.'),
      tx('大药企面临专利到期，需要买入后期管线，推动并购溢价。', 'Big drug makers facing patent expiries buy late-stage pipelines, creating takeover premiums.'),
      tx('获批后的放量速度取决于疗效、医保覆盖和产能。', 'Launch uptake depends on efficacy, insurance coverage and manufacturing capacity.'),
    ],
    chain: {
      upstream: [
        { id: 'tools', label: tx('生命科学工具与 CRO', 'Life-science tools & CROs'), role: tx('研发设备、试剂和外包试验', 'Lab equipment, reagents and outsourced trials'), stocks: ['106.TMO', '106.IQV'], gics: '352030' },
        { id: 'capital', label: tx('风险投资与资本市场', 'Venture capital & markets'), role: tx('为未盈利公司提供资金', 'Fund pre-revenue companies'), gics: '402030' },
      ],
      core: [
        { id: 'large', label: tx('大型生物药企', 'Large-cap biotech'), role: tx('已有重磅药，现金流稳定', 'Blockbusters and steady cash flow'), stocks: ['106.ABBV', '105.AMGN', '105.GILD', '105.VRTX', '105.REGN'] },
        { id: 'obesity', label: tx('减重与代谢新药', 'Obesity & metabolic drugs'), role: tx('最大的新增市场', 'The largest new market'), stocks: ['105.VKTX'], theme: 'glp1' },
        { id: 'genetic', label: tx('基因与细胞疗法', 'Gene & cell therapy'), role: tx('前沿技术，商业化早期', 'Frontier technology, early commercialization'), stocks: ['105.CRSP'], theme: 'gene-editing' },
      ],
      downstream: [
        { id: 'pharma', label: tx('大药企（并购与授权）', 'Big pharma (M&A and licensing)'), role: tx('买下管线或合作开发', 'Acquire pipelines or co-develop'), gics: '352020' },
        { id: 'channel', label: tx('分销商与 PBM', 'Distributors & PBMs'), role: tx('药品流通和报销管理', 'Drug flow and reimbursement'), gics: '351020' },
      ],
      demand: [
        { id: 'payers', label: tx('医保与患者', 'Payers & patients'), role: tx('为新疗法付费', 'Pay for new treatments') },
      ],
      edges: [
        { from: 'tools', to: 'large', label: tx('研发服务', 'R&D services') },
        { from: 'capital', to: 'genetic', label: tx('融资', 'Funding') },
        { from: 'obesity', to: 'pharma', label: tx('授权与并购', 'Licensing & M&A') },
        { from: 'genetic', to: 'pharma', label: tx('授权与并购', 'Licensing & M&A') },
        { from: 'large', to: 'channel', label: tx('药品销售', 'Drug sales') },
        { from: 'channel', to: 'payers', label: tx('报销', 'Reimbursement') },
      ],
    },
    drivers: [
      tx('关键临床试验读出和 FDA 获批。', 'Pivotal trial readouts and FDA approvals.'),
      tx('大药企专利悬崖推动并购。', 'Big-pharma patent cliffs drive acquisitions.'),
      tx('降息改善融资环境，提振小型生物科技估值。', 'Rate cuts ease funding and lift small-biotech valuations.'),
      tx('减重、免疫和肿瘤新疗法打开大市场。', 'New obesity, immunology and cancer therapies open large markets.'),
    ],
    risks: [
      tx('临床试验失败导致股价暴跌。', 'Trial failures can crash a stock.'),
      tx('IRA 药价谈判和最惠国定价压低药品收入。', 'IRA negotiation and most-favored-nation pricing cut drug revenue.'),
      tx('FDA 人员和政策变化导致审批不确定。', 'FDA staffing and policy changes make approvals less predictable.'),
      tx('中国创新药授权交易带来低价竞争。', 'Licensed-in drugs from China add low-cost competition.'),
    ],
    watch: [
      tx('关键临床数据读出日程（PDUFA 日期）', 'Key readout calendar and PDUFA dates'),
      tx('生物科技并购数量与溢价', 'Biotech M&A count and premiums'),
      tx('XBI 生物科技指数与 IPO/增发融资额', 'XBI index and IPO/follow-on funding'),
      tx('IRA 药价谈判清单', 'IRA price-negotiation drug list'),
      tx('FDA 审批数量与审评延期情况', 'FDA approval counts and review delays'),
    ],
  },

  '352020': {
    updated: U,
    style: 'defensive',
    driver: tx('重磅药放量与专利到期的此消彼长，以及美国药价政策', 'New blockbusters offsetting patent expiries, plus US drug-pricing policy'),
    summary: tx(
      '大型制药公司（礼来、强生、默沙东、诺和诺德、辉瑞）研发、生产并在全球销售处方药。商业模式是用专利期内的高利润支付巨额研发，再用新药接替即将到期的老药。行业内部分化极大：礼来和诺和诺德靠 GLP-1 减重药高速增长，但诺和诺德面临竞争和降价；默沙东等面临核心药专利悬崖。整体需求稳定、和经济关系小，但美国药价政策（IRA 谈判、最惠国定价、关税）是最大的不确定性。',
      'Big pharma (Eli Lilly, Johnson & Johnson, Merck, Novo Nordisk, Pfizer) discovers, makes and sells prescription drugs worldwide. The model uses high margins during patent life to fund heavy R&D, then replaces expiring drugs with new ones. The industry is sharply split: Lilly and Novo grew fast on GLP-1 obesity drugs, though Novo now faces competition and price cuts, while Merck and others face patent cliffs on key drugs. Demand is stable and little tied to the economy, but US pricing policy (IRA negotiation, most-favored-nation pricing, tariffs) is the biggest uncertainty.',
    ),
    logic: [
      tx('专利保护让新药在十几年里享有高价和高毛利。', 'Patents give new drugs high prices and margins for a decade or more.'),
      tx('专利到期后仿制药和生物类似药进入，原研药收入快速下滑。', 'After expiry, generics and biosimilars enter and branded revenue drops fast.'),
      tx('药企必须持续用自研或并购补充管线，接替到期产品。', 'Drug makers must keep refilling pipelines through research or acquisitions.'),
      tx('谁拥有下一个重磅品类（如减重药）就能获得行业里最高的增长和估值。', 'Owning the next blockbuster class, such as obesity drugs, earns the highest growth and valuations.'),
    ],
    chain: {
      upstream: [
        { id: 'cdmo', label: tx('研发外包与生产外包', 'CROs & CDMOs'), role: tx('临床试验和代工生产', 'Clinical trials and contract manufacturing'), stocks: ['106.IQV', '106.TMO'], gics: '352030' },
        { id: 'biotech', label: tx('生物科技公司', 'Biotech companies'), role: tx('授权和并购的管线来源', 'Pipeline source via licensing and M&A'), gics: '352010' },
      ],
      core: [
        { id: 'obesity', label: tx('减重与代谢药', 'Obesity & metabolic drugs'), role: tx('当前最大的增长来源', 'The largest current growth source'), stocks: ['106.LLY', '106.NVO'], theme: 'glp1' },
        { id: 'diversified', label: tx('多元化大药企', 'Diversified pharma'), role: tx('肿瘤、免疫、疫苗，面临专利悬崖', 'Oncology, immunology, vaccines; facing patent cliffs'), stocks: ['106.JNJ', '106.MRK', '106.PFE'] },
      ],
      downstream: [
        { id: 'distrib', label: tx('药品分销与 PBM', 'Drug distributors & PBMs'), role: tx('流通、报销和返利谈判', 'Distribution, reimbursement and rebates'), stocks: ['106.MCK', '106.CVS'], gics: '351020' },
        { id: 'dtc', label: tx('直销与远程医疗', 'Direct-to-consumer & telehealth'), role: tx('自费渠道绕过保险', 'Cash-pay channels bypassing insurers'), stocks: ['106.HIMS'] },
      ],
      demand: [
        { id: 'payers', label: tx('医保、保险与患者', 'Payers & patients'), role: tx('支付方决定价格和覆盖', 'Payers decide price and coverage') },
      ],
      edges: [
        { from: 'cdmo', to: 'obesity', label: tx('代工产能', 'Manufacturing capacity') },
        { from: 'biotech', to: 'diversified', label: tx('授权与并购', 'Licensing & M&A') },
        { from: 'obesity', to: 'distrib', label: tx('处方药', 'Prescriptions') },
        { from: 'obesity', to: 'dtc', label: tx('自费直销', 'Cash-pay sales') },
        { from: 'diversified', to: 'distrib', label: tx('处方药', 'Prescriptions') },
        { from: 'distrib', to: 'payers', label: tx('报销', 'Reimbursement') },
        { from: 'dtc', to: 'payers', label: tx('自费患者', 'Cash-pay patients') },
      ],
    },
    drivers: [
      tx('GLP-1 适应症扩展、口服剂型和医保覆盖扩大。', 'GLP-1 label expansions, oral versions and broader coverage.'),
      tx('肿瘤、免疫领域的新药放量。', 'Uptake of new cancer and immunology drugs.'),
      tx('并购补充管线，应对专利到期。', 'Acquisitions refill pipelines ahead of patent expiries.'),
    ],
    risks: [
      tx('最惠国定价、IRA 谈判和药品关税压低美国收入。', 'Most-favored-nation pricing, IRA negotiation and drug tariffs cut US revenue.'),
      tx('重磅药专利到期造成收入断崖。', 'Patent expiries on blockbusters create revenue cliffs.'),
      tx('减重药竞争加剧导致价格下行。', 'Intensifying obesity-drug competition pushes prices down.'),
      tx('临床或安全性问题影响单个大药。', 'Clinical or safety problems can hit a single big drug.'),
    ],
    watch: [
      tx('GLP-1 每周处方量（IQVIA 数据）', 'Weekly GLP-1 prescriptions (IQVIA data)'),
      tx('白宫与药企的药价协议和关税进展', 'White House drug-pricing deals and tariff actions'),
      tx('大药企的专利到期时间表', 'Patent-expiry schedules at big drug makers'),
      tx('III 期临床数据读出', 'Phase 3 readouts'),
      tx('IRA 第二轮、第三轮谈判药价', 'Negotiated prices in later IRA rounds'),
    ],
  },

  '352030': {
    updated: U,
    style: 'cyclical',
    driver: tx('药企和生物科技的研发开支、生物药生产需求，以及学术与政府科研经费', 'R&D spending by pharma and biotech, biologics manufacturing demand, and academic and government research funding'),
    summary: tx(
      '生命科学工具与服务是医药研发和生产的“卖铲人”：赛默飞、丹纳赫、安捷伦、沃特世提供实验仪器、试剂和生物药生产耗材，IQVIA 等 CRO 为药企外包临床试验。收入里耗材和服务占比较高，相对稳定；仪器和生物科技客户的开支则随融资和预算周期波动。疫情后经历了去库存和生物科技融资寒冬，近期开始复苏，但美国科研经费（NIH）削减、中国需求和药价政策压制了药企预算。',
      'Life-science tools and services sell the picks and shovels for drug R&D and production: Thermo Fisher, Danaher, Agilent and Waters supply lab instruments, reagents and bioprocessing consumables, and CROs like IQVIA run clinical trials for drug makers. Consumables and services make up much of revenue and are relatively steady, while instruments and biotech spending swing with funding and budget cycles. After the post-pandemic destocking and a biotech funding winter, demand is recovering, but cuts to US research funding (NIH), weaker China demand and drug-pricing pressure on pharma budgets weigh on it.',
    ),
    logic: [
      tx('药企和生物科技每年投入巨额研发，需要仪器、试剂和外包服务。', 'Pharma and biotech spend heavily on R&D, needing instruments, reagents and outsourced services.'),
      tx('生物药（抗体、GLP-1 等）产量增长，带动生产耗材的持续需求。', 'Rising output of biologics such as antibodies and GLP-1s drives recurring demand for bioprocessing consumables.'),
      tx('仪器装机后，耗材和服务带来多年持续收入。', 'Installed instruments generate years of consumables and service revenue.'),
      tx('客户预算受融资环境、科研经费和药价政策影响，形成周期。', 'Customer budgets depend on funding, research grants and drug-pricing policy, creating cycles.'),
    ],
    chain: {
      upstream: [
        { id: 'components', label: tx('精密部件与化学品', 'Precision components & chemicals'), role: tx('光学、传感器和高纯化学品', 'Optics, sensors and high-purity chemicals'), gics: '452030' },
      ],
      core: [
        { id: 'instruments', label: tx('分析仪器与试剂', 'Analytical instruments & reagents'), role: tx('质谱、色谱、测序等', 'Mass spec, chromatography, sequencing'), stocks: ['106.A', '106.WAT', '105.ILMN'] },
        { id: 'bioprocess', label: tx('生物药生产耗材', 'Bioprocessing'), role: tx('培养基、过滤和一次性耗材', 'Media, filtration and single-use consumables'), stocks: ['106.TMO', '106.DHR'] },
        { id: 'cro', label: tx('CRO 临床外包', 'CROs'), role: tx('临床试验设计和执行', 'Clinical-trial design and execution'), stocks: ['106.IQV'] },
      ],
      downstream: [
        { id: 'pharma', label: tx('大药企', 'Big pharma'), role: tx('最大客户，研发预算稳定', 'Largest customers with steady R&D budgets'), gics: '352020' },
        { id: 'biotech', label: tx('生物科技', 'Biotech'), role: tx('开支随融资环境波动', 'Spending swings with funding'), gics: '352010' },
      ],
      demand: [
        { id: 'academic', label: tx('学术与政府科研', 'Academic & government research'), role: tx('NIH 等经费决定采购', 'NIH and grant funding set purchases') },
        { id: 'patients', label: tx('患者', 'Patients'), role: tx('新药的最终受益者', 'End beneficiaries of new medicines') },
      ],
      edges: [
        { from: 'components', to: 'instruments', label: tx('部件', 'Components') },
        { from: 'instruments', to: 'pharma', label: tx('仪器试剂', 'Instruments & reagents') },
        { from: 'instruments', to: 'academic', label: tx('科研设备', 'Research equipment') },
        { from: 'bioprocess', to: 'pharma', label: tx('生产耗材', 'Production consumables') },
        { from: 'cro', to: 'biotech', label: tx('外包试验', 'Outsourced trials') },
        { from: 'pharma', to: 'patients', label: tx('新药', 'New drugs') },
      ],
    },
    drivers: [
      tx('生物药和 GLP-1 产能扩张带动生产耗材需求。', 'Biologics and GLP-1 capacity build-outs lift bioprocessing demand.'),
      tx('生物科技融资回暖，研发外包和仪器采购恢复。', 'Recovering biotech funding revives outsourcing and instrument orders.'),
      tx('药企回流美国建厂，带来设备和耗材订单。', 'Pharma reshoring to US plants brings equipment and consumable orders.'),
    ],
    risks: [
      tx('NIH 经费削减压缩学术科研采购。', 'NIH funding cuts squeeze academic purchases.'),
      tx('药价政策压缩药企研发预算，CRO 合同取消增加。', 'Drug-pricing policy trims pharma R&D budgets and raises CRO cancellations.'),
      tx('中国市场需求疲软和本土替代。', 'Weak China demand and local substitution.'),
      tx('AI 和自动化可能减少部分临床外包工作量。', 'AI and automation could reduce some outsourced clinical work.'),
    ],
    watch: [
      tx('生物药生产耗材订单增速', 'Bioprocessing order growth'),
      tx('NIH 年度预算和拨款节奏', 'NIH budget and grant pace'),
      tx('CRO 新签订单与订单出货比（book-to-bill）', 'CRO bookings and book-to-bill'),
      tx('生物科技融资额', 'Biotech funding volume'),
      tx('仪器公司的中国收入增速', 'China revenue growth at instrument makers'),
    ],
  },
}
