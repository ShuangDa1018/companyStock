import { findNode, type GicsNode } from './gics'
import { type Text } from './stocks'

/**
 * 投资主题，分三层：主线 → 主题 → 环节（环节在各主题的分析里，见 themeAnalysis.ts）。
 *
 * 主线（MAINLINES）是驱动变化的力量（AI 资本开支、用电增长、地缘与发射成本……），不是行业；
 * 主线里的主题就是这条主线产业链上的环节，flow 写它们之间的上下游（只连真实的供需关系）。
 * 主线之间的少数联系写在 CROSS_LINKS，全景图上悬停才显示。
 *
 * 主题 = 一个持续多年的结构性变化 + 受益的产业链。和 GICS 是两套口径：一个主题可以横跨多个 GICS 子行业，
 * 同一家公司也可以出现在多个主题里。gics 只填主题“核心业务”所在的 8 位子行业，不要因为某只成分股恰好被
 * GICS 归在别处就把那个子行业也写进来（例如 First Solar 归在半导体）：GICS 页会按这里反查“相关主题”。
 *
 * id 会进 URL（/sectors/themes/:id），定了之后别轻易改；改名或合并时在 ALIASES 里把旧 id 指向新 id。
 */

export type ThemeGroupId =
  | 'ai-infra'
  | 'ai-software'
  | 'power'
  | 'physical-ai'
  | 'space-defense'
  | 'resources'
  | 'health'
  | 'digital-finance'
  | 'entertainment'

/** 早期验证 / 加速渗透 / 成熟兑现 */
export type ThemeStage = 'early' | 'scaling' | 'mature'

export type Theme = {
  id: string
  /** 所属主线 */
  group: ThemeGroupId
  name: Text
  desc: Text
  /** 一句话：这个环节靠什么增长 */
  driver: Text
  stage: ThemeStage
  stocks: string[]
  gics: string[]
}

export type Mainline = {
  id: ThemeGroupId
  name: Text
  /** 一句话投资逻辑 */
  thesis: Text
  /** 主题按产业链从上游到下游排列 */
  themes: string[]
  /** 主线内部的上下游：[上游, 下游, 说明] */
  flow: [string, string, Text][]
  /** 不在主链上的旁支（如早期技术），画在主链下方 */
  branch?: string[]
}

const tx = (zh: string, en: string): Text => ({ zh, en })

