import { type Text } from '../stocks'
import type { IndustryAnalysis } from '../gicsAnalysis'

/** 房地产板块（GICS 60）各行业的分析（写法见 ../gicsAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

/** 各类 REIT 共同的资金来源：银行贷款、债券和股权融资 */
const lenders = () => ({
  id: 'capital',
  label: tx('银行与资本市场', 'Banks & capital markets'),
  role: tx('提供贷款、债券和增发资金', 'Provide loans, bonds and equity'),
  gics: '401010',
})

export const REAL_ESTATE_ANALYSIS: Record<string, IndustryAnalysis> = {
  // ───────────── 多元化 REIT ─────────────
  '601010': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx('利率决定融资成本和估值，租约里的租金递增条款决定收入增长。', 'Interest rates set funding costs and valuations; rent escalators in leases set income growth.'),
    summary: tx(
      '多元化 REIT 同时持有工业、零售、办公等多类物业，美股里这一类以“净租赁”为主：把单体物业长期整租给一个租户，由租户承担税费、保险和维修，房东收取带固定递增条款的租金。收入像债券一样稳定，所以股价主要随利率走；增长靠不断用低成本资金收购物业，赚取“物业收益率减资金成本”的差价。核心争论是：利率居高时这个差价是否还够大，以及多元组合是否因为看不清而长期折价。',
      'Diversified REITs own several property types, such as industrial, retail and office. In the US the group is dominated by net-lease landlords: they lease whole single-tenant buildings for long terms, tenants pay taxes, insurance and upkeep, and rents rise on fixed schedules. Income behaves like a bond, so the stocks move mainly with interest rates. Growth comes from buying more property with cheap capital and earning the gap between property yields and funding costs. The debate is whether that gap is still wide enough when rates stay high, and whether mixed portfolios deserve their persistent discount.',
    ),
    logic: [
      tx('REIT 必须把大部分应税利润分红，留存很少，扩张主要靠借债和增发。', 'REITs must pay out most taxable income, so they retain little and grow mainly by borrowing and issuing shares.'),
      tx('收购物业的收益率高于加权资金成本时，每次收购都能增厚每股收益。', 'When property yields exceed the blended cost of capital, each acquisition adds to earnings per share.'),
      tx('长期租约加上固定递增条款，让存量租金每年稳步上涨，现金流可预测。', 'Long leases with fixed escalators lift rent each year and keep cash flow predictable.'),
      tx('利率上升会同时抬高资金成本、压低估值，差价收窄，收购放缓，增长随之放慢。', 'Higher rates raise funding costs and cut valuations at the same time, narrowing the spread and slowing acquisitions and growth.'),
    ],
    chain: {
      upstream: [
        lenders(),
        { id: 'sellers', label: tx('售后回租的企业', 'Sale-leaseback sellers'), role: tx('把自有物业卖给 REIT 再租回，换取现金', 'Sell their buildings to a REIT and lease them back for cash') },
      ],
      core: [
        { id: 'netlease', label: tx('净租赁多元化 REIT', 'Diversified net-lease REITs'), role: tx('长期整租，租户承担费用', 'Long single-tenant leases; tenants pay costs'), stocks: ['106.WPC', '106.EPRT', '106.GNL'] },
        { id: 'mixed', label: tx('多业态综合持有', 'Mixed-portfolio owners'), role: tx('同时管理办公、零售和住宅', 'Manage office, retail and residential together'), stocks: ['106.AAT'] },
      ],
      downstream: [
        { id: 'tenants', label: tx('单一租户企业', 'Single-tenant businesses'), role: tx('仓库、工厂、门店的使用者', 'Occupy warehouses, plants and stores') },
      ],
      demand: [
        { id: 'income', label: tx('收息型投资者', 'Income investors'), role: tx('为稳定分红买单，对利率敏感', 'Pay for steady dividends; sensitive to rates') },
      ],
      edges: [
        { from: 'capital', to: 'netlease', label: tx('债务与股权资金', 'Debt and equity') },
        { from: 'sellers', to: 'netlease', label: tx('售后回租物业', 'Sale-leaseback assets') },
        { from: 'capital', to: 'mixed', label: tx('物业贷款', 'Property loans') },
        { from: 'netlease', to: 'tenants', label: tx('长期租约', 'Long leases') },
        { from: 'mixed', to: 'tenants', label: tx('多业态租约', 'Mixed leases') },
        { from: 'netlease', to: 'income', label: tx('稳定分红', 'Steady dividends') },
      ],
    },
    drivers: [
      tx('长期利率下行会直接抬高估值，并让收购重新变得划算。', 'Falling long-term rates lift valuations directly and make acquisitions pay again.'),
      tx('企业用售后回租替代借款融资，交易机会增加。', 'Companies using sale-leasebacks instead of loans create more deals.'),
      tx('租金递增条款在通胀期提供一定保护。', 'Rent escalators give some protection during inflation.'),
    ],
    risks: [
      tx('利率长期偏高，资金成本接近物业收益率，增长停滞。', 'Rates stay high and funding costs approach property yields, stalling growth.'),
      tx('单一租户破产会让整栋物业空置，重新出租耗时。', 'A single tenant going bankrupt empties a whole building, and re-leasing takes time.'),
      tx('组合里仍有办公物业的公司要承受减值和再融资压力。', 'Companies still holding office assets face writedowns and refinancing pressure.'),
      tx('多元组合不透明，市场长期给予估值折价。', 'Mixed portfolios are hard to analyze and trade at a lasting discount.'),
    ],
    watch: [
      tx('10 年期美债收益率', '10-year Treasury yield'),
      tx('新收购物业的资本化率与公司资金成本之差', 'Gap between acquisition cap rates and the company’s cost of capital'),
      tx('租户信用状况与观察名单', 'Tenant credit quality and watch lists'),
      tx('年度收购额指引与每股 AFFO 增速', 'Acquisition volume guidance and AFFO per share growth'),
    ],
  },

  // ───────────── 工业 REIT ─────────────
  '601025': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('仓库供需决定空置率和续租涨幅，货物流量和新开工量是关键。', 'Warehouse supply and demand set vacancy and renewal rent gains; goods flows and new construction are key.'),
    summary: tx(
      '工业 REIT 持有物流仓库和配送中心，租给电商、零售商、第三方物流和制造企业。过去多年电商普及和供应链“多备库存”让仓库供不应求，存量租约远低于市场租金，续租时能大幅涨租。之后新建仓库集中交付、租户扩张放缓，空置率回升，市场租金走平。核心争论是：新开工减少后供需何时重新收紧，以及关税和贸易流向变化对仓库需求是利多还是利空。',
      'Industrial REITs own logistics warehouses and distribution centers leased to e-commerce companies, retailers, third-party logistics firms and manufacturers. For years e-commerce growth and bigger safety stocks made warehouses scarce, leaving in-place rents far below market so renewals brought big increases. Then a wave of new buildings arrived and tenant expansion slowed, so vacancy rose and market rents flattened. The debate is when supply and demand tighten again now that new starts have fallen, and whether tariffs and shifting trade routes help or hurt warehouse demand.',
    ),
    logic: [
      tx('电商和更长的库存链条需要更多、更靠近消费者的仓库面积。', 'E-commerce and longer inventory chains need more warehouse space closer to consumers.'),
      tx('核心城市周边可建土地稀缺，新供给受限，优质位置租金上涨更快。', 'Buildable land near big cities is scarce, limiting new supply, so rents in prime locations rise faster.'),
      tx('存量租约低于市场租金，到期续租时自动兑现涨幅，这是内生增长的主要来源。', 'In-place rents sit below market, so renewals capture the gap; this is the main source of organic growth.'),
      tx('供给潮来临时空置上升、租金走平，新开工减少后再重新收紧，形成周期。', 'Supply waves raise vacancy and flatten rents until new starts fall and the market tightens again, creating a cycle.'),
    ],
    chain: {
      upstream: [
        { id: 'builders', label: tx('土地与仓库建设', 'Land & warehouse construction'), role: tx('开发新仓库，决定新增供给', 'Build new warehouses and set new supply'), gics: '201030' },
        lenders(),
      ],
      core: [
        { id: 'national', label: tx('全国性物流仓库', 'National logistics portfolios'), role: tx('规模最大，覆盖主要物流枢纽', 'Largest scale across major logistics hubs'), stocks: ['106.PLD', '106.FR', '106.STAG'] },
        { id: 'infill', label: tx('城市近郊与区域仓库', 'Infill & regional warehouses'), role: tx('洛杉矶、阳光带等土地稀缺区域', 'Land-scarce areas such as Los Angeles and the Sun Belt'), stocks: ['106.REXR', '106.EGP'] },
      ],
      downstream: [
        { id: 'logistics', label: tx('第三方物流', 'Third-party logistics'), role: tx('为多家货主租仓运营', 'Lease and run space for many shippers'), gics: '203010' },
      ],
      demand: [
        { id: 'ecom', label: tx('电商与零售商', 'E-commerce & retailers'), role: tx('配送中心的最大租户', 'Largest users of distribution centers'), stocks: ['105.AMZN', '105.WMT', '105.COST'], gics: '255030' },
        { id: 'makers', label: tx('制造与进口企业', 'Manufacturers & importers'), role: tx('存放原料、零部件和进口货物', 'Store inputs, parts and imported goods') },
      ],
      edges: [
        { from: 'builders', to: 'national', label: tx('新建仓库', 'New buildings') },
        { from: 'capital', to: 'infill', label: tx('收购与开发资金', 'Acquisition and development funding') },
        { from: 'national', to: 'logistics', label: tx('仓库租约', 'Warehouse leases') },
        { from: 'national', to: 'ecom', label: tx('配送中心', 'Distribution centers') },
        { from: 'infill', to: 'ecom', label: tx('末端配送', 'Last-mile space') },
        { from: 'logistics', to: 'makers', label: tx('仓储外包', 'Outsourced storage') },
      ],
    },
    drivers: [
      tx('新开工大幅减少，几年后新增供给下降，空置有望回落。', 'New starts have dropped sharply, so new supply will shrink and vacancy can fall.'),
      tx('存量租约与市场租金的差距仍在，续租继续带来涨幅。', 'In-place rents are still below market, so renewals keep adding growth.'),
      tx('供应链回流和多备库存需要更多国内仓储面积。', 'Reshoring and higher safety stocks need more domestic warehouse space.'),
      tx('数据中心等替代用途提高了部分土地的价值。', 'Alternative uses such as data centers raise the value of some land holdings.'),
    ],
    risks: [
      tx('关税和贸易摩擦压低进口量，港口周边仓库需求转弱。', 'Tariffs and trade friction cut imports and weaken demand near ports.'),
      tx('电商巨头放缓扩张或退租，会集中释放大面积空置。', 'A large e-commerce tenant slowing expansion or giving back space can flood the market.'),
      tx('市场租金下跌会缩小续租涨幅，内生增长放缓。', 'Falling market rents shrink renewal gains and slow organic growth.'),
      tx('利率上行压低资产估值和开发回报。', 'Higher rates cut asset values and development returns.'),
    ],
    watch: [
      tx('全美工业物业空置率与新开工面积', 'US industrial vacancy and construction starts'),
      tx('公司公布的续租租金涨幅和出租率', 'Reported renewal rent spreads and occupancy'),
      tx('洛杉矶等港口的集装箱吞吐量', 'Container volumes at Los Angeles and other ports'),
      tx('零售库存与销售比', 'Retail inventory-to-sales ratio'),
      tx('Prologis 季度租赁量与客户情绪', 'Prologis quarterly leasing volume and customer sentiment'),
    ],
  },

  // ───────────── 酒店与度假村 REIT ─────────────
  '601030': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('每间可售房收入（RevPAR）随商旅和休闲出行起落，人工成本决定利润率。', 'Revenue per available room rises and falls with business and leisure travel; labor costs set margins.'),
    summary: tx(
      '酒店 REIT 拥有酒店物业，交给万豪、希尔顿等品牌管理，自己承担经营盈亏，所以收入每天随房价和入住率变动，是 REIT 里最周期的一类。另一类是博彩 REIT，把赌场物业长期整租给运营商，收取固定递增租金，性质更像净租赁。当前看点在于商务和会议出行的恢复程度、休闲需求能否维持，以及人工和保险成本对利润的挤压。',
      'Hotel REITs own hotels run by brands such as Marriott and Hilton but keep the operating profit or loss, so revenue moves daily with room rates and occupancy, making them the most cyclical REITs. Gaming REITs are different: they lease casino properties to operators on long leases with fixed escalators, which behaves more like net lease. The current questions are how far business and group travel recovers, whether leisure demand holds, and how much labor and insurance costs squeeze margins.',
    ),
    logic: [
      tx('酒店 REIT 承担经营风险，房价和入住率的小变化会被经营杠杆放大到利润。', 'Hotel REITs carry operating risk, so small changes in rates and occupancy are magnified in profit.'),
      tx('需求来自商务、会议团队和休闲三类客人，经济放缓时商务和团队先收缩。', 'Demand comes from business, group and leisure guests; business and group travel shrink first in a slowdown.'),
      tx('品牌方收取管理费和加盟费，业主承担翻新资本开支和人工成本。', 'Brands collect management and franchise fees while owners pay for renovations and labor.'),
      tx('博彩 REIT 收固定租金，不承担经营波动，现金流和利率的关系更紧。', 'Gaming REITs collect fixed rent without operating swings, so they track interest rates more closely.'),
    ],
    chain: {
      upstream: [
        lenders(),
        { id: 'brands', label: tx('酒店品牌与管理公司', 'Hotel brands & managers'), role: tx('提供品牌、预订系统和运营', 'Provide brands, booking systems and operations'), stocks: ['105.MAR', '105.HLT'], gics: '253010' },
      ],
      core: [
        { id: 'lodging', label: tx('酒店业主 REIT', 'Hotel-owning REITs'), role: tx('承担经营盈亏，周期性强', 'Keep operating results; highly cyclical'), stocks: ['105.HST', '106.RHP', '106.APLE', '106.PK'] },
        { id: 'gaming', label: tx('博彩物业 REIT', 'Gaming property REITs'), role: tx('长期整租赌场，收固定租金', 'Lease casinos long term for fixed rent'), stocks: ['106.VICI'] },
      ],
      downstream: [
        { id: 'ota', label: tx('在线旅游平台', 'Online travel agencies'), role: tx('分销客房，收取佣金', 'Distribute rooms for a commission'), stocks: ['105.BKNG'], theme: 'travel' },
        { id: 'casinoops', label: tx('赌场运营商', 'Casino operators'), role: tx('租用物业并经营博彩', 'Lease the properties and run gaming'), stocks: ['106.MGM', '105.CZR'], gics: '253010' },
      ],
      demand: [
        { id: 'travelers', label: tx('商务、会议与休闲旅客', 'Business, group & leisure travelers'), role: tx('为客房和会场付费', 'Pay for rooms and meeting space'), theme: 'travel' },
      ],
      edges: [
        { from: 'brands', to: 'lodging', label: tx('品牌与管理合同', 'Brand and management contracts') },
        { from: 'capital', to: 'gaming', label: tx('收购资金', 'Acquisition funding') },
        { from: 'gaming', to: 'casinoops', label: tx('长期租约', 'Long-term leases') },
        { from: 'lodging', to: 'ota', label: tx('客房库存', 'Room inventory') },
        { from: 'ota', to: 'travelers', label: tx('预订', 'Bookings') },
        { from: 'casinoops', to: 'travelers', label: tx('博彩与娱乐', 'Gaming and entertainment') },
      ],
    },
    drivers: [
      tx('企业会议和团队出行继续恢复，提升平日入住率。', 'Recovering corporate meetings and group travel lift weekday occupancy.'),
      tx('新建酒店供给多年偏低，有利于房价。', 'Years of low new hotel supply support room rates.'),
      tx('大型体育和会展活动带来阶段性需求高峰。', 'Major sports and convention events create demand peaks.'),
      tx('博彩 REIT 的租金递增和新收购带来稳定增长。', 'Rent escalators and new deals give gaming REITs steady growth.'),
    ],
    risks: [
      tx('经济衰退时商务出行先被削减，利润下滑幅度远大于收入。', 'In a recession business travel is cut first and profit falls far more than revenue.'),
      tx('人工、保险和物业税上涨挤压利润率。', 'Rising labor, insurance and property tax costs squeeze margins.'),
      tx('短租平台分流休闲客源。', 'Short-term rental platforms take leisure guests.'),
      tx('入境国际游客减少，影响门户城市酒店。', 'Fewer inbound international visitors hurt gateway-city hotels.'),
    ],
    watch: [
      tx('STR 公布的美国酒店每间可售房收入（RevPAR）', 'US hotel RevPAR reported by STR'),
      tx('团队预订进度（group pace）', 'Group booking pace'),
      tx('机场安检旅客人数', 'TSA airport checkpoint throughput'),
      tx('酒店人工成本与利润率指引', 'Hotel labor costs and margin guidance'),
      tx('拉斯维加斯博彩收入与访客量', 'Las Vegas gaming revenue and visitor volume'),
    ],
  },

  // ───────────── 办公 REIT ─────────────
  '601040': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('办公面积需求（就业和到岗率）与再融资成本决定出租率和资产价值。', 'Office demand (jobs and office attendance) and refinancing costs set occupancy and asset values.'),
    summary: tx(
      '办公 REIT 把写字楼出租给企业、律所、金融和科技公司。远程和混合办公让企业缩减面积，全国空置率升到历史高位，同时利率上升让高杠杆写字楼难以再融资，资产价格大幅下跌。分化非常明显：新建、设施好、位置核心的楼宇仍能涨租，老旧楼宇则面临长期空置甚至转用途。生命科学办公楼另有一轮供给过剩。核心争论是：到岗率回升和新供给停滞能否让优质楼宇率先走出低谷。',
      'Office REITs lease buildings to corporations, law firms, financial and tech companies. Remote and hybrid work has led tenants to shrink space, pushing national vacancy to record highs, while higher rates make leveraged buildings hard to refinance and values have fallen sharply. The split is stark: new, well-amenitized buildings in core locations can still raise rents, while older buildings face long vacancy or conversion. Life-science labs have their own oversupply. The debate is whether rising attendance and almost no new supply let top-quality buildings recover first.',
    ),
    logic: [
      tx('企业按员工人数和到岗频率决定租多少面积，混合办公降低了人均面积。', 'Companies size space by headcount and attendance; hybrid work lowers space per worker.'),
      tx('租约多为 5–10 年，需求变化要在租约到期时才逐步体现，下行周期很长。', 'Leases of five to ten years mean demand changes show up only at expiry, so downturns last long.'),
      tx('租户向新楼和优质楼宇集中，老楼要靠大额装修补贴和降租留客，现金流被侵蚀。', 'Tenants move to new, high-quality buildings; older ones need big concessions and rent cuts, eroding cash flow.'),
      tx('估值下跌和贷款到期叠加，迫使部分业主卖楼、交还给银行或转为住宅。', 'Falling values plus maturing loans force some owners to sell, hand keys to lenders or convert to housing.'),
    ],
    chain: {
      upstream: [
        lenders(),
        { id: 'cmbs', label: tx('商业地产贷款与抵押 REIT', 'CRE lenders & mortgage REITs'), role: tx('持有写字楼贷款，到期再融资是压力点', 'Hold office loans; maturities are the pressure point'), gics: '402040' },
      ],
      core: [
        { id: 'trophy', label: tx('核心城市优质写字楼', 'Prime gateway office'), role: tx('纽约等城市新楼，需求相对稳', 'New towers in New York and similar cities; steadier demand'), stocks: ['106.BXP', '106.VNO', '106.SLG'] },
        { id: 'sunbelt', label: tx('阳光带与西海岸办公', 'Sun Belt & West Coast office'), role: tx('受人口流入或科技租户影响', 'Shaped by in-migration or tech tenants'), stocks: ['106.CUZ', '106.KRC'] },
        { id: 'lab', label: tx('生命科学实验楼', 'Life-science labs'), role: tx('依赖生物科技融资，供给过剩', 'Depend on biotech funding; oversupplied'), stocks: ['106.ARE'] },
      ],
      downstream: [
        { id: 'brokers', label: tx('租赁经纪与物业服务', 'Leasing brokers & property services'), role: tx('撮合租约、管理楼宇', 'Arrange leases and manage buildings'), stocks: ['106.CBRE', '106.JLL'], gics: '602010' },
      ],
      demand: [
        { id: 'corporates', label: tx('企业、金融与专业服务公司', 'Corporations, finance & professional firms'), role: tx('按员工数和到岗率租面积', 'Lease space by headcount and attendance') },
        { id: 'biotech', label: tx('生物科技与制药公司', 'Biotech & pharma companies'), role: tx('实验室租户，看融资环境', 'Lab tenants; tied to funding conditions'), gics: '352010' },
      ],
      edges: [
        { from: 'cmbs', to: 'trophy', label: tx('抵押贷款', 'Mortgage loans') },
        { from: 'capital', to: 'sunbelt', label: tx('债务融资', 'Debt financing') },
        { from: 'trophy', to: 'brokers', label: tx('待租面积', 'Space to lease') },
        { from: 'sunbelt', to: 'brokers', label: tx('待租面积', 'Space to lease') },
        { from: 'brokers', to: 'corporates', label: tx('租约撮合', 'Lease deals') },
        { from: 'lab', to: 'biotech', label: tx('实验室租约', 'Lab leases') },
      ],
    },
    drivers: [
      tx('大企业要求员工更多到岗，优质楼宇租赁量回升。', 'Large employers require more office days, lifting leasing at top buildings.'),
      tx('新开工几乎停滞，几年后优质面积可能供不应求。', 'New construction has nearly stopped, so prime space could become scarce.'),
      tx('老旧楼宇改住宅或拆除，减少存量供给。', 'Conversions and demolitions of older buildings shrink supply.'),
      tx('降息缓解再融资压力，资产交易重新活跃。', 'Rate cuts ease refinancing and revive transactions.'),
    ],
    risks: [
      tx('经济放缓导致裁员，企业进一步缩减面积。', 'Layoffs in a slowdown lead to further space cuts.'),
      tx('大量贷款到期，再融资失败带来违约和被迫出售。', 'Large loan maturities can bring defaults and forced sales.'),
      tx('装修补贴和免租期侵蚀实际租金。', 'Tenant improvements and free rent erode effective rents.'),
      tx('生物科技融资收紧，实验楼空置继续上升。', 'Tighter biotech funding pushes lab vacancy higher.'),
    ],
    watch: [
      tx('Kastle 办公楼到岗率指数', 'Kastle office occupancy (badge-swipe) index'),
      tx('全美及纽约办公空置率与净吸纳量', 'US and New York office vacancy and net absorption'),
      tx('CMBS 办公贷款拖欠率', 'CMBS office loan delinquency rate'),
      tx('公司季度新签租赁面积与续租租金变化', 'Quarterly leasing volume and renewal rent changes'),
      tx('生物科技风险投资融资额', 'Biotech venture funding'),
    ],
  },

  // ───────────── 医疗 REIT ─────────────
  '601050': {
    updated: '2026-12-24',
    style: 'growth',
    driver: tx('老年人口增长和养老社区入住率、房价，加上运营商的财务健康。', 'Growth in the elderly population, senior-housing occupancy and rates, plus operator financial health.'),
    summary: tx(
      '医疗 REIT 持有养老社区、专业护理院、医疗办公楼和医院。增长最快的是养老社区，其中“经营合作”（RIDEA）模式让 REIT 直接分享运营利润：入住率和收费上涨会直接放大收益。美国 80 岁以上人口进入快速增长期，而疫情后养老社区新建很少，供需在收紧。护理院和医院则依赖联邦医保（Medicare、Medicaid）报销，政策风险更大。核心争论是：养老社区的高景气能持续多久，以及龙头的高估值是否已提前反映。',
      'Health care REITs own senior housing, skilled nursing facilities, medical office buildings and hospitals. Senior housing is growing fastest, and in operating partnerships (RIDEA structures) the REIT shares directly in operating profit, so rising occupancy and rates are magnified. The US 80-plus population is entering a period of fast growth while little new senior housing has been built since the pandemic, tightening supply and demand. Nursing homes and hospitals depend on Medicare and Medicaid reimbursement and carry more policy risk. The debate is how long the senior-housing boom lasts and whether leaders’ high valuations already price it in.',
    ),
    logic: [
      tx('80 岁以上人口快速增加，是养老社区最核心的需求来源。', 'A fast-growing 80-plus population is the core demand for senior housing.'),
      tx('疫情后新开工很少，建设成本高，新增供给跟不上需求。', 'Few projects started after the pandemic and costs are high, so new supply lags demand.'),
      tx('经营合作模式下入住率提升会拉高利润率，收益增速远快于传统租约。', 'In operating partnerships, higher occupancy expands margins, growing far faster than fixed leases.'),
      tx('护理院和医院租金依赖运营商盈利，而运营商盈利又取决于医保报销政策。', 'Nursing-home and hospital rents depend on operator profits, which depend on Medicare and Medicaid policy.'),
    ],
    chain: {
      upstream: [
        lenders(),
        { id: 'operators', label: tx('养老与护理运营商', 'Senior-care & nursing operators'), role: tx('经营物业，承担人工与服务', 'Run the facilities, staff and services'), stocks: ['105.ENSG'], gics: '351020' },
      ],
      core: [
        { id: 'senior', label: tx('养老社区（经营合作）', 'Senior housing (operating)'), role: tx('分享运营利润，增长最快', 'Share operating profit; fastest growth'), stocks: ['106.WELL', '106.VTR', '106.AHR'] },
        { id: 'snf', label: tx('专业护理院', 'Skilled nursing'), role: tx('长期租给运营商，看医保报销', 'Leased to operators; depends on reimbursement'), stocks: ['106.OHI'] },
        { id: 'mob', label: tx('医疗办公楼与实验室', 'Medical office & labs'), role: tx('租给医院系统和医生集团，较稳定', 'Leased to health systems and physician groups; steadier'), stocks: ['106.DOC'] },
      ],
      downstream: [
        { id: 'hospitals', label: tx('医院系统与医生集团', 'Health systems & physician groups'), role: tx('医疗办公楼的主要租户', 'Main tenants of medical offices'), stocks: ['106.HCA'], gics: '351020' },
      ],
      demand: [
        { id: 'seniors', label: tx('老年居民及家庭', 'Seniors & their families'), role: tx('多为自费支付养老社区费用', 'Mostly pay privately for senior housing') },
        { id: 'payers', label: tx('联邦医保与 Medicaid', 'Medicare & Medicaid'), role: tx('护理院收入的主要支付方', 'Main payers of nursing-home revenue') },
      ],
      edges: [
        { from: 'operators', to: 'senior', label: tx('运营管理', 'Management') },
        { from: 'capital', to: 'senior', label: tx('收购与开发资金', 'Acquisition and development funding') },
        { from: 'snf', to: 'operators', label: tx('长期租约', 'Long-term leases') },
        { from: 'mob', to: 'hospitals', label: tx('诊所与办公租约', 'Clinic and office leases') },
        { from: 'senior', to: 'seniors', label: tx('居住与照护服务', 'Housing and care') },
        { from: 'hospitals', to: 'payers', label: tx('医疗服务报销', 'Reimbursed care') },
      ],
    },
    drivers: [
      tx('80 岁以上人口进入快速增长期，养老社区需求持续上升。', 'The 80-plus population is entering fast growth, steadily lifting senior-housing demand.'),
      tx('新增供给处于低位，入住率和收费有提升空间。', 'Low new supply leaves room for higher occupancy and rates.'),
      tx('龙头 REIT 融资成本低，持续收购中小业主的物业。', 'Leading REITs have cheap capital and keep buying assets from smaller owners.'),
    ],
    risks: [
      tx('医保和 Medicaid 报销收紧，护理院运营商可能拖欠租金。', 'Tighter Medicare and Medicaid reimbursement can lead nursing operators to miss rent.'),
      tx('护理人员短缺和工资上涨压缩运营利润。', 'Staff shortages and wage growth squeeze operating margins.'),
      tx('高景气吸引新开发，几年后供给回升。', 'Strong returns attract new development, raising supply in a few years.'),
      tx('龙头估值很高，增长放缓会带来较大回撤。', 'Leaders trade at high valuations, so any slowdown can cause big drawdowns.'),
    ],
    watch: [
      tx('NIC MAP 公布的养老社区入住率与新开工', 'NIC MAP senior-housing occupancy and construction starts'),
      tx('经营合作组合的同店 NOI 增速', 'Same-store NOI growth in operating portfolios'),
      tx('CMS 对护理院的年度报销调整', 'CMS annual reimbursement updates for nursing facilities'),
      tx('运营商的租金覆盖倍数', 'Operator rent coverage ratios'),
    ],
  },

  // ───────────── 住宅 REIT ─────────────
  '601060': {
    updated: '2026-12-24',
    style: 'defensive',
    driver: tx('当地新增公寓供给与就业、家庭形成的对比决定租金涨幅。', 'Local new apartment supply versus jobs and household formation sets rent growth.'),
    summary: tx(
      '住宅 REIT 出租公寓、独栋住房、预制房社区和房车营地。人总要住，租金和出租率比其他物业稳定，所以相对防御；但租约通常一年一签，新增供给一多，租金很快走平。疫情后阳光带集中交付大量新公寓，压住了租金，而沿海城市供给少、表现更好。高房价和高按揭利率让买房更难，人们租房时间更长，这是独栋租赁的支撑。核心争论是：新增供给消化后租金能否重新加速。',
      'Residential REITs rent apartments, single-family homes, manufactured housing communities and RV sites. People always need housing, so rents and occupancy are steadier than other property types, which makes the group relatively defensive. But leases are usually a year long, so when new supply arrives rents flatten quickly. After the pandemic the Sun Belt received a wave of new apartments that held rents down, while coastal markets with little new supply did better. High home prices and mortgage rates make buying harder and keep people renting longer, which supports single-family rental. The debate is whether rent growth reaccelerates once the new supply is absorbed.',
    ),
    logic: [
      tx('就业和家庭形成带来租房需求，人口流入地区需求增长更快。', 'Jobs and household formation create rental demand, faster in areas gaining population.'),
      tx('一年期租约让租金随市场快速调整，供给多时涨不动，供给少时涨得快。', 'One-year leases let rents reset quickly: flat when supply is heavy, rising fast when it is scarce.'),
      tx('买房成本高时租户更久不搬，周转下降，空置和翻新成本降低。', 'When buying is expensive, renters stay longer, cutting turnover, vacancy and make-ready costs.'),
      tx('预制房社区和房车营地土地难以新建，租金涨幅稳定。', 'Manufactured-housing and RV communities are hard to build new, so rent growth is steady.'),
    ],
    chain: {
      upstream: [
        { id: 'homebuilders', label: tx('住宅开发商与建筑商', 'Homebuilders & developers'), role: tx('新建公寓和独栋，决定供给', 'Build apartments and homes; set supply'), stocks: ['106.LEN', '106.DHI'], gics: '252010' },
        lenders(),
      ],
      core: [
        { id: 'apartments', label: tx('多户公寓 REIT', 'Apartment REITs'), role: tx('沿海或阳光带公寓，一年期租约', 'Coastal or Sun Belt apartments on one-year leases'), stocks: ['106.ESS', '106.MAA', '106.UDR', '106.CPT', '106.VMRK'] },
        { id: 'sfr', label: tx('独栋租赁', 'Single-family rental'), role: tx('租给有孩子的家庭，周转低', 'Rent to families; low turnover'), stocks: ['106.INVH', '106.AMH'] },
        { id: 'mh', label: tx('预制房与房车社区', 'Manufactured housing & RV'), role: tx('出租土地，供给难增加', 'Lease land; supply hard to add'), stocks: ['106.SUI', '106.ELS'] },
      ],
      downstream: [
        { id: 'listings', label: tx('租房平台', 'Rental listing platforms'), role: tx('获客与定价数据', 'Tenant leads and pricing data'), stocks: ['105.Z', '105.CSGP'] },
      ],
      demand: [
        { id: 'renters', label: tx('租房家庭', 'Renter households'), role: tx('支付月租，收入增长决定承受力', 'Pay monthly rent; income growth sets affordability') },
      ],
      edges: [
        { from: 'homebuilders', to: 'apartments', label: tx('新增竞争供给', 'Competing new supply') },
        { from: 'homebuilders', to: 'sfr', label: tx('整批出售新房', 'Bulk sales of new homes') },
        { from: 'capital', to: 'mh', label: tx('收购资金', 'Acquisition funding') },
        { from: 'apartments', to: 'listings', label: tx('房源', 'Listings') },
        { from: 'listings', to: 'renters', label: tx('找房', 'Search') },
        { from: 'sfr', to: 'renters', label: tx('独栋住房租约', 'Home leases') },
        { from: 'mh', to: 'renters', label: tx('场地租约', 'Site leases') },
      ],
    },
    drivers: [
      tx('新公寓交付高峰过去，阳光带租金有望恢复上涨。', 'With the delivery peak passing, Sun Belt rents can rise again.'),
      tx('高按揭利率让家庭推迟买房，延长租房时间。', 'High mortgage rates delay home buying and extend renting.'),
      tx('住房长期短缺，新开工下降限制未来供给。', 'A long-run housing shortage plus falling starts limits future supply.'),
    ],
    risks: [
      tx('就业放缓或移民减少，租房需求增长变慢。', 'Slower job growth or immigration slows rental demand.'),
      tx('地方租金管制和针对机构房东的立法。', 'Local rent control and laws targeting institutional landlords.'),
      tx('物业税和保险费上涨侵蚀利润，尤其在佛州、得州。', 'Rising property taxes and insurance erode margins, especially in Florida and Texas.'),
      tx('按揭利率大幅下降会让部分租户转为买房。', 'A sharp drop in mortgage rates would turn some renters into buyers.'),
    ],
    watch: [
      tx('新签与续签租金变化（blended lease spread）', 'New and renewal lease rate changes (blended spreads)'),
      tx('多户住宅新开工与在建量', 'Multifamily starts and units under construction'),
      tx('CPI 中的住房租金分项', 'Shelter and rent components of CPI'),
      tx('30 年期按揭利率', '30-year mortgage rate'),
      tx('非农就业与家庭形成数据', 'Payrolls and household formation'),
    ],
  },

  // ───────────── 零售 REIT ─────────────
  '601070': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx('利率决定净租赁估值和收购利差，商户经营状况决定出租率和续租。', 'Rates set net-lease valuations and acquisition spreads; tenant health sets occupancy and renewals.'),
    summary: tx(
      '零售 REIT 分三类：高端购物中心、社区购物中心（以超市为主力店）和独立门店净租赁。电商冲击最严重的阶段已经过去，十几年几乎没有新建零售物业，优质购物中心和社区中心出租率处于高位。净租赁公司（如 Realty Income）规模最大，收入稳定，股价随利率走；购物中心更看消费和商户扩张。核心争论是：利率能否回落带动净租赁估值修复，以及消费放缓时弱势零售商关店的冲击有多大。',
      'Retail REITs come in three kinds: high-end malls, open-air shopping centers anchored by grocers, and free-standing net-lease stores. The worst of the e-commerce shock has passed, almost no new retail space has been built for over a decade, and good malls and centers are highly occupied. Net-lease companies such as Realty Income are the largest, with stable income and stocks that move with rates; centers and malls depend more on consumer spending and retailer expansion. The debate is whether lower rates revive net-lease valuations, and how hard store closures by weak retailers hit if spending slows.',
    ),
    logic: [
      tx('多年几乎无新增零售面积，存量优质物业供给稀缺。', 'Years of almost no new retail space make quality property scarce.'),
      tx('零售商把门店作为线上订单的提货和配送点，好位置的需求反而上升。', 'Retailers use stores for online pickup and delivery, raising demand for good locations.'),
      tx('高出租率下续租时能涨租，社区中心和购物中心获得内生增长。', 'High occupancy lets landlords raise rents on renewal, giving centers and malls organic growth.'),
      tx('净租赁类靠资金成本与物业收益率的差价增长，利率是关键变量。', 'Net-lease landlords grow on the spread between yields and funding costs, so rates are the key variable.'),
    ],
    chain: {
      upstream: [
        lenders(),
      ],
      core: [
        { id: 'netlease', label: tx('门店净租赁', 'Net-lease retail'), role: tx('单店长期整租，收入稳定', 'Long single-store leases; stable income'), stocks: ['106.O', '106.ADC'] },
        { id: 'centers', label: tx('社区购物中心', 'Open-air shopping centers'), role: tx('超市主力店带客流', 'Grocery anchors draw traffic'), stocks: ['106.KIM', '105.REG'] },
        { id: 'malls', label: tx('高端购物中心', 'Premium malls'), role: tx('奢侈品和体验类商户集中', 'Concentrate luxury and experience tenants'), stocks: ['106.SPG'] },
      ],
      downstream: [
        { id: 'retailers', label: tx('专业零售与餐饮商户', 'Specialty retailers & restaurants'), role: tx('租用门店，按销售调整扩张', 'Lease stores and expand with sales'), stocks: ['106.TJX', '105.ROST'], gics: '255040' },
        { id: 'grocers', label: tx('超市与必需品零售', 'Grocers & staples retail'), role: tx('需求稳，是最好的主力租户', 'Steady demand; the best anchors'), stocks: ['106.KR', '105.COST'], gics: '301010' },
      ],
      demand: [
        { id: 'shoppers', label: tx('线下消费者', 'In-store shoppers'), role: tx('决定商户销售和续租意愿', 'Drive tenant sales and renewal appetite') },
      ],
      edges: [
        { from: 'capital', to: 'netlease', label: tx('收购资金', 'Acquisition funding') },
        { from: 'capital', to: 'malls', label: tx('再融资', 'Refinancing') },
        { from: 'netlease', to: 'retailers', label: tx('单店租约', 'Single-store leases') },
        { from: 'centers', to: 'grocers', label: tx('主力店租约', 'Anchor leases') },
        { from: 'malls', to: 'retailers', label: tx('商铺租约', 'Shop leases') },
        { from: 'retailers', to: 'shoppers', label: tx('商品与服务', 'Goods and services') },
        { from: 'grocers', to: 'shoppers', label: tx('日常采购', 'Daily shopping') },
      ],
    },
    drivers: [
      tx('新增供给极少，优质门店位置的租金有上涨空间。', 'Minimal new supply gives rent upside in good locations.'),
      tx('利率回落时净租赁估值修复，收购利差扩大。', 'Lower rates restore net-lease valuations and widen acquisition spreads.'),
      tx('线上线下融合让零售商继续开设实体店。', 'Omnichannel retail keeps retailers opening physical stores.'),
    ],
    risks: [
      tx('消费放缓或关税抬高成本，弱势零售商破产关店。', 'Slower spending or tariff-driven costs push weak retailers into bankruptcy and closures.'),
      tx('利率长期偏高，净租赁公司增长受限。', 'Persistently high rates limit net-lease growth.'),
      tx('电商份额继续上升，侵蚀非必需品门店需求。', 'Rising e-commerce share erodes demand for discretionary stores.'),
    ],
    watch: [
      tx('10 年期美债收益率与净租赁收购资本化率', '10-year Treasury yield and net-lease acquisition cap rates'),
      tx('零售商关店与破产公告', 'Retailer store closures and bankruptcy filings'),
      tx('购物中心出租率与新签租金涨幅', 'Shopping-center occupancy and new lease spreads'),
      tx('美国零售销售数据', 'US retail sales'),
    ],
  },

  // ───────────── 专业 REIT ─────────────
  '601080': {
    updated: '2026-12-24',
    style: 'growth',
    driver: tx('数据中心、无线数据和存储等专项需求的增长速度，决定这些稀缺资产的租金和出租率。', 'Growth in specialized demand such as data centers, wireless data and storage sets rents and occupancy for these scarce assets.'),
    summary: tx(
      '专业 REIT 是不属于传统物业类型的一大类：数据中心、通信铁塔、自助仓储、户外广告牌、林地、博彩与娱乐物业、档案与数据存储等。其中数据中心和铁塔市值最大，本质上是数字基础设施：AI 训练与推理让数据中心电力容量供不应求，5G 和移动数据增长让运营商不断在铁塔上加装设备。自助仓储随搬家和住房交易起落，林地随木材价格和建房周期波动。核心争论是：数据中心的电力瓶颈和高资本开支能否换来足够回报，以及铁塔在运营商资本开支放缓下的增长。',
      'Specialized REITs cover property that fits no traditional category: data centers, cell towers, self-storage, billboards, timberland, gaming and entertainment venues, and records and data storage. Data centers and towers are the largest and are really digital infrastructure: AI training and inference have left data-center power capacity short of demand, and growing mobile data keeps carriers adding equipment to towers. Self-storage moves with household moves and home sales, and timber with lumber prices and the housing cycle. The debate is whether data centers’ power constraints and heavy capex earn adequate returns, and how much towers grow as carrier spending slows.',
    ),
    logic: [
      tx('这些资产要么需要稀缺资源（电力、土地、审批），要么有网络效应，新进入者难以复制。', 'These assets need scarce resources such as power, land or permits, or have network effects, so newcomers struggle to copy them.'),
      tx('AI 和云计算推动数据中心需求，电力接入成为最稀缺的环节，租金上涨。', 'AI and cloud drive data-center demand; grid power is the scarcest input, pushing rents up.'),
      tx('铁塔多租户共享，新增一个租户几乎没有额外成本，利润率随之抬升。', 'Towers are shared, so each added tenant costs almost nothing and lifts margins.'),
      tx('自助仓储、林地等更依赖住房和经济周期，是这个行业里的周期部分。', 'Self-storage and timber depend more on housing and the economy, forming the cyclical part of the group.'),
    ],
    chain: {
      upstream: [
        { id: 'power', label: tx('电力与电网接入', 'Power & grid access'), role: tx('数据中心最紧的瓶颈', 'The tightest bottleneck for data centers'), gics: '551010', theme: 'grid-equipment' },
        { id: 'construction', label: tx('建设与设备', 'Construction & equipment'), role: tx('机房、冷却和铁塔施工', 'Halls, cooling and tower builds'), stocks: ['106.PWR'], gics: '201030' },
      ],
      core: [
        { id: 'datacenters', label: tx('数据中心 REIT', 'Data-center REITs'), role: tx('出租机柜和电力容量', 'Lease racks and power capacity'), stocks: ['105.EQIX', '106.DLR', '106.IRM'], theme: 'data-centers' },
        { id: 'towers', label: tx('通信铁塔 REIT', 'Tower REITs'), role: tx('多运营商共享铁塔', 'Towers shared by several carriers'), stocks: ['106.AMT', '106.CCI', '105.SBAC'] },
        { id: 'other', label: tx('仓储、林地与其他', 'Storage, timber & others'), role: tx('自助仓储、林地、广告牌、博彩物业', 'Self-storage, timberland, billboards, gaming venues'), stocks: ['106.PSA', '106.EXR', '106.CUBE', '106.WY', '105.LAMR', '105.GLPI'] },
      ],
      downstream: [
        { id: 'carriers', label: tx('无线运营商', 'Wireless carriers'), role: tx('租用铁塔挂设备', 'Lease tower space for equipment'), stocks: ['105.TMUS', '106.VZ', '106.T'], gics: '501020' },
        { id: 'timberbuyers', label: tx('木材与纸业公司', 'Lumber & paper companies'), role: tx('采购原木', 'Buy logs'), gics: '151050' },
      ],
      demand: [
        { id: 'cloud', label: tx('云厂商与 AI 公司', 'Cloud & AI companies'), role: tx('租用数据中心容量', 'Lease data-center capacity'), stocks: ['105.MSFT', '105.AMZN', '105.GOOGL', '105.META', '106.ORCL'], theme: 'cloud-computing' },
        { id: 'households', label: tx('家庭与小企业', 'Households & small businesses'), role: tx('仓储、移动数据和住房需求', 'Storage, mobile data and housing demand') },
      ],
      edges: [
        { from: 'power', to: 'datacenters', label: tx('电力容量', 'Power capacity') },
        { from: 'construction', to: 'towers', label: tx('建塔与改造', 'Builds and upgrades') },
        { from: 'datacenters', to: 'cloud', label: tx('机房租约', 'Capacity leases') },
        { from: 'towers', to: 'carriers', label: tx('铁塔租约', 'Tower leases') },
        { from: 'carriers', to: 'households', label: tx('移动数据', 'Mobile data') },
        { from: 'other', to: 'timberbuyers', label: tx('原木', 'Timber') },
        { from: 'other', to: 'households', label: tx('仓储单元', 'Storage units') },
      ],
    },
    drivers: [
      tx('AI 推动数据中心需求，电力受限地区的租金和续约价格上涨。', 'AI drives data-center demand and lifts rents and renewals in power-constrained markets.'),
      tx('移动数据增长和新频谱部署，带来铁塔加装需求。', 'Mobile data growth and new spectrum deployments drive tower amendments.'),
      tx('住房交易回暖会带动搬家和仓储需求。', 'A pickup in home sales lifts moves and storage demand.'),
      tx('稀缺资产的长期合同提供可见的收入增长。', 'Long contracts on scarce assets give visible revenue growth.'),
    ],
    risks: [
      tx('科技公司放缓 AI 资本开支，或自建数据中心替代租赁。', 'Tech companies slow AI capex or build their own data centers instead of leasing.'),
      tx('电力和设备紧缺推迟数据中心交付，资本开支回报下降。', 'Power and equipment shortages delay deliveries and lower returns on capex.'),
      tx('运营商合并或缩减网络支出，铁塔租户流失。', 'Carrier mergers or lower network spending cause tower churn.'),
      tx('自助仓储新增供给和低搬家率压低租金。', 'New self-storage supply and few moves push rents down.'),
    ],
    watch: [
      tx('云厂商季度资本开支指引', 'Hyperscaler quarterly capex guidance'),
      tx('数据中心 REIT 新签租约（按功率计）和续约租金变化', 'Data-center REIT new bookings (by power) and renewal pricing'),
      tx('无线运营商资本开支与铁塔加装订单', 'Wireless carrier capex and tower amendment activity'),
      tx('自助仓储同店收入与新客租金', 'Self-storage same-store revenue and move-in rents'),
      tx('木材与原木价格', 'Lumber and log prices'),
    ],
  },

  // ───────────── 房地产管理与开发 ─────────────
  '602010': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('商业地产交易和租赁成交量，以及住宅买卖量，决定佣金和开发收入。', 'Commercial property transaction and leasing volumes, plus home sales, set commissions and development income.'),
    summary: tx(
      '这个行业包括房地产服务商（CBRE、JLL、Cushman 等做交易经纪、租赁代理、物业和设施管理）、数据平台（CoStar、Zillow）、住宅经纪，以及不采用 REIT 结构的开发商和运营公司（如 Howard Hughes、St. Joe）。服务商的收入一半以上来自周期性的交易和租赁佣金，另一部分来自稳定的外包管理合同。利率上升后商业地产交易量大幅萎缩，现在正等待价格企稳、交易回暖。核心争论是：交易复苏的节奏，以及稳定业务能否撑住低谷期的利润。',
      'This industry includes real estate services firms (CBRE, JLL, Cushman and others in brokerage, leasing, property and facilities management), data platforms (CoStar, Zillow), residential brokers, and developers and operators not structured as REITs, such as Howard Hughes and St. Joe. More than half of services revenue comes from cyclical transaction and leasing commissions, the rest from steady outsourced management contracts. Commercial deal volume collapsed after rates rose and is now waiting for prices to settle and activity to return. The debate is the pace of the deal recovery and whether steady businesses hold up profits in the trough.',
    ),
    logic: [
      tx('交易和租赁佣金按成交额抽成，成交量对利率和资产价格高度敏感。', 'Transaction and leasing commissions scale with deal value, which is highly sensitive to rates and asset prices.'),
      tx('企业把设施管理外包给服务商，签多年合同，提供逆周期的稳定收入。', 'Companies outsource facilities management on multi-year contracts, giving steady counter-cyclical income.'),
      tx('数据平台按订阅收费，依赖经纪和业主对信息与获客的需求。', 'Data platforms charge subscriptions and rely on brokers’ and owners’ need for data and leads.'),
      tx('开发商的利润取决于土地成本、建造成本和销售价格之差，周期最长。', 'Developers earn the gap between land and building costs and sale prices, with the longest cycle.'),
    ],
    chain: {
      upstream: [
        { id: 'land', label: tx('土地与建设', 'Land & construction'), role: tx('开发项目的原料和施工', 'Inputs and building for development'), gics: '201030' },
        { id: 'finance', label: tx('银行与私募地产基金', 'Banks & private real estate funds'), role: tx('交易和开发的资金来源', 'Fund deals and development'), stocks: ['106.BX', '106.WFC'], gics: '402030' },
      ],
      core: [
        { id: 'services', label: tx('房地产服务商', 'Real estate services'), role: tx('经纪、租赁代理与物业管理', 'Brokerage, leasing and property management'), stocks: ['106.CBRE', '106.JLL', '106.CWK', '106.MMI'] },
        { id: 'platforms', label: tx('地产数据与线上平台', 'Real estate data & online platforms'), role: tx('信息订阅与获客广告', 'Data subscriptions and lead generation'), stocks: ['105.CSGP', '105.Z'] },
        { id: 'developers', label: tx('开发与运营公司', 'Developers & operators'), role: tx('规划社区与土地开发', 'Master-planned communities and land'), stocks: ['106.HHH', '106.JOE'] },
      ],
      downstream: [
        { id: 'owners', label: tx('REIT 与机构业主', 'REITs & institutional owners'), role: tx('买卖资产、外包管理', 'Buy and sell assets; outsource management') },
      ],
      demand: [
        { id: 'occupiers', label: tx('企业租户', 'Corporate occupiers'), role: tx('租赁面积、外包设施管理', 'Lease space and outsource facilities') },
        { id: 'homebuyers', label: tx('购房者与租房者', 'Homebuyers & renters'), role: tx('住宅交易与线上找房', 'Home transactions and online search') },
      ],
      edges: [
        { from: 'finance', to: 'services', label: tx('交易资金', 'Deal capital') },
        { from: 'land', to: 'developers', label: tx('土地与施工', 'Land and building') },
        { from: 'services', to: 'owners', label: tx('经纪与物业管理', 'Brokerage and management') },
        { from: 'platforms', to: 'owners', label: tx('数据订阅', 'Data subscriptions') },
        { from: 'services', to: 'occupiers', label: tx('租赁代理与设施管理', 'Leasing and facilities management') },
        { from: 'developers', to: 'homebuyers', label: tx('地块与住房', 'Lots and homes') },
        { from: 'platforms', to: 'homebuyers', label: tx('房源与找房', 'Listings and search') },
      ],
    },
    drivers: [
      tx('利率回落、资产价格企稳后，积压的商业地产交易重新释放。', 'Lower rates and stabilizing prices release pent-up commercial deals.'),
      tx('数据中心等新资产类别带来项目管理和交易需求。', 'New asset classes such as data centers add project management and deal work.'),
      tx('企业降本推动设施管理外包，稳定业务占比上升。', 'Cost-cutting drives outsourcing, raising the share of steady revenue.'),
    ],
    risks: [
      tx('利率居高不下，交易量长期低迷。', 'Rates stay high and deal volume stays depressed.'),
      tx('经济衰退减少企业租赁和扩张。', 'A recession cuts corporate leasing and expansion.'),
      tx('住宅佣金规则改变压低经纪费率。', 'Changes to residential commission rules lower brokerage fees.'),
      tx('开发项目受成本上涨和销售放缓影响，利润波动大。', 'Development profits swing with rising costs and slower sales.'),
    ],
    watch: [
      tx('MSCI Real Capital 商业地产交易额', 'MSCI Real Capital commercial transaction volume'),
      tx('服务商季度交易与租赁收入增速', 'Services firms’ quarterly capital-markets and leasing revenue growth'),
      tx('成屋销售与按揭申请', 'Existing home sales and mortgage applications'),
      tx('商业地产价格指数', 'Commercial property price index'),
    ],
  },
}
