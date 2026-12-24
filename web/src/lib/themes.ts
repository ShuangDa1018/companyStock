import { findNode, type GicsNode } from './gics'
import { type Text } from './stocks'

/**
 * 投资主题：跨行业的投资线索（AI 算力、光模块、核能……），和 GICS 是两套口径。
 * 一个主题可以横跨多个 GICS 子行业，同一家公司也可以出现在多个主题里。
 * gics 只填主题“核心业务”所在的 8 位子行业，不要因为某只成分股恰好被 GICS 归在别处就把那个子行业也写进来
 *（例如亚马逊归在综合零售、First Solar 归在半导体）：GICS 页会按这里反查“相关主题”，写多了会把无关主题挂上去。
 * id 会进 URL（/sectors/themes/:id），定了之后别轻易改。
 */

export type ThemeGroupId = 'ai' | 'tech' | 'energy' | 'resources' | 'health' | 'finance' | 'industry' | 'consumer'

export type Theme = {
  id: string
  group: ThemeGroupId
  name: Text
  desc: Text
  stocks: string[]
  gics: string[]
  related?: string[]
}

export const THEME_GROUPS: { id: ThemeGroupId; name: Text }[] = [
  { id: 'ai', name: { zh: 'AI 产业链', en: 'AI Supply Chain' } },
  { id: 'tech', name: { zh: '科技与互联网', en: 'Tech & Internet' } },
  { id: 'energy', name: { zh: '电力与能源', en: 'Power & Energy' } },
  { id: 'resources', name: { zh: '矿产资源', en: 'Metals & Mining' } },
  { id: 'health', name: { zh: '医疗创新', en: 'Health Innovation' } },
  { id: 'finance', name: { zh: '加密与数字支付', en: 'Crypto & Digital Payments' } },
  { id: 'industry', name: { zh: '智能制造、航天与国防', en: 'Automation, Space & Defense' } },
  { id: 'consumer', name: { zh: '消费与娱乐', en: 'Consumer & Entertainment' } },
]

const tx = (zh: string, en: string): Text => ({ zh, en })

