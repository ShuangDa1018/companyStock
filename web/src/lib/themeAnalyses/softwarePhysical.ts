import { type Text } from '../stocks'
import type { ThemeAnalysis } from '../themeAnalysis'

/** AI 软件与应用、物理 AI 两条主线的主题分析（写法见 ../themeAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

export const SOFTWARE_PHYSICAL_ANALYSIS: Record<string, ThemeAnalysis> = {
  // ───────────── AI 软件与应用 ─────────────
  'cloud-computing': {
    updated: '2026-12-24',
    summary: tx(
      '云厂商是 AI 基础设施最大的买家，也是检验 AI 能否赚钱的第一站：一边花大笔资本开支建机房、买芯片，一边把算力和模型按用量卖给企业和大模型公司。看这个主题，核心是云收入增速能不能跟上资本开支和折旧的增长。除了微软、亚马逊、谷歌、甲骨文几家大云，CoreWeave、Nebius 这类 GPU 云增长更快，但负债和客户集中风险也更高。',
      'Clouds are the biggest buyers of AI infrastructure and the first test of whether AI pays. They spend heavily on data centers and chips, then sell compute and models to enterprises and model labs by usage. The core question is whether cloud revenue keeps pace with rising capex and depreciation. Beyond Microsoft, Amazon, Google and Oracle, GPU neoclouds such as CoreWeave and Nebius grow faster but carry more debt and customer-concentration risk.',
    ),
    logic: [
      tx('企业和大模型公司需要大量算力，但很少自建机房，转而租用云。', 'Enterprises and model labs need huge compute but rarely build their own, so they rent from clouds.'),
      tx('云厂商提前投入资本开支，买芯片、建机房、锁定电力。', 'Clouds spend capex ahead of demand on chips, data centers and power.'),
      tx('算力、模型调用和配套的数据库、开发工具按用量收费，形成云收入。', 'Compute, model APIs, databases and developer tools are billed by usage, becoming cloud revenue.'),
      tx('收入增速能否覆盖折旧上升，决定这轮投入的回报和估值。', 'Whether revenue growth outpaces rising depreciation decides the return on this spending and the valuation.'),
    ],
    chain: {
      upstream: [
        { id: 'chips', label: tx('加速芯片与服务器', 'Accelerators & servers'), role: tx('资本开支里最大的一块', 'The largest slice of capex'), stocks: ['105.NVDA', '105.AVGO'], theme: 'ai-compute' },
        { id: 'dc', label: tx('机房与电力', 'Data centers & power'), role: tx('自建或租用机房，签长期购电协议', 'Build or lease space and sign long-term power deals'), stocks: ['105.EQIX', '106.DLR'], theme: 'data-centers' },
      ],
      core: [
        { id: 'hyper', label: tx('大型公有云', 'Hyperscale clouds'), role: tx('算力、存储、数据库和模型服务一站式', 'Compute, storage, databases and models in one place'), stocks: ['105.MSFT', '105.AMZN', '105.GOOGL', '106.ORCL'] },
        { id: 'neo', label: tx('GPU 云', 'GPU neoclouds'), role: tx('专做 GPU 租赁，增长快、负债高', 'GPU rental specialists: fast growth, heavy debt'), stocks: ['105.CRWV', '105.NBIS'] },
      ],
      downstream: [
        { id: 'data', label: tx('数据与软件平台', 'Data & software platforms'), role: tx('跑在云上的数据库、数据仓库和应用', 'Databases, warehouses and apps built on the clouds'), stocks: ['106.SNOW', '105.PLTR'], theme: 'data-platforms' },
      ],
      demand: [
        { id: 'labs', label: tx('大模型公司', 'Model labs'), role: tx('训练和推理的大客户，常签多年合同', 'Big training and inference customers, often on multi-year deals') },
        { id: 'ent', label: tx('企业与开发者', 'Enterprises & developers'), role: tx('在云上调用模型、部署应用', 'Call models and run apps in the cloud') },
      ],
      edges: [
        { from: 'chips', to: 'hyper', label: tx('资本开支采购', 'Capex purchases') },
        { from: 'chips', to: 'neo', label: tx('资本开支采购', 'Capex purchases') },
        { from: 'dc', to: 'hyper', label: tx('机房与供电', 'Space & power') },
        { from: 'hyper', to: 'data', label: tx('算力与模型', 'Compute & models') },
        { from: 'hyper', to: 'labs', label: tx('算力合同', 'Compute contracts') },
        { from: 'neo', to: 'labs', label: tx('算力合同', 'Compute contracts') },
        { from: 'data', to: 'ent', label: tx('按用量收费', 'Usage billing') },
      ],
    },
    drivers: [
      tx('企业把 AI 应用推向生产，按用量计费的云收入随之增长。', 'Enterprises moving AI into production grows usage-based cloud revenue.'),
      tx('大模型公司签下多年、大额算力合同，积压订单快速增加。', 'Model labs sign large multi-year compute deals, swelling backlog.'),
      tx('推理需求比训练更持续，收入更稳。', 'Inference demand is steadier than training, making revenue more durable.'),
      tx('传统业务继续上云，提供稳定的基础增长。', 'Ongoing migration of traditional workloads provides a steady base.'),
    ],
    risks: [
      tx('资本开支和折旧涨得太快，收入跟不上会拉低利润率和自由现金流。', 'If capex and depreciation outrun revenue, margins and free cash flow fall.'),
      tx('大合同集中在少数大模型公司，对方融资出问题会波及云厂商。', 'Big contracts sit with a few model labs whose funding troubles would spill over.'),
      tx('GPU 云靠举债扩张，对利率和单一客户很敏感。', 'Neoclouds expand on debt and are sensitive to rates and single customers.'),
      tx('电力和机房供给不足，拖慢新产能上线。', 'Power and space shortages slow new capacity coming online.'),
    ],
    watch: [
      tx('Azure、AWS、Google Cloud、OCI 的收入增速', 'Revenue growth at Azure, AWS, Google Cloud and OCI'),
      tx('几家大云的资本开支和下一年指引', 'Capex and next-year guidance at the big clouds'),
      tx('剩余履约义务（RPO）的规模和客户构成', 'Size and customer mix of remaining performance obligations (RPO)'),
      tx('GPU 云的融资成本和合同期限', 'Financing costs and contract lengths at GPU neoclouds'),
    ],
  },

  'data-platforms': {
    updated: '2026-12-24',
    summary: tx(
      '大模型本身越来越通用，企业真正的差异在于自己的数据。数据与 AI 平台负责把分散在各系统里的数据整理、存储、治理好，再接给模型和 Agent 使用，Palantir、Snowflake、MongoDB、Datadog 是代表。这一层按用量收费，AI 工作负载越多，数据存储、查询和监控的用量就越大。主要变数是云厂商自带的同类产品会不会挤压独立厂商。',
      'Models are becoming generic; what sets a company apart is its own data. Data and AI platforms clean, store and govern data spread across systems, then feed it to models and agents. Palantir, Snowflake, MongoDB and Datadog are typical names. This layer is mostly billed by usage, so more AI workloads mean more storage, queries and monitoring. The main swing factor is whether clouds’ built-in alternatives squeeze independent vendors.',
    ),
    logic: [
      tx('模型能力趋同，企业用 AI 的效果取决于能不能用上自己的数据。', 'As models converge, AI results depend on whether a company can use its own data.'),
      tx('企业数据分散、格式杂乱，需要先统一存储、清洗和设权限。', 'Enterprise data is scattered and messy, so it must be consolidated, cleaned and permissioned first.'),
      tx('Agent 要实时读写业务数据，带来更多查询、向量检索和监控需求。', 'Agents read and write live business data, driving more queries, vector search and monitoring.'),
      tx('这些平台按用量收费，AI 上生产后收入随用量一起增长。', 'These platforms bill by usage, so revenue grows as AI goes into production.'),
    ],
    chain: {
      upstream: [
        { id: 'cloud', label: tx('云基础设施', 'Cloud infrastructure'), role: tx('平台运行在大云上，是主要成本', 'Platforms run on the big clouds, their main cost'), stocks: ['105.AMZN', '105.MSFT', '105.GOOGL'], theme: 'cloud-computing' },
      ],
      core: [
        { id: 'warehouse', label: tx('数据仓库与数据库', 'Warehouses & databases'), role: tx('存储和查询企业数据，支持向量检索', 'Store and query enterprise data, including vector search'), stocks: ['106.SNOW', '105.MDB', '106.ORCL'] },
        { id: 'decision', label: tx('决策与 AI 平台', 'Decision & AI platforms'), role: tx('把数据建模成业务对象，让 Agent 直接操作', 'Model data as business objects that agents can act on'), stocks: ['105.PLTR'] },
        { id: 'observ', label: tx('可观测性与检索', 'Observability & search'), role: tx('监控系统和 AI 应用的运行，日志与检索', 'Monitor systems and AI apps; logs and search'), stocks: ['105.DDOG', '106.ESTC'] },
      ],
      downstream: [
        { id: 'apps', label: tx('企业 AI 应用', 'Enterprise AI apps'), role: tx('在数据之上构建 Agent 和流程自动化', 'Build agents and automation on top of the data'), stocks: ['106.NOW', '106.CRM'], theme: 'ai-applications' },
      ],
      demand: [
        { id: 'ent', label: tx('企业与政府', 'Enterprises & government'), role: tx('为数据整合和 AI 落地按用量付费', 'Pay by usage for data integration and AI rollout') },
      ],
      edges: [
        { from: 'cloud', to: 'warehouse', label: tx('存储与算力', 'Storage & compute') },
        { from: 'cloud', to: 'observ', label: tx('运行环境', 'Hosting') },
        { from: 'warehouse', to: 'decision', label: tx('数据供给', 'Data supply') },
        { from: 'warehouse', to: 'apps', label: tx('数据与上下文', 'Data & context') },
        { from: 'decision', to: 'ent', label: tx('平台合同', 'Platform contracts') },
        { from: 'observ', to: 'ent', label: tx('按用量收费', 'Usage billing') },
        { from: 'apps', to: 'ent', label: tx('订阅与按量', 'Subscriptions & usage') },
      ],
    },
    drivers: [
      tx('企业从 AI 试点转向生产部署，数据准备成为必经的一步。', 'Moving AI from pilots to production makes data preparation unavoidable.'),
      tx('Agent 和检索增强生成需要实时、带权限的数据访问。', 'Agents and retrieval-augmented generation need live, permissioned data access.'),
      tx('AI 应用变复杂，监控、调试和成本管理需求上升。', 'More complex AI apps raise demand for monitoring, debugging and cost control.'),
      tx('政府与国防对数据整合平台的采购增加。', 'Government and defense buy more data-integration platforms.'),
    ],
    risks: [
      tx('云厂商自带的数据库和数据仓库捆绑销售，压缩独立厂商空间。', 'Clouds bundle their own databases and warehouses, squeezing independents.'),
      tx('按用量收费的收入跟着客户优化成本而波动。', 'Usage-based revenue swings when customers optimize spend.'),
      tx('开源格式普及，客户更容易换平台，议价力下降。', 'Open table formats make switching easier and weaken pricing power.'),
      tx('部分公司估值很高，增速稍有放缓股价就大幅回调。', 'Some names trade at very high multiples and fall hard on any slowdown.'),
    ],
    watch: [
      tx('产品收入增速和净收入留存率', 'Product revenue growth and net revenue retention'),
      tx('AI 相关工作负载在用量中的占比和客户数', 'Share of usage from AI workloads and AI customer counts'),
      tx('Palantir 美国商业客户收入增速', 'Palantir US commercial revenue growth'),
      tx('剩余履约义务和大客户（年付费过百万）数量变化', 'RPO and the number of large (seven-figure) customers'),
    ],
  },

  'ai-applications': {
    updated: '2026-12-24',
    summary: tx(
      '企业 AI 应用是这轮 AI 投入的变现端：软件公司把模型做进 IT、客服、销售、设计、财税等流程，从卖席位转向按任务或用量收费。手里有企业数据和流程入口的公司（ServiceNow、Salesforce、Adobe、Intuit）最有机会把 AI 卖成新收入。但 AI 也可能减少按人头计费的席位，并让大模型公司和 AI 原生创业公司直接切入，老牌软件正面临“被颠覆”的估值压力。',
      'Enterprise AI apps are where AI spending has to turn into revenue. Software vendors build models into IT, service, sales, design and finance workflows, moving from seats toward per-task or usage pricing. Those holding enterprise data and workflow entry points (ServiceNow, Salesforce, Adobe, Intuit) are best placed to sell AI as new revenue. But AI may also cut per-seat licenses and let model labs and AI-native startups in directly, so incumbents face valuation pressure from disruption fears.',
    ),
    logic: [
      tx('模型越来越便宜、越来越通用，价值转向能把它用起来的应用层。', 'Models are getting cheaper and more general, shifting value to the apps that put them to work.'),
      tx('企业的数据和流程掌握在现有软件里，这些公司嵌入 AI 最方便。', 'Enterprise data and processes live in existing software, so incumbents can embed AI most easily.'),
      tx('Agent 能完成整段任务，收费从按人头转向按任务、按结果。', 'Agents finish whole tasks, so pricing shifts from per-seat to per-task and per-outcome.'),
      tx('谁能证明可衡量的效率提升，谁就能拿到原本花在人力上的预算。', 'Whoever proves measurable productivity gains captures budget that used to go to labor.'),
    ],
    chain: {
      upstream: [
        { id: 'models', label: tx('云与模型服务', 'Clouds & model APIs'), role: tx('提供模型调用和算力，是应用的主要成本', 'Supply models and compute; a key cost for apps'), stocks: ['105.MSFT', '105.GOOGL', '105.AMZN'], theme: 'cloud-computing' },
        { id: 'data', label: tx('数据平台', 'Data platforms'), role: tx('给 Agent 提供干净、带权限的企业数据', 'Give agents clean, permissioned enterprise data'), stocks: ['105.PLTR', '106.SNOW'], theme: 'data-platforms' },
      ],
      core: [
        { id: 'workflow', label: tx('流程与 Agent 平台', 'Workflow & agent platforms'), role: tx('IT、客服、销售、人力流程里的 AI Agent', 'AI agents in IT, service, sales and HR workflows'), stocks: ['106.NOW', '106.CRM', '105.WDAY'] },
        { id: 'tools', label: tx('创意与财税工具', 'Creative & finance tools'), role: tx('设计、内容、记账报税里的 AI 功能', 'AI in design, content, bookkeeping and tax'), stocks: ['105.ADBE', '105.INTU'] },
      ],
      downstream: [
        { id: 'channel', label: tx('咨询与系统集成', 'Consultants & integrators'), role: tx('帮大企业改造流程、部署 Agent', 'Help large firms redesign processes and deploy agents'), stocks: ['106.ACN', '106.IBM'] },
      ],
      demand: [
        { id: 'ent', label: tx('企业与政府', 'Enterprises & government'), role: tx('为效率买单，预算从人力转向软件', 'Pay for productivity, shifting budget from labor to software') },
        { id: 'smb', label: tx('中小企业与个人', 'Small businesses & individuals'), role: tx('订阅创作和财税工具', 'Subscribe to creative and finance tools') },
      ],
      edges: [
        { from: 'models', to: 'workflow', label: tx('模型调用', 'Model calls') },
        { from: 'models', to: 'tools', label: tx('模型调用', 'Model calls') },
        { from: 'data', to: 'workflow', label: tx('企业数据', 'Enterprise data') },
        { from: 'workflow', to: 'channel', label: tx('实施交付', 'Implementation') },
        { from: 'channel', to: 'ent', label: tx('流程改造', 'Process redesign') },
        { from: 'workflow', to: 'ent', label: tx('订阅与按量', 'Subscriptions & usage') },
        { from: 'tools', to: 'smb', label: tx('订阅加 AI 额度', 'Subscriptions plus AI credits') },
      ],
    },
    drivers: [
      tx('模型调用成本持续下降，应用毛利空间变大。', 'Falling model costs widen app gross margins.'),
      tx('Agent 能完成完整任务，打开按结果收费的新市场。', 'Agents that finish whole tasks open a market for outcome-based pricing.'),
      tx('企业从试点走向大规模部署，AI 合同金额变大。', 'Enterprises moving from pilots to rollouts sign bigger AI contracts.'),
      tx('人力成本高、招人难，企业更愿意为自动化付费。', 'High labor costs and hiring difficulty make firms more willing to pay for automation.'),
    ],
    risks: [
      tx('AI 提高效率后，企业需要的软件席位可能减少。', 'If AI boosts productivity, companies may need fewer seats.'),
      tx('大模型公司和 AI 原生公司直接做应用，和老牌软件正面竞争。', 'Model labs and AI-native startups build apps that compete head-on with incumbents.'),
      tx('AI 收入迟迟不明显，市场给老牌软件的估值持续下修。', 'If AI revenue is slow to show, the market keeps de-rating incumbents.'),
      tx('按用量收费让收入可见度下降，模型成本也压缩毛利。', 'Usage pricing lowers revenue visibility, and model costs eat into margins.'),
    ],
    watch: [
      tx('各公司披露的 AI 产品收入、客户数或 Agent 使用量', 'Disclosed AI product revenue, customer counts or agent usage'),
      tx('净收入留存率和席位数变化', 'Net revenue retention and seat-count trends'),
      tx('当期剩余履约义务（cRPO）增速', 'Current RPO (cRPO) growth'),
      tx('按用量、按结果收费在新合同中的比重', 'Share of new contracts priced by usage or outcome'),
      tx('大模型公司推出企业应用产品的进展', 'Model labs’ progress with enterprise app products'),
    ],
  },

  cybersecurity: {
    updated: '2026-12-24',
    summary: tx(
      '网络安全是企业 IT 预算里最难砍的一块：攻击不会因为经济放缓而减少，合规要求只多不少。行业正从“买很多单点产品”转向“少数几家平台全包”，终端、网络、云和身份几条线在融合，CrowdStrike、Palo Alto 这类平台型公司受益最多。AI 让攻击更便宜、更频繁，同时也带来了模型、Agent 和数据这些新的保护对象。',
      'Security is the hardest line to cut in an IT budget: attacks do not slow in a downturn, and compliance only grows. Buyers are moving from many point products to a few platforms that cover endpoint, network, cloud and identity, which favors platform players such as CrowdStrike and Palo Alto. AI makes attacks cheaper and more frequent, and adds new things to protect: models, agents and data.',
    ),
    logic: [
      tx('上云、远程办公和 AI 应用让企业的攻击面不断扩大。', 'Cloud, remote work and AI apps keep widening the attack surface.'),
      tx('勒索软件和数据泄露损失越来越大，监管还要求及时披露，安全预算优先级高。', 'Ransomware and breaches get costlier and must be disclosed, keeping security budgets a priority.'),
      tx('安全团队人手不够，更愿意买整合好的平台、用 AI 自动处理告警。', 'Short-staffed teams prefer integrated platforms and AI that triages alerts.'),
      tx('平台厂商按订阅收费、续约率高，收入可见度好。', 'Platform vendors sell subscriptions with high renewal rates, making revenue predictable.'),
    ],
    chain: {
      upstream: [
        { id: 'cloud', label: tx('云与 AI 工作负载', 'Cloud & AI workloads'), role: tx('业务上云和 AI 应用带来新的攻击面', 'Cloud migration and AI apps create new attack surfaces'), stocks: ['105.MSFT', '105.AMZN', '105.GOOGL'], theme: 'cloud-computing' },
      ],
      core: [
        { id: 'endpoint', label: tx('终端与云安全', 'Endpoint & cloud security'), role: tx('电脑、服务器和云主机的检测与响应', 'Detection and response on PCs, servers and cloud hosts'), stocks: ['105.CRWD'] },
        { id: 'network', label: tx('网络与零信任', 'Network & zero trust'), role: tx('防火墙、SASE，把访问控制搬到云上', 'Firewalls and SASE, moving access control to the cloud'), stocks: ['105.PANW', '105.FTNT', '105.ZS', '106.NET'] },
        { id: 'identity', label: tx('身份与访问管理', 'Identity & access'), role: tx('谁能登录、能访问什么，是多数入侵的起点', 'Who can log in and to what; where most breaches start'), stocks: ['105.OKTA'] },
      ],
      downstream: [
        { id: 'platform', label: tx('安全平台与安全运营', 'Security platforms & SecOps'), role: tx('统一数据和控制台，用 AI 分析告警', 'One data layer and console, with AI triaging alerts'), stocks: ['105.CRWD', '105.PANW', '105.MSFT'] },
      ],
      demand: [
        { id: 'buyers', label: tx('企业与政府', 'Enterprises & government'), role: tx('按订阅付费，续约率高，预算较刚性', 'Pay by subscription, renew at high rates, keep budgets firm') },
      ],
      edges: [
        { from: 'cloud', to: 'endpoint', label: tx('云上工作负载', 'Cloud workloads') },
        { from: 'cloud', to: 'network', label: tx('远程与云访问', 'Remote & cloud access') },
        { from: 'endpoint', to: 'platform', label: tx('模块整合', 'Consolidation') },
        { from: 'network', to: 'platform', label: tx('模块整合', 'Consolidation') },
        { from: 'identity', to: 'platform', label: tx('模块整合', 'Consolidation') },
        { from: 'platform', to: 'buyers', label: tx('订阅交付', 'Subscriptions') },
      ],
    },
    drivers: [
      tx('攻击频率和损失上升，安全进入董事会议程。', 'More frequent and costlier attacks put security on the board agenda.'),
      tx('企业精简供应商，平台厂商拿走更多份额。', 'Vendor consolidation shifts share to platform players.'),
      tx('AI 应用和 Agent 带来新的防护需求，如模型和数据安全、Agent 身份管理。', 'AI apps and agents need new protection, from model and data security to agent identities.'),
      tx('合规与披露要求持续收紧。', 'Compliance and disclosure rules keep tightening.'),
    ],
    risks: [
      tx('估值普遍较高，增速放缓时股价回调大。', 'Valuations are high, so slowing growth brings sharp pullbacks.'),
      tx('平台整合挤压单点厂商，赢家和输家分化明显。', 'Consolidation squeezes point vendors; winners and losers diverge.'),
      tx('微软等巨头捆绑销售安全产品，压低价格。', 'Bundling by giants such as Microsoft pressures pricing.'),
      tx('厂商自身出事故（如有缺陷的更新）会损害信任和续约。', 'A vendor’s own incident, such as a faulty update, can hurt trust and renewals.'),
    ],
    watch: [
      tx('年度经常性收入（ARR）增速和净新增 ARR', 'ARR growth and net new ARR'),
      tx('净收入留存率和单客户购买模块数', 'Net revenue retention and modules per customer'),
      tx('平台化交易带来的折扣和账单节奏变化', 'Discounting and billing changes from platform deals'),
      tx('重大安全事件和新披露规则后的预算动向', 'Budget moves after major breaches and new disclosure rules'),
    ],
  },

  'digital-ads': {
    updated: '2026-12-24',
    summary: tx(
      '数字广告的钱越来越集中在掌握用户和数据的大平台：谷歌的搜索与 YouTube、Meta 的社交、亚马逊的电商广告占了大头。AI 推荐和自动投放让广告更准、更好衡量，平台变现效率在提升；AppLovin 在应用内广告、The Trade Desk 在开放互联网程序化投放上各占一块。最大的变数是 AI 聊天和 AI 搜索会不会改变搜索广告格局，以及隐私规则和反垄断。',
      'Digital ad dollars keep concentrating on platforms that own users and data: Google Search and YouTube, Meta’s social apps and Amazon’s retail ads take most of it. AI recommendations and automated buying make ads more precise and measurable, lifting monetization. AppLovin leads in-app ads and The Trade Desk programmatic buying on the open web. The big swing factors are whether AI chat and AI search reshape search ads, plus privacy rules and antitrust.',
    ),
    logic: [
      tx('用户时间越来越集中在少数几个大平台上。', 'People spend more of their time on a handful of big platforms.'),
      tx('平台用大算力训练推荐和投放模型，广告转化率和回报率上升。', 'Platforms train recommendation and bidding models on heavy compute, raising conversion and returns.'),
      tx('AI 还能自动生成素材、自动出价，中小广告主投放门槛下降。', 'AI also generates creatives and bids automatically, lowering the bar for small advertisers.'),
      tx('效果可衡量，广告主持续加预算，份额继续向头部平台集中。', 'Measurable results keep budgets growing and concentrating at the top.'),
    ],
    chain: {
      upstream: [
        { id: 'compute', label: tx('推荐模型算力', 'Compute for ad models'), role: tx('平台自建 GPU 集群训练推荐与投放模型', 'Platforms build GPU clusters to train ranking and bidding models'), stocks: ['105.NVDA', '105.AVGO'], theme: 'cloud-computing' },
      ],
      core: [
        { id: 'walled', label: tx('搜索与社交平台', 'Search & social platforms'), role: tx('自有流量加 AI 自动投放', 'Own traffic plus AI-automated buying'), stocks: ['105.GOOGL', '105.META', '106.RDDT', '106.PINS'] },
        { id: 'retail', label: tx('电商广告', 'Retail media'), role: tx('离购买最近，能直接衡量销售', 'Closest to purchase; sales are directly measurable'), stocks: ['105.AMZN'] },
        { id: 'adtech', label: tx('程序化与应用内广告', 'Programmatic & in-app ads'), role: tx('在开放互联网、联网电视和手游里买量', 'Buy inventory across the open web, connected TV and mobile games'), stocks: ['105.APP', '105.TTD'] },
      ],
      downstream: [
        { id: 'content', label: tx('内容与游戏流量', 'Content & game inventory'), role: tx('流媒体、手游提供广告位', 'Streaming and mobile games supply ad slots'), theme: 'gaming' },
      ],
      demand: [
        { id: 'advertisers', label: tx('广告主', 'Advertisers'), role: tx('品牌、电商卖家和应用开发者按效果付费', 'Brands, online sellers and app developers paying for results') },
      ],
      edges: [
        { from: 'compute', to: 'walled', label: tx('训练推荐模型', 'Training ad models') },
        { from: 'compute', to: 'adtech', label: tx('投放模型', 'Bidding models') },
        { from: 'adtech', to: 'content', label: tx('程序化买量', 'Programmatic buys') },
        { from: 'advertisers', to: 'walled', label: tx('投放预算', 'Ad budget') },
        { from: 'advertisers', to: 'retail', label: tx('投放预算', 'Ad budget') },
        { from: 'advertisers', to: 'adtech', label: tx('投放预算', 'Ad budget') },
      ],
    },
    drivers: [
      tx('AI 推荐和自动投放提升广告效果与单价。', 'AI recommendations and automated buying lift ad performance and pricing.'),
      tx('电商广告、联网电视广告这些新场景增长快。', 'Retail media and connected-TV ads are growing fast.'),
      tx('短视频和社区内容带来更多可变现的用户时长。', 'Short video and communities add monetizable time spent.'),
      tx('AI 助手和聊天产品里出现新的广告形式。', 'New ad formats are emerging inside AI assistants and chat products.'),
    ],
    risks: [
      tx('AI 聊天和 AI 搜索分流传统搜索，冲击搜索广告。', 'AI chat and AI search could divert queries and hurt search ads.'),
      tx('反垄断诉讼和监管可能限制大平台的广告业务。', 'Antitrust cases and regulation could constrain big platforms’ ad businesses.'),
      tx('隐私政策收紧，影响定向和效果衡量。', 'Tighter privacy rules hurt targeting and measurement.'),
      tx('经济下行时广告主最先削减预算，推荐模型的资本开支却难以缩减。', 'Advertisers cut first in a downturn, while capex on ad models is hard to cut.'),
    ],
    watch: [
      tx('谷歌搜索广告增速和 AI 搜索对点击的影响', 'Google search-ad growth and AI search’s effect on clicks'),
      tx('Meta 广告展示量和单价变化', 'Meta ad impressions and price per ad'),
      tx('亚马逊广告收入增速', 'Amazon advertising revenue growth'),
      tx('AI 聊天产品的广告商业化进展', 'Ad monetization progress in AI chat products'),
      tx('主要反垄断案件的判决和整改要求', 'Rulings and remedies in major antitrust cases'),
    ],
  },

  // ───────────── 物理 AI ─────────────
  'edge-ai': {
    updated: '2026-12-24',
    summary: tx(
      '端侧 AI 是指模型不在云上、而在手机、电脑、汽车和机器人本机运行。小模型能力变强、隐私和延迟要求、以及云端推理成本，都在推动一部分 AI 计算搬到终端。受益的是做终端芯片和架构的公司（高通、Arm、苹果自研芯片）以及代工厂；终端换机周期能否因 AI 加快，是这个主题最直接的检验。',
      'Edge AI means running models on the phone, PC, car or robot instead of in the cloud. Stronger small models, privacy and latency needs, and the cost of cloud inference are pushing some AI work onto devices. Beneficiaries are device chip and architecture companies (Qualcomm, Arm, Apple’s own silicon) and the foundries behind them. Whether AI speeds up device upgrade cycles is the most direct test of the theme.',
    ),
    logic: [
      tx('模型压缩和蒸馏让小模型在本机就能完成不少任务。', 'Compression and distillation let small models handle many tasks locally.'),
      tx('本机推理更快、更省云成本，也更能保护隐私。', 'Local inference is faster, cheaper than the cloud and better for privacy.'),
      tx('终端芯片需要更强的 NPU 和更大内存，单颗芯片价值提升。', 'Device chips need stronger NPUs and more memory, raising value per chip.'),
      tx('同一套芯片和架构延伸到汽车和机器人，打开新的市场。', 'The same chips and architectures extend into cars and robots, opening new markets.'),
    ],
    chain: {
      upstream: [
        { id: 'ip', label: tx('芯片架构与训练', 'Chip IP & training'), role: tx('CPU/NPU 架构授权，模型在云端训练后下放', 'CPU/NPU architecture licenses; models trained in the cloud then shipped down'), stocks: ['105.ARM', '105.NVDA'], theme: 'ai-compute' },
        { id: 'fab', label: tx('先进制程与存储', 'Leading-edge fabs & memory'), role: tx('代工和终端内存', 'Foundry capacity and device memory'), stocks: ['106.TSM', '105.MU'], theme: 'ai-memory' },
      ],
      core: [
        { id: 'soc', label: tx('终端 AI 芯片', 'Device AI chips'), role: tx('手机、电脑、汽车用的集成 NPU 芯片', 'NPU-equipped chips for phones, PCs and cars'), stocks: ['105.QCOM', '105.AMD', '105.INTC'] },
        { id: 'device', label: tx('终端品牌', 'Device makers'), role: tx('自研芯片加本机模型，掌握用户入口', 'Own silicon plus on-device models, owning the user'), stocks: ['105.AAPL', '106.DELL'] },
      ],
      downstream: [
        { id: 'robot', label: tx('机器人', 'Robots'), role: tx('本机感知与运动控制', 'Onboard perception and motion control'), theme: 'robotics' },
        { id: 'car', label: tx('智能汽车', 'Smart cars'), role: tx('车载感知与决策芯片', 'In-car perception and planning chips'), theme: 'autonomous-driving' },
      ],
      demand: [
        { id: 'consumers', label: tx('消费者与企业用户', 'Consumers & business users'), role: tx('为新功能换手机、换电脑', 'Upgrade phones and PCs for new features') },
      ],
      edges: [
        { from: 'ip', to: 'soc', label: tx('架构授权', 'Architecture licenses') },
        { from: 'fab', to: 'soc', label: tx('制造与内存', 'Manufacturing & memory') },
        { from: 'soc', to: 'device', label: tx('芯片供货', 'Chip supply') },
        { from: 'soc', to: 'robot', label: tx('端侧芯片与模型', 'On-device chips & models') },
        { from: 'soc', to: 'car', label: tx('车载芯片', 'In-car chips') },
        { from: 'device', to: 'consumers', label: tx('换机', 'Upgrades') },
      ],
    },
    drivers: [
      tx('小模型能力快速提升，本机能做的事越来越多。', 'Small models improve fast, so devices can do more locally.'),
      tx('AI 功能可能缩短手机和电脑的换机周期。', 'AI features may shorten phone and PC upgrade cycles.'),
      tx('汽车和机器人需要低延迟的本机算力。', 'Cars and robots need low-latency onboard compute.'),
      tx('Arm 架构在电脑和服务器扩张，授权费率提升。', 'Arm expands into PCs and servers with higher royalty rates.'),
    ],
    risks: [
      tx('杀手级端侧应用迟迟没出现，换机周期没有明显加快。', 'No killer on-device app arrives, and upgrade cycles do not speed up.'),
      tx('内存等元器件涨价挤压终端利润或抑制销量。', 'Rising memory and component costs squeeze device margins or dent volumes.'),
      tx('大客户自研芯片，芯片厂商失去份额。', 'Big customers design their own chips, taking share from chip vendors.'),
      tx('关税和出口管制影响供应链和中国市场销售。', 'Tariffs and export controls disrupt supply chains and China sales.'),
    ],
    watch: [
      tx('智能手机和电脑出货量与换机周期', 'Smartphone and PC shipments and upgrade cycles'),
      tx('苹果、高通等终端 AI 功能的推出节奏和用户采用', 'Rollout and adoption of on-device AI features at Apple, Qualcomm and peers'),
      tx('Arm 授权费收入和新架构渗透', 'Arm royalty revenue and uptake of new architectures'),
      tx('高通汽车和物联网业务的收入增速', 'Qualcomm automotive and IoT revenue growth'),
    ],
  },

  robotics: {
    updated: '2026-12-24',
    summary: tx(
      '机器人主题分两层：一层是已经在赚钱的工业自动化和仓储机器人，靠劳动力短缺和制造回流驱动；另一层是还在早期的人形机器人，靠机器人基础模型和端侧算力进步驱动。前者看订单和工厂资本开支，后者看量产进度和单机成本。电机里的永磁体依赖稀土，供应链安全是绕不开的问题。',
      'Robotics has two layers. Industrial automation and warehouse robots already make money, driven by labor shortages and reshoring. Humanoid robots are still early, driven by robot foundation models and better onboard compute. The first is about orders and factory capex; the second is about production progress and unit cost. Motors rely on rare-earth magnets, so supply security cannot be ignored.',
    ),
    logic: [
      tx('劳动力短缺和人工成本上升，让企业更愿意用机器换人。', 'Labor shortages and rising wages make automation more attractive.'),
      tx('制造回流和供应链重建带来新工厂和仓库的自动化投资。', 'Reshoring and supply-chain rebuilding bring automation spending in new plants and warehouses.'),
      tx('机器人基础模型和端侧芯片让机器人能适应更多非标准任务。', 'Robot foundation models and edge chips let robots handle more unstructured tasks.'),
      tx('量产后单机成本下降，人形和通用机器人才可能大规模商用。', 'Only when volume lowers unit cost can humanoid and general-purpose robots scale.'),
    ],
    chain: {
      upstream: [
        { id: 'magnets', label: tx('稀土永磁与电机', 'Rare-earth magnets & motors'), role: tx('关节电机的关键材料', 'Key material for joint motors'), stocks: ['106.MP'], theme: 'rare-earths' },
        { id: 'brain', label: tx('端侧芯片与机器人模型', 'Edge chips & robot models'), role: tx('本机感知、规划和运动控制', 'Onboard perception, planning and motion control'), stocks: ['105.NVDA', '105.QCOM'], theme: 'edge-ai' },
      ],
      core: [
        { id: 'industrial', label: tx('工业自动化', 'Industrial automation'), role: tx('控制系统、协作机械臂和测试设备', 'Controls, collaborative arms and test equipment'), stocks: ['106.ROK', '105.TER'] },
        { id: 'warehouse', label: tx('仓储机器人', 'Warehouse robots'), role: tx('自动化仓储与物流系统', 'Automated storage and logistics systems'), stocks: ['105.SYM'] },
        { id: 'humanoid', label: tx('人形机器人', 'Humanoid robots'), role: tx('通用机器人，仍处在试产阶段', 'General-purpose robots, still in pilot production'), stocks: ['105.TSLA'] },
      ],
      downstream: [
        { id: 'integrators', label: tx('系统集成与运维', 'Integrators & service'), role: tx('产线设计、安装和售后', 'Line design, installation and after-sales') },
      ],
      demand: [
        { id: 'factories', label: tx('工厂与仓储物流', 'Factories & logistics'), role: tx('制造业、零售和电商的自动化投资', 'Automation spend by manufacturers, retailers and e-commerce'), stocks: ['105.AMZN'] },
      ],
      edges: [
        { from: 'magnets', to: 'humanoid', label: tx('关节电机', 'Joint motors') },
        { from: 'magnets', to: 'industrial', label: tx('伺服电机', 'Servo motors') },
        { from: 'brain', to: 'humanoid', label: tx('端侧芯片与模型', 'On-device chips & models') },
        { from: 'industrial', to: 'integrators', label: tx('设备供货', 'Equipment supply') },
        { from: 'integrators', to: 'factories', label: tx('产线交付', 'Line delivery') },
        { from: 'warehouse', to: 'factories', label: tx('系统交付', 'System delivery') },
        { from: 'humanoid', to: 'factories', label: tx('试点部署', 'Pilot deployments') },
      ],
    },
    drivers: [
      tx('劳动力短缺和制造回流推动自动化投资。', 'Labor shortages and reshoring drive automation spending.'),
      tx('机器人基础模型和仿真训练进步，机器人能学更多任务。', 'Advances in robot foundation models and simulation let robots learn more tasks.'),
      tx('大型零售和电商持续升级仓储自动化。', 'Large retailers and e-commerce keep upgrading warehouse automation.'),
      tx('人形机器人进入工厂试点，量产计划逐步明确。', 'Humanoids enter factory pilots, with production plans taking shape.'),
    ],
    risks: [
      tx('人形机器人量产和成本下降慢于预期，估值落空。', 'Humanoid production and cost declines lag, deflating valuations.'),
      tx('工业自动化跟制造业资本开支周期走，景气下行时订单下滑。', 'Industrial automation follows factory capex and falls in downturns.'),
      tx('稀土供应受出口管制影响，电机成本和交付受冲击。', 'Rare-earth export controls hit motor costs and deliveries.'),
      tx('仓储机器人客户集中，单一大客户变化影响大。', 'Warehouse robotics depends on a few large customers.'),
    ],
    watch: [
      tx('美国制造业 PMI 和工厂建设投资', 'US manufacturing PMI and factory construction spending'),
      tx('工业自动化公司的订单和积压订单', 'Orders and backlog at industrial automation companies'),
      tx('人形机器人的试点客户、产量目标和单机成本进展', 'Humanoid pilot customers, production targets and unit-cost progress'),
      tx('稀土永磁的出口管制和本土产能建设', 'Rare-earth magnet export controls and domestic capacity build-out'),
    ],
  },

  'autonomous-driving': {
    updated: '2026-12-24',
    summary: tx(
      '自动驾驶有两条路：一条是车企把辅助驾驶做进量产车，靠卖车和软件订阅变现；另一条是无人驾驶出租车（Robotaxi），在获批城市运营、按里程收费。两条路都靠车载 AI 芯片和大量行驶数据训练端到端模型。真正的拐点在于法规放开和单车成本下降；网约车平台既可能成为无人车的分发渠道，也可能被自营车队绕开。',
      'Autonomous driving runs on two paths. Automakers build driver assistance into production cars and earn from car sales and software subscriptions; robotaxis operate in approved cities and charge per mile. Both rely on in-car AI chips and large volumes of driving data to train end-to-end models. The real turning points are looser regulation and lower vehicle cost, and ride-hailing platforms could either distribute robotaxis or be bypassed by operators’ own fleets.',
    ),
    logic: [
      tx('车载 AI 芯片和端到端模型让自动驾驶能力快速提升。', 'In-car AI chips and end-to-end models are rapidly improving self-driving.'),
      tx('车队越大、里程越多，训练数据越多，模型越好。', 'Bigger fleets and more miles mean more training data and better models.'),
      tx('Robotaxi 先在法规允许的城市运营，再逐步扩城。', 'Robotaxis start in cities that allow them and expand step by step.'),
      tx('单车成本降下来、车队规模上去后，按里程收费才能盈利。', 'Per-mile economics only work once vehicle cost falls and fleets scale.'),
    ],
    chain: {
      upstream: [
        { id: 'chips', label: tx('车载 AI 芯片与感知', 'In-car AI chips & sensing'), role: tx('运行感知与决策模型', 'Run perception and planning models'), stocks: ['105.NVDA', '105.MBLY', '105.QCOM'], theme: 'edge-ai' },
        { id: 'battery', label: tx('动力电池', 'EV batteries'), role: tx('电动车队的核心成本', 'A core cost of electric fleets'), stocks: ['106.ALB'], theme: 'lithium' },
      ],
      core: [
        { id: 'oem', label: tx('车企辅助驾驶', 'Automaker driver assistance'), role: tx('量产车上的软件，可订阅升级', 'Software in production cars, sold as upgrades'), stocks: ['105.TSLA'] },
        { id: 'robotaxi', label: tx('Robotaxi 运营商', 'Robotaxi operators'), role: tx('自有车队在获批城市运营', 'Own fleets operating in approved cities'), stocks: ['105.GOOGL', '105.TSLA', '105.PONY'] },
      ],
      downstream: [
        { id: 'platforms', label: tx('网约车平台', 'Ride-hailing platforms'), role: tx('提供乘客需求和车队调度', 'Supply rider demand and fleet dispatch'), stocks: ['106.UBER', '105.LYFT'] },
      ],
      demand: [
        { id: 'riders', label: tx('乘客与车主', 'Riders & car owners'), role: tx('按里程付费或买车订阅', 'Pay per mile or subscribe with the car') },
      ],
      edges: [
        { from: 'chips', to: 'oem', label: tx('车载算力', 'Onboard compute') },
        { from: 'chips', to: 'robotaxi', label: tx('车载算力', 'Onboard compute') },
        { from: 'battery', to: 'robotaxi', label: tx('电动车队', 'Electric fleets') },
        { from: 'robotaxi', to: 'platforms', label: tx('接入平台派单', 'Listed on platforms') },
        { from: 'platforms', to: 'riders', label: tx('叫车服务', 'Ride service') },
        { from: 'oem', to: 'riders', label: tx('卖车与订阅', 'Cars & subscriptions') },
        { from: 'riders', to: 'oem', label: tx('行驶数据回流', 'Driving data flows back') },
      ],
    },
    drivers: [
      tx('Robotaxi 运营城市和车队规模持续扩大。', 'Robotaxi cities and fleets keep expanding.'),
      tx('端到端模型让系统能力提升更快。', 'End-to-end models speed up capability gains.'),
      tx('联邦和各州法规逐步明确，为无人驾驶商业化铺路。', 'Clearer federal and state rules pave the way for driverless service.'),
      tx('传感器和芯片成本下降，单车成本降低。', 'Cheaper sensors and chips lower per-vehicle cost.'),
    ],
    risks: [
      tx('严重事故可能引发监管收紧和公众抵触。', 'A serious accident could trigger tighter rules and public backlash.'),
      tx('扩城速度可能慢于预期。', 'Expansion into new cities could be slower than expected.'),
      tx('Robotaxi 车队重资产，盈利周期长。', 'Robotaxi fleets are capital-heavy with long paths to profit.'),
      tx('网约车平台的角色不确定，可能被自营车队绕开。', 'Ride-hailing platforms may be bypassed by operators going direct.'),
    ],
    watch: [
      tx('主要 Robotaxi 运营商的城市数、车队规模和每周单量', 'Cities, fleet size and weekly rides at leading robotaxi operators'),
      tx('辅助驾驶软件的订阅率和版本进展', 'Driver-assistance subscription rates and software releases'),
      tx('联邦与各州自动驾驶法规变化', 'Federal and state autonomous-driving rule changes'),
      tx('事故、召回和监管调查', 'Accidents, recalls and regulatory investigations'),
      tx('网约车平台与无人车公司的合作进展', 'Partnerships between ride-hailing platforms and robotaxi companies'),
    ],
  },
}
