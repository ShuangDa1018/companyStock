import { type Text } from '../stocks'
import type { ThemeAnalysis } from '../themeAnalysis'

/** 太空与国防、医疗创新两条主线的主题分析（写法见 ../themeAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

export const SPACE_HEALTH_ANALYSIS: Record<string, ThemeAnalysis> = {
  // ───────────── 太空与国防 ─────────────
  'commercial-space': {
    updated: '2026-12-24',
    summary: tx(
      '商业航天的起点是发射成本下降：可回收火箭让把卫星送上轨道变便宜，卫星星座、遥感和月球任务才有了商业账可算。行业里最大的 SpaceX 没有上市，美股能投的是中小型火箭与卫星制造商、月球着陆器公司和遥感数据公司。目前收入主要来自政府和国防订单，商业客户在增加。关键看新火箭能否按时、稳定地飞起来，以及订单能否从一次性任务变成持续收入。',
      'Commercial space starts with cheaper launch: reusable rockets lower the cost of reaching orbit, which makes constellations, Earth imaging and lunar missions commercially workable. SpaceX, the largest player, is private; US-listed exposure is mainly small and medium launchers, satellite builders, lunar-lander companies and imaging-data providers. Most revenue still comes from government and defense contracts, with commercial customers growing. The key questions are whether new rockets fly on time and reliably, and whether one-off missions turn into recurring revenue.',
    ),
    logic: [
      tx('可回收火箭和批量生产压低了每次发射和每颗卫星的成本。', 'Reusable rockets and serial production cut the cost of each launch and each satellite.'),
      tx('成本下降后，通信、遥感和国防都开始部署成百上千颗卫星的星座。', 'With lower costs, communications, imaging and defense users start deploying constellations of hundreds or thousands of satellites.'),
      tx('星座需要持续补星和更新，带来稳定的发射和造星需求。', 'Constellations need constant replenishment and upgrades, creating steady demand for launches and satellites.'),
      tx('能同时做发射、卫星平台和在轨服务的公司，可以拿到更大份额的合同。', 'Companies that offer launch, satellite buses and in-orbit services together can capture a larger share of each contract.'),
    ],
    chain: {
      upstream: [
        { id: 'parts', label: tx('部件与在轨基础设施', 'Components & in-space infrastructure'), role: tx('太阳翼、结构件、推进与对接系统', 'Solar arrays, structures, propulsion and docking systems'), stocks: ['106.RDW', '105.RKLB'] },
      ],
      core: [
        { id: 'launch', label: tx('火箭与发射服务', 'Rockets & launch services'), role: tx('中小型与可回收火箭，发射频率是关键', 'Small, medium and reusable rockets; launch cadence is key'), stocks: ['105.RKLB', '105.FLY'] },
        { id: 'sats', label: tx('卫星制造与遥感', 'Satellite building & Earth imaging'), role: tx('卫星平台，以及按订阅出售的卫星图像', 'Satellite buses, plus imagery sold by subscription'), stocks: ['105.RKLB', '106.PL'] },
        { id: 'lunar', label: tx('月球与深空任务', 'Lunar & deep-space missions'), role: tx('月球着陆器、月面通信与数据服务', 'Lunar landers, lunar communications and data services'), stocks: ['105.LUNR', '105.FLY'] },
      ],
      downstream: [
        { id: 'satcom', label: tx('卫星通信星座', 'Satellite communications'), role: tx('低轨宽带和手机直连卫星，最大的发射买家', 'LEO broadband and direct-to-phone, the biggest launch buyers'), theme: 'satellite-internet' },
        { id: 'defense', label: tx('国防航天', 'Military space'), role: tx('导弹预警、侦察与军用通信星座', 'Missile warning, reconnaissance and military comms constellations'), theme: 'defense-tech' },
      ],
      demand: [
        { id: 'gov', label: tx('航天局与国防部门', 'Space agencies & defense departments'), role: tx('目前最主要的付款方', 'Currently the main paying customers') },
        { id: 'commercial', label: tx('商业客户', 'Commercial customers'), role: tx('农业、保险、能源等用遥感数据的企业', 'Firms in farming, insurance and energy that use imagery') },
      ],
      edges: [
        { from: 'parts', to: 'launch', label: tx('供应部件', 'Supply parts') },
        { from: 'launch', to: 'satcom', label: tx('部署星座', 'Deploy constellations') },
        { from: 'launch', to: 'defense', label: tx('军用发射', 'Military launch') },
        { from: 'sats', to: 'defense', label: tx('造星与图像', 'Satellites and imagery') },
        { from: 'sats', to: 'commercial', label: tx('数据订阅', 'Data subscriptions') },
        { from: 'lunar', to: 'gov', label: tx('月球任务合同', 'Lunar mission contracts') },
        { from: 'gov', to: 'defense', label: tx('预算拉动', 'Budget pull') },
      ],
    },
    drivers: [
      tx('可回收火箭和更大运力的新火箭陆续投入使用，单位成本继续下降。', 'Reusable and larger new rockets entering service keep pushing unit costs down.'),
      tx('国防部门大量采购低轨小卫星星座，用于导弹预警和通信。', 'Defense departments are buying large LEO constellations for missile warning and communications.'),
      tx('航天局把月球和空间站任务外包给商业公司，按服务付费。', 'Space agencies outsource lunar and space-station work to commercial firms on a pay-for-service basis.'),
      tx('部分公司从单纯发射走向“发射 + 卫星 + 在轨服务”的一体化。', 'Some companies are moving from launch alone to bundled launch, satellites and in-orbit services.'),
    ],
    risks: [
      tx('SpaceX 在成本和发射频率上遥遥领先，压缩其他发射商的价格空间。', 'SpaceX’s large lead in cost and cadence squeezes pricing for other launchers.'),
      tx('新火箭首飞延期或发射失败，会推迟收入并影响客户信心。', 'Delayed maiden flights or launch failures push out revenue and hurt customer confidence.'),
      tx('收入依赖政府预算，预算削减或项目取消影响很大。', 'Heavy reliance on government budgets makes cuts or cancellations very costly.'),
      tx('多数公司尚未稳定盈利，可能需要继续融资、稀释股权。', 'Most companies are not yet consistently profitable and may need dilutive raises.'),
    ],
    watch: [
      tx('新一代中型火箭的首飞时间和后续发射频率', 'Maiden-flight timing and subsequent cadence of new medium-lift rockets'),
      tx('各公司的在手订单（积压合同）变化', 'Changes in each company’s contract backlog'),
      tx('国防部门低轨星座的新一批采购合同', 'New tranches of defense LEO-constellation contracts'),
      tx('月球着陆任务的执行结果与后续合同', 'Outcomes of lunar landing missions and follow-on contracts'),
      tx('航天局年度预算中对商业采购的安排', 'How space-agency budgets treat commercial purchases'),
    ],
  },

  'satellite-internet': {
    updated: '2026-12-24',
    summary: tx(
      '卫星通信正从小众的海事、政府通信走向大众市场：低轨星座提供接近地面网络的宽带，手机直连卫星让普通手机在没信号的地方也能用。最大的 Starlink 没有上市，美股能投的是做手机直连的 AST SpaceMobile 和 Globalstar、老牌运营商铱星、手握频谱的 EchoStar，以及合作的电信运营商。频谱是这个行业最稀缺的资源，频谱交易本身就能改变公司价值。前期造星和发射投入巨大，能否靠用户规模收回成本是核心问题。',
      'Satellite communications is moving from niche maritime and government links to the mass market: LEO constellations offer near-terrestrial broadband, and direct-to-phone service lets ordinary handsets work where there is no signal. Starlink, the largest, is private; US-listed exposure includes direct-to-phone players AST SpaceMobile and Globalstar, veteran operator Iridium, spectrum holder EchoStar and partner carriers. Spectrum is the scarcest resource in the industry, and spectrum deals alone can reshape a company’s value. Building and launching satellites costs a lot upfront, so the core question is whether subscriber scale pays that back.',
    ),
    logic: [
      tx('发射成本下降，让部署大规模低轨星座在经济上可行。', 'Lower launch costs make large LEO constellations economically viable.'),
      tx('可用的卫星频谱有限，谁拿到频谱和监管许可，谁才能提供服务。', 'Usable satellite spectrum is limited, so only those with spectrum and licenses can offer service.'),
      tx('手机直连卫星不需要换手机，运营商愿意合作，把覆盖盲区补上。', 'Direct-to-phone needs no new handset, so carriers partner to fill coverage gaps.'),
      tx('运营商和手机厂商把卫星功能打包进套餐和设备，用户规模带动收入。', 'Carriers and phone makers bundle satellite features into plans and devices, and subscriber scale drives revenue.'),
      tx('用户规模摊薄星座成本，决定能否盈利和是否需要继续融资。', 'Subscriber scale spreads constellation costs and decides profitability and future funding needs.'),
    ],
    chain: {
      upstream: [
        { id: 'launch', label: tx('火箭发射与造星', 'Launch & satellite building'), role: tx('可回收火箭降低入轨成本', 'Reusable rockets lower the cost to orbit'), stocks: ['105.RKLB'], theme: 'commercial-space' },
        { id: 'spectrum', label: tx('卫星频谱', 'Satellite spectrum'), role: tx('稀缺资源，可自用、出租或出售', 'A scarce asset that can be used, leased or sold'), stocks: ['105.SATS', '105.GSAT'] },
      ],
      core: [
        { id: 'd2d', label: tx('手机直连卫星', 'Direct-to-device'), role: tx('普通手机直接连卫星，从短信走向语音和数据', 'Ordinary phones connect to satellites, moving from texts to voice and data'), stocks: ['105.ASTS', '105.GSAT'] },
        { id: 'operators', label: tx('卫星通信运营商', 'Satellite operators'), role: tx('物联网、海事、航空和政府专网', 'IoT, maritime, aviation and government links'), stocks: ['105.IRDM', '105.SATS'] },
      ],
      downstream: [
        { id: 'carriers', label: tx('电信运营商', 'Wireless carriers'), role: tx('把卫星服务打包进手机套餐', 'Bundle satellite service into phone plans'), stocks: ['106.T', '106.VZ', '105.TMUS'] },
        { id: 'devices', label: tx('手机厂商', 'Phone makers'), role: tx('在手机里内置卫星通信功能', 'Build satellite messaging into handsets'), stocks: ['105.AAPL'] },
      ],
      demand: [
        { id: 'consumers', label: tx('手机用户', 'Mobile subscribers'), role: tx('在偏远地区和应急时保持连接', 'Stay connected in remote areas and emergencies') },
        { id: 'govt', label: tx('政府、国防与企业', 'Government, defense & enterprise'), role: tx('需要安全、自主的通信网络', 'Need secure, independent communications'), theme: 'defense-tech' },
      ],
      edges: [
        { from: 'launch', to: 'd2d', label: tx('部署卫星', 'Deploy satellites') },
        { from: 'spectrum', to: 'd2d', label: tx('频谱授权', 'Spectrum rights') },
        { from: 'd2d', to: 'carriers', label: tx('合作分成', 'Revenue share') },
        { from: 'd2d', to: 'devices', label: tx('终端适配', 'Device support') },
        { from: 'operators', to: 'govt', label: tx('专网服务', 'Dedicated service') },
        { from: 'carriers', to: 'consumers', label: tx('套餐销售', 'Phone plans') },
      ],
    },
    drivers: [
      tx('手机直连卫星从应急短信扩展到语音、数据和视频。', 'Direct-to-phone expands from emergency texts to voice, data and video.'),
      tx('频谱被重新定价，频谱出售或租赁可能带来大额收入。', 'Spectrum is being repriced; sales or leases can bring large payments.'),
      tx('政府和国防需要不依赖地面网络的安全通信。', 'Government and defense need secure links that do not depend on ground networks.'),
      tx('更多运营商和手机厂商签约接入卫星服务。', 'More carriers and phone makers sign up for satellite service.'),
    ],
    risks: [
      tx('Starlink 规模和成本优势巨大，并已进入手机直连领域。', 'Starlink has a huge scale and cost lead and has entered direct-to-phone.'),
      tx('星座建设耗资巨大，可能需要反复融资、稀释股权。', 'Constellations are costly and may require repeated dilutive raises.'),
      tx('发射延误、卫星故障或监管审批不顺，会推迟商用时间。', 'Launch delays, satellite faults or slow approvals can push back commercial service.'),
      tx('用户付费意愿可能低于预期，卫星功能沦为免费附加。', 'Users may pay less than hoped, turning satellite features into a free add-on.'),
    ],
    watch: [
      tx('手机直连卫星星座的卫星发射与在轨数量进度', 'Launch progress and in-orbit count for direct-to-phone constellations'),
      tx('监管机构对卫星频谱和商用服务的审批', 'Regulatory approvals for satellite spectrum and commercial service'),
      tx('频谱交易的进展与对价', 'Progress and terms of spectrum transactions'),
      tx('新签约的运营商合作和付费用户数', 'New carrier partnerships and paying subscriber counts'),
      tx('政府和国防的卫星通信合同', 'Government and defense satellite communications contracts'),
    ],
  },

  'defense-tech': {
    updated: '2026-12-24',
    summary: tx(
      '国防科技的变化在于钱往哪里花：近年的冲突表明，便宜、数量多的无人机和能快速处理情报的软件，比少量昂贵平台更有效，国防预算因此向无人化和软件倾斜。代表公司是做军用数据平台的 Palantir，以及做小型无人机、靶机和反无人机系统的 AeroVironment、Kratos。传统军工巨头仍掌握大部分采购，新公司一边与它们竞争，一边也和它们合作。关键看试点项目能否转成长期、大规模的正式采购。',
      'The shift in defense tech is about where the money goes: recent conflicts show that cheap drones in large numbers and software that turns intelligence into decisions quickly can beat a few expensive platforms, so budgets are tilting toward unmanned systems and software. Leading names include Palantir for military data platforms, and AeroVironment and Kratos for small drones, target and combat drones, and counter-drone systems. Legacy primes still control most procurement, and newer firms both compete and partner with them. The key is whether pilot programs turn into long-term, large-scale programs of record.',
    ),
    logic: [
      tx('地缘冲突和大国竞争推高各国国防预算。', 'Geopolitical conflict and great-power rivalry are pushing defense budgets up.'),
      tx('实战显示，低成本无人机和反无人机能力成为刚需。', 'Combat experience shows low-cost drones and counter-drone defenses are now essential.'),
      tx('战场数据越来越多，需要软件把传感器、情报和指挥连起来。', 'Battlefield data keeps growing, and software is needed to tie sensors, intelligence and command together.'),
      tx('采购制度改革让新公司更容易拿到合同，从试点走向正式项目。', 'Procurement reforms make it easier for newer firms to win contracts and move from pilots to formal programs.'),
    ],
    chain: {
      upstream: [
        { id: 'magnets', label: tx('稀土永磁与关键材料', 'Rare-earth magnets & critical materials'), role: tx('电机、导引头和雷达离不开，供应链安全受重视', 'Needed for motors, seekers and radar; supply security is a priority'), stocks: ['106.MP'], theme: 'rare-earths' },
        { id: 'data', label: tx('数据与 AI 平台', 'Data & AI platforms'), role: tx('整合多源数据、运行模型', 'Combine data sources and run models'), theme: 'data-platforms' },
      ],
      core: [
        { id: 'software', label: tx('国防软件与数据平台', 'Defense software & data platforms'), role: tx('情报分析、指挥与目标识别', 'Intelligence, command and targeting'), stocks: ['105.PLTR'] },
        { id: 'drones', label: tx('无人机与巡飞弹', 'Drones & loitering munitions'), role: tx('小型战术无人机、靶机与无人僚机', 'Small tactical drones, target drones and combat drones'), stocks: ['105.AVAV', '105.KTOS'] },
        { id: 'cuas', label: tx('反无人机', 'Counter-drone'), role: tx('探测、干扰与拦截', 'Detection, jamming and interception'), stocks: ['105.AVAV', '106.RTX'] },
      ],
      downstream: [
        { id: 'primes', label: tx('传统军工巨头', 'Legacy primes'), role: tx('大型平台与系统集成，掌握采购渠道', 'Large platforms and integration; control procurement channels'), stocks: ['106.LMT', '106.NOC', '106.LHX'] },
      ],
      demand: [
        { id: 'dod', label: tx('本国国防部门', 'Home defense departments'), role: tx('最大的单一买家', 'The largest single buyer') },
        { id: 'allies', label: tx('盟国与对外军售', 'Allies & foreign military sales'), role: tx('欧洲和亚太的补库存与扩军需求', 'Restocking and buildup in Europe and Asia-Pacific') },
      ],
      edges: [
        { from: 'magnets', to: 'drones', label: tx('电机与部件', 'Motors and parts') },
        { from: 'data', to: 'software', label: tx('底层平台', 'Underlying platform') },
        { from: 'software', to: 'dod', label: tx('软件合同', 'Software contracts') },
        { from: 'drones', to: 'primes', label: tx('分包与合作', 'Subcontracts and teaming') },
        { from: 'cuas', to: 'allies', label: tx('出口订单', 'Export orders') },
        { from: 'primes', to: 'dod', label: tx('大型项目', 'Major programs') },
        { from: 'dod', to: 'drones', label: tx('预算拉动', 'Budget pull') },
      ],
    },
    drivers: [
      tx('国防预算中无人系统、反无人机和软件的占比上升。', 'Unmanned systems, counter-drone and software take a larger share of defense budgets.'),
      tx('盟国提高国防开支，带来出口和补库存需求。', 'Allies raising defense spending creates export and restocking demand.'),
      tx('采购改革偏向商业化产品和快速交付。', 'Procurement reform favors commercial products and fast delivery.'),
      tx('AI 被用于情报分析和目标识别，软件平台价值上升。', 'AI used for intelligence and targeting raises the value of software platforms.'),
    ],
    risks: [
      tx('预算审批拖延或停摆，合同发放推迟。', 'Budget delays or shutdowns can postpone contract awards.'),
      tx('冲突缓和后，紧急采购需求回落。', 'If conflicts ease, urgent procurement demand can fade.'),
      tx('传统军工巨头和未上市新创公司竞争加剧。', 'Competition intensifies from legacy primes and private start-ups.'),
      tx('部分公司估值很高，订单不及预期时股价波动大。', 'Some valuations are high, so any order shortfall can hit shares hard.'),
    ],
    watch: [
      tx('年度国防预算中无人系统和软件相关的拨款', 'Drone- and software-related lines in the annual defense budget'),
      tx('Palantir 政府业务增长和新签大合同', 'Palantir’s government revenue growth and major new contracts'),
      tx('无人机和反无人机公司的在手订单变化', 'Backlog changes at drone and counter-drone companies'),
      tx('无人僚机等项目从试点转入量产的进度', 'Progress of combat-drone programs moving from pilots into production'),
      tx('盟国国防开支和对外军售批准情况', 'Allied defense spending and foreign military sale approvals'),
    ],
  },

  // ───────────── 医疗创新 ─────────────
  glp1: {
    updated: '2026-12-24',
    summary: tx(
      '减重与代谢药以 GLP-1 类药物为核心，礼来和诺和诺德两家占据了几乎全部市场。竞争重点已经从“药有没有效”转向“能不能造得够、卖得便宜、让保险愿意付钱”。下一阶段看口服剂型、更长效和减重更多的新药，以及医保覆盖能否扩大；价格下降换用量增长是行业的主线。后来者要靠口服、长效或保留肌肉等差异化才能分到份额。',
      'Obesity and metabolic drugs center on the GLP-1 class, with Eli Lilly and Novo Nordisk holding almost the whole market. The contest has moved from whether the drugs work to whether they can be made in volume, sold cheaper and paid for by insurers. The next phase depends on oral, longer-acting and more effective drugs, and on wider coverage; trading lower prices for higher volume is the main storyline. Later entrants need a clear difference, such as oral dosing, longer action or muscle preservation, to win share.',
    ),
    logic: [
      tx('GLP-1 药物减重和控糖效果明确，心血管等获益证据不断增加。', 'GLP-1 drugs clearly work for weight loss and blood sugar, and evidence of heart and other benefits keeps building.'),
      tx('适应症扩展让更多患者符合报销条件，潜在用药人群很大。', 'New indications make more patients eligible for coverage, and the potential patient pool is large.'),
      tx('需求曾长期大于供给，原料药和注射笔产能决定能卖出多少。', 'Demand long outstripped supply, so capacity for active ingredient and pens set how much could be sold.'),
      tx('价格高、疗程长，保险和医保是否报销决定了覆盖多少患者。', 'High prices and long-term use mean insurer and government coverage decides how many patients are treated.'),
      tx('口服剂型和多靶点新药会扩大市场，也会重新分配份额。', 'Oral pills and multi-target drugs will expand the market and reshuffle share.'),
    ],
    chain: {
      upstream: [
        { id: 'cdmo', label: tx('原料药与注射笔产能', 'API & pen capacity'), role: tx('自建工厂加外包生产，产能曾是最大瓶颈', 'In-house plants plus contract makers; capacity was the main bottleneck'), stocks: ['106.TMO', '106.DHR'] },
      ],
      core: [
        { id: 'leaders', label: tx('已上市龙头', 'Market leaders'), role: tx('掌握主要已上市产品和最深的后续管线', 'Hold the main approved drugs and the deepest pipelines'), stocks: ['106.LLY', '106.NVO'] },
        { id: 'challengers', label: tx('挑战者', 'Challengers'), role: tx('靠口服、长效或保留肌肉等差异化切入', 'Compete on oral dosing, longer action or muscle preservation'), stocks: ['105.AMGN', '105.VKTX'] },
      ],
      downstream: [
        { id: 'pbm', label: tx('保险与药品福利管理', 'Insurers & PBMs'), role: tx('决定处方目录、报销范围和自付比例', 'Set formularies, coverage and out-of-pocket costs'), stocks: ['106.UNH', '106.CVS'] },
        { id: 'dtc', label: tx('直销与远程医疗', 'Direct-to-consumer & telehealth'), role: tx('药企自营和线上问诊平台的自费渠道', 'Cash-pay channels run by drugmakers and telehealth platforms'), stocks: ['106.HIMS'] },
      ],
      demand: [
        { id: 'patients', label: tx('肥胖与糖尿病患者', 'Obesity & diabetes patients'), role: tx('通过保险、自费或直销渠道用药', 'Get treatment through insurance, cash pay or direct channels') },
        { id: 'payers', label: tx('雇主与政府医保', 'Employers & government programs'), role: tx('最终承担大部分药费', 'Ultimately pay most of the drug bill') },
      ],
      edges: [
        { from: 'cdmo', to: 'leaders', label: tx('产能供给', 'Manufacturing capacity') },
        { from: 'cdmo', to: 'challengers', label: tx('外包生产', 'Contract manufacturing') },
        { from: 'leaders', to: 'pbm', label: tx('进入处方目录', 'Formulary access') },
        { from: 'leaders', to: 'dtc', label: tx('自费直销', 'Cash-pay sales') },
        { from: 'pbm', to: 'patients', label: tx('报销与自付', 'Coverage and copays') },
        { from: 'dtc', to: 'patients', label: tx('线上处方', 'Online prescriptions') },
        { from: 'payers', to: 'pbm', label: tx('压价谈判', 'Price negotiation') },
      ],
    },
    drivers: [
      tx('适应症从减重扩展到心血管、睡眠呼吸暂停、肝病等，支持更广的报销。', 'New uses beyond weight loss, such as heart disease, sleep apnea and liver disease, support broader coverage.'),
      tx('口服剂型降低生产难度，更方便长期使用。', 'Oral pills are easier to make at scale and to take long term.'),
      tx('自费直销和远程医疗渠道打开保险之外的需求。', 'Cash-pay direct and telehealth channels reach patients outside insurance.'),
      tx('产能持续扩张，供应紧张缓解，用量可以放开增长。', 'Ongoing capacity expansion eases shortages and lets volumes grow.'),
    ],
    risks: [
      tx('政府和保险压价，单价下降快于用量增长。', 'Government and insurer pricing pressure could cut prices faster than volumes grow.'),
      tx('新药临床数据不及预期，或出现安全性问题。', 'New drugs could disappoint in trials or show safety issues.'),
      tx('竞争者增多后，龙头的份额和利润率被稀释。', 'More competitors could dilute the leaders’ share and margins.'),
      tx('患者停药率高，长期用量低于预期。', 'High discontinuation could keep long-term use below expectations.'),
    ],
    watch: [
      tx('礼来、诺和诺德减重与糖尿病药物的季度销量和价格变化', 'Quarterly volume and pricing of Lilly and Novo Nordisk obesity and diabetes drugs'),
      tx('口服和下一代多靶点药物的关键临床结果与审批', 'Key trial readouts and approvals for oral and next-generation multi-target drugs'),
      tx('政府医保对肥胖用药的覆盖与定价政策', 'Government coverage and pricing policy for obesity drugs'),
      tx('大型保险和药品福利管理公司的处方目录调整', 'Formulary changes at major insurers and PBMs'),
      tx('自费直销渠道的价格和用户规模', 'Pricing and user numbers in cash-pay direct channels'),
    ],
  },

  'gene-editing': {
    updated: '2026-12-24',
    summary: tx(
      '基因与细胞疗法试图一次性治愈遗传病，而不是长期用药控制。首个 CRISPR 疗法已获批用于镰状细胞病和地中海贫血，证明技术可行，但体外编辑流程复杂、费用极高，放量很慢。下一步看体内编辑和碱基编辑：直接给药、适用人群更广，目前仍在临床阶段。这个领域公司多数没有盈利，股价主要跟随临床数据和融资节奏波动。',
      'Gene and cell therapies aim to cure genetic diseases once, instead of managing them with lifelong drugs. The first CRISPR therapy is approved for sickle cell disease and beta thalassemia, proving the approach works, but ex-vivo editing is complex and very expensive, so uptake has been slow. The next step is in-vivo and base editing, which are dosed directly and could reach far more patients but are still in trials. Most companies in the field are unprofitable, and their shares move mainly on trial data and financing.',
    ),
    logic: [
      tx('基因编辑能从源头修正致病突变，有望一次治疗长期有效。', 'Gene editing can correct disease-causing mutations at the source, potentially giving lasting benefit from one treatment.'),
      tx('首个获批疗法证明了安全性和疗效，监管路径变清晰。', 'The first approval demonstrated safety and efficacy and clarified the regulatory path.'),
      tx('体外编辑要采集细胞、清髓再回输，流程重，只能在少数中心进行。', 'Ex-vivo editing requires cell collection, conditioning and reinfusion, so only a few centers can do it.'),
      tx('体内编辑一针给药，能覆盖心血管等常见病，市场空间大得多。', 'In-vivo editing is a single infusion and could treat common diseases such as heart disease, a far larger market.'),
      tx('高昂一次性费用需要按疗效付费等新支付模式配合。', 'Very high one-time prices need new payment models, such as paying for outcomes.'),
    ],
    chain: {
      upstream: [
        { id: 'tools', label: tx('测序与实验工具', 'Sequencing & lab tools'), role: tx('找到致病基因、验证编辑效果', 'Find target genes and verify edits'), stocks: ['105.ILMN', '106.TMO'] },
        { id: 'delivery', label: tx('递送与生产', 'Delivery & manufacturing'), role: tx('脂质纳米颗粒、病毒载体和细胞生产', 'Lipid nanoparticles, viral vectors and cell manufacturing'), stocks: ['106.DHR'] },
      ],
      core: [
        { id: 'exvivo', label: tx('体外编辑', 'Ex-vivo editing'), role: tx('取出细胞编辑后回输，已有获批产品', 'Edit cells outside the body; approved products exist'), stocks: ['105.CRSP', '105.VRTX'] },
        { id: 'invivo', label: tx('体内编辑与碱基编辑', 'In-vivo & base editing'), role: tx('直接给药，适用人群更广，仍在临床', 'Dosed directly with broader reach; still in trials'), stocks: ['105.NTLA', '105.BEAM', '105.CRSP'] },
      ],
      downstream: [
        { id: 'centers', label: tx('授权治疗中心', 'Authorized treatment centers'), role: tx('有能力做细胞采集和移植的大医院', 'Large hospitals able to collect and transplant cells'), stocks: ['106.HCA'] },
      ],
      demand: [
        { id: 'payers', label: tx('保险与政府医保', 'Insurers & public payers'), role: tx('尝试按疗效分期付款等新模式', 'Trying new models such as outcome-based installments'), stocks: ['106.UNH'] },
        { id: 'patients', label: tx('遗传病患者', 'Patients with genetic diseases'), role: tx('从罕见血液病扩展到更常见的疾病', 'From rare blood disorders toward more common diseases') },
      ],
      edges: [
        { from: 'tools', to: 'invivo', label: tx('靶点与验证', 'Targets and validation') },
        { from: 'delivery', to: 'exvivo', label: tx('细胞生产', 'Cell manufacturing') },
        { from: 'delivery', to: 'invivo', label: tx('递送载体', 'Delivery vehicles') },
        { from: 'exvivo', to: 'centers', label: tx('授权中心治疗', 'Treatment at authorized centers') },
        { from: 'centers', to: 'patients', label: tx('采集与回输', 'Collection and infusion') },
        { from: 'payers', to: 'centers', label: tx('按疗效付费', 'Outcome-based payment') },
      ],
    },
    drivers: [
      tx('获批疗法的治疗中心和完成治疗的患者逐步增加。', 'The number of treatment centers and treated patients for approved therapies keeps rising.'),
      tx('体内编辑在遗传性心脏病、高胆固醇等方向的临床推进。', 'In-vivo editing advances in trials for inherited heart disease and high cholesterol.'),
      tx('监管对罕见病和平台型技术的审批更灵活。', 'Regulators are more flexible on rare diseases and platform technologies.'),
      tx('大药企通过合作和收购进入，带来资金和商业化能力。', 'Big pharma enters through partnerships and deals, bringing funding and commercial reach.'),
    ],
    risks: [
      tx('体外疗法放量慢，收入长期低于预期。', 'Slow ex-vivo uptake could keep revenue below expectations for years.'),
      tx('脱靶编辑或长期安全性问题可能导致临床暂停。', 'Off-target edits or long-term safety issues could trigger clinical holds.'),
      tx('多数公司持续亏损，需要融资，股权被稀释。', 'Most companies burn cash and need dilutive financing.'),
      tx('高价疗法面临支付方阻力。', 'High-priced therapies face payer resistance.'),
    ],
    watch: [
      tx('已获批 CRISPR 疗法的开始治疗患者数和授权中心数', 'Patients starting treatment and authorized centers for the approved CRISPR therapy'),
      tx('体内编辑关键临床数据和监管进展', 'Key in-vivo editing trial data and regulatory progress'),
      tx('临床暂停或安全性信号', 'Clinical holds or safety signals'),
      tx('各公司现金能支撑的时间和融资动作', 'Each company’s cash runway and financing moves'),
      tx('政府医保对基因疗法的按疗效付费试点', 'Government outcome-based payment pilots for gene therapies'),
    ],
  },

  'surgical-robots': {
    updated: '2026-12-24',
    summary: tx(
      '手术机器人是成熟、现金流稳定的赛道，商业模式是“卖设备 + 按手术收耗材和服务费”。直觉外科在软组织微创手术领域长期领先，史赛克在骨科关节置换机器人领先，美敦力等大厂正在追赶。增长来自两点：装机量增加，以及每台机器做的手术越来越多。关注新一代机型的换机周期、新适应症和海外市场的渗透。',
      'Surgical robotics is a mature, cash-generative field built on selling systems and then charging for instruments and service on every procedure. Intuitive Surgical has long led soft-tissue minimally invasive surgery, Stryker leads orthopedic joint-replacement robots, and large players such as Medtronic are catching up. Growth comes from two things: a larger installed base and more procedures per system. Watch the upgrade cycle to new models, new procedure types and adoption outside the US.',
    ),
    logic: [
      tx('机器人辅助微创手术创口小、恢复快，医生和患者接受度持续提高。', 'Robot-assisted minimally invasive surgery means smaller incisions and faster recovery, so surgeon and patient acceptance keeps rising.'),
      tx('医院装机后，每台手术都要消耗器械和耗材，收入随手术量增长。', 'Once installed, every procedure uses instruments and supplies, so revenue grows with volume.'),
      tx('医生培训和医院流程绑定在某个平台上，换平台成本高。', 'Surgeon training and hospital workflows lock in to one platform, making switching costly.'),
      tx('新机型和新适应症推动换机与扩容，海外市场打开新空间。', 'New models and procedure types drive upgrades and expansion, and markets outside the US add room to grow.'),
    ],
    chain: {
      upstream: [
        { id: 'tech', label: tx('影像、传感与 AI', 'Imaging, sensing & AI'), role: tx('术中成像、力反馈与手术数据分析', 'Intraoperative imaging, force feedback and surgical data analytics'), stocks: ['105.NVDA'], theme: 'ai-compute' },
      ],
      core: [
        { id: 'softtissue', label: tx('软组织微创机器人', 'Soft-tissue robots'), role: tx('普外、泌尿、妇科、胸外等主力场景', 'General, urologic, gynecologic and thoracic surgery'), stocks: ['105.ISRG', '106.MDT'] },
        { id: 'ortho', label: tx('骨科机器人', 'Orthopedic robots'), role: tx('关节置换，和植入物捆绑销售', 'Joint replacement, sold together with implants'), stocks: ['106.SYK'] },
      ],
      downstream: [
        { id: 'hospitals', label: tx('医院与日间手术中心', 'Hospitals & ambulatory surgery centers'), role: tx('采购或租用设备，按手术量消耗耗材', 'Buy or lease systems and use instruments per case'), stocks: ['106.HCA'] },
      ],
      demand: [
        { id: 'payers', label: tx('保险与医保', 'Insurers & public payers'), role: tx('按手术报销，影响医院的投入意愿', 'Reimburse per procedure, shaping hospital spending'), stocks: ['106.UNH'] },
        { id: 'patients', label: tx('手术患者', 'Surgical patients'), role: tx('更偏好创伤小、恢复快的手术', 'Prefer less invasive surgery with faster recovery') },
      ],
      edges: [
        { from: 'tech', to: 'softtissue', label: tx('成像与算力', 'Imaging and compute') },
        { from: 'softtissue', to: 'hospitals', label: tx('设备 + 耗材', 'Systems plus instruments') },
        { from: 'ortho', to: 'hospitals', label: tx('机器人 + 植入物', 'Robots plus implants') },
        { from: 'hospitals', to: 'patients', label: tx('机器人手术', 'Robotic procedures') },
        { from: 'payers', to: 'hospitals', label: tx('手术报销', 'Procedure reimbursement') },
      ],
    },
    drivers: [
      tx('新一代机型带来换机周期和更高的单台手术量。', 'New-generation systems drive an upgrade cycle and more procedures per system.'),
      tx('适应症从泌尿、妇科扩展到普外、胸外、心脏等。', 'Procedures expand from urology and gynecology into general, thoracic and cardiac surgery.'),
      tx('手术从医院转向日间手术中心，带来新的装机需求。', 'Surgery shifting to ambulatory centers creates new placement demand.'),
      tx('海外市场渗透率仍低，增长空间大。', 'Adoption outside the US is still low, leaving plenty of room to grow.'),
    ],
    risks: [
      tx('医院资本开支收紧，装机放缓。', 'Tighter hospital capital budgets could slow placements.'),
      tx('竞争对手新平台获批，价格和份额承压。', 'Approval of rival platforms could pressure pricing and share.'),
      tx('减重药普及可能减少部分减重相关手术。', 'Wider use of obesity drugs could reduce some weight-loss surgeries.'),
      tx('关税和海外集中采购压价影响利润率。', 'Tariffs and centralized purchasing overseas could squeeze margins.'),
    ],
    watch: [
      tx('直觉外科的全球手术量增速', 'Intuitive Surgical’s worldwide procedure growth'),
      tx('季度新装机数量和新一代机型占比', 'Quarterly system placements and the share of new-generation systems'),
      tx('竞争平台的审批与商业化进度', 'Approval and launch progress of competing platforms'),
      tx('医院资本开支意向和手术量趋势', 'Hospital capital-spending plans and procedure volume trends'),
    ],
  },

  'ai-healthcare': {
    updated: '2026-12-24',
    summary: tx(
      'AI 医疗与制药分两条线：一条是诊断，把 AI 嵌进影像设备、基因检测报告和临床决策流程；另一条是新药发现，用计算方法设计分子、筛选靶点，缩短研发周期。底层依赖两样东西：高质量的临床和基因数据，以及云端算力和大模型。商业化目前主要靠设备销售、检测收费和与药企的合作里程碑；AI 设计的药物要等后期临床结果才能证明价值。',
      'AI in health care runs along two tracks: diagnostics, where AI is built into scanners, genetic test reports and clinical workflows; and drug discovery, where computation designs molecules and screens targets to shorten R&D. Both rest on high-quality clinical and genomic data plus cloud compute and large models. Commercial revenue today comes mainly from equipment sales, test fees and milestone payments from drugmakers; AI-designed drugs still need late-stage trial results to prove their worth.',
    ),
    logic: [
      tx('医疗积累了大量影像、基因和临床数据，适合用 AI 处理。', 'Health care holds large amounts of imaging, genomic and clinical data that suit AI.'),
      tx('云端算力和大模型让训练和部署医疗 AI 的成本下降。', 'Cloud compute and large models lower the cost of training and deploying medical AI.'),
      tx('在诊断端，AI 提高效率和准确度，嵌入设备和报告后按次收费。', 'In diagnostics, AI improves speed and accuracy and is charged per use once built into devices and reports.'),
      tx('在研发端，药企用 AI 筛选靶点和分子，愿意按里程碑合作付费。', 'In R&D, drugmakers use AI to screen targets and molecules and pay through milestone-based partnerships.'),
      tx('一旦 AI 设计的药物在临床中成功，整个方法的价值会被重新评估。', 'If AI-designed drugs succeed in trials, the value of the whole approach will be reassessed.'),
    ],
    chain: {
      upstream: [
        { id: 'compute', label: tx('云算力与大模型', 'Cloud compute & models'), role: tx('训练和运行医疗模型', 'Train and run medical models'), stocks: ['105.MSFT', '105.AMZN', '105.NVDA'], theme: 'cloud-computing' },
        { id: 'data', label: tx('基因与临床数据', 'Genomic & clinical data'), role: tx('测序和检测积累的数据资产', 'Data assets built from sequencing and testing'), stocks: ['105.ILMN', '105.TEM'] },
      ],
      core: [
        { id: 'diagnostics', label: tx('AI 影像与诊断', 'AI imaging & diagnostics'), role: tx('嵌入影像设备、检测报告和临床决策', 'Built into scanners, test reports and clinical decisions'), stocks: ['105.GEHC', '105.TEM'] },
        { id: 'discovery', label: tx('AI 新药发现', 'AI drug discovery'), role: tx('计算设计分子、筛选靶点', 'Computational molecule design and target screening'), stocks: ['105.RXRX', '105.SDGR'] },
      ],
      downstream: [
        { id: 'clinical', label: tx('临床工作流与病历系统', 'Clinical workflow & EHR systems'), role: tx('AI 结果进入医生日常使用的系统', 'Where AI results reach doctors’ daily tools'), stocks: ['106.ORCL'] },
      ],
      demand: [
        { id: 'hospitals', label: tx('医院与诊所', 'Hospitals & clinics'), role: tx('按设备、按次或订阅付费', 'Pay per device, per test or by subscription'), stocks: ['106.HCA'] },
        { id: 'pharma', label: tx('药企', 'Drugmakers'), role: tx('合作研发，按里程碑付款', 'Partner on R&D with milestone payments'), stocks: ['106.LLY'] },
      ],
      edges: [
        { from: 'compute', to: 'discovery', label: tx('算力与模型', 'Compute and models') },
        { from: 'data', to: 'diagnostics', label: tx('训练数据', 'Training data') },
        { from: 'data', to: 'discovery', label: tx('靶点数据', 'Target data') },
        { from: 'diagnostics', to: 'clinical', label: tx('嵌入流程', 'Embedded in workflows') },
        { from: 'clinical', to: 'hospitals', label: tx('软件与服务', 'Software and services') },
        { from: 'discovery', to: 'pharma', label: tx('合作与授权', 'Partnerships and licensing') },
      ],
    },
    drivers: [
      tx('大模型能力提升，处理影像、病理和文本病历更准确。', 'Better large models handle imaging, pathology and clinical notes more accurately.'),
      tx('药企增加 AI 研发合作，愿意为数据和平台付费。', 'Drugmakers sign more AI R&D partnerships and pay for data and platforms.'),
      tx('医院人手紧张，用 AI 提高影像科和病历书写效率。', 'Staff shortages push hospitals to use AI for radiology and documentation.'),
      tx('监管批准的 AI 医疗器械数量持续增加。', 'The number of regulator-cleared AI medical devices keeps growing.'),
    ],
    risks: [
      tx('AI 设计的药物在临床失败，打击整个方向的估值。', 'Clinical failures of AI-designed drugs could hit valuations across the field.'),
      tx('医疗 AI 的报销规则不清，医院付费意愿有限。', 'Unclear reimbursement for medical AI limits hospitals’ willingness to pay.'),
      tx('数据隐私和监管限制数据的获取与使用。', 'Privacy rules and regulation constrain access to and use of data.'),
      tx('大科技公司直接进入，挤压专业公司的空间。', 'Big tech moving in directly could squeeze specialist firms.'),
    ],
    watch: [
      tx('AI 设计药物的关键临床读出', 'Key trial readouts for AI-designed drugs'),
      tx('药企与 AI 公司新签合作和里程碑付款', 'New pharma–AI partnerships and milestone payments'),
      tx('Tempus 检测量与数据授权收入的增长', 'Growth in Tempus test volume and data-licensing revenue'),
      tx('监管机构对 AI 医疗器械的审批与报销政策', 'Regulatory clearances and reimbursement policy for AI medical devices'),
    ],
  },
}
