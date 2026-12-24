import { type Text } from '../stocks'
import type { IndustryAnalysis } from '../gicsAnalysis'

/** 能源（10）、原材料（15）、公用事业（55）三个板块下各行业的分析（写法见 ../gicsAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

const CLOUDS = ['105.MSFT', '105.AMZN', '105.GOOGL', '105.META']

export const RESOURCES_UTILITIES_ANALYSIS: Record<string, IndustryAnalysis> = {
  // ───────────── 能源 ─────────────
  '101010': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('油气公司的上游资本开支，决定钻机、压裂和海上设备的工作量与价格。', 'Upstream capex by oil and gas producers, which sets activity and pricing for rigs, fracking and offshore equipment.'),
    summary: tx(
      '能源设备与服务公司为油气公司打井、完井、提供设备和技术服务，按工作量和日费收钱，本身不拥有油气。它的收入取决于客户的资本开支，而资本开支又跟着油价和天然气价走，所以波动比油价更大。现在美国页岩油客户重视分红、控制增产，陆上工作量偏平；增长更多来自海上深水、中东和国际项目，以及数字化和效率服务。核心争论是：海外和海上周期能否抵消北美陆上的平淡，以及油价走弱时客户会砍多少预算。',
      'Energy equipment and services companies drill and complete wells and supply equipment and technical services to oil and gas producers. They are paid by activity and day rates and do not own the oil and gas. Revenue depends on customer capex, which follows oil and gas prices, so it swings more than oil prices do. US shale producers now favor payouts and restrained growth, keeping onshore activity flat; growth comes more from offshore deepwater, the Middle East and other international work, plus digital and efficiency services. The key debate is whether the international and offshore cycle can offset a flat North American onshore market, and how much customers cut when oil prices weaken.',
    ),
    logic: [
      tx('油价和气价决定油气公司的现金流和投资意愿。', 'Oil and gas prices set producers’ cash flow and willingness to invest.'),
      tx('资本开支转化为钻机、压裂车队和海上平台的工作量。', 'Capex turns into work for rigs, frac fleets and offshore platforms.'),
      tx('设备利用率高时，日费和服务价格上涨，利润弹性很大；利用率低时则相反。', 'High utilization lifts day rates and service prices with large operating leverage; low utilization does the reverse.'),
      tx('海上深水和国际项目周期长、合同久，比北美陆上更稳。', 'Offshore deepwater and international projects run longer on longer contracts, steadier than US onshore.'),
      tx('技术领先和规模大的公司能把效率收益留住一部分，周期中利润更稳。', 'Larger firms with better technology keep part of the efficiency gains and hold margins better through the cycle.'),
    ],
    chain: {
      upstream: [
        { id: 'steel', label: tx('钢材与零部件', 'Steel & components'), role: tx('钻杆、套管、井口设备的原料', 'Feedstock for drill pipe, casing and wellheads'), gics: '151040' },
        { id: 'sand', label: tx('压裂砂与化学品', 'Frac sand & chemicals'), role: tx('完井耗材', 'Completion consumables'), gics: '151010' },
      ],
      core: [
        { id: 'drilling', label: tx('钻井承包商', 'Drilling contractors'), role: tx('陆上和海上钻机，按日费收钱', 'Onshore and offshore rigs paid by day rate'), stocks: ['106.RIG', '106.NE', '105.PTEN', '106.HP'] },
        { id: 'services', label: tx('油服与设备', 'Oilfield services & equipment'), role: tx('完井、压裂、海底设备和技术服务', 'Completion, fracking, subsea gear and technical services'), stocks: ['106.SLB', '105.BKR', '106.HAL', '106.FTI', '106.NOV'] },
      ],
      downstream: [
        { id: 'producers', label: tx('油气生产商', 'Oil & gas producers'), role: tx('付钱打井的直接客户', 'Direct customers who pay to drill'), gics: '101020', stocks: ['106.XOM', '106.CVX', '106.COP', '106.EOG'] },
        { id: 'noc', label: tx('国家石油公司', 'National oil companies'), role: tx('中东、拉美的大型长期项目', 'Large long-cycle projects in the Middle East and Latin America') },
      ],
      demand: [
        { id: 'energy-users', label: tx('油气终端需求', 'Oil & gas end demand'), role: tx('交通、化工、发电用油用气', 'Fuel and feedstock for transport, chemicals and power') },
      ],
      edges: [
        { from: 'steel', to: 'services', label: tx('管材与设备', 'Tubulars and gear') },
        { from: 'sand', to: 'services', label: tx('完井耗材', 'Consumables') },
        { from: 'drilling', to: 'producers', label: tx('钻机日费', 'Rig day rates') },
        { from: 'services', to: 'producers', label: tx('完井与技术服务', 'Completion and tech services') },
        { from: 'services', to: 'noc', label: tx('国际与海上项目', 'International and offshore') },
        { from: 'producers', to: 'energy-users', label: tx('原油与天然气', 'Crude and gas') },
        { from: 'noc', to: 'energy-users', label: tx('原油与天然气', 'Crude and gas') },
      ],
    },
    drivers: [
      tx('油价稳定在油气公司愿意增加投资的水平之上。', 'Oil prices holding above the level where producers are willing to invest more.'),
      tx('海上深水和中东大型项目进入多年投资期。', 'Offshore deepwater and large Middle East projects entering multi-year spending phases.'),
      tx('LNG 出口扩张带动天然气钻井和配套设备需求。', 'LNG export growth lifting gas drilling and related equipment demand.'),
      tx('海上钻井船供给多年未增加，利用率高时日费上行。', 'Little new offshore rig supply for years, so day rates rise when utilization is high.'),
    ],
    risks: [
      tx('油价下跌时客户第一时间削减资本开支，收入和利润弹性向下。', 'Customers cut capex first when oil falls, and earnings fall faster than revenue.'),
      tx('页岩公司合并后更强调效率，同样产量需要的服务量更少。', 'Consolidated shale producers push efficiency, so the same output needs less service work.'),
      tx('OPEC+ 增产或全球需求放缓压低油价。', 'OPEC+ supply increases or slower global demand pushing oil lower.'),
      tx('能源转型让长期油气投资前景存在不确定性。', 'The energy transition clouds the long-term outlook for oil and gas investment.'),
    ],
    watch: [
      tx('贝克休斯美国和国际钻机数', 'Baker Hughes US and international rig counts'),
      tx('美国在用压裂车队数量', 'Active US frac fleet count'),
      tx('海上钻井船利用率和新签日费', 'Offshore rig utilization and new contract day rates'),
      tx('大型油气公司的资本开支指引', 'Capex guidance from major oil and gas producers'),
      tx('SLB、贝克休斯的订单和国际收入增速', 'Orders and international revenue growth at SLB and Baker Hughes'),
    ],
  },

  '101020': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('原油、天然气价格和炼油价差，加上公司控制成本和资本开支的纪律。', 'Crude and natural gas prices and refining margins, plus cost and capex discipline.'),
    summary: tx(
      '这个行业覆盖油气从地下到加油站的大部分环节：综合石油公司、勘探生产商、炼油商、管道储运，以及煤炭和铀等燃料。上游靠油气价格赚钱，炼油靠成品油和原油之间的价差，管道靠按量收取的过路费，因此三者对油价的敏感度很不一样。近年美国油气公司把重心从增产转向分红和回购，合并也让行业更集中；天然气受 LNG 出口和数据中心发电拉动，铀受核电复兴支撑。核心争论是全球供给（OPEC+、美国页岩）和需求放缓之间谁占上风。',
      'This industry spans most of oil and gas from the ground to the pump: integrated majors, explorers and producers, refiners, pipelines and storage, plus coal and uranium. Producers earn on commodity prices, refiners on the spread between products and crude, and pipelines on volume-based tolls, so their sensitivity to oil prices differs widely. US producers have shifted from growth to dividends and buybacks, and mergers have concentrated the industry; natural gas is pulled by LNG exports and power for data centers, and uranium is backed by the nuclear revival. The key debate is whether global supply (OPEC+, US shale) or slowing demand wins out.',
    ),
    logic: [
      tx('油气价格由全球供需和 OPEC+ 决定，单个公司无法控制。', 'Oil and gas prices are set by global supply, demand and OPEC+, beyond any single company’s control.'),
      tx('上游公司靠低成本储量和资本纪律，在价格周期里留住更多自由现金流。', 'Producers with low-cost reserves and capex discipline keep more free cash flow through the price cycle.'),
      tx('炼油商赚的是价差，受炼厂开工、检修和产能关停影响。', 'Refiners earn spreads, shaped by utilization, maintenance and closures.'),
      tx('管道和储运按量收费、合同期长，是行业里最稳的部分，看重产量增长。', 'Pipelines and storage collect tolls under long contracts, the steadiest part, and benefit from volume growth.'),
      tx('现金大多通过分红和回购还给股东，股价反映的是价格周期加回报纪律。', 'Most cash goes back to shareholders, so returns reflect the price cycle plus payout discipline.'),
    ],
    chain: {
      upstream: [
        { id: 'oilfield', label: tx('油服与设备', 'Oilfield services'), role: tx('打井、完井和海上设备', 'Drilling, completion and offshore gear'), gics: '101010', stocks: ['106.SLB', '106.HAL'] },
      ],
      core: [
        { id: 'upstream-ep', label: tx('综合油企与勘探生产', 'Integrated & E&P'), role: tx('开采原油和天然气，赚商品价格', 'Produce oil and gas, earning the commodity price'), stocks: ['106.XOM', '106.CVX', '106.COP', '106.EOG', '106.EQT'] },
        { id: 'midstream', label: tx('管道与储运', 'Pipelines & storage'), role: tx('按量收费，合同期长', 'Volume-based tolls on long contracts'), stocks: ['106.WMB', '106.KMI', '106.EPD', '106.LNG'] },
        { id: 'refining', label: tx('炼油与燃料', 'Refining & fuels'), role: tx('炼油价差，另含煤炭和铀', 'Refining spreads, plus coal and uranium'), stocks: ['106.MPC', '106.VLO', '106.PSX', '106.CCJ'], theme: 'nuclear' },
      ],
      downstream: [
        { id: 'chem', label: tx('化工', 'Chemicals'), role: tx('乙烷、石脑油作原料', 'Use ethane and naphtha as feedstock'), gics: '151010' },
        { id: 'power-gen', label: tx('发电', 'Power generation'), role: tx('天然气是美国最大的发电燃料', 'Gas is the largest US power fuel'), gics: '551050' },
        { id: 'export', label: tx('LNG 与原油出口', 'LNG & crude exports'), role: tx('欧洲和亚洲买家', 'Buyers in Europe and Asia') },
      ],
      demand: [
        { id: 'transport', label: tx('交通运输', 'Transportation'), role: tx('汽油、柴油和航空煤油', 'Gasoline, diesel and jet fuel'), gics: '203020' },
        { id: 'dc-power', label: tx('数据中心用电', 'Data center power'), role: tx('新增燃气发电需求', 'New gas-fired power demand'), theme: 'data-centers' },
      ],
      edges: [
        { from: 'oilfield', to: 'upstream-ep', label: tx('钻井与完井', 'Drilling and completion') },
        { from: 'upstream-ep', to: 'midstream', label: tx('原油与天然气', 'Crude and gas') },
        { from: 'midstream', to: 'refining', label: tx('原油输送', 'Crude delivery') },
        { from: 'midstream', to: 'power-gen', label: tx('天然气', 'Natural gas') },
        { from: 'midstream', to: 'export', label: tx('液化出口', 'Liquefaction') },
        { from: 'refining', to: 'transport', label: tx('成品油', 'Fuels') },
        { from: 'power-gen', to: 'dc-power', label: tx('电力', 'Electricity') },
      ],
    },
    drivers: [
      tx('OPEC+ 产量政策和地缘冲突对原油供给的影响。', 'OPEC+ output policy and geopolitical disruptions to supply.'),
      tx('美国 LNG 出口产能陆续投产，提高天然气需求。', 'New US LNG export capacity raising natural gas demand.'),
      tx('数据中心和电气化带来新的燃气发电需求。', 'Data centers and electrification adding gas-fired power demand.'),
      tx('全球炼油产能关停让炼油价差维持在较好水平。', 'Global refinery closures keeping refining margins healthy.'),
    ],
    risks: [
      tx('全球经济放缓或 OPEC+ 放量导致油价下跌。', 'A global slowdown or OPEC+ supply surge pushing oil down.'),
      tx('电动车和能效提升长期压低成品油需求。', 'EVs and efficiency gains weighing on long-term fuel demand.'),
      tx('天然气产量增速快于 LNG 和发电需求，气价承压。', 'Gas output growing faster than LNG and power demand, pressuring prices.'),
      tx('环保监管、碳排放成本和政策变化。', 'Environmental regulation, carbon costs and policy shifts.'),
    ],
    watch: [
      tx('WTI、布伦特原油和 Henry Hub 天然气价格', 'WTI, Brent and Henry Hub prices'),
      tx('EIA 每周原油库存和美国产量', 'EIA weekly crude inventories and US output'),
      tx('OPEC+ 月度会议和产量配额', 'OPEC+ monthly meetings and quotas'),
      tx('3-2-1 炼油价差', '3-2-1 crack spread'),
      tx('美国 LNG 出口量和新项目最终投资决定', 'US LNG export volumes and new project final investment decisions'),
    ],
  },

  // ───────────── 原材料 ─────────────
  '151010': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('产品价格与原料（石油、天然气）成本之间的价差，以及工业和农业需求周期。', 'The spread between product prices and feedstock (oil and gas) costs, plus the industrial and farm demand cycle.'),
    summary: tx(
      '化工把石油、天然气和矿物加工成塑料、涂料、化肥、工业气体和各类特种材料，几乎所有制造业都要用。大宗化工比拼原料成本和开工率，美国企业靠便宜的页岩气乙烷有成本优势；工业气体用长期合同供货，像公用事业一样稳；特种化工（涂料、清洁、香料）靠配方和客户粘性定价。过去几年行业受困于中国扩产、欧洲需求疲弱和客户去库存。核心争论是产能过剩何时消化、需求何时回升。',
      'Chemicals turn oil, gas and minerals into plastics, coatings, fertilizers, industrial gases and specialty materials used across manufacturing. Commodity chemicals compete on feedstock cost and utilization, where US makers have an edge from cheap shale-gas ethane; industrial gases supply under long contracts and behave almost like utilities; specialty players (coatings, cleaning, flavors) price on formulation and customer stickiness. The industry has been squeezed by Chinese capacity additions, weak European demand and customer destocking. The key debate is when overcapacity clears and demand recovers.',
    ),
    logic: [
      tx('原料是石油、天然气和矿物，成本随能源价格变化。', 'Feedstock is oil, gas and minerals, so costs track energy prices.'),
      tx('大宗化工的利润是产品价和原料价的价差，取决于全球开工率。', 'Commodity chemical profit is the product-feedstock spread, set by global utilization.'),
      tx('工业气体签长期合同、现场供气，收入稳定且能转嫁成本。', 'Industrial gases sign long on-site contracts with stable revenue and cost pass-through.'),
      tx('特种化工靠配方和服务绑定客户，定价权更强、周期更弱。', 'Specialty chemicals tie in customers through formulation and service, with more pricing power and less cyclicality.'),
      tx('化肥跟着粮价和种植面积走，是独立的农业周期。', 'Fertilizers follow crop prices and planted acres, a separate farm cycle.'),
    ],
    chain: {
      upstream: [
        { id: 'feedstock', label: tx('石油与天然气', 'Oil & gas feedstock'), role: tx('乙烷、石脑油和天然气', 'Ethane, naphtha and natural gas'), gics: '101020' },
        { id: 'minerals', label: tx('矿物原料', 'Mineral inputs'), role: tx('磷矿、钾盐、锂、钛等', 'Phosphate, potash, lithium, titanium and more'), gics: '151040' },
      ],
      core: [
        { id: 'commodity-chem', label: tx('大宗与多元化工', 'Commodity & diversified'), role: tx('塑料、基础化学品，拼成本和开工率', 'Plastics and basic chemicals, competing on cost and utilization'), stocks: ['106.DOW', '106.LYB', '106.CC', '106.CBT'] },
        { id: 'gases-specialty', label: tx('工业气体与特种化工', 'Industrial gases & specialty'), role: tx('长期合同和配方定价', 'Long contracts and formulation pricing'), stocks: ['105.LIN', '106.APD', '106.SHW', '106.ECL', '106.PPG'] },
        { id: 'fertilizer', label: tx('化肥与农化', 'Fertilizers & ag chemicals'), role: tx('氮磷钾和农药种子', 'Nitrogen, phosphate, potash, crop protection and seeds'), stocks: ['106.CF', '106.MOS', '106.NTR', '106.CTVA'] },
      ],
      downstream: [
        { id: 'manufacturing', label: tx('制造业客户', 'Manufacturers'), role: tx('包装、汽车、电子、半导体', 'Packaging, autos, electronics, semiconductors'), gics: '151030' },
        { id: 'construction', label: tx('建筑与家装', 'Construction & home improvement'), role: tx('涂料、密封剂、保温材料', 'Coatings, sealants and insulation'), gics: '201020' },
      ],
      demand: [
        { id: 'consumers', label: tx('消费者与工业终端', 'Consumers & industry'), role: tx('最终为商品买单', 'Ultimately pay for finished goods') },
        { id: 'farmers', label: tx('农民', 'Farmers'), role: tx('化肥和农药的最终买家', 'End buyers of fertilizer and crop protection'), gics: '302020' },
      ],
      edges: [
        { from: 'feedstock', to: 'commodity-chem', label: tx('乙烷与石脑油', 'Ethane and naphtha') },
        { from: 'feedstock', to: 'fertilizer', label: tx('天然气制氨', 'Gas to ammonia') },
        { from: 'minerals', to: 'fertilizer', label: tx('磷矿与钾盐', 'Phosphate and potash') },
        { from: 'commodity-chem', to: 'manufacturing', label: tx('树脂与中间体', 'Resins and intermediates') },
        { from: 'gases-specialty', to: 'construction', label: tx('涂料与材料', 'Coatings and materials') },
        { from: 'manufacturing', to: 'consumers', label: tx('终端产品', 'Finished goods') },
        { from: 'fertilizer', to: 'farmers', label: tx('化肥', 'Fertilizer') },
      ],
    },
    drivers: [
      tx('客户去库存结束，补库带动订单回升。', 'End of customer destocking and restocking lifting orders.'),
      tx('美国页岩气原料便宜，相对欧洲和亚洲有成本优势。', 'Cheap US shale-gas feedstock gives a cost edge over Europe and Asia.'),
      tx('欧洲高成本产能关停，减少全球供给。', 'Closures of high-cost European capacity reducing global supply.'),
      tx('半导体、清洁能源等新需求带来工业气体和特种材料订单。', 'Semiconductors and clean energy bringing new demand for gases and specialty materials.'),
    ],
    risks: [
      tx('中国持续扩产，大宗化工价差长期被压低。', 'Continued Chinese capacity additions keeping commodity spreads depressed.'),
      tx('工业生产和房地产疲弱，需求恢复慢于预期。', 'Weak industrial output and housing delaying demand recovery.'),
      tx('PFAS 等环境诉讼和监管成本。', 'PFAS and other environmental litigation and regulation costs.'),
      tx('粮价下跌削弱农民购买化肥的能力。', 'Lower crop prices reducing farmers’ ability to buy fertilizer.'),
    ],
    watch: [
      tx('美国化学理事会化工活动指数', 'American Chemistry Council chemical activity barometer'),
      tx('美国和全球制造业 PMI', 'US and global manufacturing PMIs'),
      tx('乙烯、聚乙烯价格与乙烷成本的价差', 'Ethylene and polyethylene prices versus ethane cost'),
      tx('氮肥、钾肥价格和玉米价格', 'Nitrogen and potash prices and corn prices'),
      tx('陶氏、林德等公司的量价拆分', 'Volume and price breakdowns at Dow, Linde and peers'),
    ],
  },

  '151020': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('基建和建筑工程量，加上骨料、水泥这类本地化产品的提价能力。', 'Infrastructure and construction volumes, plus pricing power in local products like aggregates and cement.'),
    summary: tx(
      '建筑材料公司开采和销售骨料（砂石）、水泥、预拌混凝土和沥青，卖给修路、盖房和建厂的工程。骨料又重又便宜，运输半径小，所以一个地区往往只有少数几家，采矿许可也难拿，形成本地寡头，价格常年上涨。需求来自公共基建（联邦和州交通拨款）、住宅和非住宅建设，近年数据中心、工厂和 LNG 项目贡献了增量。核心争论是量的周期（住宅和商业地产疲弱）能否被持续提价和基建资金抵消。',
      'Construction materials companies quarry and sell aggregates (crushed stone, sand and gravel), cement, ready-mix concrete and asphalt for roads, homes and factories. Aggregates are heavy and cheap, so they can only travel short distances; a region usually has few suppliers and new quarry permits are hard to get, creating local oligopolies with steady price increases. Demand comes from public infrastructure (federal and state highway funds), housing and non-residential building, with data centers, factories and LNG projects adding volume lately. The key debate is whether steady price increases and infrastructure funds can offset volume swings in housing and commercial building.',
    ),
    logic: [
      tx('骨料运输成本高，市场是本地化的，采石场许可稀缺。', 'Aggregates are costly to haul, so markets are local and quarry permits are scarce.'),
      tx('本地寡头格局让企业每年都能提价，即使销量下滑。', 'Local oligopolies allow annual price increases even when volumes fall.'),
      tx('需求来自公共基建、住宅和非住宅建设，基建资金多年锁定。', 'Demand comes from public infrastructure, housing and non-residential work, with infrastructure funds locked in for years.'),
      tx('大型数据中心、工厂和能源项目带来大单量的新需求。', 'Large data center, factory and energy projects add high-volume new demand.'),
      tx('龙头靠并购扩大区域覆盖，单位利润持续提升。', 'Leaders expand regional coverage through acquisitions, raising unit profit steadily.'),
    ],
    chain: {
      upstream: [
        { id: 'energy-in', label: tx('能源与设备', 'Energy & equipment'), role: tx('柴油、电力和采矿机械', 'Diesel, power and mining machinery'), gics: '201060' },
      ],
      core: [
        { id: 'aggregates', label: tx('骨料', 'Aggregates'), role: tx('本地寡头，量小价稳', 'Local oligopoly with steady pricing'), stocks: ['106.MLM', '106.VMC'] },
        { id: 'cement', label: tx('水泥与综合建材', 'Cement & integrated materials'), role: tx('水泥、混凝土、沥青和建筑产品', 'Cement, concrete, asphalt and building products'), stocks: ['106.CRH', '106.EXP', '106.JHX'] },
      ],
      downstream: [
        { id: 'contractors', label: tx('施工承包商', 'Contractors'), role: tx('道路、厂房和建筑施工', 'Road, plant and building construction'), gics: '201030' },
        { id: 'homebuilders', label: tx('住宅开发商', 'Homebuilders'), role: tx('住宅建设', 'Residential construction'), gics: '252010', stocks: ['106.DHI', '106.LEN'] },
      ],
      demand: [
        { id: 'government', label: tx('政府基建', 'Public infrastructure'), role: tx('联邦和州交通拨款', 'Federal and state highway funds') },
        { id: 'private-build', label: tx('数据中心与工厂', 'Data centers & factories'), role: tx('大型私人建设项目', 'Large private building projects'), theme: 'data-centers' },
      ],
      edges: [
        { from: 'energy-in', to: 'aggregates', label: tx('开采与运输', 'Quarrying and haulage') },
        { from: 'aggregates', to: 'contractors', label: tx('砂石', 'Stone and sand') },
        { from: 'cement', to: 'contractors', label: tx('水泥与混凝土', 'Cement and concrete') },
        { from: 'cement', to: 'homebuilders', label: tx('建材', 'Materials') },
        { from: 'contractors', to: 'government', label: tx('道路桥梁', 'Roads and bridges') },
        { from: 'contractors', to: 'private-build', label: tx('厂房与园区', 'Plants and campuses') },
      ],
    },
    drivers: [
      tx('联邦基建法案资金持续拨付到州级项目。', 'Federal infrastructure funds continuing to flow into state projects.'),
      tx('数据中心、半导体厂和 LNG 等大项目开工。', 'Large projects starting in data centers, chip fabs and LNG.'),
      tx('骨料价格每年上调，覆盖成本上涨后利润扩张。', 'Annual aggregate price increases outpacing cost inflation.'),
      tx('利率下降后住宅和商业建设回暖。', 'Housing and commercial building recovering as rates fall.'),
    ],
    risks: [
      tx('住宅和商业地产疲弱拖累销量。', 'Weak housing and commercial real estate dragging volumes.'),
      tx('基建资金到期后的接续法案不确定。', 'Uncertainty over follow-on funding after current infrastructure money runs out.'),
      tx('恶劣天气影响施工季节的出货量。', 'Bad weather cutting shipments in the building season.'),
      tx('估值已经反映长期提价能力，增速放缓时回调明显。', 'Valuations already price in long-term pricing power, so slowing growth brings sharp pullbacks.'),
    ],
    watch: [
      tx('美国建筑支出（公共与私人）月度数据', 'Monthly US construction spending (public and private)'),
      tx('马丁·玛丽埃塔、火神材料的骨料单价和出货量', 'Aggregate prices and shipments at Martin Marietta and Vulcan'),
      tx('住房开工和建筑许可', 'Housing starts and building permits'),
      tx('联邦交通拨款和接续法案进展', 'Federal highway funding and reauthorization progress'),
    ],
  },

  '151030': {
    updated: '2026-12-24',
    style: 'defensive',
    driver: tx('食品饮料和消费品的包装量，以及原料成本能否顺利转嫁给客户。', 'Packaging volumes for food, beverages and consumer goods, and whether input costs can be passed through.'),
    summary: tx(
      '容器与包装公司生产铝罐、玻璃瓶、塑料瓶、喷头、纸箱和标签，客户主要是食品饮料、个人护理和电商物流。需求跟着日常消费走，比较稳定，但利润会受原料（铝、树脂、纸浆、能源）价格和客户去库存的影响；多数合同可以按公式转嫁原料成本，只是有时间差。行业近年经历大量合并（如 Smurfit Westrock），纸箱价格和产能关停是主要变量。核心争论是消费量是否疲弱、以及并购后的整合能否兑现。',
      'Containers and packaging companies make aluminum cans, glass bottles, plastic containers, dispensers, corrugated boxes and labels for food and beverage, personal care and e-commerce shipping. Demand follows everyday consumption and is fairly steady, but profits move with input prices (aluminum, resin, pulp, energy) and customer destocking; most contracts pass through input costs by formula, with a lag. The industry has seen large mergers (such as Smurfit Westrock), and containerboard pricing and capacity closures are key swing factors. The key debate is whether consumer volumes are soft and whether merger synergies get delivered.',
    ),
    logic: [
      tx('包装需求跟着食品饮料和日用品消费，波动小。', 'Packaging demand follows food, beverage and household consumption, with small swings.'),
      tx('合同多按公式转嫁铝、树脂、纸浆成本，利润主要看加工费和开工率。', 'Contracts pass through aluminum, resin and pulp costs by formula, so profit depends on conversion margin and utilization.'),
      tx('纸箱行业集中度高，产能关停和提价决定周期。', 'Containerboard is concentrated, and closures and price hikes drive its cycle.'),
      tx('铝罐、可回收包装受益于从塑料转向可回收材料。', 'Cans and recyclable packaging benefit from the shift away from plastic.'),
    ],
    chain: {
      upstream: [
        { id: 'aluminum-resin', label: tx('铝与树脂', 'Aluminum & resin'), role: tx('罐体和塑料包装原料', 'Inputs for cans and plastic packaging'), gics: '151040' },
        { id: 'pulp', label: tx('纸浆与回收纤维', 'Pulp & recycled fiber'), role: tx('纸箱原料', 'Inputs for boxes'), gics: '151050' },
      ],
      core: [
        { id: 'rigid', label: tx('金属、玻璃与塑料容器', 'Metal, glass & plastic containers'), role: tx('铝罐、玻璃瓶、喷头与密封件', 'Cans, glass bottles, dispensers and closures'), stocks: ['106.BALL', '106.ATR', '106.SLGN', '106.OI'] },
        { id: 'paper-pack', label: tx('纸箱与软包装', 'Paper & flexible packaging'), role: tx('瓦楞纸箱、软包装与标签', 'Corrugated boxes, flexible packaging and labels'), stocks: ['106.PKG', '106.SW', '106.IP', '106.AMCR', '106.AVY'] },
      ],
      downstream: [
        { id: 'brands', label: tx('食品饮料品牌', 'Food & beverage brands'), role: tx('灌装和包装的直接客户', 'Direct customers for filling and packaging'), gics: '302010', stocks: ['106.KO', '105.PEP'] },
        { id: 'ecommerce', label: tx('电商与零售', 'E-commerce & retail'), role: tx('物流纸箱的大买家', 'Large buyers of shipping boxes'), gics: '255030', stocks: ['105.AMZN'] },
      ],
      demand: [
        { id: 'households', label: tx('消费者', 'Consumers'), role: tx('日常消费，需求稳定', 'Everyday spending with steady demand') },
      ],
      edges: [
        { from: 'aluminum-resin', to: 'rigid', label: tx('铝卷与树脂', 'Coil and resin') },
        { from: 'pulp', to: 'paper-pack', label: tx('纸浆与废纸', 'Pulp and recycled fiber') },
        { from: 'rigid', to: 'brands', label: tx('罐与瓶', 'Cans and bottles') },
        { from: 'paper-pack', to: 'brands', label: tx('包装', 'Packaging') },
        { from: 'paper-pack', to: 'ecommerce', label: tx('物流纸箱', 'Shipping boxes') },
        { from: 'brands', to: 'households', label: tx('商品', 'Products') },
        { from: 'ecommerce', to: 'households', label: tx('配送', 'Delivery') },
      ],
    },
    drivers: [
      tx('饮料从塑料瓶转向铝罐，罐体需求增长。', 'Beverage shift from plastic bottles to cans lifting can demand.'),
      tx('纸箱行业关停老旧产能，价格企稳。', 'Closures of old containerboard capacity steadying prices.'),
      tx('合并带来的成本协同和产能优化。', 'Cost synergies and capacity optimization from mergers.'),
      tx('电商包裹量持续增长。', 'Continued growth in e-commerce parcel volumes.'),
    ],
    risks: [
      tx('消费者降级、饮料和食品销量下滑。', 'Consumer trade-down and lower food and beverage volumes.'),
      tx('原料价格快速上涨时转嫁有时间差，短期挤压利润。', 'Lags in passing through fast input-cost increases squeezing margins.'),
      tx('客户去库存造成阶段性订单下滑。', 'Customer destocking causing temporary order drops.'),
      tx('并购整合不顺、负债偏高。', 'Integration problems and high leverage after mergers.'),
    ],
    watch: [
      tx('美国箱板纸价格和纸箱出货量', 'US containerboard prices and box shipments'),
      tx('北美饮料罐出货量', 'North American beverage can shipments'),
      tx('铝价、树脂价格和中西部铝溢价', 'Aluminum, resin and Midwest premium prices'),
      tx('食品饮料公司的销量增速', 'Volume growth at food and beverage companies'),
    ],
  },

  '151040': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('金属价格（铜、金、铝、钢）与开采成本之差，金属价格由全球供需和美元决定。', 'The gap between metal prices (copper, gold, aluminum, steel) and mining costs, with prices set by global supply, demand and the dollar.'),
    summary: tx(
      '金属与采矿包括铜、金银、铝、钢铁、稀土等的开采、冶炼和加工。公司是价格接受者，利润取决于金属价格和单位成本，好矿山（品位高、成本低）决定周期底部能否赚钱。现在铜受电网、电动车和数据中心拉动，而新矿开发周期长达十年以上；黄金受央行购金和避险需求支撑；美国钢铁和铝受关税保护，但跟着建筑和汽车周期走。核心争论是中国需求放缓与能源转型新需求之间的拉锯。',
      'Metals and mining covers mining, smelting and processing of copper, gold and silver, aluminum, steel, rare earths and more. Companies are price takers whose profits depend on metal prices and unit costs; good mines (high grade, low cost) decide whether they earn money at the bottom of the cycle. Copper is pulled by grids, EVs and data centers while new mines take a decade or more to develop; gold is supported by central bank buying and safe-haven demand; US steel and aluminum are protected by tariffs but follow construction and auto cycles. The key debate is slowing Chinese demand versus new energy-transition demand.',
    ),
    logic: [
      tx('金属价格由全球供需、中国需求和美元决定，公司无法控制。', 'Metal prices are set by global supply and demand, China and the dollar, beyond company control.'),
      tx('矿山品位和成本曲线位置决定周期底部的生存能力和顶部的利润弹性。', 'Ore grade and cost-curve position determine survival at the bottom and leverage at the top.'),
      tx('新矿从发现到投产要十年以上，供给对价格反应很慢，容易出现长周期上涨。', 'New mines take over a decade to build, so supply responds slowly and upcycles can last.'),
      tx('钢铝靠关税保护本土价格，跟着建筑、汽车和制造业周期走。', 'Steel and aluminum rely on tariffs for domestic pricing and follow construction, auto and manufacturing cycles.'),
      tx('黄金矿企在金价上涨时利润弹性最大，同时受益于成本控制。', 'Gold miners have the most earnings leverage to rising gold prices, plus cost control.'),
    ],
    chain: {
      upstream: [
        { id: 'mining-equip', label: tx('采矿设备与能源', 'Mining equipment & energy'), role: tx('矿卡、挖掘设备、柴油和电力', 'Haul trucks, excavators, diesel and power'), gics: '201060', stocks: ['106.CAT'] },
      ],
      core: [
        { id: 'copper-div', label: tx('铜与多元矿业', 'Copper & diversified'), role: tx('铜、钼和稀土', 'Copper, molybdenum and rare earths'), stocks: ['106.FCX', '106.SCCO', '106.MP', '106.TECK'], theme: 'copper' },
        { id: 'precious', label: tx('黄金与白银', 'Gold & silver'), role: tx('避险和央行购金驱动', 'Driven by safe-haven and central bank buying'), stocks: ['106.NEM', '106.AEM', '105.RGLD', '106.HL'], theme: 'gold' },
        { id: 'steel-alu', label: tx('钢铁与铝', 'Steel & aluminum'), role: tx('关税保护的本土冶炼', 'Tariff-protected domestic production'), stocks: ['106.NUE', '105.STLD', '106.AA', '106.CLF'] },
      ],
      downstream: [
        { id: 'grid-ev', label: tx('电网与电气设备', 'Grid & electrical equipment'), role: tx('铜的最大增量需求', 'The largest source of new copper demand'), gics: '201040', theme: 'grid-equipment' },
        { id: 'autos-build', label: tx('汽车与建筑', 'Autos & construction'), role: tx('钢和铝的主要用户', 'Main users of steel and aluminum'), gics: '251020' },
        { id: 'investors', label: tx('央行与投资者', 'Central banks & investors'), role: tx('黄金的主要买家', 'Main buyers of gold') },
      ],
      demand: [
        { id: 'datacenter', label: tx('数据中心与电气化', 'Data centers & electrification'), role: tx('新增用铜和用电', 'New copper and power demand'), theme: 'data-centers' },
      ],
      edges: [
        { from: 'mining-equip', to: 'copper-div', label: tx('设备与能源', 'Equipment and energy') },
        { from: 'mining-equip', to: 'precious', label: tx('设备与能源', 'Equipment and energy') },
        { from: 'copper-div', to: 'grid-ev', label: tx('铜', 'Copper') },
        { from: 'steel-alu', to: 'autos-build', label: tx('钢材与铝材', 'Steel and aluminum') },
        { from: 'precious', to: 'investors', label: tx('金银', 'Gold and silver') },
        { from: 'grid-ev', to: 'datacenter', label: tx('配电与输电', 'Power delivery') },
      ],
    },
    drivers: [
      tx('电网、电动车和数据中心带来铜的结构性新需求。', 'Structural new copper demand from grids, EVs and data centers.'),
      tx('央行持续购金、实际利率和美元走势支撑金价。', 'Central bank gold buying, real rates and the dollar supporting gold.'),
      tx('美国钢铝关税和关键矿产政策保护本土企业。', 'US steel and aluminum tariffs and critical-mineral policy protecting domestic producers.'),
      tx('新矿供给不足、老矿品位下降。', 'Limited new mine supply and declining grades at existing mines.'),
    ],
    risks: [
      tx('中国房地产和工业需求放缓压低铜、钢价格。', 'Slower Chinese property and industrial demand pushing copper and steel lower.'),
      tx('矿山成本通胀（人工、能源、设备）侵蚀利润。', 'Mine cost inflation (labor, energy, equipment) eroding margins.'),
      tx('资源国政策、税费和许可风险。', 'Resource-nationalism, royalty and permitting risks.'),
      tx('关税政策变化改变钢铝的本土溢价。', 'Tariff changes altering the domestic steel and aluminum premium.'),
    ],
    watch: [
      tx('LME 铜价和交易所库存', 'LME copper price and exchange inventories'),
      tx('金价、美国实际利率和央行购金数据', 'Gold price, US real rates and central bank purchases'),
      tx('美国热轧卷板价格和钢厂开工率', 'US hot-rolled coil price and steel mill utilization'),
      tx('中国制造业 PMI 和房地产数据', 'China manufacturing PMI and property data'),
      tx('矿企的全维持成本（AISC）指引', 'Miners’ all-in sustaining cost (AISC) guidance'),
    ],
  },

  '151050': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('木材和纸浆价格，主要由美国新房建设和纸张需求决定。', 'Lumber and pulp prices, driven mainly by US housing starts and paper demand.'),
    summary: tx(
      '纸与林产品公司把木材加工成锯材、定向刨花板（OSB）、纸浆和纸张。林产品主要卖给新房建设和住房翻修，价格波动极大，跟着住房开工走；纸制品中印刷书写纸需求长期下降，公司靠关停产能和转产包装纸维持。美国上市公司数量少、市值小，很多相关公司已被归入包装或林地 REIT。核心争论是住房开工何时回升，以及加拿大木材关税对供给的影响。',
      'Paper and forest products companies turn timber into lumber, oriented strand board (OSB), pulp and paper. Wood products go mainly into new homes and remodeling, with very volatile prices that track housing starts; printing and writing paper is in long-term decline, so producers close capacity or convert to packaging grades. Few and small companies are listed in the US here, as many related firms are classified under packaging or timberland REITs. The key debate is when housing starts recover and how duties on Canadian lumber affect supply.',
    ),
    logic: [
      tx('木材从林地采伐，林地本身多由 REIT 持有。', 'Timber comes from forests, many of which are owned by REITs.'),
      tx('锯材和 OSB 价格跟着新房开工剧烈波动，产能调整滞后。', 'Lumber and OSB prices swing hard with housing starts, and capacity adjusts with a lag.'),
      tx('加拿大木材进口关税影响北美供给和美国本土价格。', 'Duties on Canadian lumber shape North American supply and US prices.'),
      tx('纸张需求下降，企业靠关停和转产包装纸保住利润。', 'Paper demand is declining, so producers close mills or convert to packaging grades.'),
    ],
    chain: {
      upstream: [
        { id: 'timberland', label: tx('林地', 'Timberland'), role: tx('原木供应，多为 REIT', 'Log supply, often held by REITs'), gics: '601080', stocks: ['106.WY', '106.RYN'] },
      ],
      core: [
        { id: 'wood', label: tx('林产品', 'Forest products'), role: tx('锯材、OSB 和工程木', 'Lumber, OSB and engineered wood'), stocks: ['106.LPX'] },
        { id: 'paper', label: tx('纸制品', 'Paper products'), role: tx('印刷纸和纸浆，需求下降', 'Printing paper and pulp in decline'), stocks: ['106.SLVM'] },
      ],
      downstream: [
        { id: 'builders', label: tx('住宅开发与建材零售', 'Homebuilders & home centers'), role: tx('木材的主要买家', 'Main buyers of wood products'), gics: '252010', stocks: ['106.DHI', '106.HD'] },
        { id: 'packaging', label: tx('包装', 'Packaging'), role: tx('纸浆和纸板的去向', 'Destination for pulp and board'), gics: '151030' },
      ],
      demand: [
        { id: 'homeowners', label: tx('购房者与翻修', 'Home buyers & remodelers'), role: tx('新房和翻修需求', 'New-home and remodeling demand') },
        { id: 'office-print', label: tx('办公与印刷', 'Office & print'), role: tx('长期下降', 'Long-term decline') },
      ],
      edges: [
        { from: 'timberland', to: 'wood', label: tx('原木', 'Logs') },
        { from: 'timberland', to: 'paper', label: tx('纸浆材', 'Pulpwood') },
        { from: 'wood', to: 'builders', label: tx('锯材与板材', 'Lumber and panels') },
        { from: 'paper', to: 'packaging', label: tx('纸浆', 'Pulp') },
        { from: 'paper', to: 'office-print', label: tx('纸张', 'Paper') },
        { from: 'builders', to: 'homeowners', label: tx('新房与翻修', 'Homes and remodels') },
      ],
    },
    drivers: [
      tx('利率下降带动新房开工和翻修需求回升。', 'Lower rates reviving housing starts and remodeling.'),
      tx('美国住房长期供给不足。', 'Long-term US housing undersupply.'),
      tx('加拿大木材关税和产能关停收紧供给。', 'Canadian lumber duties and mill closures tightening supply.'),
    ],
    risks: [
      tx('高利率压制住房开工，木材价格低迷。', 'High rates holding down housing starts and lumber prices.'),
      tx('纸张需求持续下降快于产能关停。', 'Paper demand falling faster than capacity closures.'),
      tx('上市公司少、规模小，流动性和信息有限。', 'Few, small listed companies with limited liquidity and coverage.'),
    ],
    watch: [
      tx('木材期货和 OSB 价格', 'Lumber futures and OSB prices'),
      tx('美国住房开工和建筑许可', 'US housing starts and building permits'),
      tx('30 年期房贷利率', '30-year mortgage rate'),
      tx('美国对加拿大软木材关税调整', 'US duty changes on Canadian softwood lumber'),
    ],
  },

  // ───────────── 公用事业 ─────────────
  '551010': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx('监管允许的资产回报率乘以费率基数增长，估值则主要看利率。', 'Allowed return times rate-base growth, with valuation driven mainly by interest rates.'),
    summary: tx(
      '电力公司在划定区域内独家经营输配电（很多也拥有发电），由州公用事业委员会核定电价，利润约等于“费率基数 × 允许回报率”，所以投资越多利润越高。行业多年用电量停滞，如今数据中心、制造业回流和电气化让负荷重新增长，资本开支计划大幅上调。高分红让它像债券一样对利率敏感，加息时估值承压。核心争论是：大规模投资能否获得监管批准、会不会推高居民电价引发政治压力，以及数据中心负荷能否兑现。',
      'Electric utilities hold exclusive franchises for transmission and distribution in their territories (many also own generation), with rates set by state commissions; profit is roughly rate base times allowed return, so more investment means more profit. After years of flat demand, data centers, reshoring and electrification have restarted load growth and capex plans have risen sharply. High dividends make them bond-like and sensitive to interest rates, so valuations suffer when rates rise. The key debate is whether large investments win regulatory approval, whether higher customer bills draw political pushback, and whether data center load actually shows up.',
    ),
    logic: [
      tx('电力公司是受监管的区域垄断，电价由监管机构核定。', 'Utilities are regulated regional monopolies with rates set by regulators.'),
      tx('利润按费率基数（电网、电厂等资产）乘以允许回报率计算。', 'Profit equals rate base (grid and plant assets) times allowed return.'),
      tx('负荷增长让电网和发电投资大增，费率基数加速增长，利润随之增长。', 'Load growth drives heavy grid and generation investment, accelerating rate-base and earnings growth.'),
      tx('投资需要发债和增发股票，融资成本和利率直接影响回报。', 'Investment requires debt and equity, so funding costs and rates directly affect returns.'),
      tx('监管关系好、所在州增长快的公司增速更高、估值更好。', 'Utilities in fast-growing states with constructive regulators grow faster and earn better valuations.'),
    ],
    chain: {
      upstream: [
        { id: 'fuel', label: tx('燃料', 'Fuel'), role: tx('天然气、煤、铀，成本多可转嫁', 'Gas, coal and uranium, mostly passed through'), gics: '101020' },
        { id: 'equipment', label: tx('电网与发电设备', 'Grid & generation equipment'), role: tx('燃气轮机、变压器和施工', 'Gas turbines, transformers and construction'), gics: '201040', stocks: ['106.GEV', '106.ETN', '106.PWR'], theme: 'grid-equipment' },
      ],
      core: [
        { id: 'regulated', label: tx('受监管电力公司', 'Regulated electric utilities'), role: tx('输配电和自有发电，按核定回报赚钱', 'Grid and owned generation earning an allowed return'), stocks: ['106.SO', '106.DUK', '105.AEP', '106.ETR'] },
        { id: 'nuclear-fleet', label: tx('核电机组运营', 'Nuclear fleet'), role: tx('无碳基荷电源', 'Carbon-free baseload'), stocks: ['105.CEG'], theme: 'nuclear' },
      ],
      downstream: [
        { id: 'regulators', label: tx('州监管委员会', 'State commissions'), role: tx('批准投资和电价', 'Approve investment and rates') },
      ],
      demand: [
        { id: 'residential', label: tx('居民与商业用户', 'Residential & commercial'), role: tx('电费的主要承担者', 'Pay most of the bill') },
        { id: 'datacenters', label: tx('数据中心', 'Data centers'), role: tx('最大的新增负荷', 'The largest new load'), stocks: CLOUDS, theme: 'data-centers' },
      ],
      edges: [
        { from: 'fuel', to: 'regulated', label: tx('燃料', 'Fuel') },
        { from: 'equipment', to: 'regulated', label: tx('设备与施工', 'Equipment and construction') },
        { from: 'regulated', to: 'regulators', label: tx('费率申请', 'Rate cases') },
        { from: 'regulators', to: 'residential', label: tx('核定电价', 'Approved rates') },
        { from: 'regulated', to: 'datacenters', label: tx('大客户供电合同', 'Large-load contracts') },
        { from: 'nuclear-fleet', to: 'datacenters', label: tx('长期购电协议', 'Long-term power deals') },
      ],
    },
    drivers: [
      tx('数据中心、制造业回流和电气化带来多年负荷增长。', 'Multi-year load growth from data centers, reshoring and electrification.'),
      tx('电网更新、加固和新建发电让费率基数加速增长。', 'Grid upgrades, hardening and new generation accelerating rate-base growth.'),
      tx('利率下降降低融资成本、提升分红股的吸引力。', 'Falling rates lowering funding costs and making dividend stocks more attractive.'),
      tx('大客户专用电价让数据中心承担更多投资成本。', 'Large-load tariffs making data centers bear more of the investment cost.'),
    ],
    risks: [
      tx('利率上升压低估值、提高融资成本。', 'Rising rates hurting valuations and raising funding costs.'),
      tx('居民电价上涨引发监管和政治反弹，回报率被压低。', 'Rising customer bills triggering regulatory and political pushback on returns.'),
      tx('山火、飓风等极端天气带来巨额赔偿和修复成本。', 'Wildfires, hurricanes and other extreme weather bringing large liabilities and repair costs.'),
      tx('数据中心项目推迟或取消，负荷增长低于预期。', 'Data center projects delayed or canceled, leaving load growth short of plans.'),
    ],
    watch: [
      tx('10 年期美债收益率', '10-year US Treasury yield'),
      tx('各公司资本开支计划和费率基数增速指引', 'Company capex plans and rate-base growth guidance'),
      tx('主要州的费率案结果和允许 ROE', 'Rate case outcomes and allowed ROE in key states'),
      tx('大客户签约负荷（数据中心）规模和进度', 'Signed large-load (data center) pipelines and timing'),
      tx('EIA 美国用电量数据', 'EIA US electricity consumption data'),
    ],
  },

  '551020': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx('受监管的管网投资和允许回报率，估值跟着利率走。', 'Regulated pipe-network investment and allowed return, with valuation following interest rates.'),
    summary: tx(
      '燃气公司通过本地管网把天然气送到居民、商业和工业用户，主要赚的是监管核定的配送费，气价本身大多直接转嫁给用户。利润增长来自更换老旧管道、安全升级和新增用户带来的费率基数扩张；冬季气温影响用量，但很多州有调节机制。高分红、低增长，对利率非常敏感。核心争论是部分州推动建筑电气化、限制新接燃气，长期会不会让管网资产难以回收。',
      'Gas utilities deliver natural gas through local pipe networks to homes, businesses and industry, earning mainly a regulated delivery charge; the gas cost itself is largely passed to customers. Earnings growth comes from rate-base expansion through replacing old pipes, safety upgrades and new customers; winter weather affects volumes, though many states have adjustment mechanisms. High dividends and slow growth make them very rate-sensitive. The key debate is whether electrification policies and limits on new gas hookups in some states will make it hard to recover network investment over the long term.',
    ),
    logic: [
      tx('燃气管网是区域垄断，配送费由监管核定。', 'Gas networks are regional monopolies with regulated delivery charges.'),
      tx('气价成本转嫁给用户，公司赚的是管网资产的回报。', 'Gas costs pass through, and the company earns a return on network assets.'),
      tx('老旧管道更换和安全投资持续扩大费率基数。', 'Pipe replacement and safety spending keep growing the rate base.'),
      tx('南部和西部人口增长带来新用户，北方部分州面临电气化政策压力。', 'Population growth in the South and West adds customers, while some northern states face electrification pressure.'),
    ],
    chain: {
      upstream: [
        { id: 'gas-supply', label: tx('天然气生产与管道', 'Gas production & pipelines'), role: tx('气源和长输管道', 'Supply and interstate pipelines'), gics: '101020', stocks: ['106.EQT', '106.WMB', '106.KMI'] },
      ],
      core: [
        { id: 'ldc', label: tx('燃气配送公司', 'Gas distribution utilities'), role: tx('本地管网，赚核定配送费', 'Local networks earning regulated delivery fees'), stocks: ['106.ATO', '106.NFG', '106.SWX', '106.NJR', '106.UGI'] },
      ],
      downstream: [
        { id: 'regulators', label: tx('州监管委员会', 'State commissions'), role: tx('核定费率和投资回收', 'Set rates and investment recovery') },
      ],
      demand: [
        { id: 'homes', label: tx('居民与商业用户', 'Homes & businesses'), role: tx('取暖、热水和烹饪', 'Heating, hot water and cooking') },
        { id: 'industry', label: tx('工业与发电', 'Industry & power plants'), role: tx('工业用气和燃气电厂', 'Industrial use and gas-fired plants'), gics: '551050' },
      ],
      edges: [
        { from: 'gas-supply', to: 'ldc', label: tx('天然气', 'Natural gas') },
        { from: 'ldc', to: 'regulators', label: tx('费率申请', 'Rate cases') },
        { from: 'ldc', to: 'homes', label: tx('配送', 'Delivery') },
        { from: 'ldc', to: 'industry', label: tx('配送', 'Delivery') },
      ],
    },
    drivers: [
      tx('老旧管道更换计划支撑稳定的费率基数增长。', 'Pipe-replacement programs supporting steady rate-base growth.'),
      tx('南部和西部人口迁入带来新用户。', 'Population inflows to the South and West adding customers.'),
      tx('利率下降提升高分红股的吸引力。', 'Falling rates making high-dividend stocks more attractive.'),
    ],
    risks: [
      tx('建筑电气化政策限制新接燃气，长期资产可能难以回收。', 'Building-electrification policies limiting new hookups, risking stranded assets.'),
      tx('利率上升压低估值。', 'Rising rates pressuring valuations.'),
      tx('管道安全事故带来赔偿和监管处罚。', 'Pipeline safety incidents bringing liabilities and penalties.'),
      tx('气价暴涨时用户账单上升，监管压力增大。', 'Gas price spikes raising bills and regulatory pressure.'),
    ],
    watch: [
      tx('10 年期美债收益率', '10-year US Treasury yield'),
      tx('主要州的费率案结果和允许 ROE', 'Rate case outcomes and allowed ROE in key states'),
      tx('Henry Hub 天然气价格', 'Henry Hub natural gas price'),
      tx('各州燃气禁令和电气化政策进展', 'State gas-ban and electrification policy developments'),
    ],
  },

  '551030': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx('电力和燃气两块受监管业务的费率基数增长与允许回报率，估值跟着利率走。', 'Rate-base growth and allowed returns across regulated electric and gas businesses, with valuation tied to rates.'),
    summary: tx(
      '综合公用事业同时经营电力和燃气（有的还有可再生能源开发或基础设施业务），本质仍是受监管的区域垄断，利润由费率基数和允许回报率决定。NextEra 这样的公司还拥有美国最大的可再生能源开发平台，增长更快但也更依赖税收抵免和融资环境。和纯电力公司一样，它们受益于数据中心和电气化带来的负荷增长，同时对利率敏感。核心争论是可再生能源政策变化、居民电价压力和大规模投资的融资方式。',
      'Multi-utilities run both electric and gas operations (some also develop renewables or infrastructure), but remain regulated regional monopolies whose profits come from rate base and allowed returns. Companies like NextEra also own the largest US renewables development platform, which grows faster but relies more on tax credits and financing conditions. Like pure electric utilities, they benefit from load growth from data centers and electrification and are rate-sensitive. The key debate is renewables policy changes, pressure on customer bills and how huge investment programs get funded.',
    ),
    logic: [
      tx('电和气两张网都是受监管资产，按费率基数赚核定回报。', 'Both electric and gas networks are regulated assets earning allowed returns on rate base.'),
      tx('业务分散在多个州和多种能源，收入更平稳。', 'Diversification across states and energy types smooths earnings.'),
      tx('负荷增长和电网投资加快费率基数增长。', 'Load growth and grid investment speed up rate-base growth.'),
      tx('附带的可再生能源开发业务提供额外增长，但受政策和利率影响更大。', 'Attached renewables development adds growth but is more exposed to policy and rates.'),
    ],
    chain: {
      upstream: [
        { id: 'fuel', label: tx('燃料与天然气', 'Fuel & gas supply'), role: tx('发电燃料和配气气源', 'Generation fuel and distribution supply'), gics: '101020' },
        { id: 'equipment', label: tx('设备与可再生组件', 'Equipment & renewables'), role: tx('电网设备、光伏和储能', 'Grid gear, solar and storage'), gics: '201040', theme: 'solar' },
      ],
      core: [
        { id: 'multi', label: tx('综合公用事业', 'Multi-utilities'), role: tx('电力加燃气的受监管业务', 'Regulated electric plus gas businesses'), stocks: ['106.D', '106.SRE', '105.XEL', '106.ED'] },
        { id: 'renew-dev', label: tx('可再生能源开发平台', 'Renewables developer'), role: tx('风光储项目开发与长期合同', 'Wind, solar and storage with long contracts'), stocks: ['106.NEE'], theme: 'power-producers' },
      ],
      downstream: [
        { id: 'regulators', label: tx('州监管委员会', 'State commissions'), role: tx('核定电价、气价和投资', 'Approve rates and investment') },
      ],
      demand: [
        { id: 'customers', label: tx('居民、商业和工业用户', 'Residential, commercial & industrial'), role: tx('电费和燃气费的承担者', 'Pay power and gas bills') },
        { id: 'datacenters', label: tx('数据中心', 'Data centers'), role: tx('新增大负荷和长期购电', 'New large loads and long-term power purchases'), stocks: CLOUDS, theme: 'data-centers' },
      ],
      edges: [
        { from: 'fuel', to: 'multi', label: tx('燃料与气源', 'Fuel and gas') },
        { from: 'equipment', to: 'multi', label: tx('设备', 'Equipment') },
        { from: 'equipment', to: 'renew-dev', label: tx('组件与储能', 'Panels and storage') },
        { from: 'multi', to: 'regulators', label: tx('费率申请', 'Rate cases') },
        { from: 'regulators', to: 'customers', label: tx('核定价格', 'Approved rates') },
        { from: 'renew-dev', to: 'datacenters', label: tx('长期购电协议', 'Long-term power deals') },
      ],
    },
    drivers: [
      tx('数据中心和电气化带来的负荷增长。', 'Load growth from data centers and electrification.'),
      tx('电网和燃气管网更新扩大费率基数。', 'Grid and gas-network upgrades expanding rate base.'),
      tx('科技公司对清洁电力的长期采购。', 'Long-term clean power purchases by tech companies.'),
      tx('利率下降降低融资成本。', 'Lower rates reducing funding costs.'),
    ],
    risks: [
      tx('可再生能源税收抵免等政策收紧。', 'Tighter renewables tax credits and related policy.'),
      tx('利率上升压估值、抬融资成本。', 'Higher rates hitting valuations and funding costs.'),
      tx('电价上涨带来的监管和政治压力。', 'Regulatory and political pressure from rising bills.'),
      tx('大规模增发股票稀释每股收益。', 'Large equity issuance diluting earnings per share.'),
    ],
    watch: [
      tx('10 年期美债收益率', '10-year US Treasury yield'),
      tx('资本开支计划和每股收益增速指引', 'Capex plans and EPS growth guidance'),
      tx('可再生能源税收抵免政策变化', 'Changes to renewables tax credit policy'),
      tx('NextEra 新签可再生能源和储能合同量', 'New renewables and storage contract signings at NextEra'),
    ],
  },

  '551040': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx('老旧管网更换和并购小水务带来的费率基数增长，以及利率水平。', 'Rate-base growth from replacing aging pipes and buying small water systems, plus the level of interest rates.'),
    summary: tx(
      '水务公司为居民和企业供水和处理污水，是最典型的受监管垄断：需求几乎不受经济影响，水费由州监管核定。美国水管网老化严重，更换和达标（例如去除 PFAS“永久化学品”）需要长期大量投资，这就是费率基数稳定增长的来源；龙头还通过收购市政小水厂扩张。上市公司少，估值通常高于电力公司，对利率非常敏感。核心争论是水费上涨的可承受性，以及 PFAS 治理成本能否全部纳入费率。',
      'Water utilities supply drinking water and treat wastewater for homes and businesses, the purest regulated monopoly: demand barely depends on the economy and rates are set by state commissions. US water networks are badly aging, and replacement plus compliance (such as removing PFAS "forever chemicals") need large, long investment, which is the source of steady rate-base growth; leaders also expand by buying municipal systems. Few companies are listed, they usually trade above electric utilities, and they are very rate-sensitive. The key debate is bill affordability and whether PFAS treatment costs can all be recovered in rates.',
    ),
    logic: [
      tx('供水需求刚性，水务是受监管的区域垄断。', 'Water demand is inelastic and water utilities are regulated regional monopolies.'),
      tx('老旧管网更换和水质达标需要持续投资，费率基数稳定增长。', 'Pipe replacement and water-quality compliance require steady investment and grow the rate base.'),
      tx('美国大量水系统由市政小规模运营，上市公司通过收购扩张。', 'Many US systems are small and municipal, so listed companies grow by acquisition.'),
      tx('增长稳定、风险低，估值主要由利率决定。', 'Growth is steady and risk low, so valuation is set mainly by interest rates.'),
    ],
    chain: {
      upstream: [
        { id: 'pipes-equip', label: tx('管材、水泵与处理设备', 'Pipes, pumps & treatment'), role: tx('管网更换和水处理设备', 'Network replacement and treatment equipment'), gics: '201060' },
        { id: 'chemicals', label: tx('水处理化学品', 'Treatment chemicals'), role: tx('消毒和净化', 'Disinfection and purification'), gics: '151010', stocks: ['106.ECL'] },
      ],
      core: [
        { id: 'water', label: tx('受监管水务公司', 'Regulated water utilities'), role: tx('供水和污水处理，按核定回报赚钱', 'Water and wastewater earning an allowed return'), stocks: ['106.AWK', '106.WTRG', '106.AWR', '106.CWT', '105.HTO'] },
      ],
      downstream: [
        { id: 'regulators', label: tx('州监管委员会', 'State commissions'), role: tx('核定水费和投资回收', 'Approve rates and investment recovery') },
        { id: 'municipal', label: tx('市政水系统', 'Municipal systems'), role: tx('潜在收购对象', 'Potential acquisition targets') },
      ],
      demand: [
        { id: 'households', label: tx('居民与企业', 'Households & businesses'), role: tx('刚性用水需求', 'Inelastic water demand') },
      ],
      edges: [
        { from: 'pipes-equip', to: 'water', label: tx('管网与设备', 'Pipes and equipment') },
        { from: 'chemicals', to: 'water', label: tx('处理药剂', 'Chemicals') },
        { from: 'water', to: 'regulators', label: tx('费率申请', 'Rate cases') },
        { from: 'water', to: 'municipal', label: tx('收购', 'Acquisitions') },
        { from: 'regulators', to: 'households', label: tx('核定水费', 'Approved rates') },
      ],
    },
    drivers: [
      tx('老旧管网更换和 PFAS 等水质新规带来长期投资需求。', 'Aging pipes and new water-quality rules such as PFAS limits driving long-term investment.'),
      tx('收购市政小水厂扩大用户基础。', 'Acquiring small municipal systems to grow the customer base.'),
      tx('利率下降提升估值。', 'Falling rates lifting valuations.'),
    ],
    risks: [
      tx('利率上升对高估值的水务股冲击明显。', 'Rising rates hitting highly valued water stocks hard.'),
      tx('水费上涨引发可承受性担忧，监管压低回报。', 'Affordability concerns over rising bills leading regulators to trim returns.'),
      tx('干旱和极端天气影响供水和运营成本。', 'Drought and extreme weather affecting supply and operating costs.'),
    ],
    watch: [
      tx('10 年期美债收益率', '10-year US Treasury yield'),
      tx('主要州的水务费率案结果', 'Water rate case outcomes in key states'),
      tx('EPA PFAS 标准的执行进度', 'EPA PFAS standard implementation timeline'),
      tx('美国水务等公司的收购进展和费率基数增速', 'Acquisition activity and rate-base growth at American Water and peers'),
    ],
  },

  '551050': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('批发电价、容量电价与燃料成本之差，以及能否签下长期购电合同。', 'Wholesale power and capacity prices minus fuel costs, and the ability to sign long-term power contracts.'),
    summary: tx(
      '独立发电商和可再生电力公司不受费率管制，把电卖到批发市场或通过长期合同卖给大客户，利润取决于电价、容量价格和燃料成本。过去电力过剩、电价低迷，这个行业不被看好；数据中心带来的新增负荷让电力供需偏紧，批发和容量电价上升，拥有核电和燃气电厂的公司可以和科技公司签长期合同，估值大幅提升。可再生电力公司靠长期合同和税收抵免，更像利率敏感资产。核心争论是电价高位能维持多久、新电厂多快建成，以及监管是否限制大客户直接从电厂购电。',
      'Independent power producers and renewable generators are not rate-regulated; they sell into wholesale markets or under long-term contracts to large buyers, so profits depend on power prices, capacity prices and fuel costs. When power was oversupplied and cheap, the industry was out of favor; new data center load has tightened supply and lifted wholesale and capacity prices, and owners of nuclear and gas plants can sign long contracts with tech companies, sharply raising valuations. Renewable producers rely on long contracts and tax credits and behave more like rate-sensitive assets. The key debate is how long high prices last, how fast new plants get built, and whether regulators limit direct sales from plants to large customers.',
    ),
    logic: [
      tx('发电商在批发市场卖电，电价由供需和边际燃气成本决定。', 'Generators sell into wholesale markets where prices are set by supply, demand and marginal gas cost.'),
      tx('数据中心负荷增长而新电厂建设慢，供需偏紧推高电价和容量价格。', 'Data center load grows faster than new plants get built, tightening supply and raising energy and capacity prices.'),
      tx('现役核电和燃气电厂变得稀缺，可以和科技公司签长期合同锁定溢价。', 'Existing nuclear and gas plants become scarce and can lock in premiums with tech companies under long contracts.'),
      tx('长期合同把波动的电价收入变成稳定现金流，提升估值。', 'Long contracts turn volatile market revenue into steady cash flow and raise valuations.'),
      tx('可再生电力依赖税收抵免和低利率，和传统发电商驱动不同。', 'Renewable producers depend on tax credits and low rates, unlike conventional generators.'),
    ],
    chain: {
      upstream: [
        { id: 'fuel', label: tx('天然气与铀', 'Gas & uranium'), role: tx('燃料成本决定发电边际成本', 'Fuel sets marginal generation cost'), gics: '101020', stocks: ['106.EQT', '106.CCJ'] },
        { id: 'gen-equip', label: tx('发电设备', 'Generation equipment'), role: tx('燃气轮机、光伏组件和储能', 'Gas turbines, solar panels and storage'), gics: '201040', stocks: ['106.GEV', '105.FSLR'], theme: 'grid-equipment' },
      ],
      core: [
        { id: 'ipp', label: tx('独立发电商', 'Independent power producers'), role: tx('核电和燃气电厂，赚市场电价', 'Nuclear and gas plants earning market prices'), stocks: ['106.VST', '106.NRG', '105.TLN', '105.CEG'], theme: 'power-producers' },
        { id: 'renewables', label: tx('可再生电力', 'Renewable electricity'), role: tx('风光水和地热，长期合同', 'Wind, solar, hydro and geothermal on long contracts'), stocks: ['106.BEP', '106.CWEN', '106.ORA'], theme: 'solar' },
      ],
      downstream: [
        { id: 'wholesale', label: tx('批发电力市场', 'Wholesale markets'), role: tx('PJM、ERCOT 等电力市场和容量拍卖', 'PJM, ERCOT and capacity auctions') },
        { id: 'utilities', label: tx('电力公司', 'Electric utilities'), role: tx('购电后配送给用户', 'Buy power and deliver it to customers'), gics: '551010' },
      ],
      demand: [
        { id: 'tech', label: tx('科技公司与数据中心', 'Tech companies & data centers'), role: tx('为稳定电力签长期合同', 'Sign long contracts for reliable power'), stocks: CLOUDS, theme: 'data-centers' },
        { id: 'end-users', label: tx('居民与工商业用户', 'Homes & businesses'), role: tx('最终电费承担者', 'Ultimately pay the bill') },
      ],
      edges: [
        { from: 'fuel', to: 'ipp', label: tx('燃料', 'Fuel') },
        { from: 'gen-equip', to: 'renewables', label: tx('组件与设备', 'Equipment') },
        { from: 'ipp', to: 'wholesale', label: tx('电量与容量', 'Energy and capacity') },
        { from: 'ipp', to: 'tech', label: tx('长期购电协议', 'Long-term power deals') },
        { from: 'renewables', to: 'utilities', label: tx('长期购电合同', 'Power purchase agreements') },
        { from: 'wholesale', to: 'utilities', label: tx('批发电力', 'Wholesale power') },
        { from: 'utilities', to: 'end-users', label: tx('配电', 'Delivery') },
      ],
    },
    drivers: [
      tx('数据中心负荷增长让电力供需偏紧。', 'Data center load growth tightening power supply.'),
      tx('PJM 等市场容量拍卖价格上升。', 'Higher capacity auction prices in PJM and other markets.'),
      tx('科技公司与核电、燃气电厂签长期购电协议。', 'Tech companies signing long-term deals with nuclear and gas plants.'),
      tx('老旧煤电退役而新建电源审批和设备交期慢。', 'Coal retirements while new builds face slow approvals and long equipment lead times.'),
    ],
    risks: [
      tx('电价和容量价格高位引发监管干预或价格上限。', 'High power and capacity prices drawing regulatory intervention or caps.'),
      tx('监管限制电厂直接向数据中心供电（表后接入）。', 'Regulators restricting behind-the-meter supply from plants to data centers.'),
      tx('新电厂大量建成或数据中心需求不及预期，电价回落。', 'A wave of new plants or weaker data center demand pushing prices back down.'),
      tx('可再生能源税收抵免收紧、利率上升冲击可再生电力。', 'Tighter renewables tax credits and higher rates hurting renewable producers.'),
    ],
    watch: [
      tx('PJM 容量拍卖结果', 'PJM capacity auction results'),
      tx('ERCOT、PJM 远期电价', 'ERCOT and PJM forward power prices'),
      tx('Henry Hub 天然气价格', 'Henry Hub natural gas price'),
      tx('发电商与科技公司新签的购电协议', 'New power deals between generators and tech companies'),
      tx('FERC 对表后接入和大负荷并网的规定', 'FERC rules on co-location and large-load interconnection'),
    ],
  },
}