export const THEMES: Theme[] = [
  // AI 产业链
  {
    id: 'ai-compute',
    group: 'ai',
    name: tx('AI 算力', 'AI Compute'),
    desc: tx('训练和运行大模型所需的加速芯片：GPU、定制 ASIC 以及承接它们的先进制程代工。', 'Accelerators that train and run large models — GPUs, custom ASICs and the leading-edge foundry capacity behind them.'),
    stocks: ['105.NVDA', '105.AMD', '105.AVGO', '106.TSM', '105.MRVL', '105.ARM'],
    gics: ['45301020'],
    related: ['ai-memory', 'ai-connectivity', 'optical-modules', 'ai-servers'],
  },
  {
    id: 'ai-memory',
    group: 'ai',
    name: tx('AI 存储', 'AI Memory & Storage'),
    desc: tx('AI 服务器对高带宽内存（HBM）、企业级 SSD 和大容量硬盘的需求。', 'Demand from AI servers for high-bandwidth memory (HBM), enterprise SSDs and high-capacity hard drives.'),
    stocks: ['105.MU', '105.SNDK', '105.WDC', '105.STX'],
    gics: ['45301020', '45202030'],
    related: ['ai-compute', 'ai-servers'],
  },
  {
    id: 'ai-connectivity',
    group: 'ai',
    name: tx('AI 网络与互联', 'AI Networking'),
    desc: tx('把成千上万颗加速芯片连成一个集群的交换芯片、重定时与 SerDes 芯片、有源电缆，以及数据中心交换机。', 'Switch silicon, retimers, SerDes and active cables, plus the data-center switches that tie thousands of accelerators into one cluster.'),
    stocks: ['105.AVGO', '105.MRVL', '105.ALAB', '105.CRDO', '106.ANET'],
    gics: ['45301020', '45201020'],
    related: ['optical-modules', 'ai-compute'],
  },
  {
    id: 'optical-modules',
    group: 'ai',
    name: tx('光模块', 'Optical Modules'),
    desc: tx('数据中心内部和之间的光收发模块、激光器、光模块代工与光传输设备，随 AI 集群规模扩大而增长。', 'Optical transceivers, lasers, module contract manufacturing and transport gear inside and between data centers; grows with AI cluster size.'),
    stocks: ['106.COHR', '105.LITE', '106.FN', '106.CIEN', '105.AAOI'],
    gics: ['45201020', '45203015', '45203020'],
    related: ['ai-connectivity', 'ai-servers'],
  },
  {
    id: 'ai-servers',
    group: 'ai',
    name: tx('AI 服务器', 'AI Servers'),
    desc: tx('把加速芯片、内存、网络和散热组装成整机与整柜交付的厂商。', 'Vendors that assemble accelerators, memory, networking and cooling into servers and full racks.'),
    stocks: ['106.DELL', '105.SMCI', '106.HPE'],
    gics: ['45202030'],
    related: ['ai-compute', 'ai-memory', 'ai-connectivity', 'ai-power'],
  },
  {
    id: 'cloud-computing',
    group: 'ai',
    name: tx('云计算', 'Cloud Computing'),
    desc: tx('公有云与专做 GPU 租用的新兴云厂商，是 AI 基础设施的主要买家。', 'Hyperscale clouds and GPU-focused neoclouds — the main buyers of AI infrastructure.'),
    stocks: ['105.MSFT', '105.AMZN', '105.GOOGL', '106.ORCL', '105.CRWV', '105.NBIS'],
    gics: ['45103020', '45102030'],
    related: ['ai-compute', 'data-centers', 'ai-applications'],
  },
  {
    id: 'ai-applications',
    group: 'ai',
    name: tx('AI 应用', 'AI Applications'),
    desc: tx('把大模型做进企业软件和工作流程、按使用量收费的软件公司。', 'Software companies building models into enterprise workflows and charging for usage.'),
    stocks: ['105.PLTR', '106.NOW', '106.CRM', '105.MSFT', '105.ADBE'],
    gics: ['45103010'],
    related: ['cloud-computing'],
  },
  {
    id: 'data-centers',
    group: 'ai',
    name: tx('数据中心', 'Data Centers'),
    desc: tx('出租机房、电力与网络互联的数据中心运营商。', 'Operators leasing space, power and interconnection in data centers.'),
    stocks: ['105.EQIX', '106.DLR'],
    gics: ['60108050'],
    related: ['cloud-computing', 'data-center-power', 'ai-power'],
  },
  {
    id: 'ai-power',
    group: 'energy',
    name: tx('电网与数据中心电力设备', 'Grid & Data-Center Power Equipment'),
    desc: tx('数据中心用电激增带来的发电、电网、配电与液冷设备需求。', 'Generation, grid, distribution and liquid-cooling equipment driven by the surge in data-center power demand.'),
    stocks: ['106.GEV', '106.VRT', '106.ETN'],
    gics: ['20104010', '20104020'],
    related: ['data-center-power', 'nuclear', 'copper'],
  },
  // 科技与互联网
  {
    id: 'cybersecurity',
    group: 'tech',
    name: tx('网络安全', 'Cybersecurity'),
    desc: tx('终端、网络、云与身份安全，企业预算里较刚性的一块。', 'Endpoint, network, cloud and identity security — one of the stickier lines in IT budgets.'),
    stocks: ['105.CRWD', '105.PANW', '105.FTNT', '105.ZS', '106.NET'],
    gics: ['45103020'],
  },
  {
    id: 'quantum-computing',
    group: 'tech',
    name: tx('量子计算', 'Quantum Computing'),
    desc: tx('离子阱、超导、退火等不同路线的量子计算公司，仍处在早期商业化阶段。', 'Trapped-ion, superconducting and annealing approaches to quantum computing — still early in commercialization.'),
    stocks: ['106.IONQ', '105.RGTI', '105.QBTS', '106.IBM', '105.GOOGL'],
    gics: ['45202030'],
  },
  {
    id: 'digital-ads',
    group: 'tech',
    name: tx('数字广告', 'Digital Advertising'),
    desc: tx('搜索、社交、应用内与程序化广告，AI 推荐提升了投放效率。', 'Search, social, in-app and programmatic ads, with AI targeting lifting returns for advertisers.'),
    stocks: ['105.GOOGL', '105.META', '105.APP', '105.TTD', '106.RDDT'],
    gics: ['50203010', '50201010'],
  },
  {
    id: 'gaming',
    group: 'consumer',
    name: tx('游戏', 'Video Games'),
    desc: tx('主机、PC 与移动游戏发行商和用户创作平台。', 'Console, PC and mobile publishers and user-generated game platforms.'),
    stocks: ['105.TTWO', '106.RBLX'],
    gics: ['50202020'],
  },
  {
    id: 'satellite-internet',
    group: 'tech',
    name: tx('卫星互联网', 'Satellite Internet'),
    desc: tx('低轨卫星宽带与手机直连卫星服务。', 'Low-earth-orbit broadband and direct-to-phone satellite service.'),
    stocks: ['105.ASTS', '105.IRDM', '105.SATS'],
    gics: ['50101010', '50201030'],
    related: ['commercial-space'],
  },
  // 能源与资源
  {
    id: 'nuclear',
    group: 'energy',
    name: tx('核能', 'Nuclear Power'),
    desc: tx('核燃料、核电运营与小型模块化反应堆（SMR），受益于数据中心对稳定低碳电力的需求。', 'Nuclear fuel, plant operators and small modular reactors (SMRs), helped by data centers wanting steady low-carbon power.'),
    stocks: ['106.CCJ', '105.CEG', '106.OKLO', '106.SMR', '106.BWXT', '106.LEU'],
    gics: ['10102050', '55101010', '20104020'],
    related: ['data-center-power', 'ai-power'],
  },
  {
    id: 'data-center-power',
    group: 'energy',
    name: tx('数据中心供电', 'Data-Center Power'),
    desc: tx('与科技公司签长期购电协议、给数据中心直接供电的发电商。', 'Generators signing long-term power deals with tech companies to supply data centers.'),
    stocks: ['105.CEG', '106.VST', '105.TLN'],
    gics: ['55101010', '55105010'],
    related: ['nuclear', 'ai-power', 'data-centers'],
  },
  {
    id: 'solar',
    group: 'energy',
    name: tx('光伏', 'Solar'),
    desc: tx('光伏组件、逆变器与跟踪支架，受关税和补贴政策影响大。', 'Solar modules, inverters and trackers — very sensitive to tariffs and subsidies.'),
    stocks: ['105.FSLR', '105.NXT', '105.ENPH'],
    gics: ['20104010', '55105020'],
  },
  {
    id: 'lithium',
    group: 'resources',
    name: tx('锂', 'Lithium'),
    desc: tx('电池用锂的开采与加工，跟随电动车与储能需求。', 'Lithium mining and processing for batteries, tied to EV and energy-storage demand.'),
    stocks: ['106.ALB', '106.SQM'],
    gics: ['15101050'],
  },
  {
    id: 'copper',
    group: 'resources',
    name: tx('铜', 'Copper'),
    desc: tx('电网、电动车与数据中心都离不开的铜。', 'Copper, needed for grids, EVs and data centers.'),
    stocks: ['106.FCX', '106.SCCO', '106.TECK', '106.BHP'],
    gics: ['15104025'],
  },
  {
    id: 'gold',
    group: 'resources',
    name: tx('黄金', 'Gold'),
    desc: tx('金矿公司与贵金属流权公司，股价对金价有放大作用。', 'Gold miners and precious-metals streamers, whose shares tend to amplify moves in the gold price.'),
    stocks: ['106.NEM', '106.AEM', '106.WPM', '106.KGC'],
    gics: ['15104030'],
  },
  {
    id: 'rare-earths',
    group: 'resources',
    name: tx('稀土', 'Rare Earths'),
    desc: tx('稀土开采、分离与永磁体，关系到电机和国防供应链安全。', 'Rare-earth mining, separation and magnets — key to motors and defense supply chains.'),
    stocks: ['106.MP', '105.USAR'],
    gics: ['15104020'],
  },
  // 医疗创新
  {
    id: 'glp1',
    group: 'health',
    name: tx('减重药（GLP-1）', 'Weight-Loss Drugs (GLP-1)'),
    desc: tx('GLP-1 类减重与糖尿病药物，以及口服、长效的新一代候选药。', 'GLP-1 obesity and diabetes drugs, and next-generation oral and long-acting candidates.'),
    stocks: ['106.LLY', '106.NVO', '105.AMGN', '105.VKTX'],
    gics: ['35202010', '35201010'],
  },
  {
    id: 'gene-editing',
    group: 'health',
    name: tx('基因编辑', 'Gene Editing'),
    desc: tx('CRISPR、碱基编辑等直接修改基因的疗法。', 'Therapies that edit DNA directly, such as CRISPR and base editing.'),
    stocks: ['105.CRSP', '105.VRTX', '105.NTLA', '105.BEAM'],
    gics: ['35201010'],
  },
  {
    id: 'surgical-robots',
    group: 'health',
    name: tx('手术机器人', 'Surgical Robotics'),
    desc: tx('微创手术与骨科手术机器人，按装机量加耗材收费。', 'Robots for minimally invasive and orthopedic surgery, sold as systems plus recurring instruments.'),
    stocks: ['105.ISRG', '106.SYK', '106.MDT'],
    gics: ['35101010'],
    related: ['robotics'],
  },
  {
    id: 'ai-healthcare',
    group: 'health',
    name: tx('AI 医疗与药物研发', 'AI in Health Care & Drug Discovery'),
    desc: tx('用 AI 做诊断、医学影像、精准医疗数据和新药发现。', 'AI for diagnostics, medical imaging, precision-medicine data and drug discovery.'),
    stocks: ['105.TEM', '105.GEHC', '105.RXRX', '105.SDGR'],
    gics: ['35103010', '35101010'],
    related: ['ai-applications'],
  },
  // 金融科技
  {
    id: 'crypto',
    group: 'finance',
    name: tx('加密资产', 'Crypto'),
    desc: tx('加密货币交易所、券商的加密业务与持币公司，股价与比特币高度相关。', 'Crypto exchanges, brokers with crypto trading and bitcoin-treasury companies — highly correlated with bitcoin.'),
    stocks: ['105.COIN', '105.HOOD', '105.MSTR'],
    gics: ['40203040', '40203020'],
    related: ['stablecoins'],
  },
  {
    id: 'stablecoins',
    group: 'finance',
    name: tx('稳定币', 'Stablecoins'),
    desc: tx('与美元挂钩的链上货币，及其发行方、交易与支付通道。', 'Dollar-pegged on-chain money, its issuers and the exchanges and payment rails around it.'),
    stocks: ['106.CRCL', '105.COIN', '106.V', '105.PYPL'],
    gics: ['40201060', '40203040'],
    related: ['crypto'],
  },
  // 制造、航天与出行
  {
    id: 'robotics',
    group: 'industry',
    name: tx('机器人', 'Robotics'),
    desc: tx('人形机器人、仓储机器人与工业自动化。', 'Humanoid robots, warehouse robotics and factory automation.'),
    stocks: ['105.TSLA', '105.SYM', '106.ROK', '105.TER', '105.NVDA'],
    gics: ['20106020', '20104010'],
    related: ['autonomous-driving', 'surgical-robots'],
  },
  {
    id: 'autonomous-driving',
    group: 'industry',
    name: tx('自动驾驶', 'Autonomous Driving'),
    desc: tx('辅助驾驶、无人驾驶出租车（Robotaxi）及其芯片与出行平台。', 'Driver assistance and robotaxis, plus the chips and ride-hailing platforms around them.'),
    stocks: ['105.TSLA', '105.GOOGL', '106.UBER', '105.MBLY', '105.NVDA'],
    gics: ['25102010', '20304040'],
    related: ['robotics'],
  },
  {
    id: 'commercial-space',
    group: 'industry',
    name: tx('商业航天', 'Commercial Space'),
    desc: tx('运载火箭与发射服务、卫星制造与遥感数据、月球着陆器。', 'Launch vehicles and services, satellite manufacturing and Earth imaging, and lunar landers.'),
    stocks: ['105.RKLB', '105.FLY', '105.LUNR', '106.PL'],
    gics: ['20101010'],
    related: ['satellite-internet', 'defense-tech'],
  },
  {
    id: 'defense-tech',
    group: 'industry',
    name: tx('无人机与国防科技', 'Drones & Defense Tech'),
    desc: tx('无人机、反无人机系统与军用软件。', 'Drones, counter-drone systems and defense software.'),
    stocks: ['105.AVAV', '105.KTOS', '105.PLTR'],
    gics: ['20101010'],
  },
  {
    id: 'travel',
    group: 'consumer',
    name: tx('出行旅游', 'Travel'),
    desc: tx('在线旅游平台、短租、邮轮与网约车。', 'Online travel agencies, short-term rentals, cruises and ride-hailing.'),
    stocks: ['105.BKNG', '105.ABNB', '106.RCL', '106.UBER'],
    gics: ['25301020', '20304040'],
  },
]

const INDEX = new Map(THEMES.map((theme) => [theme.id, theme]))

export const findTheme = (id: string) => INDEX.get(id)

export const themePath = (theme: Theme) => `/sectors/themes/${theme.id}`

/** 和某个 GICS 节点（含其下级）有关的主题 */
export const themesForNode = (node: GicsNode) => THEMES.filter((theme) => theme.gics.some((code) => code.startsWith(node.code)))

/** 主题关联的 GICS 子行业 */
export const nodesOfTheme = (theme: Theme) => theme.gics.map(findNode).filter((node): node is GicsNode => node != null)

/** 相关主题：双向（别的主题把它列为相关也算） */
export function relatedThemes(theme: Theme): Theme[] {
  const ids = new Set(theme.related ?? [])
  for (const other of THEMES) if (other.related?.includes(theme.id)) ids.add(other.id)
  ids.delete(theme.id)
  return [...ids].map((id) => INDEX.get(id)).filter((item): item is Theme => item != null)
}
