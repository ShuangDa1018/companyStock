import { type Text } from '../stocks'
import type { IndustryAnalysis } from '../gicsAnalysis'

/** 信息技术（45）与通信服务（50）各行业的分析，写法见 ../gicsAnalysis.ts */
const tx = (zh: string, en: string): Text => ({ zh, en })

const CLOUDS = ['105.MSFT', '105.AMZN', '105.GOOGL', '106.ORCL']

export const TECH_COMM_ANALYSIS: Record<string, IndustryAnalysis> = {
  // ───────────── 45 信息技术 ─────────────
  '451020': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('企业可自由支配的 IT 项目预算，以及 AI 算力租赁的需求和融资成本。', 'Discretionary enterprise IT project budgets, plus demand for rented AI compute and the cost of financing it.'),
    summary: tx(
      'IT 服务行业包括两类很不一样的公司：一类是 IBM、埃森哲这样的咨询与外包商，按人天或项目收费，帮企业做系统集成、上云和数字化改造；另一类是互联网基础设施，包括 CDN、域名和新兴的 AI 算力云（CoreWeave、Nebius），按用量或长约出租网络与算力。咨询业务跟着企业的可选 IT 预算起伏，目前最大的争论是 AI 会不会压缩按人头计费的外包模式。算力云增长很快，但重资产、高负债，订单集中在少数大模型公司和云厂商。',
      'IT Services holds two very different groups. Consultants and outsourcers such as IBM and Accenture bill by the hour or project to integrate systems, move workloads to the cloud and modernize operations. Internet infrastructure companies, including CDNs, domain registries and the new AI neoclouds such as CoreWeave and Nebius, rent out network capacity and compute on usage or long contracts. Consulting rises and falls with discretionary IT budgets, and the main debate is whether AI will shrink headcount-based outsourcing. Neoclouds are growing fast but are asset-heavy, debt-funded and depend on a few model labs and hyperscalers.',
    ),
    logic: [
      tx('企业要上云、整合数据、部署 AI，但缺少足够的技术人员。', 'Companies want to move to the cloud, unify data and deploy AI but lack enough technical staff.'),
      tx('咨询与外包商提供人手和方法，按项目或人天收费，利润取决于人员利用率和单价。', 'Consultants and outsourcers supply people and methods, billing by project or day; profit depends on utilization and rates.'),
      tx('AI 训练和推理需要大量 GPU，算力云买入 GPU、租用机房，再按长约出租给模型公司和云厂商。', 'AI training and inference need masses of GPUs; neoclouds buy GPUs, lease data-center space and rent capacity on long contracts to labs and hyperscalers.'),
      tx('算力云的回报取决于出租率、合约期限和融资成本，CDN 与域名则靠用量和稳定的续费。', 'Neocloud returns hinge on utilization, contract length and funding costs; CDNs and registries rely on traffic and steady renewals.'),
      tx('AI 提高交付效率，既可能压低按人计费的收入，也可能带来新的改造项目，这是咨询商估值的核心变量。', 'AI raises delivery productivity, which could cut headcount-based revenue or create new transformation work; that is the key valuation question for consultants.'),
    ],
    chain: {
      upstream: [
        { id: 'chips', label: tx('GPU 与服务器', 'GPUs & servers'), role: tx('算力云最大的成本项', 'The largest cost for neoclouds'), stocks: ['105.NVDA', '106.DELL', '105.SMCI'], gics: '453010' },
        { id: 'dc', label: tx('数据中心与电力', 'Data centers & power'), role: tx('机房、电力和冷却，常常是交付瓶颈', 'Space, power and cooling, often the delivery bottleneck'), stocks: ['105.EQIX', '106.DLR'], theme: 'data-centers' },
        { id: 'sw', label: tx('软件平台', 'Software platforms'), role: tx('咨询商帮客户实施的 ERP、CRM 和云平台', 'ERP, CRM and cloud platforms that consultants implement'), stocks: ['106.ORCL', '106.CRM', '106.NOW'], gics: '451030' },
      ],
      core: [
        { id: 'consult', label: tx('IT 咨询与外包', 'IT consulting & outsourcing'), role: tx('系统集成、上云和运维外包，按人天或项目收费', 'Integration, migration and managed services billed by day or project'), stocks: ['106.ACN', '106.IBM', '105.CTSH', '106.IT', '106.EPAM'] },
        { id: 'neocloud', label: tx('AI 算力云', 'AI neoclouds'), role: tx('出租 GPU 集群，长约锁定大客户', 'Rent GPU clusters on long contracts to large customers'), stocks: ['105.CRWV', '105.NBIS'], theme: 'cloud-computing' },
        { id: 'edge', label: tx('CDN、域名与边缘网络', 'CDN, domains & edge network'), role: tx('加速和保护网络流量，按用量收费', 'Speed up and protect traffic, billed by usage'), stocks: ['106.NET', '105.AKAM', '105.VRSN'], theme: 'cybersecurity' },
      ],
      downstream: [
        { id: 'hyper', label: tx('大型云平台', 'Hyperscale clouds'), role: tx('既是算力云的大客户，也是咨询商的合作渠道', 'Big neocloud customers and a partner channel for consultants'), stocks: CLOUDS, theme: 'cloud-computing' },
      ],
      demand: [
        { id: 'ent', label: tx('企业与政府', 'Enterprises & governments'), role: tx('为数字化、上云和 AI 改造买单', 'Pay for digitization, cloud migration and AI projects') },
        { id: 'labs', label: tx('大模型公司', 'AI model labs'), role: tx('训练和推理算力的主要租用方', 'Main renters of training and inference compute'), theme: 'ai-applications' },
      ],
      edges: [
        { from: 'chips', to: 'neocloud', label: tx('采购 GPU', 'GPU purchases') },
        { from: 'dc', to: 'neocloud', label: tx('机房与电力', 'Space & power') },
        { from: 'sw', to: 'consult', label: tx('实施与集成', 'Implementation') },
        { from: 'neocloud', to: 'hyper', label: tx('算力转租', 'Capacity leases') },
        { from: 'neocloud', to: 'labs', label: tx('长约算力', 'Long-term compute') },
        { from: 'consult', to: 'ent', label: tx('项目与外包', 'Projects & outsourcing') },
        { from: 'edge', to: 'ent', label: tx('网络加速与防护', 'Delivery & protection') },
      ],
    },
    drivers: [
      tx('企业把 AI 落到业务流程里，需要数据整理、系统集成和变革管理。', 'Putting AI into business processes requires data work, integration and change management.'),
      tx('大模型训练和推理用量增长，带动算力云的长约订单。', 'Growing training and inference usage drives long-term neocloud contracts.'),
      tx('老旧系统改造和上云仍有大量存量需求。', 'Legacy modernization and cloud migration still have a large backlog.'),
      tx('网络流量和安全需求增长，支撑 CDN 与边缘网络的用量。', 'Rising traffic and security needs support CDN and edge-network usage.'),
    ],
    risks: [
      tx('经济放缓时企业先砍可选的咨询项目。', 'In a slowdown, companies cut discretionary consulting first.'),
      tx('AI 提高编码和运维效率，可能压缩按人头计费的外包收入。', 'AI-driven productivity in coding and operations could shrink headcount-based outsourcing revenue.'),
      tx('算力云负债高、客户集中，GPU 贬值和出租价格下跌会侵蚀回报。', 'Neoclouds carry high debt and customer concentration; GPU depreciation and falling rental prices can erode returns.'),
      tx('云厂商自建算力，可能减少对第三方算力云的依赖。', 'Hyperscalers building their own capacity could reduce reliance on third-party neoclouds.'),
    ],
    watch: [
      tx('埃森哲等咨询商的新签订单与 AI 相关订单', 'New bookings and AI-related bookings at Accenture and peers'),
      tx('咨询商员工人数与人员利用率', 'Consultant headcount and utilization'),
      tx('CoreWeave、Nebius 的未交付合同额与资本开支', 'Contract backlog and capex at CoreWeave and Nebius'),
      tx('GPU 租赁价格走势', 'GPU rental price trends'),
      tx('Cloudflare 的大客户数量和净收入留存率', 'Cloudflare large-customer count and net revenue retention'),
    ],
  },

  '451030': {
    updated: '2026-12-24',
    style: 'growth',
    driver: tx('订阅收入的增长与续费率，以及 AI 能否带来按用量收费的新收入。', 'Subscription growth and retention, and whether AI adds new usage-based revenue.'),
    summary: tx(
      '软件行业把代码做成产品卖给企业和个人，主流模式是按年订阅，毛利率高、边际成本低，续费稳定后现金流很好。行业分成应用软件（CRM、ERP、设计、财税、EDA）和系统软件（操作系统、数据库、开发与安全平台），微软、甲骨文横跨两者并经营云平台。当前最大的争论是 AI Agent：它可能替代按席位收费的软件，也可能让软件公司按任务和用量收取更多钱，掌握数据和工作流入口的公司更有利。',
      'Software companies package code into products for businesses and consumers, mostly sold as annual subscriptions with high gross margins and low marginal cost, so mature renewals produce strong cash flow. The industry splits into application software (CRM, ERP, design, tax and finance, chip-design EDA) and systems software (operating systems, databases, developer and security platforms); Microsoft and Oracle span both and also run clouds. The central debate is AI agents: they may replace seat-based software, or let vendors charge more per task and usage. Companies that own the data and the workflow are better placed.',
    ),
    logic: [
      tx('企业把业务流程、数据和安全交给软件，切换成本高，形成长期订阅关系。', 'Businesses run workflows, data and security on software with high switching costs, creating long subscription relationships.'),
      tx('订阅收入可预测，新增客户和老客户扩容决定增长，净收入留存率是关键。', 'Subscription revenue is predictable; growth comes from new customers and expansion, so net revenue retention is key.'),
      tx('规模扩大后销售和研发费用被摊薄，利润率和自由现金流持续提高。', 'As scale grows, sales and R&D costs are spread wider and margins and free cash flow rise.'),
      tx('AI 把软件从“给人用的工具”变成“替人干活的 Agent”，收费方式从按席位转向按用量或结果。', 'AI turns software from a tool for people into agents that do the work, shifting pricing from seats toward usage or outcomes.'),
      tx('拥有自有数据、核心工作流和分发渠道的平台更可能吃到 AI 增量，单点工具面临被替代。', 'Platforms with proprietary data, core workflows and distribution are likeliest to capture AI gains; point tools risk replacement.'),
    ],
    chain: {
      upstream: [
        { id: 'cloud', label: tx('云基础设施与大模型', 'Cloud infrastructure & models'), role: tx('软件运行和 AI 功能调用的底座', 'Where software runs and AI features are served'), stocks: ['105.MSFT', '105.AMZN', '105.GOOGL'], theme: 'cloud-computing' },
        { id: 'compute', label: tx('AI 芯片', 'AI chips'), role: tx('决定 AI 功能的推理成本', 'Set the inference cost of AI features'), stocks: ['105.NVDA', '105.AVGO'], gics: '453010' },
      ],
      core: [
        { id: 'apps', label: tx('应用软件', 'Application software'), role: tx('CRM、ERP、设计、财税与 EDA，掌握业务流程', 'CRM, ERP, design, tax and EDA; own the business workflow'), stocks: ['106.CRM', '106.NOW', '105.ADBE', '105.INTU', '105.WDAY', '105.SNPS'], theme: 'ai-applications' },
        { id: 'data', label: tx('系统、数据与开发平台', 'Systems, data & developer platforms'), role: tx('操作系统、数据库、数据仓库和可观测性', 'Operating systems, databases, warehouses and observability'), stocks: ['105.MSFT', '106.ORCL', '105.PLTR', '106.SNOW', '105.MDB', '105.DDOG'], theme: 'data-platforms' },
        { id: 'sec', label: tx('安全软件', 'Security software'), role: tx('预算较刚性，平台化整合是主线', 'Sticky budgets; consolidation onto platforms is the trend'), stocks: ['105.PANW', '105.CRWD', '105.FTNT', '105.ZS'], theme: 'cybersecurity' },
      ],
      downstream: [
        { id: 'si', label: tx('系统集成商', 'System integrators'), role: tx('大型软件项目的实施与定制', 'Implement and customize large software deployments'), stocks: ['106.ACN', '106.IBM'], gics: '451020' },
        { id: 'resell', label: tx('IT 分销与云市场', 'IT resellers & cloud marketplaces'), role: tx('中小企业和安全产品的主要销售渠道', 'Main sales channel for mid-market and security products'), stocks: ['105.CDW', '106.SNX'], gics: '452030' },
      ],
      demand: [
        { id: 'ent', label: tx('企业与政府', 'Enterprises & governments'), role: tx('IT 预算的主体，按席位或用量付费', 'The bulk of IT budgets, paying per seat or usage') },
        { id: 'smb', label: tx('中小企业与个人', 'Small businesses & consumers'), role: tx('财税、设计和办公订阅', 'Tax, design and productivity subscriptions') },
      ],
      edges: [
        { from: 'cloud', to: 'apps', label: tx('托管与模型调用', 'Hosting & model calls') },
        { from: 'cloud', to: 'data', label: tx('底层算力', 'Underlying compute') },
        { from: 'apps', to: 'si', label: tx('实施项目', 'Implementations') },
        { from: 'sec', to: 'resell', label: tx('渠道销售', 'Channel sales') },
        { from: 'si', to: 'ent', label: tx('交付上线', 'Deployment') },
        { from: 'resell', to: 'ent', label: tx('采购与续费', 'Purchasing & renewals') },
        { from: 'apps', to: 'smb', label: tx('线上订阅', 'Online subscriptions') },
      ],
    },
    drivers: [
      tx('AI Agent 和 Copilot 类产品带来新的付费层级与按用量收费。', 'Agent and copilot products add new paid tiers and usage-based revenue.'),
      tx('企业要把自有数据接入 AI，带动数据平台和数据库需求。', 'Connecting company data to AI lifts demand for data platforms and databases.'),
      tx('AI 带来新的攻击面，安全预算保持刚性并向平台集中。', 'AI creates new attack surfaces, keeping security budgets firm and consolidating onto platforms.'),
      tx('规模效应和控制费用让成熟软件公司的利润率持续提升。', 'Scale and cost discipline keep lifting margins at mature software companies.'),
    ],
    risks: [
      tx('AI Agent 减少企业员工数量，按席位收费的软件收入可能下降。', 'If agents reduce headcount, seat-based software revenue could fall.'),
      tx('大模型公司和云厂商直接做应用，挤压独立软件公司。', 'Model labs and clouds moving into applications could squeeze independent vendors.'),
      tx('AI 功能的推理成本压低毛利率。', 'Inference costs of AI features could compress gross margins.'),
      tx('企业 IT 预算收紧时，新签合同和扩容放缓。', 'Tighter IT budgets slow new deals and expansion.'),
    ],
    watch: [
      tx('主要软件公司的剩余履约义务（RPO）和账单增速', 'Remaining performance obligations (RPO) and billings growth at major vendors'),
      tx('净收入留存率与大客户数量', 'Net revenue retention and large-customer counts'),
      tx('AI 产品的付费客户数和按用量收入披露', 'Paying customers and usage revenue disclosed for AI products'),
      tx('微软 Azure 与甲骨文云的增速', 'Growth of Microsoft Azure and Oracle Cloud'),
      tx('CIO 调查中的软件预算增速', 'Software budget growth in CIO surveys'),
    ],
  },

  '452010': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('云厂商、电信运营商和企业的网络资本开支周期。', 'The network capex cycle at hyperscalers, telecom carriers and enterprises.'),
    summary: tx(
      '通信设备行业制造把数据从一处搬到另一处的硬件：数据中心交换机和路由器、光传输设备与光模块、企业网络和公共安全无线电。收入来自客户的资本开支，因此历来跟着运营商和企业的投资周期起伏。现在最大的增量是 AI 集群内部和集群之间的网络，GPU 越多，需要的高速交换和光连接越多，Arista、Ciena、Lumentum 等因此成长性明显增强。争论在于 AI 网络投入能持续多久，以及英伟达自带网络方案和云厂商白牌设备对份额的冲击。',
      'Communications Equipment makes the hardware that moves data: data-center switches and routers, optical transport systems and modules, enterprise networking and public-safety radios. Revenue comes out of customer capex, so it has historically followed carrier and enterprise investment cycles. The biggest source of growth now is networking inside and between AI clusters: more GPUs require more high-speed switching and optical links, which has lifted growth at Arista, Ciena and Lumentum. The debate is how long AI network spending lasts and how much share NVIDIA\'s bundled networking and white-box gear take.',
    ),
    logic: [
      tx('AI 集群里成千上万块 GPU 需要高带宽、低延迟的网络连接成一台“大计算机”。', 'Thousands of GPUs in an AI cluster need high-bandwidth, low-latency networking to act as one machine.'),
      tx('云厂商的资本开支中网络占比上升，带动以太网交换机和光模块订单。', 'Networking takes a larger share of cloud capex, driving orders for Ethernet switches and optical modules.'),
      tx('数据中心之间也要用高速光传输互联，光传输设备厂商随之受益。', 'Data centers also need high-speed optical links between sites, benefiting optical transport vendors.'),
      tx('运营商和企业网络则跟着 5G、宽带和换代周期起伏，增长较慢。', 'Carrier and enterprise networks follow slower 5G, broadband and refresh cycles.'),
      tx('谁能拿到云厂商的下一代设计订单，谁就锁定几年的出货，速率升级周期决定景气。', 'Winning the next-generation design at a hyperscaler locks in years of shipments; speed upgrades set the cycle.'),
    ],
    chain: {
      upstream: [
        { id: 'silicon', label: tx('交换与光通信芯片', 'Switch & optical silicon'), role: tx('交换芯片、DSP 和高速连接芯片', 'Switch chips, DSPs and high-speed connectivity chips'), stocks: ['105.AVGO', '105.MRVL', '105.CRDO'], gics: '453010' },
        { id: 'parts', label: tx('光器件与连接器', 'Optical parts & connectors'), role: tx('激光器、光纤和高速连接器', 'Lasers, fiber and high-speed connectors'), stocks: ['106.COHR', '106.GLW', '106.APH'], gics: '452030' },
      ],
      core: [
        { id: 'switch', label: tx('数据中心交换与路由', 'Data-center switching & routing'), role: tx('AI 后端网络的核心设备', 'Core gear for AI back-end networks'), stocks: ['106.ANET', '105.CSCO'], theme: 'ai-connectivity' },
        { id: 'optical', label: tx('光传输与光模块', 'Optical transport & modules'), role: tx('数据中心内外的高速光连接', 'High-speed optical links inside and between data centers'), stocks: ['106.CIEN', '105.LITE'], theme: 'ai-connectivity' },
        { id: 'radio', label: tx('公共安全与专网通信', 'Public-safety & private radio'), role: tx('警用对讲、指挥调度软件，政府订单稳定', 'Police radios and dispatch software with steady government orders'), stocks: ['106.MSI'] },
      ],
      downstream: [
        { id: 'dc', label: tx('数据中心', 'Data centers'), role: tx('设备部署的物理场所', 'Where the gear is deployed'), stocks: ['105.EQIX', '106.DLR'], theme: 'data-centers' },
      ],
      demand: [
        { id: 'hyper', label: tx('云厂商与 AI 公司', 'Hyperscalers & AI companies'), role: tx('最大、增长最快的买家', 'The largest and fastest-growing buyers'), stocks: CLOUDS, theme: 'cloud-computing' },
        { id: 'telco', label: tx('电信运营商', 'Telecom carriers'), role: tx('骨干网和接入网投资', 'Backbone and access network spending'), stocks: ['106.VZ', '106.T'], gics: '501010' },
        { id: 'gov', label: tx('政府与企业', 'Governments & enterprises'), role: tx('园区网络和公共安全通信', 'Campus networks and public-safety communications') },
      ],
      edges: [
        { from: 'silicon', to: 'switch', label: tx('交换芯片', 'Switch chips') },
        { from: 'parts', to: 'optical', label: tx('激光器与光纤', 'Lasers & fiber') },
        { from: 'switch', to: 'dc', label: tx('部署', 'Deployment') },
        { from: 'optical', to: 'dc', label: tx('光互联', 'Optical links') },
        { from: 'dc', to: 'hyper', label: tx('AI 集群', 'AI clusters') },
        { from: 'optical', to: 'telco', label: tx('骨干网升级', 'Backbone upgrades') },
        { from: 'radio', to: 'gov', label: tx('专网与调度', 'Radio & dispatch') },
      ],
    },
    drivers: [
      tx('AI 集群规模扩大，后端网络从 InfiniBand 向以太网迁移。', 'AI clusters keep growing and back-end networks are shifting from InfiniBand to Ethernet.'),
      tx('交换速率和光模块速率每一两年升级一代。', 'Switch and optical speeds step up a generation every one to two years.'),
      tx('多个数据中心联合训练，带动数据中心互联的光传输需求。', 'Training across multiple sites drives optical data-center interconnect demand.'),
      tx('企业园区网络和公共安全设备的换代需求。', 'Refresh demand for enterprise campus networks and public-safety equipment.'),
    ],
    risks: [
      tx('云厂商削减资本开支，网络订单会快速下滑。', 'A cut in cloud capex would hit network orders quickly.'),
      tx('英伟达捆绑销售自有网络方案，挤压独立交换机厂商。', 'NVIDIA bundling its own networking could squeeze independent switch vendors.'),
      tx('大客户高度集中，单一客户转向自研或白牌设备影响很大。', 'Heavy customer concentration means one buyer switching to in-house or white-box gear matters a lot.'),
      tx('运营商投资疲软，传统电信设备需求偏弱。', 'Weak carrier spending keeps traditional telecom equipment demand soft.'),
    ],
    watch: [
      tx('云厂商资本开支指引', 'Hyperscaler capex guidance'),
      tx('Arista 来自 AI 网络的收入目标与大客户占比', 'Arista AI-networking revenue targets and customer concentration'),
      tx('800G/1.6T 光模块出货节奏', 'Shipment pace of 800G and 1.6T optical modules'),
      tx('Ciena 等光传输厂商的订单出货比', 'Book-to-bill at Ciena and other optical vendors'),
      tx('美国运营商的资本开支计划', 'US carrier capex plans'),
    ],
  },

  '452020': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('手机、电脑的换机周期，服务器资本开支，以及存储芯片和硬盘的价格。', 'Phone and PC replacement cycles, server capex, and memory and hard-drive pricing.'),
    summary: tx(
      '这个行业生产终端和计算硬件：苹果的手机和电脑，戴尔、超微、慧与的服务器与存储系统，以及希捷、西部数据、闪迪的硬盘和闪存。苹果规模最大，靠高端硬件加应用商店和服务收入获得稳定的高利润；其他公司毛利率较低，跟着换机周期、企业 IT 支出和存储价格波动。AI 让服务器和大容量存储的需求明显增加，硬盘和闪存进入涨价周期；争论在于端侧 AI 能否带来新一轮换机，以及 AI 服务器的低毛利能否换来足够利润。',
      'This industry makes devices and computing hardware: Apple\'s phones and computers, servers and storage from Dell, Super Micro and HPE, and hard drives and flash from Seagate, Western Digital and SanDisk. Apple is by far the largest and earns steady high profits from premium hardware plus App Store and services revenue; the others run on thinner margins and move with upgrade cycles, enterprise IT spending and storage prices. AI has sharply raised demand for servers and high-capacity storage, pushing drive and flash prices up. The debates are whether on-device AI triggers a new upgrade cycle, and whether low-margin AI servers earn enough profit.',
    ),
    logic: [
      tx('消费电子靠换机周期驱动，新功能（如端侧 AI）能缩短换机间隔。', 'Consumer devices run on replacement cycles; new features such as on-device AI can shorten them.'),
      tx('苹果用硬件锁定用户，再通过应用商店、订阅和支付持续收费，服务业务利润率更高。', 'Apple locks in users with hardware, then earns ongoing fees from the App Store, subscriptions and payments at higher margins.'),
      tx('AI 数据中心大量采购 GPU 服务器，服务器厂商收入快速增长，但多为组装，毛利率低。', 'AI data centers buy huge numbers of GPU servers; server makers grow fast but mostly assemble, at low margins.'),
      tx('AI 生成和保存的数据激增，大容量硬盘和企业级闪存供不应求，价格上涨直接放大利润。', 'AI generates and stores far more data, so high-capacity drives and enterprise flash run short and price rises flow straight to profit.'),
    ],
    chain: {
      upstream: [
        { id: 'chips', label: tx('处理器与存储芯片', 'Processors & memory chips'), role: tx('终端和服务器最大的成本项', 'The biggest cost in devices and servers'), stocks: ['105.NVDA', '105.QCOM', '105.MU'], gics: '453010' },
        { id: 'ems', label: tx('代工组装与元件', 'Contract assembly & components'), role: tx('富士康等代工组装，连接器和玻璃盖板', 'Assembly by Foxconn and others, connectors and cover glass'), stocks: ['105.FLEX', '106.JBL', '106.GLW'], gics: '452030' },
      ],
      core: [
        { id: 'devices', label: tx('手机与电脑', 'Phones & PCs'), role: tx('苹果主导高端，服务收入提升利润率', 'Apple leads the premium end; services lift margins'), stocks: ['105.AAPL', '106.DELL'], theme: 'edge-ai' },
        { id: 'servers', label: tx('服务器与存储系统', 'Servers & storage systems'), role: tx('AI 服务器整机与企业存储', 'AI server systems and enterprise storage'), stocks: ['106.DELL', '105.SMCI', '106.HPE'], theme: 'ai-servers' },
        { id: 'drives', label: tx('硬盘与闪存', 'Hard drives & flash'), role: tx('数据存储容量，价格周期明显', 'Storage capacity with pronounced price cycles'), stocks: ['105.STX', '105.WDC', '105.SNDK'], theme: 'ai-memory' },
      ],
      downstream: [
        { id: 'carriers', label: tx('运营商与零售渠道', 'Carriers & retail channels'), role: tx('手机补贴和分期销售的主要渠道', 'Main channel for subsidized and installment phone sales'), stocks: ['105.TMUS', '106.VZ'], gics: '501020' },
        { id: 'dist', label: tx('IT 分销商', 'IT distributors'), role: tx('向企业销售电脑和服务器', 'Sell PCs and servers to businesses'), stocks: ['105.CDW', '106.SNX'], gics: '452030' },
      ],
      demand: [
        { id: 'consumers', label: tx('消费者', 'Consumers'), role: tx('换机需求与服务订阅', 'Upgrades and service subscriptions') },
        { id: 'cloud', label: tx('云厂商与企业数据中心', 'Clouds & enterprise data centers'), role: tx('服务器和存储的大买家', 'Major buyers of servers and storage'), stocks: CLOUDS, theme: 'cloud-computing' },
      ],
      edges: [
        { from: 'chips', to: 'servers', label: tx('GPU 与内存', 'GPUs & memory') },
        { from: 'ems', to: 'devices', label: tx('代工组装', 'Assembly') },
        { from: 'devices', to: 'carriers', label: tx('手机销售', 'Phone sales') },
        { from: 'carriers', to: 'consumers', label: tx('套餐与分期', 'Plans & installments') },
        { from: 'servers', to: 'cloud', label: tx('AI 服务器', 'AI servers') },
        { from: 'drives', to: 'cloud', label: tx('大容量存储', 'Bulk storage') },
        { from: 'dist', to: 'cloud', label: tx('企业采购', 'Enterprise purchases') },
      ],
    },
    drivers: [
      tx('AI 数据中心建设带动 GPU 服务器出货。', 'AI data-center buildouts drive GPU server shipments.'),
      tx('数据量激增，硬盘和企业级闪存供需偏紧、价格上行。', 'Data growth tightens supply of drives and enterprise flash and lifts prices.'),
      tx('端侧 AI 功能可能推动手机和电脑换机。', 'On-device AI features may spur phone and PC upgrades.'),
      tx('苹果服务收入持续增长，抬升整体利润率。', 'Growth in Apple services lifts overall margins.'),
    ],
    risks: [
      tx('存储芯片涨价推高整机成本，压缩电脑和服务器厂商的毛利。', 'Rising memory prices raise system costs and squeeze PC and server margins.'),
      tx('关税和供应链集中在亚洲带来成本与交付风险。', 'Tariffs and Asian supply-chain concentration create cost and delivery risks.'),
      tx('应用商店抽成受到反垄断监管挑战。', 'App Store commissions face antitrust challenges.'),
      tx('硬盘和闪存扩产后价格周期反转。', 'Drive and flash prices could reverse once capacity is added.'),
    ],
    watch: [
      tx('iPhone 出货与苹果服务收入增速', 'iPhone shipments and Apple services growth'),
      tx('全球 PC 和手机出货量', 'Global PC and smartphone shipments'),
      tx('戴尔、超微 AI 服务器订单与积压', 'AI server orders and backlog at Dell and Super Micro'),
      tx('NAND 与 DRAM 合约价格', 'NAND and DRAM contract prices'),
      tx('希捷、西部数据的出货容量和毛利率', 'Shipped capacity and gross margin at Seagate and Western Digital'),
    ],
  },

  '452030': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('数据中心、汽车、工业和国防的电子含量与客户库存周期。', 'Electronic content in data centers, autos, industry and defense, and customer inventory cycles.'),
    summary: tx(
      '这个行业是电子产品的“零部件和工具箱”：连接器、传感器、光纤与光器件（安费诺、泰科电子、康宁、Coherent），测试测量与工业仪器（是德科技、Teledyne、斑马），电子代工（捷普、伟创力），以及 CDW、TD Synnex 这样的科技产品经销商。它的需求分散在数据中心、汽车、工业、航空国防和消费电子，因此受整体经济和客户库存周期影响明显。AI 数据中心让高速连接器、光纤和代工组装的需求大增，成为当前最大亮点；工业和汽车需求则仍在等待复苏。',
      'This industry is the parts bin and toolbox of electronics: connectors, sensors, fiber and optical components (Amphenol, TE Connectivity, Corning, Coherent), test and industrial instruments (Keysight, Teledyne, Zebra), contract manufacturing (Jabil, Flex), and distributors such as CDW and TD Synnex. Demand is spread across data centers, autos, industry, aerospace and defense and consumer electronics, so it tracks the broad economy and customer inventory cycles. AI data centers have sharply increased demand for high-speed connectors, fiber and contract assembly, the brightest spot today, while industrial and auto demand is still waiting for a recovery.',
    ),
    logic: [
      tx('几乎所有电子设备都需要连接器、传感器和光纤，电子含量提升直接拉动需求。', 'Nearly all electronics need connectors, sensors and fiber, so rising electronic content drives demand directly.'),
      tx('AI 服务器和机柜内部连接密度大幅提高，高速铜缆、连接器和光纤用量成倍增加。', 'AI servers and racks pack far denser interconnects, multiplying use of high-speed copper, connectors and fiber.'),
      tx('品牌商把组装外包给电子代工厂，代工厂靠规模和良率赚取较薄但稳定的利润。', 'Brands outsource assembly to contract manufacturers, which earn thin but steady margins on scale and yield.'),
      tx('仪器公司卖测试和测量设备，新技术（6G、AI 芯片、国防电子）研发阶段需求最先启动。', 'Instrument makers sell test and measurement gear, which is needed first when new technologies such as 6G, AI chips and defense electronics are in development.'),
      tx('汽车和工业客户去库存结束后，订单会集中回补，形成明显周期。', 'When auto and industrial customers finish destocking, orders snap back, creating clear cycles.'),
    ],
    chain: {
      upstream: [
        { id: 'metals', label: tx('铜与基础材料', 'Copper & base materials'), role: tx('连接器、线缆的主要原料', 'Main inputs for connectors and cables'), theme: 'copper', gics: '151040' },
        { id: 'semis', label: tx('半导体', 'Semiconductors'), role: tx('经销商和代工厂处理的核心器件', 'Core parts handled by distributors and assemblers'), stocks: ['105.TXN', '105.ADI'], gics: '453010' },
      ],
      core: [
        { id: 'components', label: tx('连接器、光纤与元件', 'Connectors, fiber & components'), role: tx('AI 数据中心与汽车电子的关键部件', 'Key parts for AI data centers and auto electronics'), stocks: ['106.APH', '106.TEL', '106.GLW', '106.COHR'], theme: 'ai-connectivity' },
        { id: 'instruments', label: tx('仪器与工业电子', 'Instruments & industrial electronics'), role: tx('测试测量、成像与条码设备', 'Test and measurement, imaging and barcode equipment'), stocks: ['106.KEYS', '106.TDY', '105.ZBRA', '105.ROP'] },
        { id: 'ems', label: tx('电子制造服务', 'Electronic manufacturing services'), role: tx('为品牌商组装服务器和设备', 'Assemble servers and devices for brands'), stocks: ['106.JBL', '105.FLEX', '106.CLS', '105.SANM'], theme: 'ai-servers' },
      ],
      downstream: [
        { id: 'dist', label: tx('科技产品经销', 'Technology distribution'), role: tx('把元件和 IT 产品分销给中小客户', 'Distribute components and IT products to smaller customers'), stocks: ['105.CDW', '106.SNX', '106.ARW', '105.AVT'] },
      ],
      demand: [
        { id: 'dc', label: tx('AI 数据中心', 'AI data centers'), role: tx('当前增长最快的终端市场', 'The fastest-growing end market today'), stocks: CLOUDS, theme: 'data-centers' },
        { id: 'auto', label: tx('汽车与工业', 'Autos & industry'), role: tx('电动化和自动化提高电子含量', 'Electrification and automation raise electronic content'), gics: '251010' },
        { id: 'aero', label: tx('航空航天与国防', 'Aerospace & defense'), role: tx('高可靠部件与仪器，订单稳定', 'High-reliability parts and instruments with steady orders'), gics: '201010' },
      ],
      edges: [
        { from: 'metals', to: 'components', label: tx('铜材', 'Copper') },
        { from: 'semis', to: 'dist', label: tx('芯片分销', 'Chip distribution') },
        { from: 'components', to: 'ems', label: tx('部件', 'Parts') },
        { from: 'ems', to: 'dc', label: tx('服务器组装', 'Server assembly') },
        { from: 'components', to: 'auto', label: tx('汽车电子', 'Auto electronics') },
        { from: 'instruments', to: 'aero', label: tx('测试与成像', 'Test & imaging') },
        { from: 'dist', to: 'auto', label: tx('中小客户供货', 'Supply to smaller customers') },
      ],
    },
    drivers: [
      tx('AI 机柜内部高速互联需求快速增长。', 'Fast-growing demand for high-speed interconnect inside AI racks.'),
      tx('汽车电动化与智能化提高单车电子含量。', 'EVs and driver assistance raise electronic content per vehicle.'),
      tx('国防电子和航空恢复，带动高可靠部件与仪器需求。', 'Defense electronics and aerospace recovery lift demand for high-reliability parts and instruments.'),
      tx('工业客户去库存结束后的补库周期。', 'Restocking once industrial customers finish destocking.'),
    ],
    risks: [
      tx('工业和汽车需求复苏推迟。', 'A delayed recovery in industrial and auto demand.'),
      tx('AI 客户高度集中，订单波动会放大到代工和连接器厂商。', 'Concentrated AI customers mean order swings are amplified at assemblers and connector makers.'),
      tx('铜价上涨抬高成本。', 'Rising copper prices raise costs.'),
      tx('关税和供应链转移带来的成本与执行风险。', 'Cost and execution risks from tariffs and supply-chain relocation.'),
    ],
    watch: [
      tx('安费诺、康宁的数据中心相关收入增速', 'Data-center revenue growth at Amphenol and Corning'),
      tx('电子元件分销商的订单出货比', 'Book-to-bill at electronic component distributors'),
      tx('ISM 制造业指数与新订单分项', 'ISM manufacturing index and new-orders component'),
      tx('全球汽车产量', 'Global light-vehicle production'),
      tx('捷普、Celestica 的 AI 相关收入指引', 'AI-related revenue guidance at Jabil and Celestica'),
    ],
  },

  '453010': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('数据中心（尤其 AI）资本开支，以及消费电子、汽车和工业客户的库存周期。', 'Data-center capex, especially for AI, and inventory cycles at consumer, auto and industrial customers.'),
    summary: tx(
      '半导体行业从设备材料、芯片设计到制造封装形成完整链条：ASML、应用材料等卖设备，台积电代工制造，英伟达、博通、AMD 设计 AI 芯片，美光生产存储，高通、德州仪器、亚德诺供应手机、汽车和工业芯片。这个行业历来是强周期，扩产和去库存会让收入大起大落。当前利润高度集中在 AI 相关的加速芯片、HBM、先进制程和设备上，模拟、汽车和工业芯片则复苏较慢。核心争论是 AI 资本开支的持续性，以及出口管制和台湾集中带来的地缘风险。',
      'Semiconductors form a full chain from tools and materials through design to manufacturing and packaging: ASML and Applied Materials sell equipment, TSMC manufactures, NVIDIA, Broadcom and AMD design AI chips, Micron makes memory, and Qualcomm, Texas Instruments and Analog Devices supply phone, auto and industrial chips. The industry has always been strongly cyclical, with capacity build-outs and inventory corrections causing big revenue swings. Profits today are highly concentrated in AI accelerators, HBM, leading-edge manufacturing and equipment, while analog, auto and industrial chips recover more slowly. The core debates are how long AI capex lasts and the geopolitical risk from export controls and concentration in Taiwan.',
    ),
    logic: [
      tx('终端需求（AI 数据中心、手机、汽车、工业）决定芯片订单。', 'End demand from AI data centers, phones, autos and industry sets chip orders.'),
      tx('芯片设计公司把订单交给代工厂，先进制程和先进封装产能稀缺，代工厂有定价权。', 'Designers place orders with foundries; scarce leading-edge and packaging capacity gives foundries pricing power.'),
      tx('代工厂和存储厂扩产，又把订单传导给设备和材料公司。', 'Foundry and memory expansion pushes orders back to equipment and materials suppliers.'),
      tx('AI 芯片和 HBM 技术壁垒高、供不应求，毛利率远高于传统芯片。', 'AI chips and HBM have high barriers and run short of supply, earning far higher margins than conventional chips.'),
      tx('需求一旦放缓，库存累积、价格下跌，整条链同步收缩，这是行业周期的来源。', 'When demand slows, inventory builds and prices fall across the chain together; that is the source of the cycle.'),
    ],
    chain: {
      upstream: [
        { id: 'tools', label: tx('设备与材料', 'Equipment & materials'), role: tx('光刻、刻蚀、沉积和检测设备', 'Lithography, etch, deposition and inspection tools'), stocks: ['105.ASML', '105.AMAT', '105.LRCX', '105.KLAC'], theme: 'semi-equipment' },
        { id: 'ip', label: tx('EDA 与芯片 IP', 'EDA & chip IP'), role: tx('设计软件和 CPU 架构授权', 'Design software and CPU architecture licenses'), stocks: ['105.SNPS', '105.CDNS', '105.ARM'], gics: '451030' },
        { id: 'foundry', label: tx('代工与封装', 'Foundry & packaging'), role: tx('先进制程与先进封装产能高度集中', 'Leading-edge and advanced-packaging capacity is highly concentrated'), stocks: ['106.TSM', '105.INTC', '105.AMKR'] },
      ],
      core: [
        { id: 'compute', label: tx('AI 与计算芯片', 'AI & compute chips'), role: tx('GPU、定制 ASIC 和 CPU，利润最集中', 'GPUs, custom ASICs and CPUs, where profit concentrates'), stocks: ['105.NVDA', '105.AVGO', '105.AMD', '105.MRVL'], theme: 'ai-compute' },
        { id: 'memory', label: tx('存储芯片', 'Memory chips'), role: tx('DRAM、HBM 与 NAND，价格周期最明显', 'DRAM, HBM and NAND, with the sharpest price cycles'), stocks: ['105.MU', '105.SNDK'], theme: 'ai-memory' },
        { id: 'analog', label: tx('模拟、射频与通用芯片', 'Analog, RF & general-purpose chips'), role: tx('手机、汽车和工业用芯片，产品生命周期长', 'Phone, auto and industrial chips with long product lives'), stocks: ['105.QCOM', '105.TXN', '105.ADI'], theme: 'edge-ai' },
      ],
      downstream: [
        { id: 'systems', label: tx('服务器与终端', 'Servers & devices'), role: tx('把芯片做成整机', 'Turn chips into finished systems'), stocks: ['106.DELL', '105.SMCI', '105.AAPL'], gics: '452020' },
        { id: 'ems', label: tx('电子代工与分销', 'Contract manufacturing & distribution'), role: tx('为汽车和工业客户组装、分销', 'Assemble and distribute for auto and industrial customers'), stocks: ['106.JBL', '106.ARW'], gics: '452030' },
      ],
      demand: [
        { id: 'cloud', label: tx('云厂商与 AI 公司', 'Clouds & AI companies'), role: tx('当前最大的增量需求', 'The largest source of new demand'), stocks: CLOUDS, theme: 'cloud-computing' },
        { id: 'auto', label: tx('汽车与工业', 'Autos & industry'), role: tx('模拟和功率芯片的主要客户', 'Main customers for analog and power chips'), gics: '251020' },
      ],
      edges: [
        { from: 'foundry', to: 'compute', label: tx('代工 + 封装', 'Wafers + packaging') },
        { from: 'ip', to: 'compute', label: tx('设计工具与授权', 'Tools & licenses') },
        { from: 'compute', to: 'systems', label: tx('加速芯片', 'Accelerators') },
        { from: 'memory', to: 'systems', label: tx('HBM 与内存', 'HBM & memory') },
        { from: 'analog', to: 'ems', label: tx('通用芯片', 'General-purpose chips') },
        { from: 'systems', to: 'cloud', label: tx('AI 服务器', 'AI servers') },
        { from: 'ems', to: 'auto', label: tx('模块与板卡', 'Modules & boards') },
      ],
    },
    drivers: [
      tx('云厂商和大模型公司持续加大 AI 资本开支。', 'Clouds and model labs keep increasing AI capex.'),
      tx('HBM 和先进制程供给紧张，维持高价格。', 'Tight HBM and leading-edge supply keep prices high.'),
      tx('汽车电动化、工业自动化提高芯片含量。', 'EVs and factory automation raise chip content.'),
      tx('端侧 AI 推动手机和电脑芯片升级。', 'On-device AI drives phone and PC chip upgrades.'),
    ],
    risks: [
      tx('AI 资本开支放缓，加速芯片、存储和设备订单同步下滑。', 'An AI capex slowdown would hit accelerator, memory and equipment orders together.'),
      tx('出口管制收紧，中国市场收入受损。', 'Tighter export controls hurt China revenue.'),
      tx('先进产能集中在台湾的地缘风险。', 'Geopolitical risk from leading-edge capacity concentrated in Taiwan.'),
      tx('存储扩产过度导致价格回落。', 'Memory overbuilding could push prices down.'),
    ],
    watch: [
      tx('四大云厂商资本开支指引', 'Capex guidance from the four largest clouds'),
      tx('台积电月度营收与资本开支', 'TSMC monthly revenue and capex'),
      tx('DRAM 与 HBM 价格走势', 'DRAM and HBM price trends'),
      tx('费城半导体指数成分公司的库存天数', 'Inventory days across SOX constituents'),
      tx('美国出口管制规则变化', 'Changes to US export-control rules'),
    ],
  },

  // ───────────── 50 通信服务 ─────────────
  '501010': {
    updated: '2026-12-24',
    style: 'defensive',
    driver: tx('宽带与企业用户数和单价，减去网络资本开支和高负债的利息成本。', 'Broadband and enterprise subscribers and pricing, net of network capex and interest on heavy debt.'),
    summary: tx(
      '综合电信服务包括 AT&T、Verizon 这样同时经营固网宽带、企业网络和无线业务的大运营商，以及 Lumen、Iridium、Cogent 这类光纤骨干网、卫星通信等替代运营商。收入主要是按月收取的宽带和网络服务费，需求稳定，但网络建设投入大、负债高，利润对利率和价格竞争敏感。当前的看点是光纤到户替代有线宽带、AI 数据中心之间的光纤租用需求，以及传统铜线业务的持续萎缩。',
      'Diversified Telecom covers large carriers such as AT&T and Verizon that run fixed broadband, enterprise networks and wireless, plus alternative carriers like Lumen, Iridium and Cogent that operate fiber backbones and satellite networks. Revenue is mostly monthly fees for broadband and network services, so demand is steady, but networks are expensive to build and debt is high, leaving profits sensitive to interest rates and price competition. The themes to watch are fiber-to-the-home taking share from cable, fiber leasing between AI data centers, and the ongoing decline of legacy copper businesses.',
    ),
    logic: [
      tx('运营商先投入大量资本铺设光纤和网络，形成难以复制的基础设施。', 'Carriers spend heavily up front to lay fiber and networks that are hard to replicate.'),
      tx('用户按月付费，续费稳定，收入可预测，适合支付高股息。', 'Customers pay monthly with steady renewals, giving predictable revenue that supports high dividends.'),
      tx('光纤覆盖扩大后，宽带和无线捆绑销售降低流失率，提升单用户收入。', 'As fiber coverage widens, bundling broadband with wireless lowers churn and lifts revenue per user.'),
      tx('AI 数据中心之间需要大量光纤带宽，拥有骨干网的运营商获得新的长期租约。', 'AI data centers need lots of fiber capacity between sites, giving backbone owners new long-term leases.'),
      tx('传统铜线和语音业务持续萎缩，抵消一部分增长，债务和利率决定能留给股东多少现金。', 'Legacy copper and voice keep shrinking and offset some growth; debt and rates decide how much cash reaches shareholders.'),
    ],
    chain: {
      upstream: [
        { id: 'equip', label: tx('网络设备', 'Network equipment'), role: tx('光传输、路由和接入设备', 'Optical transport, routing and access gear'), stocks: ['106.CIEN', '105.CSCO'], gics: '452010' },
        { id: 'fiber', label: tx('光纤与铁塔', 'Fiber & towers'), role: tx('光纤光缆和共享铁塔', 'Fiber cable and shared towers'), stocks: ['106.GLW', '106.AMT', '106.CCI'], gics: '601080' },
      ],
      core: [
        { id: 'integrated', label: tx('综合运营商', 'Integrated carriers'), role: tx('光纤宽带、企业网络与无线捆绑', 'Fiber broadband, enterprise networks and wireless bundles'), stocks: ['106.T', '106.VZ'] },
        { id: 'alt', label: tx('替代运营商', 'Alternative carriers'), role: tx('骨干光纤、互联网转接和卫星通信', 'Backbone fiber, internet transit and satellite communications'), stocks: ['105.LUMN', '105.IRDM', '105.CCOI'], theme: 'satellite-internet' },
      ],
      downstream: [
        { id: 'dc', label: tx('数据中心互联', 'Data-center interconnect'), role: tx('数据中心之间的专用光纤与波长', 'Dedicated fiber and wavelengths between data centers'), stocks: ['105.EQIX', '106.DLR'], theme: 'data-centers' },
      ],
      demand: [
        { id: 'homes', label: tx('家庭用户', 'Households'), role: tx('宽带与无线套餐', 'Broadband and wireless plans') },
        { id: 'ent', label: tx('企业与政府', 'Enterprises & governments'), role: tx('专线、企业网络与卫星通信', 'Private lines, enterprise networks and satellite links') },
        { id: 'cloud', label: tx('云厂商', 'Hyperscalers'), role: tx('AI 时代新增的大额光纤买家', 'Large new fiber buyers in the AI era'), stocks: CLOUDS, theme: 'cloud-computing' },
      ],
      edges: [
        { from: 'equip', to: 'integrated', label: tx('网络建设', 'Network build') },
        { from: 'fiber', to: 'integrated', label: tx('光纤与站址', 'Fiber & sites') },
        { from: 'equip', to: 'alt', label: tx('骨干网升级', 'Backbone upgrades') },
        { from: 'alt', to: 'dc', label: tx('长途光纤', 'Long-haul fiber') },
        { from: 'integrated', to: 'homes', label: tx('宽带套餐', 'Broadband plans') },
        { from: 'integrated', to: 'ent', label: tx('企业网络', 'Enterprise networks') },
        { from: 'dc', to: 'cloud', label: tx('互联带宽', 'Interconnect bandwidth') },
      ],
    },
    drivers: [
      tx('光纤到户扩大覆盖，从有线电视运营商手里抢宽带用户。', 'Fiber-to-the-home expansion takes broadband users from cable operators.'),
      tx('宽带与无线捆绑降低流失率。', 'Broadband and wireless bundles reduce churn.'),
      tx('AI 数据中心互联带来大额光纤租约。', 'AI data-center interconnect brings large fiber leases.'),
      tx('网络建设高峰过后，自由现金流改善、去杠杆。', 'Free cash flow improves and leverage falls after peak network spending.'),
    ],
    risks: [
      tx('高负债使利润和估值对利率敏感。', 'High debt makes profits and valuations sensitive to interest rates.'),
      tx('传统铜线、语音和企业专线业务持续萎缩。', 'Legacy copper, voice and enterprise private-line revenue keeps shrinking.'),
      tx('有线电视、固定无线和卫星宽带加剧价格竞争。', 'Cable, fixed wireless and satellite broadband intensify price competition.'),
      tx('光纤建设成本上升，回报期拉长。', 'Rising fiber build costs lengthen payback periods.'),
    ],
    watch: [
      tx('AT&T、Verizon 光纤宽带净增用户', 'Fiber broadband net adds at AT&T and Verizon'),
      tx('运营商自由现金流与净负债/EBITDA', 'Carrier free cash flow and net debt to EBITDA'),
      tx('Lumen 等的 AI 光纤合同签约额', 'AI fiber contract wins at Lumen and peers'),
      tx('传统业务收入降幅', 'Rate of decline in legacy revenue'),
      tx('十年期美债收益率', '10-year Treasury yield'),
    ],
  },

  '501020': {
    updated: '2026-12-24',
    style: 'defensive',
    driver: tx('后付费用户净增、单用户收入和流失率，以及频谱和网络投入。', 'Postpaid net adds, revenue per user and churn, against spectrum and network spending.'),
    summary: tx(
      '无线电信服务提供手机通信和移动数据，美国市场由 T-Mobile、Verizon、AT&T 三家主导（后两者在 GICS 里归入综合电信），收入是按月收取的套餐费，需求非常稳定。行业利润取决于三家之间的价格竞争、用户流失率和频谱、基站投入。增量来自固定无线宽带（用 5G 给家庭提供宽带）和手机直连卫星；风险是价格战、有线电视公司低价转售无线业务，以及频谱拍卖的大额支出。',
      'Wireless telecom provides mobile voice and data. The US market is dominated by T-Mobile, Verizon and AT&T (the latter two sit under Diversified Telecom in GICS), and revenue is monthly plan fees with very stable demand. Profits depend on price competition among the three, customer churn, and spending on spectrum and cell sites. Growth comes from fixed wireless broadband (using 5G to serve homes) and direct-to-phone satellite service; the risks are price wars, cable companies reselling wireless at low prices, and large spectrum auction bills.',
    ),
    logic: [
      tx('运营商购买频谱、建设基站，形成少数几家寡头格局。', 'Carriers buy spectrum and build cell sites, producing a market of a few large players.'),
      tx('用户按月付费，手机分期和家庭套餐提高转网成本，流失率低。', 'Customers pay monthly; phone installments and family plans raise switching costs and keep churn low.'),
      tx('网络质量和价格决定用户净增，竞争稳定时运营商可以温和提价。', 'Network quality and price drive net adds; when competition is calm, carriers can raise prices modestly.'),
      tx('5G 富余容量用来卖固定无线宽带，提高网络利用率。', 'Spare 5G capacity is sold as fixed wireless broadband, raising network utilization.'),
      tx('资本开支高峰过后，现金流用于回购和分红，股价表现偏防御。', 'After the capex peak, cash goes to buybacks and dividends, making the stocks defensive.'),
    ],
    chain: {
      upstream: [
        { id: 'ran', label: tx('无线网络设备', 'Radio network equipment'), role: tx('基站设备，主力是爱立信、诺基亚（非美股）', 'Base stations, mainly from Ericsson and Nokia (non-US)'), gics: '452010' },
        { id: 'towers', label: tx('铁塔与频谱', 'Towers & spectrum'), role: tx('租用铁塔站址、竞拍频谱', 'Leased tower sites and auctioned spectrum'), stocks: ['106.AMT', '106.CCI'], gics: '601080' },
        { id: 'handsets', label: tx('手机厂商', 'Handset makers'), role: tx('新机发布带动换机和转网', 'New phones drive upgrades and switching'), stocks: ['105.AAPL'], gics: '452020' },
      ],
      core: [
        { id: 'national', label: tx('全国性运营商', 'National carriers'), role: tx('三家寡头，后付费套餐是利润核心', 'Three-player market; postpaid plans are the profit core'), stocks: ['105.TMUS', '106.VZ', '106.T'] },
        { id: 'sat', label: tx('卫星直连与区域运营商', 'Satellite direct-to-device & regional carriers'), role: tx('手机直连卫星和偏远地区覆盖', 'Direct-to-phone satellite and rural coverage'), stocks: ['105.SATS', '105.ASTS', '105.SHEN'], theme: 'satellite-internet' },
      ],
      downstream: [
        { id: 'retail', label: tx('门店与线上渠道', 'Stores & online channels'), role: tx('手机分期销售和套餐办理', 'Phone installment sales and plan sign-ups') },
        { id: 'mvno', label: tx('有线电视公司转售', 'Cable MVNOs'), role: tx('借用运营商网络低价转售无线套餐', 'Resell wireless at low prices on carrier networks'), stocks: ['105.CMCSA', '105.CHTR'], gics: '502010' },
      ],
      demand: [
        { id: 'consumers', label: tx('个人与家庭', 'Consumers & households'), role: tx('手机套餐和固定无线宽带', 'Mobile plans and fixed wireless broadband') },
        { id: 'biz', label: tx('企业与物联网', 'Businesses & IoT'), role: tx('企业套餐、专网和设备连接', 'Business plans, private networks and device connections') },
      ],
      edges: [
        { from: 'ran', to: 'national', label: tx('基站', 'Base stations') },
        { from: 'towers', to: 'national', label: tx('站址与频谱', 'Sites & spectrum') },
        { from: 'handsets', to: 'retail', label: tx('新机', 'New phones') },
        { from: 'national', to: 'retail', label: tx('套餐', 'Plans') },
        { from: 'national', to: 'mvno', label: tx('网络批发', 'Wholesale access') },
        { from: 'retail', to: 'consumers', label: tx('签约', 'Sign-ups') },
        { from: 'sat', to: 'biz', label: tx('偏远覆盖', 'Remote coverage') },
      ],
    },
    drivers: [
      tx('固定无线宽带持续获取家庭用户。', 'Fixed wireless broadband keeps winning household customers.'),
      tx('寡头格局下的温和提价。', 'Modest price increases in a concentrated market.'),
      tx('资本开支回落，自由现金流用于回购和分红。', 'Lower capex frees cash for buybacks and dividends.'),
      tx('手机直连卫星和企业专网带来新收入。', 'Direct-to-phone satellite and private enterprise networks add new revenue.'),
    ],
    risks: [
      tx('三家运营商重新打价格战。', 'A renewed price war among the three carriers.'),
      tx('有线电视公司低价转售抢走用户。', 'Low-priced cable MVNOs taking customers.'),
      tx('频谱拍卖需要大额支出。', 'Spectrum auctions require large outlays.'),
      tx('用户增长见顶，行业增速放缓。', 'Subscriber growth is near saturation, slowing the industry.'),
    ],
    watch: [
      tx('三大运营商后付费手机净增与流失率', 'Postpaid phone net adds and churn at the three big carriers'),
      tx('单用户平均收入（ARPU）变化', 'Average revenue per user (ARPU)'),
      tx('固定无线宽带净增用户', 'Fixed wireless broadband net adds'),
      tx('有线电视公司无线业务净增', 'Wireless line adds at cable companies'),
      tx('FCC 频谱拍卖安排', 'FCC spectrum auction schedule'),
    ],
  },

  '502010': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('广告支出周期，以及有线电视和宽带用户的流失速度。', 'The advertising cycle and the pace of pay-TV and broadband subscriber losses.'),
    summary: tx(
      '媒体行业包括广告（代理商 Omnicom 和应用内广告平台 AppLovin）、广播电视（福克斯、Nexstar、SiriusXM）、有线与卫星（康卡斯特、Charter）和出版（纽约时报、新闻集团）。收入来自广告和订阅/转播费：广告跟着经济周期起伏，传统电视则面临用户持续“剪线”的长期下滑。行业内部分化很大：AppLovin 这类用 AI 精准投放的平台高速增长，传统电视和有线业务靠体育直播、提价和削减成本维持现金流，有线公司的宽带业务又受到光纤和固定无线的竞争。',
      'Media covers advertising (agency group Omnicom and in-app ad platform AppLovin), broadcasting (Fox, Nexstar, SiriusXM), cable and satellite (Comcast, Charter) and publishing (New York Times, News Corp). Revenue comes from advertising and from subscription and carriage fees: ads follow the economic cycle, while traditional TV faces a long decline as viewers cut the cord. The industry is sharply split: AI-driven ad platforms such as AppLovin are growing fast, legacy TV and cable lean on live sports, price increases and cost cuts to keep cash flowing, and cable broadband faces competition from fiber and fixed wireless.',
    ),
    logic: [
      tx('媒体公司用内容吸引观众和读者，再把注意力卖给广告主，或直接收订阅费。', 'Media companies attract audiences with content, then sell that attention to advertisers or charge subscriptions.'),
      tx('电视台向有线电视公司收取转播费，有线公司再向家庭收取套餐费。', 'Broadcasters collect carriage fees from cable operators, which charge households for bundles.'),
      tx('观众向流媒体和社交平台迁移，传统电视用户和广告持续流失。', 'Audiences move to streaming and social platforms, draining legacy TV subscribers and ads.'),
      tx('广告预算向能衡量回报的数字渠道集中，AI 投放平台和效果广告获益最多。', 'Ad budgets concentrate on measurable digital channels, benefiting AI ad platforms and performance ads most.'),
      tx('体育直播和新闻是传统媒体最后的“护城河”，版权成本却不断上升。', 'Live sports and news are legacy media\'s last moat, yet rights costs keep rising.'),
    ],
    chain: {
      upstream: [
        { id: 'rights', label: tx('内容与体育版权', 'Content & sports rights'), role: tx('影视制作公司和体育联盟', 'Studios and sports leagues'), stocks: ['106.DIS', '106.TKO'], gics: '502020' },
        { id: 'adtech', label: tx('广告技术与数据', 'Ad tech & data'), role: tx('程序化购买和受众数据', 'Programmatic buying and audience data'), stocks: ['105.TTD'], theme: 'digital-ads' },
      ],
      core: [
        { id: 'ads', label: tx('广告代理与广告平台', 'Agencies & ad platforms'), role: tx('帮品牌买广告、在应用内精准投放', 'Buy media for brands and target ads inside apps'), stocks: ['105.APP', '106.OMC'], theme: 'digital-ads' },
        { id: 'broadcast', label: tx('广播电视与出版', 'Broadcasting & publishing'), role: tx('新闻、体育和数字订阅', 'News, sports and digital subscriptions'), stocks: ['105.FOXA', '105.NXST', '105.SIRI', '106.NYT', '105.NWSA'] },
        { id: 'cable', label: tx('有线与卫星', 'Cable & satellite'), role: tx('付费电视和宽带，宽带是利润主体', 'Pay TV and broadband, with broadband the profit core'), stocks: ['105.CMCSA', '105.CHTR', '105.VSNT'] },
      ],
      downstream: [
        { id: 'platforms', label: tx('数字平台', 'Digital platforms'), role: tx('搜索、社交和应用商店，抢走大部分广告增量', 'Search, social and app stores, taking most new ad dollars'), stocks: ['105.GOOGL', '105.META'], gics: '502030' },
      ],
      demand: [
        { id: 'brands', label: tx('广告主', 'Advertisers'), role: tx('品牌、电商和应用开发者', 'Brands, e-commerce sellers and app developers') },
        { id: 'homes', label: tx('家庭与读者', 'Households & readers'), role: tx('付费电视、宽带和订阅', 'Pay TV, broadband and subscriptions') },
      ],
      edges: [
        { from: 'rights', to: 'broadcast', label: tx('版权授权', 'Rights licensing') },
        { from: 'adtech', to: 'ads', label: tx('投放工具', 'Buying tools') },
        { from: 'broadcast', to: 'cable', label: tx('转播费', 'Carriage fees') },
        { from: 'ads', to: 'platforms', label: tx('广告采购', 'Media buying') },
        { from: 'platforms', to: 'brands', label: tx('效果广告', 'Performance ads') },
        { from: 'ads', to: 'brands', label: tx('投放服务', 'Campaign services') },
        { from: 'cable', to: 'homes', label: tx('电视与宽带', 'TV & broadband') },
      ],
    },
    drivers: [
      tx('AI 精准投放提升效果广告回报，广告主加预算。', 'AI targeting lifts performance-ad returns and draws more budget.'),
      tx('体育直播和大选年带来广告高峰。', 'Live sports and election years bring advertising peaks.'),
      tx('数字订阅（新闻、音频）稳定增长。', 'Steady growth in digital subscriptions for news and audio.'),
      tx('传统媒体分拆重组、削减成本，释放现金流。', 'Spin-offs, restructurings and cost cuts at legacy media release cash.'),
    ],
    risks: [
      tx('经济放缓时广告支出最先被砍。', 'Ad budgets are among the first cuts in a slowdown.'),
      tx('剪线持续，付费电视用户和转播费下滑。', 'Ongoing cord-cutting erodes pay-TV subscribers and carriage fees.'),
      tx('有线宽带面临光纤和固定无线竞争。', 'Cable broadband faces fiber and fixed-wireless competition.'),
      tx('AI 生成内容和 AI 搜索减少出版商流量。', 'AI-generated content and AI search reduce publisher traffic.'),
    ],
    watch: [
      tx('美国广告支出预测与季度增速', 'US advertising spend forecasts and quarterly growth'),
      tx('付费电视用户流失速度', 'Pay-TV subscriber loss rate'),
      tx('康卡斯特、Charter 宽带净增用户', 'Broadband net adds at Comcast and Charter'),
      tx('AppLovin 广告收入增速与电商广告进展', 'AppLovin ad revenue growth and e-commerce ad progress'),
      tx('主要体育联盟版权续约价格', 'Renewal prices for major sports-league rights'),
    ],
  },

  '502020': {
    updated: '2026-12-24',
    style: 'growth',
    driver: tx('订阅用户数与提价能力、广告套餐收入，以及内容投入的回报。', 'Subscriber growth and pricing power, ad-tier revenue, and returns on content spending.'),
    summary: tx(
      '娱乐行业包括视频和音乐流媒体（Netflix、迪士尼、Spotify）、游戏（Roblox、Take-Two）以及现场演出和体育（Live Nation、TKO）。主流模式是订阅加广告：先投入大量内容，用户规模越大，单位内容成本越低，规模领先者的利润率持续提升。流媒体行业已经从“烧钱抢用户”转向提价、广告套餐和打击共享账号，开始稳定赚钱；游戏靠大作周期和用户创作平台的时长。争论在于传统媒体的整合、体育直播版权成本，以及 AI 生成内容对制作成本和竞争格局的影响。',
      'Entertainment spans video and music streaming (Netflix, Disney, Spotify), games (Roblox, Take-Two), and live events and sports (Live Nation, TKO). The main model is subscriptions plus advertising: content is paid for up front, so the bigger the audience the lower the cost per viewer, and scale leaders keep widening margins. Streaming has shifted from spending to win users to raising prices, adding ad tiers and curbing password sharing, and is now steadily profitable; games depend on blockbuster cycles and time spent on creator platforms. The debates are consolidation among legacy media, the cost of live sports rights and how AI-generated content changes production costs and competition.',
    ),
    logic: [
      tx('内容（剧集、电影、音乐、游戏、赛事）吸引用户时长。', 'Content such as shows, films, music, games and events captures people\'s time.'),
      tx('用户按月订阅或在游戏中付费，部分平台再叠加广告收入。', 'Users pay monthly subscriptions or spend in games, and some platforms add ad revenue on top.'),
      tx('内容成本大多固定，用户规模越大，单用户成本越低，利润率随规模提升。', 'Content costs are largely fixed, so per-user cost falls with scale and margins rise.'),
      tx('规模领先者有更强的提价能力和版权竞价能力，行业向少数平台集中。', 'Leaders have more pricing power and bid more for rights, concentrating the industry on a few platforms.'),
      tx('现场演出和体育不可复制，票价和赞助持续上涨，成为流媒体时代的稀缺资产。', 'Live events and sports can\'t be copied; ticket prices and sponsorships keep rising, making them scarce assets in the streaming era.'),
    ],
    chain: {
      upstream: [
        { id: 'creators', label: tx('创作者与版权方', 'Creators & rights holders'), role: tx('制作公司、唱片公司、体育联盟和艺人', 'Studios, record labels, sports leagues and artists') },
        { id: 'infra', label: tx('云与游戏引擎', 'Cloud & game engines'), role: tx('视频分发、游戏服务器和开发工具', 'Video delivery, game servers and dev tools'), stocks: ['105.AMZN', '106.U'], theme: 'cloud-computing' },
      ],
      core: [
        { id: 'streaming', label: tx('视频与音乐流媒体', 'Video & music streaming'), role: tx('订阅加广告，规模效应明显', 'Subscriptions plus ads with strong scale effects'), stocks: ['105.NFLX', '106.DIS', '106.SPOT'], theme: 'streaming' },
        { id: 'games', label: tx('游戏', 'Games'), role: tx('大作发行和用户创作平台', 'Blockbuster releases and creator platforms'), stocks: ['106.RBLX', '105.TTWO'], theme: 'gaming' },
        { id: 'live', label: tx('现场演出与体育', 'Live events & sports'), role: tx('票务、演出和赛事版权', 'Ticketing, concerts and event rights'), stocks: ['106.LYV', '106.TKO'] },
      ],
      downstream: [
        { id: 'stores', label: tx('应用商店与游戏主机', 'App stores & consoles'), role: tx('分发渠道，抽取一定比例分成', 'Distribution channels that take a revenue cut'), stocks: ['105.AAPL', '105.GOOGL'], gics: '502030' },
        { id: 'bundles', label: tx('运营商与有线电视捆绑', 'Carrier & cable bundles'), role: tx('把流媒体打包进手机或宽带套餐', 'Bundle streaming into phone or broadband plans'), stocks: ['105.TMUS', '105.CMCSA'], gics: '501020' },
      ],
      demand: [
        { id: 'consumers', label: tx('消费者', 'Consumers'), role: tx('订阅、游戏内消费和门票', 'Subscriptions, in-game spending and tickets') },
        { id: 'advertisers', label: tx('广告主', 'Advertisers'), role: tx('广告套餐和体育赛事广告', 'Ad tiers and sports advertising'), theme: 'digital-ads' },
      ],
      edges: [
        { from: 'creators', to: 'streaming', label: tx('内容授权', 'Content licensing') },
        { from: 'infra', to: 'games', label: tx('引擎与服务器', 'Engines & servers') },
        { from: 'games', to: 'stores', label: tx('分发', 'Distribution') },
        { from: 'streaming', to: 'bundles', label: tx('捆绑销售', 'Bundling') },
        { from: 'stores', to: 'consumers', label: tx('应用内购买', 'In-app purchases') },
        { from: 'bundles', to: 'consumers', label: tx('套餐订阅', 'Bundled subscriptions') },
        { from: 'streaming', to: 'advertisers', label: tx('广告库存', 'Ad inventory') },
      ],
    },
    drivers: [
      tx('流媒体提价、广告套餐和打击账号共享。', 'Streaming price increases, ad tiers and password-sharing crackdowns.'),
      tx('体育直播转向流媒体，提高用户黏性和广告价值。', 'Live sports moving to streaming raises engagement and ad value.'),
      tx('游戏大作发布和用户创作平台时长增长。', 'Blockbuster game releases and growing time on creator platforms.'),
      tx('现场演出需求旺盛，票价和赞助持续上涨。', 'Strong demand for live events keeps ticket prices and sponsorship rising.'),
    ],
    risks: [
      tx('体育和热门内容版权成本不断上涨。', 'Rising costs for sports and hit-content rights.'),
      tx('用户增长见顶后，提价空间受限。', 'Room to raise prices narrows once subscriber growth matures.'),
      tx('游戏大作延期或表现不及预期。', 'Delays or disappointments in blockbuster game releases.'),
      tx('AI 生成内容降低进入门槛，加剧对用户时长的竞争。', 'AI-generated content lowers barriers and intensifies competition for attention.'),
    ],
    watch: [
      tx('Netflix 收入增速、营业利润率与广告收入', 'Netflix revenue growth, operating margin and ad revenue'),
      tx('迪士尼流媒体业务利润', 'Disney streaming profitability'),
      tx('Spotify 付费用户与毛利率', 'Spotify paid subscribers and gross margin'),
      tx('Roblox 日活用户与用户时长', 'Roblox daily active users and engagement hours'),
      tx('Live Nation 演出门票销售与递延收入', 'Live Nation ticket sales and deferred revenue'),
    ],
  },

  '502030': {
    updated: '2026-12-24',
    style: 'growth',
    driver: tx('广告主预算和 AI 带来的广告回报，以及支撑它的 AI 资本开支。', 'Advertiser budgets and AI-driven ad returns, and the AI capex behind them.'),
    summary: tx(
      '互动媒体与服务就是 Google、Meta、Reddit、Pinterest 这样的搜索和社交平台：用户免费使用，平台把注意力卖给广告主。这是全球数字广告最大的一块，规模效应和数据优势让龙头利润率很高。AI 推荐和自动投放提高了用户时长和广告回报，是近年广告收入加速的主要原因；同时这些公司也是 AI 基础设施最大的投资者之一，资本开支大幅上升。核心争论是 AI 聊天和 Agent 会不会改变搜索入口，以及巨额 AI 投入能否带来相应回报，此外还有反垄断风险。',
      'Interactive Media & Services means search and social platforms such as Google, Meta, Reddit and Pinterest: users pay nothing and the platforms sell their attention to advertisers. This is the largest slice of global digital advertising, and scale and data advantages give the leaders very high margins. AI recommendations and automated ad buying have lifted engagement and ad returns, the main reason ad revenue has reaccelerated; the same companies are also among the largest investors in AI infrastructure, with capex rising sharply. The core debates are whether AI chat and agents change how people search, whether huge AI spending earns adequate returns, and antitrust risk.',
    ),
    logic: [
      tx('平台免费提供搜索、社交和视频，吸引数十亿用户和大量使用时长。', 'Platforms offer search, social and video for free, drawing billions of users and huge amounts of time.'),
      tx('用户行为数据让平台能精准投放广告，广告主按效果付费。', 'Behavioral data lets platforms target ads precisely, and advertisers pay for results.'),
      tx('AI 推荐延长使用时长，AI 投放工具提高广告回报，广告主随之加预算。', 'AI recommendations increase time spent and AI buying tools raise ad returns, so advertisers spend more.'),
      tx('规模越大数据越多，广告效果越好，龙头不断扩大优势。', 'More scale means more data and better ad results, so leaders keep widening their lead.'),
      tx('广告利润为大规模 AI 资本开支提供资金，模型和算力又反过来强化广告和新业务。', 'Ad profits fund massive AI capex, and models and compute in turn strengthen ads and new businesses.'),
    ],
    chain: {
      upstream: [
        { id: 'compute', label: tx('AI 算力', 'AI compute'), role: tx('GPU、自研芯片和数据中心，资本开支大头', 'GPUs, in-house chips and data centers; the bulk of capex'), stocks: ['105.NVDA', '105.AVGO'], theme: 'ai-compute', gics: '453010' },
        { id: 'creators', label: tx('内容创作者与发布方', 'Creators & publishers'), role: tx('提供视频、帖子和网页内容', 'Supply videos, posts and web content'), gics: '502010' },
        { id: 'devices', label: tx('手机与操作系统', 'Phones & operating systems'), role: tx('用户入口，隐私规则影响广告追踪', 'User gateway whose privacy rules affect ad tracking'), stocks: ['105.AAPL'], gics: '452020' },
      ],
      core: [
        { id: 'search', label: tx('搜索与视频', 'Search & video'), role: tx('搜索广告和 YouTube，意图最强的流量', 'Search ads and YouTube, the highest-intent traffic'), stocks: ['105.GOOGL'], theme: 'digital-ads' },
        { id: 'social', label: tx('社交与社区', 'Social & communities'), role: tx('信息流和短视频广告，AI 推荐驱动', 'Feed and short-video ads driven by AI recommendations'), stocks: ['105.META', '106.RDDT', '106.PINS'], theme: 'digital-ads' },
      ],
      downstream: [
        { id: 'agencies', label: tx('广告代理与程序化平台', 'Agencies & programmatic platforms'), role: tx('为大品牌集中采购广告', 'Buy media in bulk for big brands'), stocks: ['106.OMC', '105.TTD'], gics: '502010' },
      ],
      demand: [
        { id: 'brands', label: tx('大品牌广告主', 'Large brand advertisers'), role: tx('品牌广告与效果广告', 'Brand and performance advertising') },
        { id: 'smb', label: tx('中小商家与电商', 'Small businesses & e-commerce'), role: tx('自助投放，广告收入的重要来源', 'Self-serve buyers and a major source of ad revenue'), stocks: ['105.AMZN'], gics: '255030' },
      ],
      edges: [
        { from: 'compute', to: 'search', label: tx('模型与推荐', 'Models & ranking') },
        { from: 'compute', to: 'social', label: tx('推荐算法算力', 'Recommendation compute') },
        { from: 'creators', to: 'social', label: tx('内容供给', 'Content') },
        { from: 'search', to: 'agencies', label: tx('广告库存', 'Ad inventory') },
        { from: 'agencies', to: 'brands', label: tx('代理投放', 'Managed campaigns') },
        { from: 'social', to: 'smb', label: tx('自助广告', 'Self-serve ads') },
        { from: 'search', to: 'smb', label: tx('搜索广告', 'Search ads') },
      ],
    },
    drivers: [
      tx('AI 推荐提高使用时长和广告转化率。', 'AI recommendations raise engagement and ad conversion.'),
      tx('自动化投放工具降低中小广告主门槛。', 'Automated buying tools make advertising easier for small businesses.'),
      tx('短视频和消息业务的变现提升。', 'Better monetization of short video and messaging.'),
      tx('云业务、订阅和 AI 助手带来广告以外的新收入。', 'Cloud, subscriptions and AI assistants add revenue beyond ads.'),
    ],
    risks: [
      tx('AI 聊天和 Agent 分流搜索流量，改变广告入口。', 'AI chat and agents could divert search traffic and change where ads are shown.'),
      tx('AI 资本开支大幅上升，回报不及预期时会压低利润和自由现金流。', 'Sharply higher AI capex would depress profits and free cash flow if returns disappoint.'),
      tx('反垄断诉讼可能限制默认搜索协议或要求拆分业务。', 'Antitrust cases could restrict default-search deals or force divestitures.'),
      tx('经济放缓时广告预算收缩。', 'Ad budgets shrink in a slowdown.'),
    ],
    watch: [
      tx('Google 搜索与 YouTube 广告收入增速', 'Google Search and YouTube ad revenue growth'),
      tx('Meta 广告展示量和单价变化', 'Meta ad impressions and price per ad'),
      tx('Alphabet、Meta 资本开支指引', 'Capex guidance at Alphabet and Meta'),
      tx('AI 聊天产品的用户规模与搜索份额变化', 'AI chat product usage and shifts in search share'),
      tx('美国和欧盟反垄断案件进展', 'Progress of US and EU antitrust cases'),
    ],
  },
}