export const MAINLINES: Mainline[] = [
  {
    id: 'ai-infra',
    name: tx('AI 算力基建', 'AI Infrastructure'),
    thesis: tx('云厂商和大模型公司的资本开支，沿设备、芯片、存储、网络、整机一路传到数据中心。', 'Capex from clouds and model labs flows through equipment, chips, memory, networking and servers into data centers.'),
    themes: ['semi-equipment', 'ai-compute', 'ai-memory', 'ai-connectivity', 'ai-servers', 'data-centers'],
    flow: [
      ['semi-equipment', 'ai-compute', tx('先进制程与封装', 'Leading-edge wafers and packaging')],
      ['semi-equipment', 'ai-memory', tx('存储扩产设备', 'Memory capacity tools')],
      ['ai-compute', 'ai-servers', tx('加速芯片', 'Accelerators')],
      ['ai-memory', 'ai-servers', tx('HBM 与 SSD', 'HBM and SSDs')],
      ['ai-connectivity', 'ai-servers', tx('交换、互联与光模块', 'Switching, interconnect and optics')],
      ['ai-servers', 'data-centers', tx('整柜上架', 'Racks deployed')],
    ],
    branch: ['quantum-computing'],
  },
  {
    id: 'ai-software',
    name: tx('AI 软件与应用', 'AI Software & Applications'),
    thesis: tx('模型能力提升后，企业把 AI 做进数据、流程和广告投放，收入从卖席位转向按用量收费。', 'As models improve, companies build AI into data, workflows and ad targeting, shifting revenue from seats toward usage.'),
    themes: ['cloud-computing', 'data-platforms', 'ai-applications', 'cybersecurity', 'digital-ads'],
    flow: [
      ['cloud-computing', 'data-platforms', tx('算力与模型', 'Compute and models')],
      ['data-platforms', 'ai-applications', tx('数据与 Agent 底座', 'Data and agent foundations')],
      ['cloud-computing', 'cybersecurity', tx('云上安全', 'Cloud security')],
      ['cloud-computing', 'digital-ads', tx('推荐模型算力', 'Compute for ad models')],
    ],
  },
  {
    id: 'power',
    name: tx('电力与电网', 'Power & Grid'),
    thesis: tx('数据中心、制造回流和电气化让美国用电重新增长，发电和电网成了瓶颈。', 'Data centers, reshoring and electrification are lifting US power demand again, making generation and the grid the bottleneck.'),
    themes: ['nuclear', 'grid-equipment', 'solar', 'power-producers'],
    flow: [
      ['nuclear', 'power-producers', tx('核燃料与新机组', 'Fuel and new reactors')],
      ['grid-equipment', 'power-producers', tx('燃机与输变电', 'Turbines and grid gear')],
      ['solar', 'power-producers', tx('新能源装机', 'Renewable capacity')],
    ],
  },
  {
    id: 'physical-ai',
    name: tx('物理 AI', 'Physical AI'),
    thesis: tx('AI 从屏幕走进机器：端侧芯片和传感让机器人、汽车能自己感知和决策。', 'AI moves from screens into machines: on-device chips and sensors let robots and cars perceive and decide on their own.'),
    themes: ['edge-ai', 'robotics', 'autonomous-driving'],
    flow: [
      ['edge-ai', 'robotics', tx('端侧芯片与模型', 'On-device chips and models')],
      ['edge-ai', 'autonomous-driving', tx('车载芯片', 'In-car chips')],
    ],
  },
  {
    id: 'space-defense',
    name: tx('太空与国防', 'Space & Defense'),
    thesis: tx('发射成本下降让卫星组网变得可行，地缘紧张推高国防预算向无人化、软件化倾斜。', 'Cheaper launches make satellite constellations viable, while geopolitics pushes defense budgets toward drones and software.'),
    themes: ['commercial-space', 'satellite-internet', 'defense-tech'],
    flow: [
      ['commercial-space', 'satellite-internet', tx('发射与造星', 'Launch and satellites')],
      ['commercial-space', 'defense-tech', tx('军用发射与卫星', 'Military launch and satellites')],
    ],
  },
  {
    id: 'resources',
    name: tx('资源与硬资产', 'Resources & Hard Assets'),
    thesis: tx('电气化拉动铜和锂，供应链安全推高稀土的战略价值，央行购金支撑黄金。', 'Electrification pulls on copper and lithium, supply security raises the value of rare earths, and central-bank buying supports gold.'),
    themes: ['copper', 'lithium', 'rare-earths', 'gold'],
    flow: [],
  },
  {
    id: 'health',
    name: tx('医疗创新', 'Health Innovation'),
    thesis: tx('新一代药物、基因疗法和手术工具打开新的治疗市场，AI 加快研发和诊断。', 'New drug classes, gene therapies and surgical tools open new treatment markets, while AI speeds up discovery and diagnosis.'),
    themes: ['glp1', 'gene-editing', 'surgical-robots', 'ai-healthcare'],
    flow: [],
  },
  {
    id: 'digital-finance',
    name: tx('数字金融', 'Digital Finance'),
    thesis: tx('交易、存款和支付搬到手机和链上，互联网券商与加密基础设施分走传统金融的份额。', 'Trading, deposits and payments move to phones and blockchains, letting online brokers and crypto rails take share from incumbents.'),
    themes: ['online-brokers', 'crypto', 'stablecoins'],
    flow: [
      ['online-brokers', 'crypto', tx('零售交易入口', 'Retail trading access')],
      ['crypto', 'stablecoins', tx('链上结算货币', 'On-chain settlement money')],
    ],
  },
  {
    id: 'entertainment',
    name: tx('数字娱乐与体验', 'Digital Entertainment & Experiences'),
    thesis: tx('时间流向游戏和流媒体，消费预算从买东西转向旅行和体验。', 'Attention shifts to games and streaming, and spending shifts from goods toward travel and experiences.'),
    themes: ['gaming', 'streaming', 'travel'],
    flow: [],
  },
]

