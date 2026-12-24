import { type Text } from '../stocks'
import type { IndustryAnalysis } from '../gicsAnalysis'

/** 商业与专业服务（2020）、运输（2030）两个行业组下 7 个行业的分析（写法见 ../gicsAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

export const SERVICES_TRANSPORT_ANALYSIS: Record<string, IndustryAnalysis> = {
  // ───────────── 商业与专业服务 ─────────────
  '202010': {
    updated: '2026-12-24',
    style: 'defensive',
    driver: tx(
      '长期合同和高客户留存带来的稳定提价能力，加上路线密度和设施网络带来的规模成本优势。',
      'Steady pricing power from long contracts and sticky customers, plus scale cost advantages from route density and facility networks.',
    ),
    summary: tx(
      '这个行业给企业、政府和家庭提供“离不开但不起眼”的服务：垃圾收运与填埋、制服与设施用品、病虫害防治、二手车与设备拍卖、现金押运、政府技术支持等。收入大多来自长期合同或按次收费，客户换供应商的麻烦大，所以龙头能每年稳定提价。垃圾处理和制服租赁靠路线密度、填埋场和洗涤厂这些难以复制的资产赚钱，利润率随规模提高。争论在于估值：市场把这些公司当“类公用事业”给高估值，增长一旦放慢或提价受阻，股价回调空间不小。',
      'This industry provides services that businesses, governments and households need but rarely notice: waste collection and landfills, uniforms and facility supplies, pest control, used-vehicle and equipment auctions, cash logistics and government technical support. Revenue mostly comes from long contracts or per-job fees, and switching providers is a hassle, so leaders can raise prices every year. Waste and uniform rental earn money from route density, landfills and laundry plants that are hard to replicate, and margins rise with scale. The debate is valuation: the market treats these firms almost like utilities and pays high multiples, so slower growth or pushback on pricing can mean meaningful pullbacks.',
    ),
    logic: [
      tx('服务是刚需且频次高，客户更在意稳定和省事，对价格不敏感。', 'The services are essential and recurring; customers care more about reliability and convenience than price.'),
      tx('填埋场许可、路线网络和洗涤厂难以新建，地方市场往往只有少数几家。', 'Landfill permits, route networks and laundry plants are hard to build, so local markets usually have only a few players.'),
      tx('高留存加上稀缺资产，龙头每年提价幅度能高于成本上涨。', 'High retention plus scarce assets let leaders raise prices faster than costs each year.'),
      tx('同一条路线上客户越多，单位成本越低，并购小同行能进一步提高密度和利润率。', 'More customers on the same route lower unit costs, and buying small rivals raises density and margins further.'),
      tx('稳定的现金流用于分红、回购和持续并购，形成复利。', 'Steady cash flow funds dividends, buybacks and ongoing acquisitions, compounding over time.'),
    ],
    chain: {
      upstream: [
        { id: 'trucks', label: tx('车辆与设备', 'Trucks & equipment'), role: tx('垃圾车、路线车辆和处理设备', 'Collection trucks, route vehicles and processing gear'), stocks: ['105.PCAR'], gics: '201060' },
        { id: 'fuel', label: tx('燃油与人工', 'Fuel & labor'), role: tx('两大可变成本，常通过附加费转嫁', 'Two main variable costs, often passed on via surcharges'), gics: '101020' },
      ],
      core: [
        { id: 'waste', label: tx('环境与设施服务', 'Environmental & facilities'), role: tx('垃圾收运、填埋、危废处理、虫害防治', 'Waste collection, landfills, hazardous waste, pest control'), stocks: ['106.WM', '106.RSG', '106.CLH', '106.ROL', '106.VLTO'] },
        { id: 'support', label: tx('综合支持服务', 'Diversified support'), role: tx('制服租赁、车辆与设备拍卖、政府技术支持', 'Uniform rental, vehicle and equipment auctions, government support'), stocks: ['105.CTAS', '105.CPRT', '106.RBA', '106.LDOS', '106.CACI'] },
        { id: 'office', label: tx('办公、安保与印刷', 'Office, security & printing'), role: tx('安全装备、办公家具、模块化房屋、现金押运', 'Safety gear, office furniture, modular space, cash logistics'), stocks: ['106.MSA', '106.HNI', '105.WSC', '106.BCO', '106.BRC'] },
      ],
      downstream: [
        { id: 'contracts', label: tx('长期合同与市政特许', 'Long contracts & municipal franchises'), role: tx('多年期合约锁定客户和路线', 'Multi-year contracts lock in customers and routes') },
      ],
      demand: [
        { id: 'business', label: tx('各行业企业', 'Businesses of all kinds'), role: tx('工厂、门店、写字楼、医院', 'Factories, stores, offices, hospitals') },
        { id: 'insurers', label: tx('保险公司', 'Insurers'), role: tx('事故车经拍卖平台处置', 'Sell total-loss vehicles through auction platforms'), stocks: ['106.ALL', '106.PGR'], gics: '403010' },
        { id: 'gov', label: tx('政府与家庭', 'Governments & households'), role: tx('市政垃圾、国防与政府外包', 'Municipal waste, defense and government outsourcing'), theme: 'defense-tech' },
      ],
      edges: [
        { from: 'trucks', to: 'waste', label: tx('车队', 'Fleet') },
        { from: 'fuel', to: 'waste', label: tx('运营成本', 'Operating cost') },
        { from: 'waste', to: 'contracts', label: tx('路线与填埋', 'Routes & landfills') },
        { from: 'support', to: 'contracts', label: tx('按周服务', 'Weekly service') },
        { from: 'contracts', to: 'business', label: tx('持续服务', 'Recurring service') },
        { from: 'contracts', to: 'gov', label: tx('市政与政府合同', 'Municipal & government contracts') },
        { from: 'support', to: 'insurers', label: tx('事故车拍卖', 'Salvage auctions') },
      ],
    },
    drivers: [
      tx('龙头每年的提价幅度和客户留存率。', 'Annual price increases and customer retention at the leaders.'),
      tx('小同行持续被并购，路线密度和利润率上升。', 'Ongoing roll-up of small competitors, lifting route density and margins.'),
      tx('垃圾填埋气、回收材料等副产品带来额外收入。', 'Extra revenue from by-products such as landfill gas and recycled materials.'),
      tx('事故车增加和车辆维修成本上升，带动拍卖平台交易量。', 'More total-loss vehicles and higher repair costs drive auction volumes.'),
    ],
    risks: [
      tx('估值偏高，增长略有放慢就可能明显回调。', 'High valuations mean even a slight slowdown can bring sizable pullbacks.'),
      tx('人工和燃油成本上涨若无法及时转嫁，会压缩利润率。', 'Labor and fuel inflation compresses margins if it cannot be passed on quickly.'),
      tx('回收材料价格波动，影响回收业务利润。', 'Swings in recycled-commodity prices hit recycling profits.'),
      tx('政府外包类公司受联邦预算和合同审查影响。', 'Government-services names depend on federal budgets and contract reviews.'),
    ],
    watch: [
      tx('WM、RSG 财报中的收运价格涨幅和业务量变化', 'Collection pricing and volume trends in WM and RSG results'),
      tx('Cintas 的有机增长率和新客户数', 'Cintas organic growth and new-customer wins'),
      tx('Copart 拍卖量和平均成交价', 'Copart auction units and average selling prices'),
      tx('回收材料（纸板、塑料）价格指数', 'Recycled commodity (cardboard, plastics) price indices'),
      tx('联邦政府服务合同的预算和授标情况', 'Federal services budgets and contract awards'),
    ],
  },

  '202020': {
    updated: '2026-12-24',
    style: 'defensive',
    driver: tx(
      '订阅式和按量收费的经常性收入，跟着就业人数、信贷与保险业务量增长。',
      'Recurring subscription and per-transaction revenue that grows with employment, credit activity and insurance volumes.',
    ),
    summary: tx(
      '专业服务包括三类：薪酬与人力资源（ADP、Paychex 等，按员工人数收费）、数据与研究（征信机构 Equifax、TransUnion，保险数据 Verisk，测试认证 UL Solutions，咨询 Booz Allen）、以及数据处理与业务外包（Broadridge、Genpact、EXL）。共同点是收入多为多年合同或按量计费，客户嵌入很深，现金流稳定。薪酬公司还能用客户沉淀的资金赚利息，所以对利率也敏感。核心争论是 AI：它既可能让数据和流程外包公司更有效率，也可能替代一部分人工外包和咨询工作。',
      'Professional services cover three groups: payroll and HR (ADP, Paychex and others, paid per employee), data and research (credit bureaus Equifax and TransUnion, insurance data provider Verisk, testing firm UL Solutions, consultant Booz Allen), and data processing and outsourcing (Broadridge, Genpact, EXL). Most revenue comes from multi-year contracts or volume-based fees, customers are deeply embedded and cash flow is steady. Payroll firms also earn interest on client funds they hold, so they are rate-sensitive too. The key debate is AI: it can make data and process outsourcers more efficient, but it can also replace some labor-based outsourcing and consulting.',
    ),
    logic: [
      tx('企业把薪酬、合规、征信、保险数据等繁琐但必须的工作交给专业公司。', 'Companies hand off tedious but required work such as payroll, compliance, credit and insurance data to specialists.'),
      tx('系统一旦接入就很难更换，客户留存高，收入按员工数或交易量自动增长。', 'Once integrated, systems are hard to replace; retention is high and revenue grows automatically with headcount or volume.'),
      tx('征信和保险数据有独家数据库，边际成本低，提价和新产品带来高利润率。', 'Credit and insurance data rest on proprietary databases with low marginal cost, so pricing and new products earn high margins.'),
      tx('薪酬公司持有的客户资金带来利息收入，利率高时利润更厚。', 'Client funds held by payroll firms earn interest, fattening profits when rates are high.'),
      tx('AI 决定下一阶段：能否用 AI 降本增效、守住人工型外包和咨询的定价。', 'AI shapes the next phase: whether firms use it to cut costs while defending pricing in labor-based outsourcing and consulting.'),
    ],
    chain: {
      upstream: [
        { id: 'cloud', label: tx('云与软件', 'Cloud & software'), role: tx('平台运行和数据处理的底座', 'The base for running platforms and processing data'), theme: 'cloud-computing', gics: '451030' },
        { id: 'datasrc', label: tx('数据来源', 'Data sources'), role: tx('银行、雇主、保险公司上报的原始数据', 'Raw data reported by lenders, employers and insurers') },
      ],
      core: [
        { id: 'payroll', label: tx('薪酬与人力资源', 'Payroll & HR'), role: tx('按员工数收费，另赚客户资金利息', 'Paid per employee, plus interest on client funds'), stocks: ['105.ADP', '105.PAYX', '106.PAYC', '105.PCTY', '106.KFY'] },
        { id: 'data', label: tx('数据、研究与认证', 'Data, research & testing'), role: tx('征信、保险数据、测试认证与咨询', 'Credit bureaus, insurance data, testing and consulting'), stocks: ['105.VRSK', '106.EFX', '106.TRU', '106.ULS', '106.BAH'] },
        { id: 'bpo', label: tx('数据处理与外包', 'Data processing & outsourcing'), role: tx('投资者通讯、财务和运营流程外包', 'Investor communications, finance and operations outsourcing'), stocks: ['106.BR', '106.G', '105.EXLS', '106.MMS'] },
      ],
      downstream: [
        { id: 'partners', label: tx('会计师与软件伙伴', 'Accountant & software partners'), role: tx('中小企业薪酬业务的重要获客渠道', 'Key channel for winning small-business payroll clients') },
        { id: 'ai', label: tx('AI 工具', 'AI tools'), role: tx('既是效率工具，也是潜在替代者', 'Both an efficiency tool and a potential substitute'), theme: 'ai-applications' },
      ],
      demand: [
        { id: 'smb', label: tx('中小企业与大公司', 'Small & large employers'), role: tx('薪酬、福利、合规外包', 'Outsource payroll, benefits and compliance') },
        { id: 'lenders', label: tx('银行与贷款机构', 'Banks & lenders'), role: tx('信贷审批依赖征信数据', 'Rely on credit data for lending decisions'), stocks: ['106.JPM', '106.COF'], gics: '401010' },
        { id: 'insurers', label: tx('保险公司', 'Insurers'), role: tx('定价和理赔依赖行业数据', 'Rely on industry data for pricing and claims'), gics: '403010' },
      ],
      edges: [
        { from: 'cloud', to: 'payroll', label: tx('平台底座', 'Platform base') },
        { from: 'datasrc', to: 'data', label: tx('原始数据', 'Raw data') },
        { from: 'payroll', to: 'partners', label: tx('转介绍', 'Referrals') },
        { from: 'partners', to: 'smb', label: tx('获客', 'Client acquisition') },
        { from: 'data', to: 'lenders', label: tx('信用报告与评分', 'Credit reports & scores') },
        { from: 'data', to: 'insurers', label: tx('风险数据', 'Risk data') },
        { from: 'bpo', to: 'ai', label: tx('用 AI 重做流程', 'Rebuilding processes with AI') },
      ],
    },
    drivers: [
      tx('就业人数和小企业新设数量，决定薪酬公司的客户和员工规模。', 'Employment and new small-business formation, which set payroll firms’ client and headcount base.'),
      tx('房贷和消费信贷申请量，直接影响征信机构收入。', 'Mortgage and consumer-credit applications, which drive credit bureau revenue.'),
      tx('利率水平决定客户资金利息收入。', 'Interest rates, which determine float income on client funds.'),
      tx('AI 带来的自动化，可以降低运营成本或催生新数据产品。', 'AI automation that can cut operating costs or create new data products.'),
    ],
    risks: [
      tx('AI 压低人工型外包和咨询服务的价格，甚至替代部分需求。', 'AI pushes down prices for labor-based outsourcing and consulting, or replaces some demand outright.'),
      tx('经济衰退导致裁员和小企业倒闭，客户员工数减少。', 'A recession brings layoffs and small-business failures, shrinking billed headcount.'),
      tx('降息直接减少客户资金利息收入。', 'Rate cuts directly reduce float income.'),
      tx('数据泄露和监管（如征信规则）带来罚款和声誉损失。', 'Data breaches and regulation such as credit-reporting rules bring fines and reputational damage.'),
    ],
    watch: [
      tx('美国非农就业和 ADP 小企业就业报告', 'US nonfarm payrolls and the ADP small-business employment report'),
      tx('房贷申请指数（MBA）与征信查询量', 'MBA mortgage applications and credit inquiry volumes'),
      tx('ADP、Paychex 的客户留存率和每客户员工数', 'Client retention and pays per control at ADP and Paychex'),
      tx('外包和咨询公司的订单与 AI 相关收入', 'Bookings and AI-related revenue at outsourcers and consultants'),
      tx('联邦基金利率走向', 'Federal funds rate path'),
    ],
  },

  // ───────────── 运输 ─────────────
  '203010': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '包裹和货运量、单票定价，以及网络利用率带来的经营杠杆。',
      'Parcel and freight volumes, yield per shipment and the operating leverage from network utilization.',
    ),
    summary: tx(
      '航空货运与物流包括包裹快递一体化网络（UPS、FedEx）、货代与货运经纪（Expeditors、C.H. Robinson）以及合同物流（GXO）。快递网络固定成本高，货量增加时利润放大，货量下滑时利润收缩很快；货代和经纪轻资产，赚的是运价差和服务费，运价剧烈波动时反而赚得多。当前的主题是工业货运需求偏弱、关税改变贸易流向，以及亚马逊自建物流抢走包裹量。争论在于 UPS 和 FedEx 的降本和网络重组能否在货量不增长时提升利润。',
      'Air freight and logistics covers integrated parcel networks (UPS, FedEx), freight forwarders and brokers (Expeditors, C.H. Robinson) and contract logistics (GXO). Parcel networks carry high fixed costs, so profits swing sharply with volume; forwarders and brokers are asset-light and earn spreads and fees, often doing best when rates are volatile. Current themes are soft industrial freight, tariffs reshaping trade flows and Amazon taking parcel volume in-house. The debate is whether cost cuts and network restructuring at UPS and FedEx can lift profits without volume growth.',
    ),
    logic: [
      tx('电商、工业品和跨境贸易产生运输需求，货量跟着消费和制造业周期走。', 'E-commerce, industrial goods and cross-border trade create shipping demand; volumes follow consumer and manufacturing cycles.'),
      tx('快递网络（飞机、分拣中心、车队）成本大多是固定的，货量就是利润杠杆。', 'Parcel networks (aircraft, hubs, fleets) are largely fixed cost, so volume is the profit lever.'),
      tx('定价能力取决于运力松紧：旺季和供应链紊乱时能提价，淡季则被压价。', 'Pricing depends on capacity: it rises in peaks and disruptions and gets squeezed in slack periods.'),
      tx('货代和经纪不拥有运力，靠信息和客户关系撮合，周期中利润率相对稳定但量会波动。', 'Forwarders and brokers own little capacity and match shippers with carriers; margins are steadier but volumes swing.'),
      tx('自动化分拣和网络合并是降本主线，决定下一轮周期的利润高度。', 'Automated sorting and network consolidation are the main cost levers and set peak profits for the next cycle.'),
    ],
    chain: {
      upstream: [
        { id: 'aircraft', label: tx('货机与发动机', 'Freighters & engines'), role: tx('飞机交付和维修决定运力', 'Aircraft deliveries and maintenance set capacity'), stocks: ['106.BA', '106.GE'], gics: '201010' },
        { id: 'fuel', label: tx('航油与柴油', 'Jet fuel & diesel'), role: tx('最大的可变成本，靠燃油附加费转嫁', 'Largest variable cost, passed on via fuel surcharges'), gics: '101020' },
        { id: 'auto', label: tx('分拣自动化', 'Sortation automation'), role: tx('机器人和自动分拣降低单件成本', 'Robots and automated sorting cut cost per package'), stocks: ['105.SYM'], theme: 'robotics' },
      ],
      core: [
        { id: 'parcel', label: tx('快递一体化网络', 'Integrated parcel networks'), role: tx('自有飞机、枢纽和车队，重资产', 'Own aircraft, hubs and fleets; asset-heavy'), stocks: ['106.UPS', '106.FDX'] },
        { id: 'forward', label: tx('货代与货运经纪', 'Forwarders & brokers'), role: tx('轻资产，赚运价差和报关服务费', 'Asset-light; earn spreads and customs fees'), stocks: ['106.EXPD', '105.CHRW'] },
        { id: 'contract', label: tx('合同物流', 'Contract logistics'), role: tx('代客户运营仓库，多年合约', 'Run warehouses for clients under multi-year contracts'), stocks: ['106.GXO'] },
      ],
      downstream: [
        { id: 'ecom', label: tx('电商平台', 'E-commerce platforms'), role: tx('最大客户之一，也在自建物流', 'A top customer that is also building its own network'), stocks: ['105.AMZN'], gics: '255030' },
      ],
      demand: [
        { id: 'retail', label: tx('零售与消费者', 'Retailers & consumers'), role: tx('线上订单和门店补货', 'Online orders and store replenishment'), stocks: ['105.WMT', '106.TGT'] },
        { id: 'industrial', label: tx('制造业与医疗', 'Manufacturers & health care'), role: tx('高价值、时效强的 B2B 货物', 'High-value, time-sensitive B2B freight') },
      ],
      edges: [
        { from: 'aircraft', to: 'parcel', label: tx('运力', 'Capacity') },
        { from: 'fuel', to: 'parcel', label: tx('燃油成本', 'Fuel cost') },
        { from: 'auto', to: 'parcel', label: tx('自动化分拣', 'Automated sorting') },
        { from: 'parcel', to: 'ecom', label: tx('末端配送', 'Last-mile delivery') },
        { from: 'ecom', to: 'retail', label: tx('线上订单', 'Online orders') },
        { from: 'forward', to: 'industrial', label: tx('国际货运与报关', 'International freight & customs') },
        { from: 'contract', to: 'retail', label: tx('仓储外包', 'Warehouse outsourcing') },
      ],
    },
    drivers: [
      tx('制造业景气（ISM）和工业品 B2B 货量。', 'Manufacturing activity (ISM) and B2B industrial volumes.'),
      tx('关税和贸易政策带来的提前备货、转运和航线变化。', 'Pre-tariff stockpiling, rerouting and lane shifts driven by trade policy.'),
      tx('UPS、FedEx 的网络整合、裁员和自动化降本进展。', 'Network consolidation, job cuts and automation savings at UPS and FedEx.'),
      tx('旺季运价和燃油附加费。', 'Peak-season surcharges and fuel surcharges.'),
    ],
    risks: [
      tx('亚马逊、沃尔玛等大客户自建物流，长期分流包裹量。', 'Amazon, Walmart and other big shippers building their own networks, draining parcel volume over time.'),
      tx('关税和贸易摩擦压低跨境货量。', 'Tariffs and trade friction reducing cross-border volume.'),
      tx('工会合同推高人工成本。', 'Union contracts raising labor costs.'),
      tx('经济放缓时高固定成本放大利润下滑。', 'High fixed costs amplify profit declines in a slowdown.'),
    ],
    watch: [
      tx('UPS、FedEx 每日平均包裹量和单件收入', 'Average daily packages and revenue per piece at UPS and FedEx'),
      tx('ISM 制造业指数', 'ISM manufacturing index'),
      tx('Cass 货运指数', 'Cass Freight Index'),
      tx('跨太平洋空运和海运即期运价', 'Trans-Pacific air and ocean spot rates'),
      tx('美国关税政策和进口量变化', 'US tariff actions and import volumes'),
    ],
  },

  '203020': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '运力供需决定的票价（单位座公里收入），减去燃油和人工成本。',
      'Fares (unit revenue) set by capacity versus demand, minus fuel and labor costs.',
    ),
    summary: tx(
      '航空公司卖的是座位，成本里燃油、人工和飞机占大头，大多是固定的，所以上座率和票价的小变化会放大成利润的大波动。美国行业已经分化：达美、美联航靠高端舱位、国际航线和与信用卡合作的常旅客计划赚稳定的钱；低成本和中小航司在国内经济舱价格战中承压。眼下有利因素是波音、空客交付慢和发动机问题限制了全行业运力增长；不利的是人工成本上升和经济放缓时的休闲需求。争论在于这种“高端化 + 信用卡收入”的模式能否让大航司摆脱强周期属性。',
      'Airlines sell seats, and their main costs — fuel, labor and aircraft — are largely fixed, so small changes in load factor and fares become large profit swings. The US industry has split: Delta and United earn steadier money from premium cabins, international routes and loyalty programs tied to co-branded credit cards, while low-cost and smaller carriers struggle in domestic economy fare wars. A tailwind is that slow Boeing and Airbus deliveries and engine problems cap capacity growth across the industry; headwinds are rising labor costs and leisure demand in a slowdown. The debate is whether the premium-plus-credit-card model lets the big carriers escape the deep cycle.',
    ),
    logic: [
      tx('出行需求跟着收入和企业活动走，商务和高端需求比经济舱更稳定。', 'Travel demand follows incomes and business activity; business and premium demand is steadier than economy.'),
      tx('飞机交付受限，行业运力增长慢于需求时，票价上涨。', 'When constrained aircraft deliveries keep capacity growth below demand, fares rise.'),
      tx('高固定成本让票价和上座率的变化直接放大到利润。', 'High fixed costs pass fare and load-factor changes straight into profits.'),
      tx('常旅客计划把里程卖给信用卡银行，带来与机票周期关系较小的高利润收入。', 'Loyalty programs sell miles to card-issuing banks, a high-margin stream less tied to the fare cycle.'),
      tx('燃油和工会合同是成本端两大变量，决定周期顶部的利润高度。', 'Fuel and union contracts are the two big cost swings and set peak-cycle profits.'),
    ],
    chain: {
      upstream: [
        { id: 'oem', label: tx('飞机与发动机', 'Aircraft & engines'), role: tx('交付延误和发动机检修限制运力', 'Delivery delays and engine inspections limit capacity'), stocks: ['106.BA', '106.GE', '106.RTX'], gics: '201010' },
        { id: 'jetfuel', label: tx('航油', 'Jet fuel'), role: tx('成本占比大，美国航司多数不做套保', 'A big cost; most US carriers do not hedge'), gics: '101020' },
        { id: 'airports', label: tx('机场与空管', 'Airports & air traffic control'), role: tx('起降时刻和空管能力是隐性瓶颈', 'Slots and ATC capacity are hidden bottlenecks'), gics: '203050' },
      ],
      core: [
        { id: 'network', label: tx('全服务网络航司', 'Network carriers'), role: tx('枢纽、国际航线、高端舱位和常旅客', 'Hubs, international routes, premium cabins and loyalty'), stocks: ['106.DAL', '105.UAL', '105.AAL'] },
        { id: 'lcc', label: tx('低成本与区域航司', 'Low-cost & regional carriers'), role: tx('国内点对点经济舱，价格竞争激烈', 'Domestic point-to-point economy, intense price competition'), stocks: ['106.LUV', '106.ALK'] },
      ],
      downstream: [
        { id: 'ota', label: tx('在线旅行平台', 'Online travel agencies'), role: tx('分销机票和打包旅游产品', 'Distribute tickets and package trips'), stocks: ['105.BKNG', '105.EXPE'], gics: '253010' },
        { id: 'cards', label: tx('联名信用卡银行', 'Co-brand card banks'), role: tx('大量购买里程，是稳定收入来源', 'Buy miles in bulk, a steady revenue source'), stocks: ['106.AXP', '106.JPM'], gics: '402020' },
      ],
      demand: [
        { id: 'leisure', label: tx('休闲旅客', 'Leisure travelers'), role: tx('对价格敏感，随消费周期波动', 'Price-sensitive and tied to consumer spending'), theme: 'travel' },
        { id: 'corp', label: tx('商务与高端旅客', 'Business & premium travelers'), role: tx('支付高票价，需求较稳定', 'Pay high fares with steadier demand') },
      ],
      edges: [
        { from: 'oem', to: 'network', label: tx('飞机交付', 'Aircraft deliveries') },
        { from: 'jetfuel', to: 'lcc', label: tx('燃油成本', 'Fuel cost') },
        { from: 'airports', to: 'network', label: tx('起降时刻', 'Slots') },
        { from: 'network', to: 'cards', label: tx('出售里程', 'Selling miles') },
        { from: 'network', to: 'corp', label: tx('高端舱位', 'Premium cabins') },
        { from: 'lcc', to: 'ota', label: tx('机票分销', 'Ticket distribution') },
        { from: 'ota', to: 'leisure', label: tx('预订', 'Bookings') },
      ],
    },
    drivers: [
      tx('飞机交付和发动机检修持续限制行业运力增长。', 'Aircraft delivery delays and engine inspections keep industry capacity growth in check.'),
      tx('高端舱位和国际长航线需求旺盛。', 'Strong demand for premium cabins and long-haul international routes.'),
      tx('联名信用卡合作带来的里程销售收入持续增长。', 'Growing mileage sales from co-branded credit card partnerships.'),
      tx('油价回落直接降低成本。', 'Lower oil prices directly cut costs.'),
    ],
    risks: [
      tx('经济放缓时休闲和企业差旅需求同时下滑。', 'A slowdown hits leisure and corporate travel at once.'),
      tx('油价上涨或地缘冲突推高燃油成本。', 'Higher oil or geopolitical shocks raise fuel costs.'),
      tx('工会合同大幅加薪，成本长期上移。', 'Large union pay raises lift costs for years.'),
      tx('空管系统老化、安全事故或停飞事件扰乱运营。', 'Aging air traffic control, safety incidents or groundings disrupt operations.'),
    ],
    watch: [
      tx('TSA 每日安检人数', 'TSA daily checkpoint throughput'),
      tx('航司单位座公里收入（PRASM/TRASM）和单位成本（CASM-ex）', 'Unit revenue (PRASM/TRASM) and unit cost ex-fuel (CASM-ex)'),
      tx('航油价格', 'Jet fuel prices'),
      tx('波音、空客月度交付量', 'Monthly Boeing and Airbus deliveries'),
      tx('航司财报中的忠诚度计划收入和高端舱位收入', 'Loyalty and premium revenue disclosed by carriers'),
    ],
  },

  '203030': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '船舶运力供需决定的运价，以及受保护的国内航线上的合同定价。',
      'Freight rates set by vessel supply versus demand, plus contract pricing on protected domestic routes.',
    ),
    summary: tx(
      '全球海运（集装箱、干散货、油轮）的主要公司大多在美国以外注册，美国本土上市公司以受《琼斯法案》保护的国内航线为主：Kirby 经营内河驳船运输石化品，Matson 经营夏威夷、阿拉斯加和关岛航线以及中国到美国的快船。国际海运运价由船队规模与贸易量决定，新船订单一多、几年后运价就会被压下去；红海绕行、制裁和关税会突然收紧有效运力。美国国内航线因只允许美国造、美国籍船舶经营，竞争有限，收入更稳定。争论在于全球新船交付高峰与贸易摩擦下，运价还能撑多久。',
      'The main global shipping companies (containers, dry bulk, tankers) are mostly domiciled outside the US. US-based listed names focus on routes protected by the Jones Act: Kirby runs inland barges carrying petrochemicals, and Matson serves Hawaii, Alaska and Guam plus an expedited China–US service. International rates depend on fleet size versus trade volume; a wave of newbuild orders tends to push rates down a few years later, while Red Sea detours, sanctions and tariffs can suddenly tighten effective capacity. Domestic routes face limited competition because only US-built, US-flagged vessels may operate them, so revenue is steadier. The debate is how long rates can hold as newbuild deliveries peak amid trade friction.',
    ),
    logic: [
      tx('海运需求来自贸易量和运输距离，绕行和航线变化会拉长距离、消耗运力。', 'Demand comes from trade volume times distance; detours and lane changes lengthen voyages and absorb capacity.'),
      tx('新船从下单到交付要几年，运力短期几乎不变，运价因此暴涨暴跌。', 'Ships take years from order to delivery, so short-term capacity is fixed and rates swing wildly.'),
      tx('高运价刺激下单，几年后新船集中交付，运价回落，形成周期。', 'High rates spur orders, and later a wave of deliveries pushes rates down, creating the cycle.'),
      tx('《琼斯法案》航线只允许美国船经营，供给受限，合同价格稳定。', 'Jones Act lanes allow only US vessels, limiting supply and keeping contract pricing stable.'),
      tx('周期高点赚到的现金用于还债、分红和更新船队。', 'Cash earned at the peak pays down debt, funds dividends and renews the fleet.'),
    ],
    chain: {
      upstream: [
        { id: 'yards', label: tx('造船厂', 'Shipyards'), role: tx('全球主要在中日韩，美国船厂产能小、造价高', 'Mainly in China, Korea and Japan; US yards are small and costly') },
        { id: 'bunker', label: tx('船用燃料', 'Bunker fuel'), role: tx('主要航运成本，环保规定推动换用新燃料', 'A main operating cost; emissions rules push new fuels'), gics: '101020' },
      ],
      core: [
        { id: 'jones', label: tx('美国国内航运（琼斯法案）', 'US domestic shipping (Jones Act)'), role: tx('内河驳船、夏威夷与阿拉斯加航线', 'Inland barges, Hawaii and Alaska lanes'), stocks: ['106.KEX', '106.MATX'] },
        { id: 'global', label: tx('国际集装箱、干散货与油轮', 'Global containers, dry bulk & tankers'), role: tx('多为境外注册公司，运价波动大', 'Mostly foreign-domiciled; highly volatile rates') },
      ],
      downstream: [
        { id: 'ports', label: tx('港口与码头', 'Ports & terminals'), role: tx('装卸和堆存，拥堵会收紧有效运力', 'Handling and storage; congestion tightens effective capacity'), gics: '203050' },
        { id: 'forwarders', label: tx('货代与物流公司', 'Forwarders & logistics'), role: tx('为货主订舱、安排多式联运', 'Book space and arrange multimodal moves for shippers'), stocks: ['106.EXPD', '105.CHRW'], gics: '203010' },
      ],
      demand: [
        { id: 'chem', label: tx('石化与能源企业', 'Petrochemical & energy firms'), role: tx('内河驳船的主要货主', 'Main customers for inland barges'), stocks: ['106.DOW', '106.LYB'], gics: '151010' },
        { id: 'importers', label: tx('进口商与零售商', 'Importers & retailers'), role: tx('集装箱货物的最终货主', 'Ultimate owners of container cargo'), stocks: ['105.WMT', '105.AMZN'] },
        { id: 'commodity', label: tx('大宗商品贸易商', 'Commodity traders'), role: tx('铁矿、粮食和原油运输需求', 'Demand for iron ore, grain and crude shipping'), gics: '151040' },
      ],
      edges: [
        { from: 'yards', to: 'global', label: tx('新船交付', 'Newbuild deliveries') },
        { from: 'bunker', to: 'jones', label: tx('燃料成本', 'Fuel cost') },
        { from: 'jones', to: 'chem', label: tx('驳船运输', 'Barge transport') },
        { from: 'jones', to: 'ports', label: tx('离岛航线', 'Island services') },
        { from: 'global', to: 'ports', label: tx('靠港', 'Port calls') },
        { from: 'ports', to: 'forwarders', label: tx('提货与转运', 'Pickup & transfer') },
        { from: 'forwarders', to: 'importers', label: tx('门到门', 'Door to door') },
      ],
    },
    drivers: [
      tx('红海绕行、制裁和港口拥堵拉长航程，吸收运力。', 'Red Sea detours, sanctions and port congestion lengthen voyages and absorb capacity.'),
      tx('墨西哥湾沿岸石化产量和内河货量。', 'Gulf Coast petrochemical output and inland waterway volumes.'),
      tx('关税前的提前进口和供应链调整。', 'Front-loaded imports and supply-chain shifts ahead of tariffs.'),
      tx('美国扶持本土造船和航运的政策。', 'US policies supporting domestic shipbuilding and shipping.'),
    ],
    risks: [
      tx('全球集装箱船新船集中交付，运力过剩压低运价。', 'A wave of new container ships creates overcapacity and depresses rates.'),
      tx('红海航线恢复通行会一下释放大量运力。', 'Reopening the Red Sea route would release a lot of capacity at once.'),
      tx('关税和贸易摩擦减少跨太平洋货量。', 'Tariffs and trade friction reduce trans-Pacific volumes.'),
      tx('琼斯法案若被放宽，国内航线的保护会削弱。', 'Any loosening of the Jones Act would weaken domestic-route protection.'),
    ],
    watch: [
      tx('上海出口集装箱运价指数（SCFI）和 Drewry 世界集装箱指数', 'Shanghai Containerized Freight Index (SCFI) and Drewry World Container Index'),
      tx('波罗的海干散货指数（BDI）', 'Baltic Dry Index (BDI)'),
      tx('全球集装箱船订单与交付量', 'Global container ship orderbook and deliveries'),
      tx('Kirby 内河驳船利用率和合同续签价格', 'Kirby barge utilization and contract renewal pricing'),
      tx('苏伊士运河通行船舶数量', 'Suez Canal transit counts'),
    ],
  },

  '203040': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '工业与消费货量，以及卡车运力松紧决定的运价；铁路还取决于运营效率（运营比率）。',
      'Industrial and consumer freight volumes and pricing set by truck capacity; for railroads, operating efficiency (operating ratio) too.',
    ),
    summary: tx(
      '地面运输分三块：一级铁路（联合太平洋、CSX、诺福克南方）、公路货运（零担 ODFL、XPO，整车与多式联运 J.B. Hunt，租赁 Ryder）和地面客运（Uber、Lyft、租车 Avis）。铁路是寡头，路网无法复制，定价能力强，利润看运营效率和货量；零担网络也有较高壁垒，龙头长期赚取溢价。卡车货运已经历了较长的低迷期，运力退出慢，复苏取决于工业需求回暖。当前的大事是联合太平洋与诺福克南方的合并审批，以及自动驾驶出租车对网约车的长期冲击。',
      'Ground transportation has three parts: Class I railroads (Union Pacific, CSX, Norfolk Southern), trucking (less-than-truckload carriers ODFL and XPO, truckload and intermodal J.B. Hunt, leasing firm Ryder) and passenger ground (Uber, Lyft, rental company Avis). Railroads are an oligopoly with irreplaceable networks and strong pricing, so profits hinge on efficiency and volume; LTL networks also have high barriers and the leaders earn a lasting premium. Truckload freight has been through a long downturn, capacity exits slowly and recovery depends on industrial demand. Big current issues are the regulatory review of the proposed Union Pacific–Norfolk Southern merger and the long-term threat robotaxis pose to ride-hailing.',
    ),
    logic: [
      tx('货运需求来自工业生产、零售补货和进口，随经济周期波动。', 'Freight demand comes from industrial output, retail restocking and imports, and moves with the economy.'),
      tx('整车运力门槛低、供给分散，景气时运力涌入、低迷时缓慢退出，运价反复。', 'Truckload has low entry barriers and fragmented supply; capacity floods in during booms and exits slowly, so rates cycle.'),
      tx('铁路和零担网络难以复制，龙头能在低迷期也坚持提价。', 'Rail and LTL networks are hard to replicate, so leaders can keep raising prices even in downturns.'),
      tx('铁路利润看运营比率：精细化调度压低成本，货量回升时利润弹性大。', 'Rail profits hinge on operating ratio: precision scheduling lowers costs, so volume recovery boosts profits sharply.'),
      tx('客运端是平台生意，规模和网络效应决定利润，自动驾驶可能改写格局。', 'Passenger ground is a platform business where scale and network effects drive profit; autonomy could reshape it.'),
    ],
    chain: {
      upstream: [
        { id: 'equip', label: tx('机车、车厢与卡车', 'Locomotives, railcars & trucks'), role: tx('运输装备和发动机', 'Rolling stock, trucks and engines'), stocks: ['106.WAB', '105.PCAR', '106.CMI'], gics: '201060' },
        { id: 'diesel', label: tx('柴油', 'Diesel'), role: tx('主要变动成本，通过燃油附加费转嫁', 'Main variable cost, recovered via fuel surcharges'), gics: '101020' },
        { id: 'av', label: tx('自动驾驶技术', 'Autonomous driving tech'), role: tx('机器人出租车和无人卡车', 'Robotaxis and driverless trucks'), stocks: ['105.TSLA', '105.GOOGL'], theme: 'autonomous-driving' },
      ],
      core: [
        { id: 'rail', label: tx('一级铁路', 'Class I railroads'), role: tx('寡头路网，大宗与多式联运', 'Oligopoly networks for bulk and intermodal'), stocks: ['106.UNP', '105.CSX', '106.NSC'] },
        { id: 'truck', label: tx('公路货运', 'Trucking'), role: tx('零担、整车、多式联运与车辆租赁', 'LTL, truckload, intermodal and leasing'), stocks: ['105.ODFL', '106.XPO', '105.JBHT', '106.FDXF', '106.R'] },
        { id: 'ride', label: tx('地面客运', 'Passenger ground'), role: tx('网约车、外卖配送与租车', 'Ride-hailing, delivery and car rental'), stocks: ['106.UBER', '105.LYFT', '105.CAR'] },
      ],
      downstream: [
        { id: 'brokers', label: tx('货运经纪与第三方物流', 'Freight brokers & 3PLs'), role: tx('为货主匹配卡车运力', 'Match shippers with truck capacity'), stocks: ['105.CHRW'], gics: '203010' },
      ],
      demand: [
        { id: 'industry', label: tx('工业与大宗货主', 'Industrial & bulk shippers'), role: tx('化工、煤炭、粮食、汽车', 'Chemicals, coal, grain, autos'), gics: '151010' },
        { id: 'retail', label: tx('零售与电商', 'Retail & e-commerce'), role: tx('进口集装箱和门店补货', 'Import containers and store restocking'), stocks: ['105.WMT', '106.HD'] },
        { id: 'riders', label: tx('乘客与消费者', 'Riders & consumers'), role: tx('出行、外卖和旅行租车', 'Rides, food delivery and travel rentals'), theme: 'travel' },
      ],
      edges: [
        { from: 'equip', to: 'rail', label: tx('机车车辆', 'Rolling stock') },
        { from: 'diesel', to: 'truck', label: tx('燃油成本', 'Fuel cost') },
        { from: 'av', to: 'ride', label: tx('自动驾驶车队', 'Autonomous fleets') },
        { from: 'rail', to: 'industry', label: tx('大宗运输', 'Bulk transport') },
        { from: 'truck', to: 'brokers', label: tx('运力', 'Capacity') },
        { from: 'brokers', to: 'retail', label: tx('整车与多式联运', 'Truckload & intermodal') },
        { from: 'ride', to: 'riders', label: tx('出行与配送', 'Rides & delivery') },
      ],
    },
    drivers: [
      tx('工业生产和制造业回流带来的货量回升。', 'Volume recovery from industrial production and reshoring.'),
      tx('整车运力持续出清后运价回升。', 'Truckload rates rising after prolonged capacity exits.'),
      tx('铁路运营效率提升和合并带来的协同效应。', 'Rail efficiency gains and merger synergies.'),
      tx('网约车与外卖平台的用户增长和自动驾驶合作。', 'User growth and autonomous partnerships at ride-hailing and delivery platforms.'),
    ],
    risks: [
      tx('工业需求迟迟不回暖，货运低迷延长。', 'Industrial demand fails to recover, extending the freight downturn.'),
      tx('铁路合并审批受阻，或监管要求开放路网接入。', 'Rail merger review stalls, or regulators require open network access.'),
      tx('自动驾驶公司绕过平台自建车队，削弱 Uber、Lyft 的地位。', 'Autonomous-vehicle companies run their own fleets and bypass Uber and Lyft.'),
      tx('脱轨等安全事故带来罚款和更严格的监管。', 'Derailments and other safety incidents bring fines and stricter regulation.'),
    ],
    watch: [
      tx('美国铁路协会（AAR）每周车皮装载量', 'AAR weekly rail carloads and intermodal units'),
      tx('DAT 整车即期运价与合同运价差', 'DAT truckload spot versus contract rates'),
      tx('铁路公司的运营比率', 'Railroad operating ratios'),
      tx('联合太平洋—诺福克南方合并的地面运输委员会（STB）审批进展', 'Surface Transportation Board review of the Union Pacific–Norfolk Southern merger'),
      tx('Uber 总交易额（Gross Bookings）和自动驾驶合作城市数', 'Uber gross bookings and number of autonomous partnership cities'),
    ],
  },

  '203050': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx(
      '客流和车流量乘以受监管或特许协议规定的收费，再由长期利率决定估值。',
      'Passenger and traffic volumes times regulated or concession-set tariffs, with valuations set by long-term interest rates.',
    ),
    summary: tx(
      '交通基础设施指机场、收费公路、铁路设施和港口码头的运营商。美国的机场、港口和大部分公路归政府所有，几乎没有本土上市公司，所以这个行业在美股基本空白；投资者通常通过在美国上市的外国公司接触，例如墨西哥的机场集团（ASR、OMAB、PAC 的美国存托凭证）和西班牙的 Ferrovial，或者海外的 Vinci、Transurban 等。这类资产多是几十年的特许经营，收费随通胀上调，现金流稳定、可预测，估值像长期债券一样对利率敏感。客流和车流量决定增量，争论在于高利率环境下这类长久期资产的估值，以及特许期到期和政府调价时的谈判。',
      'Transportation infrastructure covers operators of airports, toll roads, rail infrastructure and seaports. In the US, airports, ports and most highways are government-owned, so there are almost no US-based listed companies and this industry is essentially empty in US stocks. Investors usually get exposure through foreign companies listed in the US, such as Mexico’s airport groups (ASR, OMAB and PAC ADRs) and Spain’s Ferrovial, or through overseas names like Vinci and Transurban. These assets are mostly decades-long concessions with tariffs that rise with inflation, giving steady, predictable cash flow, so valuations behave like long-dated bonds and are sensitive to interest rates. Traffic growth adds upside; the debate is how these long-duration assets are valued in a higher-rate world and how concession renewals and tariff reviews play out.',
    ),
    logic: [
      tx('机场、公路和港口是天然垄断资产，政府通过长期特许经营交给企业运营。', 'Airports, roads and ports are natural monopolies that governments hand to private operators under long concessions.'),
      tx('收费标准按协议随通胀调整，客流和车流量决定收入增长。', 'Tariffs adjust with inflation by contract, and traffic volumes drive revenue growth.'),
      tx('运营成本低、资本开支有计划，现金流稳定，适合高杠杆和高分红。', 'Low operating costs and planned capex give steady cash flow that supports high leverage and payouts.'),
      tx('现金流长且稳定，估值主要受长期利率影响，利率下降时价值上升。', 'Long, steady cash flows make valuations depend mainly on long-term rates, rising when rates fall.'),
      tx('机场还能靠零售、停车和地产等非航空业务提高单个旅客收入。', 'Airports can lift revenue per passenger through retail, parking and property.'),
    ],
    chain: {
      upstream: [
        { id: 'build', label: tx('工程建设', 'Construction & engineering'), role: tx('新建和扩建航站楼、道路、码头', 'Build and expand terminals, roads and berths'), gics: '201030' },
        { id: 'materials', label: tx('建材', 'Building materials'), role: tx('水泥、骨料和沥青', 'Cement, aggregates and asphalt'), gics: '151020' },
        { id: 'conc', label: tx('政府特许经营', 'Government concessions'), role: tx('决定经营年限和收费规则', 'Set concession terms and tariff rules') },
      ],
      core: [
        { id: 'airport', label: tx('机场服务', 'Airport services'), role: tx('美股无本土公司，墨西哥机场集团以 ADR 上市', 'No US-based names; Mexican airport groups trade as ADRs') },
        { id: 'toll', label: tx('公路与铁路设施', 'Highways & railtracks'), role: tx('收费公路运营商多在欧洲和澳洲', 'Toll-road operators are mostly European and Australian') },
        { id: 'port', label: tx('港口与海运服务', 'Marine ports & services'), role: tx('美国港口多为政府所有', 'US ports are mostly government-owned') },
      ],
      downstream: [
        { id: 'airlines', label: tx('航空公司', 'Airlines'), role: tx('支付起降费和旅客服务费', 'Pay landing and passenger fees'), stocks: ['106.DAL', '105.UAL'], gics: '203020' },
        { id: 'shipping', label: tx('航运公司', 'Shipping lines'), role: tx('支付靠泊和装卸费', 'Pay berthing and handling fees'), gics: '203030' },
        { id: 'freight', label: tx('卡车与铁路货运', 'Truck & rail freight'), role: tx('使用公路和货运线路', 'Use highways and freight lines'), gics: '203040' },
      ],
      demand: [
        { id: 'travelers', label: tx('旅客与驾车人', 'Travelers & drivers'), role: tx('最终付费的人', 'The people who ultimately pay'), theme: 'travel' },
        { id: 'traders', label: tx('进出口贸易', 'Importers & exporters'), role: tx('港口货量的来源', 'Source of port volumes') },
      ],
      edges: [
        { from: 'build', to: 'airport', label: tx('扩建工程', 'Expansion projects') },
        { from: 'materials', to: 'toll', label: tx('筑路材料', 'Road materials') },
        { from: 'conc', to: 'port', label: tx('特许经营权', 'Concession rights') },
        { from: 'airport', to: 'airlines', label: tx('起降与航站楼', 'Runways & terminals') },
        { from: 'port', to: 'shipping', label: tx('码头服务', 'Terminal services') },
        { from: 'airlines', to: 'travelers', label: tx('客票含机场费', 'Fares include airport fees') },
        { from: 'shipping', to: 'traders', label: tx('货物进出', 'Cargo flows') },
      ],
    },
    drivers: [
      tx('客流和车流量增长，尤其是近岸外包带动的墨西哥航空与货运需求。', 'Traffic growth, notably Mexico’s air and freight demand from nearshoring.'),
      tx('收费按通胀调整的特许条款。', 'Concession terms that index tariffs to inflation.'),
      tx('长期利率下行提升资产估值。', 'Falling long-term rates lifting asset values.'),
      tx('机场非航空收入（零售、停车、地产）增长。', 'Growth in airports’ non-aeronautical revenue (retail, parking, property).'),
    ],
    risks: [
      tx('长期利率上升压低估值，并提高再融资成本。', 'Higher long-term rates hurt valuations and raise refinancing costs.'),
      tx('政府在特许期审查或续约时下调收费或增加投资要求。', 'Governments cut tariffs or demand more investment at concession reviews or renewals.'),
      tx('疫情、经济衰退或地缘事件导致客流骤降。', 'Pandemics, recessions or geopolitical events cause sudden traffic drops.'),
      tx('美国投资者主要通过外国公司参与，需承担汇率和所在国政策风险。', 'US investors mostly access the sector through foreign companies, adding currency and country-policy risk.'),
    ],
    watch: [
      tx('墨西哥机场集团月度旅客量', 'Monthly passenger traffic at Mexican airport groups'),
      tx('美国十年期国债收益率', 'US 10-year Treasury yield'),
      tx('主要收费公路运营商的车流量数据', 'Traffic data from major toll-road operators'),
      tx('各国机场和公路特许经营收费审查结果', 'Outcomes of airport and toll-road tariff reviews'),
      tx('美国联邦基础设施拨款与公私合营（PPP）项目', 'US federal infrastructure funding and public-private partnership projects'),
    ],
  },
}
