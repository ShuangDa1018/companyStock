import { type Text } from '../stocks'
import type { ThemeAnalysis } from '../themeAnalysis'

/** AI 算力基建主线（ai-infra）的主题分析，写法见 ../themeAnalysis.ts */
const tx = (zh: string, en: string): Text => ({ zh, en })

const CLOUDS = ['105.MSFT', '105.AMZN', '105.GOOGL', '105.META']

export const AI_INFRA_ANALYSIS: Record<string, ThemeAnalysis> = {
  'semi-equipment': {
    updated: '2026-12-24',
    summary: tx(
      '半导体设备与代工是整条 AI 算力链的“地基”：再先进的芯片设计，也要靠光刻、刻蚀、沉积、检测设备和台积电这样的代工厂才能变成实物。AI 芯片需要最先进的制程和 CoWoS 这类先进封装，HBM 也需要大量新增存储产能，两者都直接转化为设备订单。这个环节竞争格局稳定、龙头地位难以撼动，但订单跟着晶圆厂扩产走，有周期，也高度受出口管制影响。',
      'Chip equipment and foundry are the foundation of the AI compute chain: however advanced a design is, it only becomes silicon through lithography, etch, deposition and inspection tools and foundries such as TSMC. AI chips need the most advanced nodes and advanced packaging like CoWoS, and HBM needs a lot of new memory capacity; both turn directly into equipment orders. Market positions here are stable and leaders are hard to displace, but orders follow fab expansion, so the business is cyclical and heavily exposed to export controls.',
    ),
    logic: [
      tx('AI 芯片和 HBM 需求增长，芯片公司和存储厂需要更多先进产能。', 'Growing demand for AI chips and HBM means chip designers and memory makers need more advanced capacity.'),
      tx('台积电等代工厂和存储厂扩建先进制程、先进封装和 HBM 产线。', 'Foundries such as TSMC and memory makers expand leading-edge nodes, advanced packaging and HBM lines.'),
      tx('每代制程工序更多、更复杂，单位产能需要的设备投入持续上升。', 'Each new node adds more and harder process steps, so equipment spend per unit of capacity keeps rising.'),
      tx('光刻、刻蚀、沉积和检测各有少数几家龙头，扩产订单集中流向它们。', 'Lithography, etch, deposition and inspection each have a handful of leaders, so expansion orders concentrate on them.'),
      tx('代工厂凭先进制程的稀缺性获得定价权，成为 AI 需求最稳定的受益者之一。', 'Foundries gain pricing power from scarce leading-edge capacity, making them among the steadiest AI beneficiaries.'),
    ],
    chain: {
      upstream: [
        { id: 'materials', label: tx('材料与精密零部件', 'Materials & precision parts'), role: tx('硅片、光刻胶、特种气体、真空与光学部件，多为日欧厂商', 'Wafers, photoresist, specialty gases, vacuum and optical parts; mostly Japanese and European suppliers') },
      ],
      core: [
        { id: 'litho', label: tx('光刻', 'Lithography'), role: tx('EUV 光刻机只有 ASML 能造，决定先进制程能否推进', 'Only ASML makes EUV tools, which gate leading-edge progress'), stocks: ['105.ASML'] },
        { id: 'process', label: tx('刻蚀、沉积与检测', 'Etch, deposition & inspection'), role: tx('工序最多的环节，存储扩产也离不开', 'The most process steps; memory expansion depends on them too'), stocks: ['105.AMAT', '105.LRCX', '105.KLAC', '105.TER'] },
      ],
      downstream: [
        { id: 'foundry', label: tx('晶圆代工', 'Foundry'), role: tx('最先进制程高度集中在台积电', 'Leading-edge manufacturing is concentrated at TSMC'), stocks: ['106.TSM', '105.INTC'] },
        { id: 'packaging', label: tx('先进封装与测试', 'Advanced packaging & test'), role: tx('把芯片和 HBM 封装在一起，CoWoS 产能一度是最大瓶颈', 'Packages chips with HBM; CoWoS capacity has been the tightest bottleneck'), stocks: ['106.TSM', '105.AMKR'] },
      ],
      demand: [
        { id: 'chips', label: tx('AI 芯片公司', 'AI chip designers'), role: tx('下单最先进制程和封装产能', 'Book leading-edge wafers and packaging'), stocks: ['105.NVDA', '105.AVGO', '105.AMD'], theme: 'ai-compute' },
        { id: 'memory', label: tx('存储厂', 'Memory makers'), role: tx('HBM 和 DRAM 扩产直接采购设备', 'Buy tools directly to expand HBM and DRAM'), stocks: ['105.MU'], theme: 'ai-memory' },
      ],
      edges: [
        { from: 'materials', to: 'foundry', label: tx('硅片与化学品', 'Wafers & chemicals') },
        { from: 'litho', to: 'foundry', label: tx('光刻机', 'Lithography tools') },
        { from: 'process', to: 'foundry', label: tx('工艺设备', 'Process tools') },
        { from: 'process', to: 'memory', label: tx('存储扩产设备', 'Memory capacity tools') },
        { from: 'foundry', to: 'chips', label: tx('代工晶圆', 'Wafers') },
        { from: 'packaging', to: 'chips', label: tx('CoWoS 等封装', 'CoWoS and other packaging') },
      ],
    },
    drivers: [
      tx('AI 芯片推动最先进制程和先进封装持续扩产。', 'AI chips keep driving expansion of leading-edge nodes and advanced packaging.'),
      tx('HBM 占用的晶圆面积大，存储厂设备投入回升。', 'HBM uses a lot of wafer area, lifting memory makers\' equipment spend.'),
      tx('新制程引入新晶体管结构和背面供电，单位产能设备需求增加。', 'New transistor structures and backside power raise tool demand per unit of capacity.'),
      tx('美国、日本、欧洲推动本土建厂，带来额外的设备需求。', 'Onshoring pushes in the US, Japan and Europe add extra tool demand.'),
    ],
    risks: [
      tx('出口管制收紧，中国市场的设备收入可能明显下降。', 'Tighter export controls could sharply cut equipment sales to China.'),
      tx('晶圆厂扩产有周期，消费电子和成熟制程需求疲软时订单会回落。', 'Fab spending is cyclical; orders fall when consumer electronics and mature-node demand weaken.'),
      tx('先进产能高度集中在台湾，地缘风险难以分散。', 'Leading-edge capacity is concentrated in Taiwan, a geopolitical risk that is hard to diversify.'),
      tx('AI 资本开支放缓会通过代工厂传导到设备订单。', 'A slowdown in AI capex would pass through foundries into equipment orders.'),
    ],
    watch: [
      tx('台积电资本开支指引和先进制程、先进封装的产能计划', 'TSMC capex guidance and capacity plans for leading-edge nodes and advanced packaging'),
      tx('ASML 每季度新增订单，尤其是 EUV 订单', 'ASML quarterly bookings, especially EUV orders'),
      tx('设备公司来自中国市场的收入占比变化', 'Share of equipment revenue coming from China'),
      tx('美光等存储厂的资本开支计划', 'Capex plans at Micron and other memory makers'),
      tx('美国出口管制规则的新变化', 'New changes to US export-control rules'),
    ],
  },
  'ai-compute': {
    updated: '2026-12-24',
    summary: tx(
      'AI 芯片是一条“云厂商资本开支 → 加速芯片 → 先进制程与封装”的链条：需求看云厂商和大模型公司愿意投多少钱，供给的瓶颈在台积电的先进制程、CoWoS 封装和 HBM。英伟达靠 GPU 加 CUDA 软件生态占据主导，AMD 是主要的通用 GPU 挑战者。云厂商与博通、Marvell 联合设计的定制 ASIC 是增长最快的分支，也是英伟达份额和毛利率的主要挑战。',
      'AI chips sit in a chain from cloud capex to accelerators to leading-edge manufacturing. Demand depends on how much clouds and model labs spend; supply is gated by TSMC\'s advanced nodes, CoWoS packaging and HBM. NVIDIA leads with GPUs plus the CUDA software ecosystem, with AMD as the main merchant-GPU challenger. Custom ASICs that clouds design with Broadcom and Marvell are the fastest-growing branch and the main threat to NVIDIA\'s share and margins.',
    ),
    logic: [
      tx('大模型的训练和推理需求持续增长，云厂商和大模型公司加大数据中心投入。', 'Training and inference demand keeps growing, so clouds and model labs spend more on data centers.'),
      tx('这笔资本开支里最大的一块用来买加速芯片（GPU 或定制 ASIC）。', 'The largest slice of that capex buys accelerators: GPUs or custom ASICs.'),
      tx('芯片公司把订单交给台积电，先进制程、CoWoS 封装和 HBM 供应决定当季能出货多少。', 'Chip designers place orders with TSMC; advanced nodes, CoWoS packaging and HBM supply decide how much ships each quarter.'),
      tx('推理占比越来越高，单位算力成本成为竞争焦点，有利于定制 ASIC 和性价比更高的方案。', 'As inference takes a larger share, cost per unit of compute becomes the battleground, which favors custom ASICs and cheaper alternatives.'),
    ],
    chain: {
      upstream: [
        { id: 'foundry', label: tx('先进制程与封装', 'Leading-edge foundry & packaging'), role: tx('最先进制程代工与 CoWoS 封装，产能是瓶颈', 'Leading-edge wafers and CoWoS packaging; capacity is the bottleneck'), stocks: ['106.TSM', '105.ASML'], theme: 'semi-equipment' },
        { id: 'hbm', label: tx('高带宽内存 HBM', 'High-bandwidth memory'), role: tx('和芯片封装在一起；最大的两家 SK 海力士、三星不在美股上市', 'Packaged with the chip; the two largest makers, SK hynix and Samsung, are not US-listed'), stocks: ['105.MU'], theme: 'ai-memory' },
        { id: 'ip', label: tx('CPU 架构授权', 'CPU architecture IP'), role: tx('数据中心 CPU 的指令集与核心设计', 'Instruction set and core designs for data-center CPUs'), stocks: ['105.ARM'] },
      ],
      core: [
        { id: 'gpu', label: tx('通用 GPU', 'Merchant GPUs'), role: tx('训练和推理的主力，CUDA 生态是护城河', 'Workhorse for training and inference; CUDA is the moat'), stocks: ['105.NVDA', '105.AMD'] },
        { id: 'asic', label: tx('定制 ASIC', 'Custom ASICs'), role: tx('为云厂商联合设计的专用芯片，主攻推理成本', 'Co-designed with clouds to cut inference cost'), stocks: ['105.AVGO', '105.MRVL'] },
      ],
      downstream: [
        { id: 'servers', label: tx('AI 服务器与整柜', 'AI servers & racks'), role: tx('把芯片、内存、网络和散热组装成整机', 'Assemble chips, memory, networking and cooling into systems'), stocks: ['106.DELL', '105.SMCI'], theme: 'ai-servers' },
      ],
      demand: [
        { id: 'cloud', label: tx('云厂商与大模型公司', 'Clouds & model labs'), role: tx('最大的买家，资本开支决定行业景气', 'Biggest buyers; their capex sets the cycle'), stocks: CLOUDS, theme: 'cloud-computing' },
      ],
      edges: [
        { from: 'foundry', to: 'gpu', label: tx('代工 + CoWoS', 'Wafers + CoWoS') },
        { from: 'foundry', to: 'asic', label: tx('代工 + CoWoS', 'Wafers + CoWoS') },
        { from: 'hbm', to: 'gpu', label: tx('HBM 供货', 'HBM supply') },
        { from: 'ip', to: 'asic', label: tx('CPU 核心授权', 'CPU core licenses') },
        { from: 'gpu', to: 'servers', label: tx('整机集成', 'System integration') },
        { from: 'servers', to: 'cloud', label: tx('资本开支采购', 'Capex purchases') },
        { from: 'cloud', to: 'asic', label: tx('自研芯片、联合设计', 'In-house chips, co-design') },
      ],
    },
    drivers: [
      tx('云厂商的资本开支指引一再上修，AI 投入占比提高。', 'Cloud capex guidance keeps moving up, with a rising share going to AI.'),
      tx('Agent、多模态等应用让推理用量快速放大。', 'Agents and multimodal apps are multiplying inference volume.'),
      tx('芯片一年一代的更新节奏带来持续的换代需求。', 'An annual product cadence drives steady upgrade cycles.'),
      tx('主权 AI 和企业私有部署打开云厂商之外的新需求。', 'Sovereign AI and private enterprise deployments add demand beyond the clouds.'),
    ],
    risks: [
      tx('AI 投入的回报不及预期，云厂商放缓资本开支，整条链的订单都会受影响。', 'If AI returns disappoint and clouds slow capex, orders fall across the whole chain.'),
      tx('大客户自研芯片挤压通用 GPU 的份额和毛利率。', 'In-house chips at big customers squeeze merchant-GPU share and margins.'),
      tx('出口管制和地缘风险：先进产能高度集中在台湾。', 'Export controls and geopolitics: leading-edge capacity is concentrated in Taiwan.'),
      tx('估值已经反映了高增长，业绩稍不及预期，股价波动就会很大。', 'Valuations already price in strong growth, so small misses can move stocks sharply.'),
    ],
    watch: [
      tx('四大云厂商每季度的资本开支和下一年指引', 'Quarterly capex and next-year guidance from the four largest clouds'),
      tx('英伟达数据中心收入增速和毛利率', 'NVIDIA data-center revenue growth and gross margin'),
      tx('台积电 CoWoS 产能扩张进度', 'Progress of TSMC CoWoS capacity expansion'),
      tx('博通、Marvell 的 AI 定制芯片收入和新客户', 'AI custom-silicon revenue and new customers at Broadcom and Marvell'),
      tx('AMD 数据中心 GPU 的客户导入情况', 'Customer adoption of AMD data-center GPUs'),
    ],
  },
  'ai-memory': {
    updated: '2026-12-24',
    summary: tx(
      'AI 存储的核心是“加速芯片越来越快，内存和存储必须跟上”：每颗 GPU 或 ASIC 都要配高带宽内存（HBM），推理和数据处理又拉动企业级 SSD 和大容量硬盘。HBM 工艺难、扩产慢，长期偏紧，还挤占了通用 DRAM 的产能，让内存这个传统强周期行业出现了更稳定的利润来源。但通用 DRAM 和 NAND 仍有周期，价格回落时股价波动很大。',
      'AI memory comes down to one point: as accelerators get faster, memory and storage must keep up. Every GPU or ASIC needs high-bandwidth memory (HBM), and inference and data pipelines pull in enterprise SSDs and high-capacity hard drives. HBM is hard to make and slow to scale, so it stays tight and crowds out commodity DRAM capacity, giving a famously cyclical industry a steadier profit pool. Commodity DRAM and NAND still cycle, and price drops move these stocks sharply.',
    ),
    logic: [
      tx('加速芯片的算力提升快于内存带宽，HBM 成为决定性能的关键部件。', 'Accelerator compute grows faster than memory bandwidth, making HBM a key performance component.'),
      tx('HBM 要把多层 DRAM 堆叠封装，良率低、占用产能多，挤占了通用内存的供给。', 'HBM stacks many DRAM layers, so yields are lower and it eats wafer capacity, tightening commodity memory supply.'),
      tx('推理、检索和训练数据需要更多高速 SSD 和低成本的大容量硬盘。', 'Inference, retrieval and training data need more fast SSDs and cheap high-capacity hard drives.'),
      tx('供需偏紧时价格上涨、利润放大；扩产落地后要警惕周期回落。', 'Tight supply lifts prices and margins; once new capacity lands, watch for a cyclical downturn.'),
    ],
    chain: {
      upstream: [
        { id: 'equip', label: tx('存储芯片设备', 'Memory fab equipment'), role: tx('刻蚀、沉积设备，决定 DRAM 和 NAND 的扩产', 'Etch and deposition tools that gate DRAM and NAND expansion'), stocks: ['105.LRCX', '105.AMAT'], theme: 'semi-equipment' },
      ],
      core: [
        { id: 'hbm', label: tx('HBM 与 DRAM', 'HBM & DRAM'), role: tx('与加速芯片封装在一起；SK 海力士、三星不在美股上市', 'Packaged with accelerators; SK hynix and Samsung are not US-listed'), stocks: ['105.MU'] },
        { id: 'ssd', label: tx('企业级 SSD', 'Enterprise SSDs'), role: tx('高速存放模型和推理数据', 'Fast storage for models and inference data'), stocks: ['105.SNDK', '105.MU'] },
        { id: 'hdd', label: tx('大容量硬盘', 'High-capacity HDDs'), role: tx('单位容量最便宜，存放海量数据', 'Cheapest per terabyte; holds bulk data'), stocks: ['105.STX', '105.WDC'] },
      ],
      downstream: [
        { id: 'accel', label: tx('加速芯片', 'Accelerators'), role: tx('HBM 的直接买家', 'Direct buyers of HBM'), stocks: ['105.NVDA', '105.AMD', '105.AVGO'], theme: 'ai-compute' },
        { id: 'servers', label: tx('AI 服务器与存储系统', 'AI servers & storage systems'), role: tx('把 SSD 装进整机和存储阵列', 'Put SSDs into servers and storage arrays'), stocks: ['106.DELL', '105.SMCI', '106.HPE'], theme: 'ai-servers' },
      ],
      demand: [
        { id: 'cloud', label: tx('云厂商', 'Hyperscale clouds'), role: tx('数据中心存储的最大买家，硬盘多直接采购', 'Largest buyers of data-center storage; often buy drives directly'), stocks: CLOUDS, theme: 'cloud-computing' },
      ],
      edges: [
        { from: 'equip', to: 'hbm', label: tx('扩产设备', 'Capacity tools') },
        { from: 'equip', to: 'ssd', label: tx('扩产设备', 'Capacity tools') },
        { from: 'hbm', to: 'accel', label: tx('HBM 封装进芯片', 'HBM in the package') },
        { from: 'ssd', to: 'servers', label: tx('SSD 供货', 'SSD supply') },
        { from: 'hdd', to: 'cloud', label: tx('直接卖给云厂商', 'Sold direct to clouds') },
        { from: 'servers', to: 'cloud', label: tx('资本开支采购', 'Capex purchases') },
      ],
    },
    drivers: [
      tx('每一代加速芯片搭载的 HBM 容量和层数都在增加。', 'Each accelerator generation carries more HBM capacity and more stacked layers.'),
      tx('HBM 挤占通用内存产能，带动整个 DRAM 行业供需偏紧。', 'HBM absorbs wafer capacity, tightening the wider DRAM market.'),
      tx('推理和检索让数据中心对高速 SSD 的需求放大。', 'Inference and retrieval expand data-center demand for fast SSDs.'),
      tx('硬盘行业集中度高、扩产克制，价格比过去稳定。', 'Hard drives are a concentrated industry adding capacity cautiously, so pricing is steadier than in the past.'),
    ],
    risks: [
      tx('内存是强周期行业，各家同时扩产后价格可能快速回落。', 'Memory is highly cyclical; simultaneous expansion can make prices fall fast.'),
      tx('HBM 认证和良率落后于竞争对手，会丢掉大客户订单。', 'Falling behind rivals on HBM qualification or yields can lose major customer orders.'),
      tx('手机、电脑等消费电子需求疲软，拖累通用内存和 NAND。', 'Weak phone and PC demand drags on commodity DRAM and NAND.'),
      tx('云厂商资本开支放缓时，存储订单往往最先被砍。', 'When cloud capex slows, storage orders are often cut first.'),
    ],
    watch: [
      tx('DRAM、NAND 合约价格的季度走势', 'Quarterly DRAM and NAND contract-price trends'),
      tx('美光 HBM 收入和下一代 HBM 的客户认证进度', 'Micron HBM revenue and qualification of the next HBM generation'),
      tx('各家存储厂的资本开支计划', 'Capex plans across memory makers'),
      tx('希捷、西部数据的数据中心出货和毛利率', 'Data-center shipments and gross margins at Seagate and Western Digital'),
    ],
  },
  'ai-connectivity': {
    updated: '2026-12-24',
    summary: tx(
      'AI 集群越大，芯片之间的连接越重要：训练一个大模型要让成千上万颗加速芯片像一台机器一样协同，网络带宽和延迟直接决定昂贵的算力能用上多少。这条链分三块：交换机和交换芯片（Arista、博通），柜内的重定时器和有源电缆（Astera Labs、Credo），以及机柜之间、数据中心之间的光模块和光传输（Coherent、Lumentum、Fabrinet、Ciena）。以太网正在 AI 后端网络里抢占专有方案的份额，速率每一两年翻倍带来持续换代。',
      'The bigger an AI cluster, the more the links between chips matter. Training a large model means making tens of thousands of accelerators act like one machine, so network bandwidth and latency decide how much expensive compute is actually used. The chain has three parts: switches and switch silicon (Arista, Broadcom); in-rack retimers and active cables (Astera Labs, Credo); and optics linking racks and data centers (Coherent, Lumentum, Fabrinet, Ciena). Ethernet is taking share from proprietary fabrics in AI back-end networks, and link speeds doubling every year or two drive steady upgrades.',
    ),
    logic: [
      tx('集群规模从几千颗芯片扩大到几十万颗，芯片之间的数据交换量成倍增长。', 'Clusters grow from thousands to hundreds of thousands of chips, multiplying traffic between them.'),
      tx('网络跟不上，加速芯片就会闲置等待，所以云厂商愿意为高速网络付费。', 'If the network lags, accelerators sit idle, so clouds pay up for fast networking.'),
      tx('柜内短距离用铜缆和重定时器，柜间和跨机房用光模块，连接数量和速率同时提升。', 'Short in-rack links use copper and retimers, longer links use optics, and both link counts and speeds rise.'),
      tx('速率不断翻倍，交换芯片、光模块和背后的激光器每次都要跟着换代。', 'Speeds keep doubling, so switch chips, optical modules and the lasers inside them turn over each generation.'),
      tx('多个数据中心联成一个训练集群，又拉动长距离光传输设备。', 'Linking data centers into one training cluster also pulls in long-haul optical gear.'),
    ],
    chain: {
      upstream: [
        { id: 'silicon', label: tx('交换芯片与 DSP', 'Switch silicon & DSPs'), role: tx('交换机的核心芯片和光模块里的信号处理芯片', 'Core chips in switches and signal processors in optical modules'), stocks: ['105.AVGO', '105.MRVL'] },
        { id: 'laser', label: tx('激光器芯片', 'Laser chips'), role: tx('高速激光器产能紧缺，是光链路的瓶颈', 'High-speed laser capacity is tight; the bottleneck in optics'), stocks: ['105.LITE', '106.COHR'] },
      ],
      core: [
        { id: 'switch', label: tx('数据中心交换机', 'Data-center switches'), role: tx('组成 AI 集群的前端和后端网络', 'Build the front-end and back-end networks of AI clusters'), stocks: ['106.ANET', '105.CSCO'] },
        { id: 'links', label: tx('重定时器与有源电缆', 'Retimers & active cables'), role: tx('柜内短距离连接，比光模块便宜、省电', 'Short in-rack links, cheaper and lower power than optics'), stocks: ['105.ALAB', '105.CRDO'] },
        { id: 'optics', label: tx('光模块与光传输', 'Optical modules & transport'), role: tx('机柜之间和数据中心之间的连接；最大的几家模块厂在 A 股', 'Links across racks and data centers; several of the largest module makers are listed in China'), stocks: ['106.COHR', '106.FN', '105.AAOI', '106.CIEN'] },
      ],
      downstream: [
        { id: 'servers', label: tx('AI 服务器与整柜', 'AI servers & racks'), role: tx('柜内互联在整机里完成', 'In-rack links are built into the system'), stocks: ['106.DELL', '105.SMCI'], theme: 'ai-servers' },
      ],
      demand: [
        { id: 'cloud', label: tx('云厂商', 'Hyperscale clouds'), role: tx('自建超大集群，决定网络架构', 'Build giant clusters and set the network design'), stocks: CLOUDS, theme: 'cloud-computing' },
      ],
      edges: [
        { from: 'silicon', to: 'switch', label: tx('交换芯片', 'Switch chips') },
        { from: 'silicon', to: 'optics', label: tx('DSP 供货', 'DSP supply') },
        { from: 'laser', to: 'optics', label: tx('激光器供货', 'Laser supply') },
        { from: 'links', to: 'servers', label: tx('柜内连接', 'In-rack links') },
        { from: 'switch', to: 'cloud', label: tx('集群组网', 'Cluster networking') },
        { from: 'optics', to: 'cloud', label: tx('柜间与跨机房互联', 'Rack-to-rack and data-center links') },
        { from: 'servers', to: 'cloud', label: tx('资本开支采购', 'Capex purchases') },
      ],
    },
    drivers: [
      tx('AI 集群规模持续扩大，网络在总投入中的占比提高。', 'AI clusters keep growing and networking takes a rising share of spend.'),
      tx('以太网在 AI 后端网络中替代专有方案。', 'Ethernet is replacing proprietary fabrics in AI back-end networks.'),
      tx('链路速率快速换代，带来持续的升级和替换需求。', 'Fast link-speed upgrades create recurring replacement demand.'),
      tx('跨数据中心训练带动长距离光传输投资。', 'Training across data centers drives long-haul optical spending.'),
    ],
    risks: [
      tx('英伟达把网络和芯片打包销售，挤压独立网络厂商。', 'NVIDIA bundles networking with its chips, squeezing independent vendors.'),
      tx('共封装光学、铜缆与光模块之间的路线变化，可能让部分产品被替代。', 'Shifts among copper, pluggable optics and co-packaged optics could displace some products.'),
      tx('中国光模块厂成本低、份额大，价格竞争激烈。', 'Lower-cost Chinese module makers hold large share, keeping price competition fierce.'),
      tx('客户集中在少数几家云厂商，订单波动大，小市值公司估值高、跌幅大。', 'Customers are concentrated in a few clouds, so orders are lumpy, and richly valued small caps fall hard on misses.'),
    ],
    watch: [
      tx('Arista 的 AI 网络收入和大客户集中度', 'Arista AI networking revenue and customer concentration'),
      tx('Astera Labs、Credo 的收入增速和新产品导入', 'Revenue growth and new design wins at Astera Labs and Credo'),
      tx('Lumentum、Coherent 的激光器产能和数据中心业务收入', 'Laser capacity and data-center revenue at Lumentum and Coherent'),
      tx('新一代更高速率光模块的出货进度', 'Shipment ramp of the next higher-speed module generation'),
      tx('共封装光学的商用进度', 'Commercial progress of co-packaged optics'),
    ],
  },
  'ai-servers': {
    updated: '2026-12-24',
    summary: tx(
      'AI 服务器厂商把加速芯片、内存、网络、电源和液冷组装成整机和整柜交给客户。这门生意收入增长快，但大头成本是英伟达等芯片，利润率天然偏薄，赚钱靠交付速度、整柜集成能力和服务、存储等附加业务。单柜功率越来越高，让液冷和供电从配角变成必需品，Vertiv 这类散热和电源厂商因此受益。需求方除了云厂商，越来越多来自 GPU 云服务商、主权 AI 和大型企业。',
      'AI server vendors assemble accelerators, memory, networking, power and liquid cooling into servers and full racks. Revenue grows fast, but chips from NVIDIA and others are most of the cost, so margins are thin by nature; profits come from delivery speed, rack-scale integration, and add-ons such as services and storage. Rising rack power has turned liquid cooling and power delivery from extras into necessities, which benefits suppliers such as Vertiv. Beyond the big clouds, demand increasingly comes from GPU clouds, sovereign AI projects and large enterprises.',
    ),
    logic: [
      tx('芯片厂推出新一代产品，客户需要能快速交付、调试好的整机和整柜。', 'Each new chip generation sends customers looking for servers and racks that ship fast and work out of the box.'),
      tx('单柜功率越来越高，风冷不够用，液冷和高效供电成为标配。', 'Rack power keeps rising past what air cooling can handle, so liquid cooling and efficient power become standard.'),
      tx('芯片占成本大头，整机厂利润率薄，规模、周转和附加服务决定能赚多少。', 'Chips dominate the cost, so margins are thin and scale, turnover and add-on services decide profits.'),
      tx('大型云厂商多找代工厂定制整柜，品牌厂的增量更多来自 GPU 云、主权和企业客户。', 'Big clouds mostly use contract manufacturers for custom racks, so branded vendors grow more with GPU clouds, sovereign and enterprise buyers.'),
    ],
    chain: {
      upstream: [
        { id: 'chips', label: tx('加速芯片', 'Accelerators'), role: tx('占整机成本的大头，供货决定出货', 'Most of the system cost; supply sets shipments'), stocks: ['105.NVDA', '105.AMD'], theme: 'ai-compute' },
        { id: 'memory', label: tx('内存与存储', 'Memory & storage'), role: tx('HBM 随芯片而来，SSD 由整机厂采购', 'HBM comes with the chip; vendors buy SSDs'), stocks: ['105.MU', '105.SNDK'], theme: 'ai-memory' },
        { id: 'network', label: tx('网卡与柜内互联', 'NICs & in-rack links'), role: tx('高速网卡、交换和线缆', 'High-speed NICs, switching and cables'), stocks: ['105.AVGO', '105.CRDO'], theme: 'ai-connectivity' },
      ],
      core: [
        { id: 'oem', label: tx('品牌服务器厂', 'Branded server vendors'), role: tx('整机设计、整柜集成、交付与服务', 'System design, rack integration, delivery and service'), stocks: ['106.DELL', '105.SMCI', '106.HPE'] },
        { id: 'odm', label: tx('代工与定制整柜', 'Contract manufacturers'), role: tx('按云厂商设计直接代工；鸿海、广达等不在美股上市', 'Build to cloud designs; Foxconn and Quanta are not US-listed'), stocks: ['106.CLS'] },
        { id: 'cooling', label: tx('液冷与供电', 'Liquid cooling & power'), role: tx('高功率机柜离不开液冷和高效电源', 'High-power racks need liquid cooling and efficient power'), stocks: ['106.VRT'] },
      ],
      downstream: [
        { id: 'dc', label: tx('数据中心与 GPU 云', 'Data centers & GPU clouds'), role: tx('整柜在这里上架、通电、出租', 'Where racks are installed, powered and rented out'), stocks: ['105.CRWV', '105.NBIS', '106.DLR'], theme: 'data-centers' },
      ],
      demand: [
        { id: 'cloud', label: tx('云厂商', 'Hyperscale clouds'), role: tx('最大的买家，多走代工定制', 'Biggest buyers; mostly custom builds via contract makers'), stocks: ['105.MSFT', '105.AMZN', '105.META', '106.ORCL'], theme: 'cloud-computing' },
        { id: 'enterprise', label: tx('企业与主权 AI', 'Enterprises & sovereign AI'), role: tx('自建私有集群，重视服务和售后', 'Build private clusters and value service') },
      ],
      edges: [
        { from: 'chips', to: 'oem', label: tx('芯片供货', 'Chip supply') },
        { from: 'memory', to: 'oem', label: tx('内存与 SSD', 'Memory & SSDs') },
        { from: 'network', to: 'oem', label: tx('网络部件', 'Networking parts') },
        { from: 'oem', to: 'dc', label: tx('整柜交付', 'Rack deliveries') },
        { from: 'cooling', to: 'dc', label: tx('液冷与配电', 'Cooling & power') },
        { from: 'odm', to: 'cloud', label: tx('定制整柜直供', 'Custom racks direct') },
        { from: 'oem', to: 'enterprise', label: tx('整机加服务', 'Systems plus service') },
      ],
    },
    drivers: [
      tx('芯片每年换代，客户需要更新整机和整柜。', 'Annual chip upgrades require new servers and racks.'),
      tx('液冷渗透率提高，整柜集成和散热能力强的厂商更有优势。', 'Rising liquid-cooling adoption favors vendors strong at rack integration and thermal design.'),
      tx('GPU 云服务商和主权 AI 项目扩大了云厂商以外的客户群。', 'GPU clouds and sovereign AI widen the customer base beyond the big clouds.'),
      tx('企业开始部署私有 AI，带来利润更高的服务收入。', 'Enterprises deploying private AI bring higher-margin service revenue.'),
    ],
    risks: [
      tx('芯片占成本大头，整机厂议价能力弱，毛利率容易被压低。', 'Chips dominate the cost and vendors have little pricing power, so gross margins get squeezed.'),
      tx('芯片供货节奏和新平台切换会造成季度间的大幅波动。', 'Chip supply timing and platform transitions cause big quarter-to-quarter swings.'),
      tx('大型云厂商绕开品牌整机厂，直接找代工厂定制。', 'Big clouds bypass branded vendors and go straight to contract manufacturers.'),
      tx('部分厂商曾出现财报和内控问题，治理风险需要关注。', 'Some vendors have had reporting and internal-control problems; governance risk matters.'),
    ],
    watch: [
      tx('戴尔、超微的 AI 服务器订单和积压订单', 'AI server orders and backlog at Dell and Supermicro'),
      tx('AI 服务器业务的毛利率变化', 'Gross-margin trend in AI server businesses'),
      tx('新一代芯片平台的整柜出货进度', 'Rack shipments on the newest chip platforms'),
      tx('Vertiv 的订单增速和液冷业务进展', 'Vertiv order growth and liquid-cooling progress'),
      tx('企业和主权客户在订单里的占比', 'Share of orders from enterprise and sovereign customers'),
    ],
  },
  'data-centers': {
    updated: '2026-12-24',
    summary: tx(
      '数据中心运营商出租机房空间、电力和网络互联，赚的是类似房地产的长期租金。AI 让大功率机房严重短缺，有现成电力和土地的运营商议价能力明显增强，真正的瓶颈已经从盖楼变成拿到电力。美股代表有两类：Equinix、Digital Realty 两家数据中心 REIT，以及 CoreWeave、Nebius 这类自建或租用机房、直接出租 GPU 算力的新兴云厂商，后者增长更快，但负债和客户集中风险也更高。',
      'Data-center operators lease space, power and interconnection, earning long-term rent much like real estate. AI has created a severe shortage of high-power capacity, giving operators with power and land in hand far more pricing power; the real bottleneck has shifted from building to securing power. US-listed names fall into two groups: the data-center REITs Equinix and Digital Realty, and neoclouds such as CoreWeave and Nebius that build or lease halls and rent out GPU compute directly. The neoclouds grow faster but carry more debt and customer-concentration risk.',
    ),
    logic: [
      tx('AI 机柜功率远高于传统机柜，现有机房很多无法直接承载。', 'AI racks draw far more power than traditional racks, so many existing halls cannot host them.'),
      tx('新建机房受电网接入、变压器和审批限制，供给增长慢。', 'New capacity is held back by grid connections, transformers and permits, so supply grows slowly.'),
      tx('供不应求让租金上涨、合同期变长，客户提前锁定产能。', 'Tight supply lifts rents and lengthens contracts as customers lock in capacity early.'),
      tx('GPU 云把机房、电力和芯片打包成算力出租，用大客户的长期合同去融资扩张。', 'Neoclouds bundle space, power and chips into rentable compute, using long contracts from big customers to finance expansion.'),
    ],
    chain: {
      upstream: [
        { id: 'power', label: tx('发电与购电', 'Generation & power deals'), role: tx('数据中心最稀缺的资源', 'The scarcest input for data centers'), stocks: ['105.CEG', '106.VST'], theme: 'power-producers' },
        { id: 'equipment', label: tx('配电与散热设备', 'Power & cooling equipment'), role: tx('变压器、配电、UPS 和液冷', 'Transformers, switchgear, UPS and liquid cooling'), stocks: ['106.ETN', '106.GEV'], theme: 'grid-equipment' },
        { id: 'servers', label: tx('AI 服务器', 'AI servers'), role: tx('GPU 云的最大资本开支', 'The biggest capex item for GPU clouds'), stocks: ['106.DELL', '105.SMCI'], theme: 'ai-servers' },
      ],
      core: [
        { id: 'retail', label: tx('零售型与互联机房', 'Retail & interconnection'), role: tx('多客户共用，网络互联是护城河', 'Many tenants; interconnection is the moat'), stocks: ['105.EQIX'] },
        { id: 'wholesale', label: tx('批发型大机房', 'Wholesale campuses'), role: tx('整栋或整层租给云厂商，合同期长', 'Whole halls leased to clouds on long terms'), stocks: ['106.DLR'] },
        { id: 'neo', label: tx('GPU 云服务商', 'GPU neoclouds'), role: tx('专做 GPU 算力租赁，增长快、负债高', 'GPU rental specialists: fast growth, heavy debt'), stocks: ['105.CRWV', '105.NBIS'] },
      ],
      downstream: [
        { id: 'hyper', label: tx('大型云平台', 'Hyperscale clouds'), role: tx('自建之外大量租用机房和 GPU 云算力', 'Lease space and neocloud capacity on top of their own builds'), stocks: ['105.MSFT', '105.AMZN', '105.GOOGL', '106.ORCL'], theme: 'cloud-computing' },
      ],
      demand: [
        { id: 'labs', label: tx('大模型公司', 'Model labs'), role: tx('训练和推理的大客户，常签多年合同', 'Large training and inference customers, often on multi-year deals') },
        { id: 'ent', label: tx('企业与网络服务商', 'Enterprises & network providers'), role: tx('需要靠近用户和网络节点的机房', 'Need sites close to users and network hubs') },
      ],
      edges: [
        { from: 'power', to: 'wholesale', label: tx('供电', 'Power supply') },
        { from: 'equipment', to: 'wholesale', label: tx('建设与改造', 'Build-outs & retrofits') },
        { from: 'servers', to: 'neo', label: tx('整柜采购', 'Rack purchases') },
        { from: 'wholesale', to: 'hyper', label: tx('长期租约', 'Long-term leases') },
        { from: 'neo', to: 'hyper', label: tx('算力转租', 'Capacity contracts') },
        { from: 'neo', to: 'labs', label: tx('算力合同', 'Compute contracts') },
        { from: 'retail', to: 'ent', label: tx('机柜租赁与互联', 'Colocation & interconnection') },
      ],
    },
    drivers: [
      tx('AI 带来的大功率机房需求远超新增供给。', 'AI demand for high-power capacity far outstrips new supply.'),
      tx('续约租金上涨，空置率处在低位。', 'Renewal rents are rising and vacancy is low.'),
      tx('推理需要靠近用户，带动城市周边和互联型机房需求。', 'Inference needs to be close to users, lifting demand for metro and interconnection sites.'),
      tx('大模型公司和云厂商签下多年算力合同，GPU 云的积压订单快速增长。', 'Model labs and clouds sign multi-year compute deals, swelling neocloud backlogs.'),
    ],
    risks: [
      tx('电力接入和设备交付延迟，新项目无法按时投产。', 'Delays in power hookups and equipment can push back new projects.'),
      tx('GPU 云依赖举债扩张，客户集中在少数几家，芯片折旧快于预期会侵蚀利润。', 'Neoclouds expand on debt with concentrated customers, and faster-than-expected chip depreciation would erode profits.'),
      tx('REIT 和 GPU 云都对利率敏感，利率上行会压低估值并提高融资成本。', 'REITs and neoclouds are both rate-sensitive; higher rates cut valuations and raise funding costs.'),
      tx('云厂商加大自建，减少对外租用。', 'Clouds building more themselves could lease less.'),
    ],
    watch: [
      tx('新签租约的规模和续约租金涨幅', 'New-lease volume and renewal rent increases'),
      tx('在建项目中已预租的比例', 'Share of capacity under construction that is pre-leased'),
      tx('CoreWeave、Nebius 的积压订单、客户构成和融资成本', 'Backlog, customer mix and financing costs at CoreWeave and Nebius'),
      tx('各地电网接入的排队和审批进度', 'Grid-connection queues and permitting progress'),
      tx('长期利率走势', 'Long-term interest rates'),
    ],
  },
  'quantum-computing': {
    updated: '2026-12-24',
    summary: tx(
      '量子计算仍处在从实验室走向商用的早期，多条技术路线并行：IonQ 走离子阱，Rigetti、IBM、谷歌走超导，D-Wave 走量子退火。现在的收入主要来自政府和科研机构的整机、研究合同，以及通过云平台按需使用。决定这个主题的是纠错技术能否让“逻辑量子比特”稳定扩大规模，在这之前，大部分公司仍在亏损、依靠融资，股价受消息和情绪驱动很大。',
      'Quantum computing is still early in moving from the lab to commercial use, with several approaches in parallel: IonQ uses trapped ions, Rigetti, IBM and Google use superconducting qubits, and D-Wave uses quantum annealing. Revenue today comes mainly from government and research system sales and contracts, plus on-demand access through clouds. The theme hinges on whether error correction can scale stable logical qubits; until then most pure plays lose money, rely on raising capital, and trade heavily on news and sentiment.',
    ),
    logic: [
      tx('量子计算有望在化学模拟、材料、优化和密码等问题上超过经典计算机。', 'Quantum computers could beat classical machines on chemistry simulation, materials, optimization and cryptography.'),
      tx('前提是解决出错率问题：需要用很多物理比特纠错，得到可靠的逻辑比特。', 'That requires solving error rates: many physical qubits must be combined through error correction into reliable logical qubits.'),
      tx('纠错和规模化每前进一步，都会带来更多政府、科研和企业的试用订单。', 'Each step forward in error correction and scale brings more government, research and enterprise trial orders.'),
      tx('在实用化之前，公司靠融资和政府资金支撑研发，估值主要反映远期预期。', 'Before practical use, companies fund R&D with capital raises and government money, so valuations mostly reflect long-term hopes.'),
    ],
    chain: {
      upstream: [
        { id: 'enabling', label: tx('制冷、激光与控制电子', 'Cryogenics, lasers & control electronics'), role: tx('稀释制冷机、精密激光和微波控制，供应商多为非上市或海外公司', 'Dilution refrigerators, precision lasers and microwave control; suppliers are mostly private or overseas') },
        { id: 'classical', label: tx('经典算力与 GPU', 'Classical compute & GPUs'), role: tx('纠错解码和量子-经典混合计算要靠 GPU', 'Error-correction decoding and hybrid quantum-classical workloads run on GPUs'), stocks: ['105.NVDA'], theme: 'ai-compute' },
      ],
      core: [
        { id: 'ion', label: tx('离子阱与光子路线', 'Trapped-ion & photonic'), role: tx('比特质量高、可室温部分运行，规模化速度是难点', 'High-quality qubits with partly room-temperature hardware; scaling speed is the challenge'), stocks: ['106.IONQ'] },
        { id: 'super', label: tx('超导路线', 'Superconducting'), role: tx('大公司投入最多的路线，需要极低温环境', 'The approach big tech invests in most; needs near-absolute-zero cooling'), stocks: ['106.IBM', '105.GOOGL', '105.RGTI'] },
        { id: 'anneal', label: tx('量子退火', 'Quantum annealing'), role: tx('专攻优化问题，已有商业客户试用', 'Focused on optimization problems, with commercial pilots'), stocks: ['105.QBTS'] },
      ],
      downstream: [
        { id: 'cloud', label: tx('量子云平台', 'Quantum cloud access'), role: tx('通过 AWS、Azure 等云按次使用量子计算机', 'Run quantum jobs on demand through AWS, Azure and others'), stocks: ['105.AMZN', '105.MSFT'], theme: 'cloud-computing' },
      ],
      demand: [
        { id: 'gov', label: tx('政府与科研机构', 'Governments & research labs'), role: tx('当前最主要的买家，采购整机和研究合同', 'The main buyers today; purchase systems and research contracts') },
        { id: 'industry', label: tx('制药、金融与材料企业', 'Pharma, finance & materials firms'), role: tx('以试点项目为主，探索模拟和优化应用', 'Mostly pilots exploring simulation and optimization') },
      ],
      edges: [
        { from: 'enabling', to: 'super', label: tx('制冷与控制', 'Cooling & control') },
        { from: 'classical', to: 'super', label: tx('纠错解码与混合计算', 'Decoding & hybrid compute') },
        { from: 'ion', to: 'cloud', label: tx('上架云平台', 'Offered on clouds') },
        { from: 'super', to: 'cloud', label: tx('上架云平台', 'Offered on clouds') },
        { from: 'ion', to: 'gov', label: tx('整机与科研合同', 'Systems & research contracts') },
        { from: 'anneal', to: 'industry', label: tx('优化应用服务', 'Optimization services') },
        { from: 'cloud', to: 'industry', label: tx('按需使用', 'On-demand access') },
      ],
    },
    drivers: [
      tx('纠错实验接连取得进展，逻辑比特数量和稳定性在提升。', 'Error-correction experiments keep advancing, improving logical-qubit counts and stability.'),
      tx('各国政府把量子列为战略技术，提供研究资金和采购订单。', 'Governments treat quantum as strategic technology, funding research and placing orders.'),
      tx('抗量子密码迁移提高了各界对量子计算的关注度。', 'The migration to post-quantum cryptography raises attention on quantum computing.'),
      tx('云平台降低了试用门槛，企业试点项目增多。', 'Cloud access lowers the barrier to trial, increasing enterprise pilots.'),
    ],
    risks: [
      tx('实用化时间可能比市场预期晚很多年，期间估值缺乏业绩支撑。', 'Practical use may arrive years later than the market expects, leaving valuations without earnings support.'),
      tx('纯量子公司持续亏损，频繁增发稀释股东。', 'Pure-play quantum companies keep losing money and dilute shareholders with frequent raises.'),
      tx('技术路线尚未定型，押错路线的公司可能被淘汰。', 'The winning approach is not settled, and companies on the wrong path could be left behind.'),
      tx('谷歌、IBM 等巨头资源雄厚，小公司竞争压力大；股价受消息驱动、波动极大。', 'Giants such as Google and IBM have deep resources, pressuring smaller firms; stocks swing wildly on news.'),
    ],
    watch: [
      tx('IBM、谷歌等公布的纠错里程碑和技术路线图', 'Error-correction milestones and roadmaps from IBM, Google and others'),
      tx('IonQ、Rigetti、D-Wave 的收入、订单和现金消耗', 'Revenue, bookings and cash burn at IonQ, Rigetti and D-Wave'),
      tx('政府量子计划的拨款和采购合同', 'Government quantum program funding and procurement contracts'),
      tx('纯量子公司的增发和融资动向', 'Equity raises and financing by pure-play quantum companies'),
    ],
  },
}