/** 主线之间的联系：[上游主题, 下游主题, 说明]，全景图悬停时显示 */
export const CROSS_LINKS: [string, string, Text][] = [
  ['power-producers', 'data-centers', tx('数据中心用电', 'Data-center power')],
  ['grid-equipment', 'data-centers', tx('配电与散热设备', 'Power and cooling gear')],
  ['data-centers', 'cloud-computing', tx('机房与算力', 'Capacity and compute')],
  ['ai-compute', 'edge-ai', tx('芯片架构与训练', 'Chip designs and training')],
  ['copper', 'grid-equipment', tx('电网用铜', 'Copper for grids')],
  ['lithium', 'autonomous-driving', tx('电动车电池', 'EV batteries')],
  ['rare-earths', 'robotics', tx('永磁电机', 'Permanent-magnet motors')],
  ['rare-earths', 'defense-tech', tx('军工永磁与供应链安全', 'Defense magnets and supply security')],
  ['cloud-computing', 'ai-healthcare', tx('模型与算力', 'Models and compute')],
]

/** 合并或改名前的旧 id → 新 id，旧链接自动跳转 */
export const ALIASES: Record<string, string> = {
  'optical-modules': 'ai-connectivity',
  'ai-power': 'grid-equipment',
  'data-center-power': 'power-producers',
}

export const STAGE_LABEL: Record<ThemeStage, Text> = {
  early: tx('早期验证', 'Early'),
  scaling: tx('加速渗透', 'Scaling'),
  mature: tx('成熟兑现', 'Mature'),
}

export const THEMES: Theme[] = [
  // AI 算力基建
  {
    id: 'semi-equipment',
    group: 'ai-infra',
    name: tx('半导体设备与代工', 'Chip Equipment & Foundry'),
    desc: tx('光刻、刻蚀、沉积、检测设备，以及承接先进芯片的晶圆代工和先进封装。', 'Lithography, etch, deposition and inspection tools, plus the foundries and advanced packaging that build leading-edge chips.'),
    driver: tx('先进制程和先进封装扩产', 'Expansion of leading-edge nodes and advanced packaging'),
    stage: 'mature',
    stocks: ['105.ASML', '106.TSM', '105.AMAT', '105.LRCX', '105.KLAC'],
    gics: ['45301010', '45301020'],
  },
  {
    id: 'ai-compute',
    group: 'ai-infra',
    name: tx('AI 芯片', 'AI Chips'),
    desc: tx('训练和运行大模型的加速芯片：通用 GPU 和为云厂商定制的 ASIC，以及背后的芯片架构授权。', 'Accelerators that train and run large models: merchant GPUs, custom ASICs built for clouds, and the chip IP behind them.'),
    driver: tx('云厂商和大模型公司的资本开支', 'Capex from clouds and model labs'),
    stage: 'scaling',
    stocks: ['105.NVDA', '105.AMD', '105.AVGO', '105.MRVL', '105.ARM'],
    gics: ['45301020'],
  },
  {
    id: 'ai-memory',
    group: 'ai-infra',
    name: tx('AI 存储', 'AI Memory & Storage'),
    desc: tx('AI 服务器对高带宽内存（HBM）、企业级 SSD 和大容量硬盘的需求。', 'Demand from AI servers for high-bandwidth memory (HBM), enterprise SSDs and high-capacity hard drives.'),
    driver: tx('每颗加速芯片搭载的 HBM 越来越多，推理带动数据存储', 'More HBM per accelerator, and inference driving data storage'),
    stage: 'scaling',
    stocks: ['105.MU', '105.SNDK', '105.WDC', '105.STX'],
    gics: ['45301020', '45202030'],
  },
  {
    id: 'ai-connectivity',
    group: 'ai-infra',
    name: tx('AI 网络与光互联', 'AI Networking & Optics'),
    desc: tx('把成千上万颗加速芯片连成集群的交换芯片、互联芯片、有源电缆、光模块与数据中心交换机。', 'Switch and interconnect chips, active cables, optical modules and switches that tie thousands of accelerators into one cluster.'),
    driver: tx('集群规模扩大和网络速率升级', 'Bigger clusters and faster network generations'),
    stage: 'scaling',
    stocks: ['106.ANET', '105.ALAB', '105.CRDO', '106.COHR', '105.LITE', '106.FN', '106.CIEN'],
    gics: ['45201020', '45301020', '45203015'],
  },
  {
    id: 'ai-servers',
    group: 'ai-infra',
    name: tx('AI 服务器与液冷', 'AI Servers & Cooling'),
    desc: tx('把芯片、内存、网络组装成整机和整柜交付的厂商，以及高密度机柜需要的供电与液冷。', 'Vendors that assemble chips, memory and networking into servers and racks, plus the power and liquid cooling dense racks need.'),
    driver: tx('整柜方案普及，单柜功率上升带动液冷', 'Rack-scale systems and rising rack power that require liquid cooling'),
    stage: 'scaling',
    stocks: ['106.DELL', '105.SMCI', '106.HPE', '106.VRT'],
    gics: ['45202030', '20104010'],
  },
  {
    id: 'data-centers',
    group: 'ai-infra',
    name: tx('数据中心与 GPU 云', 'Data Centers & GPU Clouds'),
    desc: tx('出租机房、电力和互联的数据中心运营商，以及专门出租 GPU 算力的新兴云厂商。', 'Operators leasing space, power and interconnection, plus neoclouds that rent out GPU capacity.'),
    driver: tx('有电力保障的机房供不应求', 'Scarce data-center capacity with secured power'),
    stage: 'scaling',
    stocks: ['105.EQIX', '106.DLR', '105.CRWV', '105.NBIS'],
    gics: ['60108050', '45102030'],
  },
  {
    id: 'quantum-computing',
    group: 'ai-infra',
    name: tx('量子计算', 'Quantum Computing'),
    desc: tx('离子阱、超导、退火等不同路线的量子计算公司，仍处在早期商业化阶段。', 'Trapped-ion, superconducting and annealing approaches to quantum computing — still early in commercialization.'),
    driver: tx('纠错技术突破和政府、科研订单', 'Error-correction progress and government and research orders'),
    stage: 'early',
    stocks: ['106.IONQ', '105.RGTI', '105.QBTS', '106.IBM', '105.GOOGL'],
    gics: ['45202030'],
  },
  // AI 软件与应用
  {
    id: 'cloud-computing',
    group: 'ai-software',
    name: tx('云平台与大模型', 'Cloud Platforms & Models'),
    desc: tx('提供算力、模型和开发工具的大型云平台，是 AI 应用落地的底座。', 'Hyperscale clouds offering compute, models and developer tools — the base layer for AI applications.'),
    driver: tx('AI 工作负载上云和模型调用量', 'AI workloads moving to the cloud and model usage'),
    stage: 'mature',
    stocks: ['105.MSFT', '105.AMZN', '105.GOOGL', '106.ORCL', '105.META'],
    gics: ['45103020', '45102030'],
  },
  {
    id: 'data-platforms',
    group: 'ai-software',
    name: tx('数据与 AI 平台', 'Data & AI Platforms'),
    desc: tx('数据仓库、数据库、可观测性与决策平台，帮企业把自己的数据接到 AI 上。', 'Data warehouses, databases, observability and decision platforms that connect a company’s own data to AI.'),
    driver: tx('企业要把自有数据喂给模型和 Agent', 'Companies feeding their own data to models and agents'),
    stage: 'scaling',
    stocks: ['105.PLTR', '106.SNOW', '105.MDB', '105.DDOG'],
    gics: ['45103010', '45103020'],
  },
  {
    id: 'ai-applications',
    group: 'ai-software',
    name: tx('企业 AI 应用', 'Enterprise AI Apps'),
    desc: tx('把大模型做进业务流程、客服、设计和财税等场景的企业软件。', 'Enterprise software that builds models into workflows, service, design and finance tasks.'),
    driver: tx('AI Agent 替代人工流程、按用量收费', 'AI agents replacing manual work and usage-based pricing'),
    stage: 'early',
    stocks: ['106.NOW', '106.CRM', '105.ADBE', '105.INTU'],
    gics: ['45103010'],
  },
  {
    id: 'cybersecurity',
    group: 'ai-software',
    name: tx('网络安全', 'Cybersecurity'),
    desc: tx('终端、网络、云与身份安全，企业预算里较刚性的一块。', 'Endpoint, network, cloud and identity security — one of the stickier lines in IT budgets.'),
    driver: tx('上云、AI 带来的新攻击面和安全平台整合', 'New attack surfaces from cloud and AI, and platform consolidation'),
    stage: 'mature',
    stocks: ['105.CRWD', '105.PANW', '105.FTNT', '105.ZS', '106.NET'],
    gics: ['45103020'],
  },
  {
    id: 'digital-ads',
    group: 'ai-software',
    name: tx('AI 广告与推荐', 'AI Ads & Recommendations'),
    desc: tx('搜索、社交、应用内与程序化广告，AI 推荐和自动投放提升了广告回报。', 'Search, social, in-app and programmatic ads, where AI targeting and automated buying lift returns.'),
    driver: tx('AI 提升投放回报，广告主加预算', 'Better AI-driven returns drawing more ad budget'),
    stage: 'mature',
    stocks: ['105.META', '105.GOOGL', '105.APP', '105.TTD', '106.RDDT'],
    gics: ['50203010', '50201010'],
  },
  // 电力与电网
  {
    id: 'nuclear',
    group: 'power',
    name: tx('核燃料与新型反应堆', 'Nuclear Fuel & New Reactors'),
    desc: tx('铀矿、铀浓缩，以及小型模块化反应堆（SMR）和核电部件。', 'Uranium mining and enrichment, plus small modular reactors (SMRs) and nuclear components.'),
    driver: tx('核电延寿、新建机组和燃料供应去俄化', 'Reactor life extensions, new builds and fuel supply shifting away from Russia'),
    stage: 'early',
    stocks: ['106.CCJ', '106.LEU', '107.UEC', '106.OKLO', '106.SMR', '106.BWXT'],
    gics: ['10102050', '20104020'],
  },
  {
    id: 'grid-equipment',
    group: 'power',
    name: tx('发电与电网设备', 'Generation & Grid Equipment'),
    desc: tx('燃气轮机、变压器、开关柜和输配电工程，电网扩容的“卖铲人”。', 'Gas turbines, transformers, switchgear and grid construction — the picks and shovels of grid expansion.'),
    driver: tx('新增发电装机和电网升级', 'New generating capacity and grid upgrades'),
    stage: 'scaling',
    stocks: ['106.GEV', '106.ETN', '106.PWR', '106.HUBB'],
    gics: ['20104010', '20104020', '20103010'],
  },
  {
    id: 'solar',
    group: 'power',
    name: tx('光伏与储能', 'Solar & Storage'),
    desc: tx('光伏组件、跟踪支架、逆变器和电池储能系统，受关税和补贴政策影响大。', 'Solar modules, trackers, inverters and battery storage — very sensitive to tariffs and subsidies.'),
    driver: tx('建设速度最快的新增电源，储能解决间歇性', 'The fastest new power to build, with storage covering intermittency'),
    stage: 'mature',
    stocks: ['105.FSLR', '105.NXT', '105.ENPH', '105.FLNC'],
    gics: ['20104010', '55105020'],
  },
  {
    id: 'power-producers',
    group: 'power',
    name: tx('核电与独立发电商', 'Nuclear & Independent Power Producers'),
    desc: tx('拥有核电和燃气电厂、与科技公司签长期购电协议的发电商。', 'Generators that own nuclear and gas plants and sign long-term power deals with tech companies.'),
    driver: tx('电价上涨和科技公司长期购电协议', 'Higher power prices and long-term deals with tech companies'),
    stage: 'scaling',
    stocks: ['105.CEG', '106.VST', '105.TLN', '106.NRG'],
    gics: ['55105010', '55101010'],
  },
  // 物理 AI
  {
    id: 'edge-ai',
    group: 'physical-ai',
    name: tx('端侧 AI 芯片与终端', 'Edge AI Chips & Devices'),
    desc: tx('在手机、电脑、汽车和机器人本机运行模型的芯片与终端。', 'Chips and devices that run models locally on phones, PCs, cars and robots.'),
    driver: tx('模型变小、端侧推理需求和换机周期', 'Smaller models, on-device inference and upgrade cycles'),
    stage: 'early',
    stocks: ['105.QCOM', '105.AAPL', '105.ARM'],
    gics: ['45301020', '45202030'],
  },
  {
    id: 'robotics',
    group: 'physical-ai',
    name: tx('机器人与工业自动化', 'Robotics & Automation'),
    desc: tx('人形机器人、仓储机器人与工业自动化。', 'Humanoid robots, warehouse robotics and factory automation.'),
    driver: tx('劳动力短缺、制造回流和机器人基础模型', 'Labor shortages, reshoring and robot foundation models'),
    stage: 'early',
    stocks: ['105.TSLA', '105.SYM', '106.ROK', '105.TER'],
    gics: ['20106020', '20104010'],
  },
  {
    id: 'autonomous-driving',
    group: 'physical-ai',
    name: tx('自动驾驶与 Robotaxi', 'Autonomous Driving & Robotaxis'),
    desc: tx('辅助驾驶、无人驾驶出租车（Robotaxi）及其芯片与出行平台。', 'Driver assistance and robotaxis, plus the chips and ride-hailing platforms around them.'),
    driver: tx('无人驾驶车队扩城和监管放开', 'Robotaxi fleets expanding to new cities and regulatory approvals'),
    stage: 'early',
    stocks: ['105.TSLA', '105.GOOGL', '106.UBER', '105.MBLY'],
    gics: ['25102010', '20304040'],
  },
  // 太空与国防
  {
    id: 'commercial-space',
    group: 'space-defense',
    name: tx('商业航天与发射', 'Commercial Space & Launch'),
    desc: tx('运载火箭与发射服务、卫星制造与遥感数据、月球着陆器。', 'Launch vehicles and services, satellite manufacturing and Earth imaging, and lunar landers.'),
    driver: tx('可复用火箭降低成本，政府和国防订单', 'Reusable rockets cutting costs, plus government and defense orders'),
    stage: 'scaling',
    stocks: ['105.RKLB', '105.FLY', '105.LUNR', '106.PL'],
    gics: ['20101010'],
  },
  {
    id: 'satellite-internet',
    group: 'space-defense',
    name: tx('卫星通信', 'Satellite Communications'),
    desc: tx('低轨卫星宽带、手机直连卫星和卫星频谱。', 'Low-earth-orbit broadband, direct-to-phone satellite service and satellite spectrum.'),
    driver: tx('手机直连卫星和偏远地区宽带', 'Direct-to-phone service and broadband for remote areas'),
    stage: 'early',
    stocks: ['105.ASTS', '105.IRDM', '105.SATS', '105.GSAT'],
    gics: ['50101010', '50201030'],
  },
  {
    id: 'defense-tech',
    group: 'space-defense',
    name: tx('国防科技与无人机', 'Defense Tech & Drones'),
    desc: tx('无人机、反无人机系统与军用软件。', 'Drones, counter-drone systems and defense software.'),
    driver: tx('国防预算转向无人化和软件', 'Defense budgets shifting toward drones and software'),
    stage: 'scaling',
    stocks: ['105.PLTR', '105.AVAV', '105.KTOS'],
    gics: ['20101010'],
  },
  // 资源与硬资产
  {
    id: 'copper',
    group: 'resources',
    name: tx('铜', 'Copper'),
    desc: tx('电网、电动车与数据中心都离不开的铜。', 'Copper, needed for grids, EVs and data centers.'),
    driver: tx('电气化需求增长而新矿供给缓慢', 'Electrification demand outpacing slow new mine supply'),
    stage: 'mature',
    stocks: ['106.FCX', '106.SCCO', '106.TECK', '106.BHP'],
    gics: ['15104025'],
  },
  {
    id: 'lithium',
    group: 'resources',
    name: tx('锂与电池材料', 'Lithium & Battery Materials'),
    desc: tx('电池用锂的开采与加工，跟随电动车与储能需求。', 'Lithium mining and processing for batteries, tied to EV and energy-storage demand.'),
    driver: tx('电动车和储能装机，价格周期决定盈利', 'EV and storage demand, with the price cycle setting profits'),
    stage: 'mature',
    stocks: ['106.ALB', '106.SQM'],
    gics: ['15101050'],
  },
  {
    id: 'rare-earths',
    group: 'resources',
    name: tx('稀土与关键矿产', 'Rare Earths & Critical Minerals'),
    desc: tx('稀土开采、分离与永磁体，关系到电机和国防供应链安全。', 'Rare-earth mining, separation and magnets — key to motors and defense supply chains.'),
    driver: tx('供应链安全和政府扶持', 'Supply-chain security and government support'),
    stage: 'early',
    stocks: ['106.MP', '105.USAR'],
    gics: ['15104020'],
  },
  {
    id: 'gold',
    group: 'resources',
    name: tx('黄金与贵金属', 'Gold & Precious Metals'),
    desc: tx('金矿公司与贵金属流权公司，股价对金价有放大作用。', 'Gold miners and precious-metals streamers, whose shares tend to amplify moves in the gold price.'),
    driver: tx('央行购金、实际利率和避险需求', 'Central-bank buying, real rates and safe-haven demand'),
    stage: 'mature',
    stocks: ['106.NEM', '106.AEM', '106.WPM', '106.KGC'],
    gics: ['15104030'],
  },
  // 医疗创新
  {
    id: 'glp1',
    group: 'health',
    name: tx('减重与代谢', 'Obesity & Metabolic Drugs'),
    desc: tx('GLP-1 类减重与糖尿病药物，以及口服、长效的新一代候选药。', 'GLP-1 obesity and diabetes drugs, and next-generation oral and long-acting candidates.'),
    driver: tx('适应症扩展、医保覆盖和产能', 'New indications, insurance coverage and manufacturing capacity'),
    stage: 'scaling',
    stocks: ['106.LLY', '106.NVO', '105.AMGN', '105.VKTX'],
    gics: ['35202010', '35201010'],
  },
  {
    id: 'gene-editing',
    group: 'health',
    name: tx('基因与细胞疗法', 'Gene & Cell Therapy'),
    desc: tx('CRISPR、碱基编辑等直接修改基因的疗法。', 'Therapies that edit DNA directly, such as CRISPR and base editing.'),
    driver: tx('获批疗法的放量和体内编辑的临床进展', 'Uptake of approved therapies and in-vivo editing trials'),
    stage: 'early',
    stocks: ['105.CRSP', '105.VRTX', '105.NTLA', '105.BEAM'],
    gics: ['35201010'],
  },
  {
    id: 'surgical-robots',
    group: 'health',
    name: tx('手术机器人', 'Surgical Robotics'),
    desc: tx('微创手术与骨科手术机器人，按装机量加耗材收费。', 'Robots for minimally invasive and orthopedic surgery, sold as systems plus recurring instruments.'),
    driver: tx('装机量和单台手术量增长', 'Installed base and procedures per system'),
    stage: 'mature',
    stocks: ['105.ISRG', '106.SYK', '106.MDT'],
    gics: ['35101010'],
  },
  {
    id: 'ai-healthcare',
    group: 'health',
    name: tx('AI 医疗与制药', 'AI in Health Care & Drug Discovery'),
    desc: tx('用 AI 做诊断、医学影像、精准医疗数据和新药发现。', 'AI for diagnostics, medical imaging, precision-medicine data and drug discovery.'),
    driver: tx('药企研发外包和医院数字化', 'Pharma R&D partnerships and hospital digitization'),
    stage: 'early',
    stocks: ['105.TEM', '105.GEHC', '105.RXRX', '105.SDGR'],
    gics: ['35103010', '35101010'],
  },
  // 数字金融
  {
    id: 'online-brokers',
    group: 'digital-finance',
    name: tx('互联网券商', 'Online Brokers'),
    desc: tx('手机开户交易的互联网券商和数字银行，靠年轻用户和资产迁移增长。', 'App-based brokers and digital banks growing with younger investors and asset transfers.'),
    driver: tx('年轻投资者资产增长和产品扩张', 'Growing assets of younger investors and new products'),
    stage: 'mature',
    stocks: ['105.HOOD', '105.IBKR', '106.SCHW', '105.SOFI'],
    gics: ['40203020'],
  },
  {
    id: 'crypto',
    group: 'digital-finance',
    name: tx('加密资产', 'Crypto'),
    desc: tx('加密货币交易所、矿企与持币公司，股价与比特币高度相关。', 'Crypto exchanges, miners and bitcoin-treasury companies — highly correlated with bitcoin.'),
    driver: tx('币价、交易量和监管明确', 'Coin prices, trading volume and regulatory clarity'),
    stage: 'scaling',
    stocks: ['105.COIN', '105.MSTR', '105.MARA', '105.RIOT'],
    gics: ['40203040', '45103020'],
  },
  {
    id: 'stablecoins',
    group: 'digital-finance',
    name: tx('稳定币与链上支付', 'Stablecoins & On-Chain Payments'),
    desc: tx('与美元挂钩的链上货币，及其发行方、交易与支付通道。', 'Dollar-pegged on-chain money, its issuers and the exchanges and payment rails around it.'),
    driver: tx('稳定币规模扩大和支付场景落地', 'Stablecoin growth and real payment use'),
    stage: 'early',
    stocks: ['106.CRCL', '105.COIN', '106.V', '106.MA', '105.PYPL'],
    gics: ['40201060', '40203040'],
  },
  // 数字娱乐与体验
  {
    id: 'gaming',
    group: 'entertainment',
    name: tx('游戏与 UGC', 'Games & User-Generated Content'),
    desc: tx('主机、PC 与移动游戏发行商、游戏引擎和用户创作平台。', 'Console, PC and mobile publishers, game engines and user-generated game platforms.'),
    driver: tx('大作周期和用户创作平台的时长', 'Blockbuster release cycles and time spent on creator platforms'),
    stage: 'mature',
    stocks: ['105.TTWO', '106.RBLX', '106.U'],
    gics: ['50202020'],
  },
  {
    id: 'streaming',
    group: 'entertainment',
    name: tx('流媒体', 'Streaming'),
    desc: tx('视频和音乐订阅平台，靠会员涨价、广告和体育直播增长。', 'Video and music subscription platforms growing through price increases, ads and live sports.'),
    driver: tx('提价能力、广告套餐和行业整合', 'Pricing power, ad tiers and consolidation'),
    stage: 'mature',
    stocks: ['105.NFLX', '106.SPOT', '106.DIS'],
    gics: ['50202010'],
  },
  {
    id: 'travel',
    group: 'entertainment',
    name: tx('旅游出行', 'Travel'),
    desc: tx('在线旅游平台、短租、邮轮与酒店。', 'Online travel agencies, short-term rentals, cruises and hotels.'),
    driver: tx('体验消费偏好和国际出行恢复', 'Preference for experiences and international travel'),
    stage: 'mature',
    stocks: ['105.BKNG', '105.ABNB', '105.EXPE', '106.RCL'],
    gics: ['25301020'],
  },
]

const INDEX = new Map(THEMES.map((theme) => [theme.id, theme]))

export const findTheme = (id: string) => INDEX.get(ALIASES[id] ?? id)

export const themePath = (theme: Theme) => `/sectors/themes/${theme.id}`

/** 和某个 GICS 节点（含其下级）有关的主题 */
export const themesForNode = (node: GicsNode) => THEMES.filter((theme) => theme.gics.some((code) => code.startsWith(node.code)))

/** 主题关联的 GICS 子行业 */
export const nodesOfTheme = (theme: Theme) => theme.gics.map(findNode).filter((node): node is GicsNode => node != null)

/** 主题所在的主线 */
export const mainlineOf = (theme: Theme) => MAINLINES.find((line) => line.id === theme.group)!

/** 相关主题：主线内的直接上下游，加上跨主线的联系 */
export function relatedThemes(theme: Theme): Theme[] {
  const ids = new Set<string>()
  for (const [from, to] of [...mainlineOf(theme).flow, ...CROSS_LINKS]) {
    if (from === theme.id) ids.add(to)
    if (to === theme.id) ids.add(from)
  }
  return [...ids].map((id) => INDEX.get(id)).filter((item): item is Theme => item != null)
}

/**
 * 把一条主线的主题按上下游排成几列（全景图用）：先按最长上游路径定列，
 * 再把没有上游的主题往右挪到紧挨它下游的那一列前面（如网络和芯片同列，都在服务器前）。
 * 没有内部上下游的主线（各主题并列），每个主题一列。
 */
export function mainlineColumns(line: Mainline): string[][] {
  if (!line.flow.length) return line.themes.map((id) => [id])
  const depth = new Map<string, number>(line.themes.map((id) => [id, 0]))
  for (let i = 0; i < line.themes.length; i++)
    for (const [from, to] of line.flow) depth.set(to, Math.max(depth.get(to)!, depth.get(from)! + 1))
  for (const id of line.themes) {
    const isSource = !line.flow.some(([, to]) => to === id)
    const next = line.flow.filter(([from]) => from === id).map(([, to]) => depth.get(to)!)
    if (isSource && next.length) depth.set(id, Math.min(...next) - 1)
  }
  const columns: string[][] = []
  for (const id of line.themes) (columns[depth.get(id)!] ??= []).push(id)
  return columns.filter(Boolean)
}
