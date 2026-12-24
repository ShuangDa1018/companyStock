import { type Text } from '../stocks'
import type { ThemeAnalysis } from '../themeAnalysis'

/** 电力与电网、资源与硬资产两条主线的主题分析（写法见 ../themeAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

const CLOUDS = ['105.MSFT', '105.AMZN', '105.GOOGL', '105.META']

export const POWER_RESOURCES_ANALYSIS: Record<string, ThemeAnalysis> = {
  // ───────────── 电力与电网 ─────────────
  nuclear: {
    updated: '2026-12-24',
    summary: tx(
      '核能重新被看重，是因为数据中心和制造业需要全天候、低碳、稳定的电，而核电是少数同时满足三点的电源。最确定的受益在燃料端：铀矿和浓缩产能多年投资不足，又要摆脱对俄罗斯的依赖，长期合同价格有支撑。核级部件厂商受益于延寿、重启和海军订单；小型模块化反应堆（SMR）空间大，但离商业运行还有多年，审批、造价和融资都不确定。',
      'Nuclear is back in favor because data centers and factories need power that is round-the-clock, low-carbon and steady, and nuclear is one of the few sources that offers all three. The surest gains are in fuel: uranium mining and enrichment have been underinvested for years and must also move away from Russia, which supports long-term contract prices. Component makers benefit from life extensions, restarts and naval orders. Small modular reactors (SMRs) have large potential but are years from commercial operation, with uncertain licensing, costs and financing.',
    ),
    logic: [
      tx('美国用电重新增长，科技公司需要稳定的低碳电力，核电天然匹配。', 'US power demand is growing again, and tech companies want steady low-carbon power, which nuclear provides by nature.'),
      tx('现有核电站因长期购电协议变得更值钱，延寿、提功率和重启都有了经济性。', 'Long-term power contracts make existing plants more valuable, so life extensions, uprates and restarts now pay off.'),
      tx('运行机组变多、寿命变长，铀和浓缩服务的长期需求随之上升，而供给扩张很慢。', 'More reactors running for longer raise long-term demand for uranium and enrichment, while supply expands slowly.'),
      tx('去俄化让美国本土浓缩和燃料加工变成稀缺产能，获得政策和订单支持。', 'Moving away from Russia makes US enrichment and fuel fabrication scarce capacity, backed by policy and orders.'),
      tx('SMR 是远期增量，取决于审批进度、首堆造价和谁来出钱。', 'SMRs are the longer-term upside, depending on licensing, first-unit costs and who pays.'),
    ],
    chain: {
      upstream: [
        { id: 'uranium', label: tx('铀矿', 'Uranium mining'), role: tx('供给集中，新矿投产周期长', 'Concentrated supply; new mines take years'), stocks: ['106.CCJ', '107.UEC'] },
      ],
      core: [
        { id: 'enrich', label: tx('浓缩与燃料加工', 'Enrichment & fuel'), role: tx('产能集中，美国在重建本土供应', 'Concentrated capacity; the US is rebuilding domestic supply'), stocks: ['106.LEU'] },
        { id: 'components', label: tx('核级部件与海军核动力', 'Components & naval reactors'), role: tx('反应堆部件、燃料和军用核动力', 'Reactor parts, fuel and military propulsion'), stocks: ['106.BWXT'] },
        { id: 'smr', label: tx('小型模块化反应堆', 'Small modular reactors'), role: tx('尚未商业运行，审批和造价是关键', 'Not yet in commercial service; licensing and cost are key'), stocks: ['106.OKLO', '106.SMR'] },
      ],
      downstream: [
        { id: 'operators', label: tx('核电运营商', 'Nuclear operators'), role: tx('拥有现役机组，可签长期购电协议', 'Own running plants and sign long-term contracts'), stocks: ['105.CEG', '105.TLN'], theme: 'power-producers' },
      ],
      demand: [
        { id: 'cloud', label: tx('云厂商', 'Hyperscale clouds'), role: tx('为稳定低碳电力付长期溢价', 'Pay a long-term premium for steady low-carbon power'), stocks: CLOUDS, theme: 'cloud-computing' },
        { id: 'gov', label: tx('美国政府与海军', 'US government & Navy'), role: tx('核动力舰艇和燃料安全的买家', 'Buyer of naval reactors and fuel security') },
      ],
      edges: [
        { from: 'uranium', to: 'enrich', label: tx('铀精矿', 'Uranium concentrate') },
        { from: 'enrich', to: 'operators', label: tx('燃料组件', 'Fuel assemblies') },
        { from: 'enrich', to: 'smr', label: tx('高丰度燃料', 'Higher-enrichment fuel') },
        { from: 'components', to: 'operators', label: tx('部件与维护', 'Parts and servicing') },
        { from: 'components', to: 'gov', label: tx('海军核动力', 'Naval propulsion') },
        { from: 'operators', to: 'cloud', label: tx('长期购电协议', 'Long-term power contracts') },
        { from: 'smr', to: 'cloud', label: tx('园区自建电源（远期）', 'On-site power (longer term)') },
      ],
    },
    drivers: [
      tx('科技公司和核电运营商陆续签订长期购电协议，并开始为新堆型出资。', 'Tech companies keep signing long-term deals with nuclear operators and are starting to fund new reactor designs.'),
      tx('美国政策两党都支持核电延寿、重启、新建和加快审批。', 'Bipartisan US policy supports extensions, restarts, new builds and faster licensing.'),
      tx('铀和浓缩环节供给偏紧，长期合同价格有支撑。', 'Tight uranium and enrichment supply supports long-term contract prices.'),
      tx('限制俄罗斯浓缩铀进口，推动本土燃料产能建设。', 'Limits on Russian enriched uranium push investment in domestic fuel capacity.'),
    ],
    risks: [
      tx('SMR 首批项目可能延期、超支，行业还没有成功的商业先例。', 'First SMR projects may slip or run over budget; there is no commercial track record yet.'),
      tx('部分 SMR 公司没有收入，股价主要靠预期，波动极大。', 'Some SMR companies have no revenue and trade on expectations, with very large swings.'),
      tx('安全事故或监管收紧会冲击整个板块。', 'A safety incident or tighter regulation would hit the whole group.'),
      tx('铀价是商品价格，库存释放或需求预期回落都会让它大幅回调。', 'Uranium is a commodity; inventory selling or softer demand expectations can cause sharp pullbacks.'),
    ],
    watch: [
      tx('铀现货与长期合同价格', 'Uranium spot and term-contract prices'),
      tx('美国核管会（NRC）对新堆型和重启项目的审批进度', 'NRC licensing progress on new designs and restarts'),
      tx('Centrus 等本土浓缩产能的扩建合同和政府资金', 'Contracts and government funding for Centrus and other US enrichment expansion'),
      tx('首批 SMR 项目的造价、工期和购电方', 'Cost, schedule and power buyers of the first SMR projects'),
      tx('科技公司与核电运营商新签的购电协议', 'New power deals between tech companies and nuclear operators'),
    ],
  },

  'grid-equipment': {
    updated: '2026-12-24',
    summary: tx(
      '数据中心、制造业回流和电气化让美国用电在多年停滞后重新增长，瓶颈从芯片转到了电：燃气轮机、大型变压器和开关设备交期拉长，电网接入排队越来越久。这个主题是“卖铲人”：GE Vernova 的燃气轮机属于发电设备，伊顿、Hubbell 做输配电设备，Quanta 负责线路和变电站施工。订单积压给了多年的收入能见度，但估值也已反映长周期景气。',
      'Data centers, reshoring and electrification have restarted US power-demand growth after years of stagnation, moving the bottleneck from chips to electricity: gas turbines, large transformers and switchgear have long lead times and grid-connection queues keep growing. This theme is the picks and shovels: GE Vernova’s gas turbines are generation equipment, Eaton and Hubbell make grid and distribution gear, and Quanta builds lines and substations. Backlogs give years of revenue visibility, but valuations already price in a long upcycle.',
    ),
    logic: [
      tx('新增用电来自数据中心、新建工厂和电气化，需求是多年持续的。', 'New demand comes from data centers, new factories and electrification, and it lasts for years.'),
      tx('发电装机和电网容量跟不上，电力公司和科技公司都愿意为“尽快拿到电”付钱。', 'Generation and grid capacity lag, so utilities and tech companies pay to get power sooner.'),
      tx('燃气轮机、变压器、开关设备产能多年没扩，订单排满，厂商有提价能力。', 'Turbine, transformer and switchgear capacity went years without expansion, so orders are booked out and makers can raise prices.'),
      tx('老旧电网本身也到了更换周期，叠加新增需求，电网投资计划持续上修。', 'Aging grids are due for replacement anyway, so on top of new demand, grid-spending plans keep rising.'),
    ],
    chain: {
      upstream: [
        { id: 'metals', label: tx('铜、电工钢与零部件', 'Copper, electrical steel & parts'), role: tx('变压器和电缆的主要成本，供给偏紧', 'Main cost of transformers and cables; supply is tight'), stocks: ['106.FCX'], theme: 'copper' },
      ],
      core: [
        { id: 'turbine', label: tx('燃气轮机等发电设备', 'Gas turbines & generation gear'), role: tx('新增发电装机的核心设备，交期长', 'Core gear for new generation; long lead times'), stocks: ['106.GEV'] },
        { id: 'gridgear', label: tx('变压器与开关设备', 'Transformers & switchgear'), role: tx('输配电和园区配电设备', 'Transmission, distribution and campus power gear'), stocks: ['106.ETN', '106.HUBB', '106.GEV'] },
        { id: 'epc', label: tx('电网工程施工', 'Grid construction'), role: tx('输电线路、变电站的建设与接入', 'Builds lines and substations and connects sites'), stocks: ['106.PWR'] },
      ],
      downstream: [
        { id: 'utility', label: tx('公用事业与发电商', 'Utilities & power producers'), role: tx('建电厂、扩电网的主要买家', 'Main buyers building plants and grids'), stocks: ['106.NEE', '106.SO', '105.AEP'], theme: 'power-producers' },
        { id: 'dc', label: tx('数据中心园区', 'Data-center campuses'), role: tx('自建变电站和园区配电', 'Build their own substations and campus power'), stocks: ['106.VRT', '105.EQIX'], theme: 'data-centers' },
      ],
      demand: [
        { id: 'cloud', label: tx('云厂商', 'Hyperscale clouds'), role: tx('新增用电最大的来源', 'Largest source of new demand'), stocks: CLOUDS, theme: 'cloud-computing' },
        { id: 'industry', label: tx('制造业回流与电气化', 'Reshoring & electrification'), role: tx('新工厂、热泵和电动车充电', 'New factories, heat pumps and EV charging') },
      ],
      edges: [
        { from: 'metals', to: 'gridgear', label: tx('铜与硅钢', 'Copper and silicon steel') },
        { from: 'turbine', to: 'utility', label: tx('新增发电机组', 'New generating units') },
        { from: 'gridgear', to: 'utility', label: tx('输配电设备', 'Grid equipment') },
        { from: 'epc', to: 'utility', label: tx('线路与变电站', 'Lines and substations') },
        { from: 'gridgear', to: 'dc', label: tx('园区配电', 'Campus power') },
        { from: 'dc', to: 'cloud', label: tx('机房与电力', 'Capacity and power') },
        { from: 'utility', to: 'industry', label: tx('电网供电', 'Grid supply') },
      ],
    },
    drivers: [
      tx('云厂商资本开支持续增长，新园区规模越来越大，部分开始自建电源。', 'Cloud capex keeps growing, campuses keep getting bigger, and some are building their own generation.'),
      tx('长交期设备供不应求，订单积压提供多年收入能见度。', 'Long-lead gear is sold out, and backlogs give years of revenue visibility.'),
      tx('制造业回流和电气化让用电增长不只依赖 AI。', 'Reshoring and electrification mean demand growth does not rely on AI alone.'),
      tx('电网老化和极端天气推动公用事业上修电网投资计划。', 'Aging grids and extreme weather push utilities to raise grid-spending plans.'),
    ],
    risks: [
      tx('AI 资本开支放缓会让新增订单明显减速。', 'A slowdown in AI capex would sharply slow new orders.'),
      tx('设备厂商大规模扩产后，供需缺口收窄，提价能力减弱。', 'Once makers expand capacity, the shortage narrows and pricing power fades.'),
      tx('电价上涨引发监管压力，公用事业的投资计划可能被压缩。', 'Rising power bills could bring regulatory pushback and trim utility spending plans.'),
      tx('估值已反映长周期景气，订单增速放缓就可能下跌。', 'Valuations assume a long upcycle; slower order growth could trigger declines.'),
    ],
    watch: [
      tx('GE Vernova 燃气轮机订单、产能预留和交付排期', 'GE Vernova gas-turbine orders, slot reservations and delivery schedule'),
      tx('伊顿、Hubbell 的订单出货比和数据中心订单', 'Eaton and Hubbell book-to-bill and data-center orders'),
      tx('Quanta 的项目积压', 'Quanta project backlog'),
      tx('大型变压器交期和美国电网接入排队规模', 'Large-transformer lead times and US interconnection queues'),
      tx('公用事业的资本开支计划和费率审批', 'Utility capex plans and rate-case decisions'),
    ],
  },

  solar: {
    updated: '2026-12-24',
    summary: tx(
      '光伏是建设最快的新增电源之一，储能解决了它的间歇性，用电重新增长让地面电站和储能需求有了支撑。但美国光伏高度受政策左右：关税挡住了大部分进口组件，税收抵免逐步退坡，并对中国供应链设了限制，这些规则决定了谁赚钱。本土组件厂、跟踪支架和电网级储能处在相对有利的位置，户用光伏对利率和补贴更敏感，景气度弱得多。',
      'Solar is one of the fastest new power sources to build, storage covers its intermittency, and rising demand supports utility-scale and storage projects. But US solar is heavily driven by policy: tariffs keep out most imported modules, tax credits are phasing down with limits on Chinese supply chains, and these rules decide who makes money. Domestic module makers, tracker suppliers and grid-scale storage are relatively well placed, while residential solar is far more sensitive to rates and subsidies and much weaker.',
    ),
    logic: [
      tx('用电需求增长而燃气轮机交期很长，光伏加储能是最快能并网的新增电源。', 'Demand is rising while gas turbines have long lead times, so solar plus storage is the fastest new capacity to connect.'),
      tx('储能让光伏的电可以在晚高峰使用，储能本身也成了独立的增长市场。', 'Storage shifts solar output into the evening peak and has become a growth market of its own.'),
      tx('关税和本土制造激励限制了进口，本土组件厂拿到定价优势。', 'Tariffs and domestic-manufacturing incentives limit imports, giving US module makers pricing power.'),
      tx('税收抵免退坡和供应链限制改变项目收益率，赶在期限前开工会造成需求前移。', 'Credit phase-downs and supply-chain rules change project returns, and rushing to start before deadlines pulls demand forward.'),
    ],
    chain: {
      upstream: [
        { id: 'materials', label: tx('硅料、玻璃与电芯', 'Polysilicon, glass & cells'), role: tx('主流产能在亚洲，储能电芯多来自中国厂商', 'Most capacity is in Asia; storage cells mostly come from Chinese makers'), stocks: ['106.ALB'], theme: 'lithium' },
      ],
      core: [
        { id: 'module', label: tx('组件', 'Modules'), role: tx('本土薄膜组件产能，受关税保护', 'Domestic thin-film capacity shielded by tariffs'), stocks: ['105.FSLR'] },
        { id: 'bos', label: tx('跟踪支架与逆变器', 'Trackers & inverters'), role: tx('支架用于地面电站，微型逆变器主要用于户用', 'Trackers for utility-scale; microinverters mainly for homes'), stocks: ['105.NXT', '105.ENPH'] },
        { id: 'storage', label: tx('电网级储能', 'Grid-scale storage'), role: tx('电池系统集成与控制软件', 'Battery-system integration and control software'), stocks: ['105.FLNC'] },
      ],
      downstream: [
        { id: 'utility', label: tx('地面电站开发商', 'Utility-scale developers'), role: tx('开发商和公用事业建设，规模大', 'Large builds by developers and utilities'), stocks: ['106.NEE'], theme: 'power-producers' },
        { id: 'resi', label: tx('户用与工商业安装商', 'Residential & commercial installers'), role: tx('对利率和补贴敏感', 'Sensitive to rates and subsidies') },
      ],
      demand: [
        { id: 'cloud', label: tx('科技公司与电网', 'Tech companies & the grid'), role: tx('购买清洁电力，补充晚高峰容量', 'Buy clean power and add evening-peak capacity'), stocks: CLOUDS, theme: 'cloud-computing' },
        { id: 'homes', label: tx('家庭与企业用户', 'Homes & businesses'), role: tx('自发自用，降低电费', 'Generate on site to cut bills') },
      ],
      edges: [
        { from: 'materials', to: 'storage', label: tx('电芯', 'Battery cells') },
        { from: 'module', to: 'utility', label: tx('组件供货', 'Module supply') },
        { from: 'bos', to: 'utility', label: tx('跟踪支架', 'Trackers') },
        { from: 'storage', to: 'utility', label: tx('储能系统', 'Storage systems') },
        { from: 'bos', to: 'resi', label: tx('逆变器', 'Inverters') },
        { from: 'utility', to: 'cloud', label: tx('长期购电协议', 'Power contracts') },
        { from: 'resi', to: 'homes', label: tx('屋顶系统', 'Rooftop systems') },
      ],
    },
    drivers: [
      tx('用电需求增长，光伏和储能建设周期短，能较快补上电力缺口。', 'Rising demand, and solar and storage build quickly to fill power gaps.'),
      tx('储能成本下降，储能政策支持比光伏保留得更久。', 'Battery costs keep falling, and storage keeps policy support longer than solar.'),
      tx('关税和本土制造激励保护美国组件厂。', 'Tariffs and domestic-manufacturing incentives protect US module makers.'),
      tx('科技公司持续采购清洁电力。', 'Tech companies keep buying clean power.'),
    ],
    risks: [
      tx('税收抵免退坡后，项目经济性变差，抢装之后需求可能回落。', 'As tax credits phase down, project economics worsen and demand may drop after the rush.'),
      tx('关税和供应链规则反复，组件和电芯成本、供应不稳定。', 'Shifting tariffs and supply-chain rules make module and cell costs and supply unstable.'),
      tx('高利率压制户用需求和项目融资。', 'High rates weigh on residential demand and project financing.'),
      tx('电网接入排队长，项目并网延迟。', 'Long grid queues delay project connections.'),
    ],
    watch: [
      tx('光伏和储能税收抵免的执行细则与供应链限制', 'Rules for solar and storage tax credits and supply-chain restrictions'),
      tx('对进口组件和电芯的关税与贸易调查', 'Tariffs and trade cases on imported modules and cells'),
      tx('First Solar 的订单积压和售价', 'First Solar backlog and selling prices'),
      tx('Fluence 的订单和美国储能装机量', 'Fluence orders and US storage installations'),
      tx('美国地面电站新增装机和户用安装量', 'US utility-scale and residential installations'),
    ],
  },

  'power-producers': {
    updated: '2026-12-24',
    summary: tx(
      '这个主题押的是“电量和电价一起涨”的发电商，赚的是电本身的钱，而不是卖设备。美国部分电力市场是竞争性定价，新增用电来得快、新电厂建得慢，电价和容量价格随之上升，拥有大量现役核电和燃气机组的独立发电商最直接受益。和科技公司签的长期购电协议、在电站旁建数据中心，又把一部分收益锁定下来，让原本强周期的发电生意变得更稳定。',
      'This theme bets on generators that gain as both power volumes and prices rise — they earn from the electricity itself, not from selling equipment. Parts of the US power market are competitive: demand is arriving faster than new plants can be built, lifting energy and capacity prices, and independent producers with large nuclear and gas fleets benefit most directly. Long-term contracts with tech companies and data centers built next to plants lock in part of that upside, making a cyclical business steadier.',
    ),
    logic: [
      tx('数据中心、工厂和电气化带来新增用电，而新电厂从规划到发电要很多年。', 'Data centers, factories and electrification add demand, while new plants take years to plan and build.'),
      tx('存量机组变得稀缺，竞争性市场里的电价和容量拍卖价格上升。', 'Existing plants become scarce, and energy and capacity-auction prices rise in competitive markets.'),
      tx('发电商和科技公司签长期协议，或在电站旁直接建园区，锁定溢价。', 'Generators sign long-term deals or host campuses next to plants, locking in a premium.'),
      tx('更稳定、更长的收入让市场愿意给发电商更高的估值，现金流再用于回购和扩建。', 'Steadier, longer income earns higher valuations, and cash flow funds buybacks and new capacity.'),
    ],
    chain: {
      upstream: [
        { id: 'fuel', label: tx('核燃料', 'Nuclear fuel'), role: tx('核电机组的燃料来源', 'Fuel for nuclear units'), stocks: ['106.CCJ', '106.LEU'], theme: 'nuclear' },
        { id: 'gear', label: tx('燃气轮机与电网设备', 'Gas turbines & grid gear'), role: tx('新建和扩容电站所需，交期长', 'Needed for new and expanded plants; long lead times'), stocks: ['106.GEV'], theme: 'grid-equipment' },
      ],
      core: [
        { id: 'nuc', label: tx('以核电为主的发电商', 'Nuclear-heavy generators'), role: tx('全天候低碳电力，最受科技公司青睐', 'Round-the-clock clean power, most sought by tech companies'), stocks: ['105.CEG', '105.TLN'] },
        { id: 'gas', label: tx('燃气与综合发电商', 'Gas & integrated generators'), role: tx('燃气机组为主，兼有核电和零售电业务', 'Mostly gas fleets, plus nuclear and retail power'), stocks: ['106.VST', '106.NRG'] },
      ],
      downstream: [
        { id: 'market', label: tx('电力与容量市场', 'Energy & capacity markets'), role: tx('供需收紧时价格上涨', 'Prices rise when supply is tight') },
        { id: 'ppa', label: tx('长期购电协议与电站旁园区', 'Long-term contracts & co-located campuses'), role: tx('锁定价格，降低波动', 'Lock in prices and cut volatility') },
      ],
      demand: [
        { id: 'cloud', label: tx('数据中心与云厂商', 'Data centers & clouds'), role: tx('新增用电的主要来源', 'Main source of new demand'), stocks: CLOUDS, theme: 'data-centers' },
        { id: 'retail', label: tx('家庭与工商业用户', 'Homes & businesses'), role: tx('通过零售电业务直接卖电', 'Served directly through retail power brands') },
      ],
      edges: [
        { from: 'fuel', to: 'nuc', label: tx('核燃料', 'Nuclear fuel') },
        { from: 'gear', to: 'gas', label: tx('新增燃气机组', 'New gas units') },
        { from: 'nuc', to: 'ppa', label: tx('长期合同', 'Long-term deals') },
        { from: 'nuc', to: 'market', label: tx('现货与容量', 'Spot and capacity') },
        { from: 'gas', to: 'market', label: tx('现货与容量', 'Spot and capacity') },
        { from: 'ppa', to: 'cloud', label: tx('专供电力', 'Dedicated supply') },
        { from: 'gas', to: 'retail', label: tx('零售电', 'Retail power') },
      ],
    },
    drivers: [
      tx('数据中心带来多年未见的用电增长。', 'Data centers bring power-demand growth not seen in years.'),
      tx('部分区域容量拍卖价格大幅上升。', 'Capacity-auction prices have risen sharply in some regions.'),
      tx('科技公司继续和发电商签长期协议，期限越来越长。', 'Tech companies keep signing long-term deals with generators, with ever-longer terms.'),
      tx('新电厂建设周期长、设备紧缺，存量机组的稀缺性短期难改变。', 'New plants take years and equipment is scarce, so existing capacity stays scarce for now.'),
    ],
    risks: [
      tx('监管或电网运营方限制电站旁建园区，或给容量价格设上限。', 'Regulators or grid operators may limit co-located campuses or cap capacity prices.'),
      tx('电费上涨引发政治压力，市场规则可能向消费者倾斜。', 'Rising bills create political pressure, and market rules may tilt toward consumers.'),
      tx('天然气价格和远期电价下跌会压缩利润。', 'Lower gas and forward power prices would squeeze margins.'),
      tx('数据中心建设放缓，或机组意外停运，都会影响业绩预期。', 'A data-center slowdown or unplanned outages would hurt earnings expectations.'),
    ],
    watch: [
      tx('PJM、ERCOT 等区域的容量拍卖结果和市场规则调整', 'Capacity-auction results and rule changes in PJM, ERCOT and other regions'),
      tx('发电商和科技公司新签的长期协议', 'New long-term deals between generators and tech companies'),
      tx('FERC 对电站旁建数据中心（共址）的规则', 'FERC rules on co-located data centers'),
      tx('天然气价格和远期电价曲线', 'Natural-gas prices and the forward power curve'),
      tx('发电商的回购、并购和新建机组计划', 'Generators’ buybacks, acquisitions and new-build plans'),
    ],
  },

  // ───────────── 资源与硬资产 ─────────────
  copper: {
    updated: '2026-12-24',
    summary: tx(
      '铜的逻辑是“需求结构性增长，供给很难跟上”：电网改造、数据中心、电动车和可再生能源都要用大量的铜，而新铜矿从发现到投产通常要十年以上，现有矿山品位还在下降。铜价仍跟全球经济、尤其是中国需求相关，但长期供需缺口是这个主题的核心。铜矿股对铜价有放大作用，低成本、储量长的公司最受益。',
      'Copper’s case is structural demand growth that supply struggles to match. Grid upgrades, data centers, EVs and renewables all use a lot of copper, while new mines usually take more than a decade from discovery to production and grades at existing mines keep falling. Prices still follow the global economy, especially China, but the long-term supply gap is the core of the theme. Copper-mining stocks amplify moves in the copper price, and low-cost miners with long-lived reserves benefit most.',
    ),
    logic: [
      tx('电气化让每单位经济活动消耗更多的铜：电网、数据中心、电动车都是用铜大户。', 'Electrification uses more copper per unit of activity: grids, data centers and EVs are heavy users.'),
      tx('新矿发现少、审批难、建设慢，现有矿山品位下降，供给增长缓慢。', 'Few new discoveries, hard permitting and slow construction, plus falling grades, keep supply growth slow.'),
      tx('矿山事故和停产频繁，供给扰动让市场长期偏紧。', 'Frequent accidents and shutdowns keep the market tight.'),
      tx('供需缺口推高铜价，铜价是矿业公司利润的决定因素。', 'The gap lifts copper prices, which drive miners’ profits.'),
    ],
    chain: {
      upstream: [
        { id: 'deposit', label: tx('矿床勘探与开发', 'Exploration & development'), role: tx('大型新矿稀缺，从发现到投产常超十年', 'Large new deposits are scarce and often take over a decade to reach production') },
      ],
      core: [
        { id: 'pure', label: tx('以铜为主的矿企', 'Copper-focused miners'), role: tx('利润对铜价最敏感', 'Profits most sensitive to the copper price'), stocks: ['106.FCX', '106.SCCO'] },
        { id: 'diversified', label: tx('多元化矿业公司', 'Diversified miners'), role: tx('铜占比上升，同时有铁矿等业务', 'Growing copper share alongside iron ore and other metals'), stocks: ['106.BHP', '106.TECK'] },
      ],
      downstream: [
        { id: 'smelt', label: tx('冶炼与铜材', 'Smelting & copper products'), role: tx('冶炼产能集中在中国，加工费反映矿石松紧', 'Smelting is concentrated in China; treatment charges show how tight ore is') },
      ],
      demand: [
        { id: 'grid', label: tx('电网与电力设备', 'Grid & power equipment'), role: tx('变压器、电缆和开关设备', 'Transformers, cables and switchgear'), stocks: ['106.ETN', '106.GEV'], theme: 'grid-equipment' },
        { id: 'dc', label: tx('数据中心', 'Data centers'), role: tx('供电和散热系统大量用铜', 'Power and cooling systems use a lot of copper'), theme: 'data-centers' },
        { id: 'ev', label: tx('电动车与可再生能源', 'EVs & renewables'), role: tx('用铜量明显高于燃油车和火电', 'Use far more copper than combustion cars and fossil plants'), stocks: ['105.TSLA'], theme: 'solar' },
      ],
      edges: [
        { from: 'deposit', to: 'pure', label: tx('新矿与扩产', 'New mines and expansions') },
        { from: 'deposit', to: 'diversified', label: tx('新矿与收购', 'New mines and acquisitions') },
        { from: 'pure', to: 'smelt', label: tx('铜精矿', 'Copper concentrate') },
        { from: 'diversified', to: 'smelt', label: tx('铜精矿', 'Copper concentrate') },
        { from: 'smelt', to: 'grid', label: tx('电缆与铜材', 'Cable and copper products') },
        { from: 'smelt', to: 'dc', label: tx('电缆与母线', 'Cable and busbars') },
        { from: 'smelt', to: 'ev', label: tx('电机与线束', 'Motors and wiring') },
      ],
    },
    drivers: [
      tx('电网改造和数据中心建设带来新增用铜需求。', 'Grid upgrades and data-center builds add copper demand.'),
      tx('大型新矿稀缺，开发周期和审批难度都在上升。', 'Large new mines are scarce, and development keeps getting slower and harder.'),
      tx('大矿事故、停产和品位下降，供给扰动频繁。', 'Accidents, shutdowns and falling grades at big mines keep disrupting supply.'),
      tx('美国对铜进口的关税和关键矿产政策，推高本土铜价并鼓励本土产能。', 'US tariffs on copper imports and critical-minerals policy lift domestic prices and encourage local supply.'),
    ],
    risks: [
      tx('全球经济衰退或中国需求走弱会压低铜价。', 'A global recession or weaker Chinese demand would hit prices.'),
      tx('高铜价刺激废铜回收和铝等替代材料。', 'High prices encourage scrap recycling and substitutes such as aluminum.'),
      tx('矿山所在国的税收、政策和社区风险。', 'Tax, policy and community risks in mining countries.'),
      tx('能源、人工和设备成本上升，吞噬铜价上涨的收益。', 'Rising energy, labor and equipment costs can eat into gains from higher prices.'),
    ],
    watch: [
      tx('LME 与 COMEX 铜价及两地价差', 'LME and COMEX copper prices and the spread between them'),
      tx('铜精矿加工费（反映矿石供给松紧）', 'Copper-concentrate treatment charges, a gauge of ore tightness'),
      tx('交易所和中国保税区铜库存', 'Exchange and Chinese bonded copper inventories'),
      tx('主要铜矿的产量指引和事故停产', 'Output guidance and disruptions at major mines'),
      tx('中国电网投资和地产数据', 'Chinese grid investment and property data'),
    ],
  },

  lithium: {
    updated: '2026-12-24',
    summary: tx(
      '锂是典型的强周期商品：价格由电动车和储能电池的需求，以及全球锂矿、盐湖的供给决定。上一轮大涨后供给大量释放，锂价大幅回落，高成本产能被迫减产，行业进入出清期。投资锂要先判断价格周期的位置，再看公司在成本曲线上的位置；储能是这一轮增长最快的需求来源。',
      'Lithium is a classic cyclical commodity: prices depend on battery demand from EVs and energy storage and on mine and brine supply worldwide. After the last boom, supply surged and prices fell sharply, forcing high-cost producers to cut back and pushing the industry into a shakeout. Investing in lithium starts with where the price cycle stands, then where a company sits on the cost curve. Energy storage is the fastest-growing source of demand this cycle.',
    ),
    logic: [
      tx('电动车和储能电池是锂的主要需求，需求增长决定长期空间。', 'EV and storage batteries drive lithium demand and set its long-term potential.'),
      tx('供给扩张快于需求时锂价下跌，高成本矿山和加工厂被迫减产。', 'When supply grows faster than demand, prices fall and high-cost mines and refineries shut.'),
      tx('减产叠加储能需求增长，供需逐步重新平衡，价格回升。', 'Cuts plus growing storage demand gradually rebalance the market, and prices recover.'),
      tx('低成本资源（如南美盐湖）的公司在周期底部更能扛住，上行时弹性也大。', 'Low-cost producers, such as South American brine, hold up best at the bottom and gain most on the way up.'),
    ],
    chain: {
      upstream: [
        { id: 'resource', label: tx('盐湖卤水与锂辉石矿', 'Brine & spodumene deposits'), role: tx('资源禀赋决定成本：盐湖成本低，矿石投产快', 'Resources set costs: brine is cheaper, hard rock starts faster') },
      ],
      core: [
        { id: 'brine', label: tx('盐湖锂生产商', 'Brine producers'), role: tx('南美盐湖，成本曲线靠前', 'South American brine, low on the cost curve'), stocks: ['106.SQM', '106.ALB'] },
        { id: 'hardrock', label: tx('矿石锂与锂化工', 'Hard-rock lithium & chemicals'), role: tx('澳洲矿石加自有转化产能', 'Australian ore plus in-house conversion'), stocks: ['106.ALB'] },
      ],
      downstream: [
        { id: 'refine', label: tx('锂盐加工', 'Lithium refining'), role: tx('碳酸锂、氢氧化锂，产能集中在中国', 'Carbonate and hydroxide; capacity is concentrated in China') },
        { id: 'cells', label: tx('正极与电芯', 'Cathodes & cells'), role: tx('主要电池厂多不在美股上市', 'Most major cell makers are not US-listed') },
      ],
      demand: [
        { id: 'ev', label: tx('电动车', 'Electric vehicles'), role: tx('最大需求来源，增速放缓', 'Largest source of demand; growth is slowing'), stocks: ['105.TSLA'], theme: 'autonomous-driving' },
        { id: 'storage', label: tx('储能', 'Energy storage'), role: tx('电网和数据中心储能，增长最快', 'Grid and data-center storage; fastest growing'), stocks: ['105.FLNC'], theme: 'solar' },
      ],
      edges: [
        { from: 'resource', to: 'brine', label: tx('卤水', 'Brine') },
        { from: 'resource', to: 'hardrock', label: tx('锂辉石', 'Spodumene') },
        { from: 'brine', to: 'cells', label: tx('电池级碳酸锂', 'Battery-grade carbonate') },
        { from: 'hardrock', to: 'refine', label: tx('锂精矿', 'Spodumene concentrate') },
        { from: 'refine', to: 'cells', label: tx('锂盐', 'Lithium salts') },
        { from: 'cells', to: 'ev', label: tx('动力电池', 'EV batteries') },
        { from: 'cells', to: 'storage', label: tx('储能电池', 'Storage batteries') },
      ],
    },
    drivers: [
      tx('储能需求快速增长，成为新的需求来源。', 'Fast-growing energy storage adds a new source of demand.'),
      tx('低价迫使高成本产能减产、项目推迟，供给收缩。', 'Low prices force high-cost producers to cut and delay projects, shrinking supply.'),
      tx('美国推动本土电池供应链，北美资源和加工获得政策支持。', 'US efforts to build a domestic battery supply chain support North American resources and processing.'),
    ],
    risks: [
      tx('供给过剩持续，锂价长期低迷。', 'Oversupply could keep prices low for longer.'),
      tx('电动车需求增速不及预期，尤其是美国补贴取消后。', 'EV demand could grow slower than expected, especially after US subsidies ended.'),
      tx('钠离子等电池技术替代部分锂需求，特别是在储能领域。', 'Sodium-ion and other chemistries could replace some lithium demand, especially in storage.'),
      tx('资源国政策变化，如智利推动国家主导锂资源开发。', 'Policy shifts in producer countries, such as Chile’s push for state-led lithium development.'),
    ],
    watch: [
      tx('碳酸锂和氢氧化锂价格（含中国期货）', 'Lithium carbonate and hydroxide prices, including Chinese futures'),
      tx('全球主要锂矿的减产和复产', 'Cuts and restarts at major lithium mines worldwide'),
      tx('全球储能电池出货量', 'Global energy-storage battery shipments'),
      tx('雅保、SQM 的成本、产量和资本开支计划', 'Costs, output and capex plans at Albemarle and SQM'),
    ],
  },

  'rare-earths': {
    updated: '2026-12-24',
    summary: tx(
      '稀土的核心是供应链安全：从开采、分离到永磁体制造，中国在每个环节都占主导，尤其是分离和磁体。电动车电机、机器人、风电和武器系统都离不开稀土永磁体，中国多次收紧出口后，美国开始用补贴、价格保护、采购承诺和政府入股扶持本土全产业链。这个主题更像政策主题，股价随出口管制和政府扶持的新闻大幅波动。',
      'Rare earths are about supply-chain security: China dominates every step from mining to separation to magnet making, especially separation and magnets. EV motors, robots, wind turbines and weapons all rely on rare-earth magnets, and after repeated Chinese export curbs the US is backing a domestic supply chain with subsidies, price floors, purchase commitments and government equity stakes. It behaves more like a policy theme, with stocks swinging on export-control and government-support news.',
    ),
    logic: [
      tx('稀土永磁体是高性能电机的关键材料，用于电动车、机器人和武器系统。', 'Rare-earth magnets are critical for high-performance motors in EVs, robots and weapons.'),
      tx('中国主导分离和磁体产能，并多次对稀土和相关技术实施出口管制。', 'China dominates separation and magnet capacity and has repeatedly restricted exports of rare earths and related technology.'),
      tx('美国把稀土当作国家安全问题，用补贴、价格保护、采购和入股扶持本土企业。', 'The US treats rare earths as a security issue and supports domestic firms with subsidies, price floors, purchases and equity stakes.'),
      tx('有了价格保护和稳定买家，本土企业开始建设分离和磁体产能，难点在量产爬坡。', 'With price floors and committed buyers, domestic firms are building separation and magnet capacity; the hard part is ramping to volume.'),
    ],
    chain: {
      upstream: [
        { id: 'resource', label: tx('稀土矿床', 'Rare-earth deposits'), role: tx('美国在产矿山极少，重稀土尤其稀缺', 'Very few producing US mines; heavy rare earths are especially scarce'), stocks: ['106.MP', '105.USAR'] },
      ],
      core: [
        { id: 'sep', label: tx('分离提纯与金属', 'Separation & metals'), role: tx('高度集中在中国，最大的卡脖子环节', 'Highly concentrated in China; the main chokepoint'), stocks: ['106.MP'] },
        { id: 'magnet', label: tx('永磁体制造', 'Magnet making'), role: tx('美国正在建设本土产能', 'The US is building domestic capacity'), stocks: ['106.MP', '105.USAR'] },
      ],
      downstream: [
        { id: 'motor', label: tx('电机与零部件', 'Motors & components'), role: tx('电机厂、整车厂和军工承包商', 'Motor makers, automakers and defense contractors') },
      ],
      demand: [
        { id: 'ev', label: tx('电动车与机器人', 'EVs & robots'), role: tx('电机用量最大的民用需求', 'Largest civilian use, in motors'), stocks: ['105.TSLA'], theme: 'robotics' },
        { id: 'defense', label: tx('国防', 'Defense'), role: tx('导弹、战机、无人机等武器系统', 'Missiles, fighter jets, drones and other weapons'), stocks: ['106.LMT'], theme: 'defense-tech' },
      ],
      edges: [
        { from: 'resource', to: 'sep', label: tx('稀土精矿', 'Concentrate') },
        { from: 'sep', to: 'magnet', label: tx('氧化物与金属', 'Oxides and metals') },
        { from: 'magnet', to: 'motor', label: tx('永磁体', 'Magnets') },
        { from: 'motor', to: 'ev', label: tx('驱动电机', 'Drive motors') },
        { from: 'motor', to: 'defense', label: tx('军用电机与执行器', 'Military motors and actuators') },
        { from: 'defense', to: 'magnet', label: tx('政府采购与扶持', 'Government offtake and support') },
      ],
    },
    drivers: [
      tx('中国出口管制让美国和盟友加快建设替代供应链。', 'Chinese export controls push the US and allies to build alternative supply faster.'),
      tx('美国政府提供价格保护、采购承诺、贷款和股权投资。', 'The US government offers price floors, offtake commitments, loans and equity stakes.'),
      tx('电动车、人形机器人和国防的电机需求持续增长。', 'Motor demand from EVs, humanoid robots and defense keeps growing.'),
    ],
    risks: [
      tx('中国放松出口管制或压低价格，削弱本土企业的竞争力。', 'If China eases controls or cuts prices, domestic producers lose their edge.'),
      tx('分离和磁体技术难度高，产能爬坡可能不及预期。', 'Separation and magnet making are hard; ramp-ups may disappoint.'),
      tx('部分公司仍处早期，收入少，股价主要靠政策预期。', 'Some companies are early-stage with little revenue and trade on policy expectations.'),
      tx('少用或不用稀土的电机设计可能减少需求。', 'Motor designs that use fewer or no rare earths could cut demand.'),
    ],
    watch: [
      tx('中国稀土出口管制政策的变化和执行力度', 'Changes and enforcement of Chinese rare-earth export controls'),
      tx('美国政府对稀土企业的补贴、采购、价格保护和入股', 'US subsidies, offtake, price floors and equity stakes for rare-earth firms'),
      tx('MP Materials 的分离产量和磁体工厂爬坡进度', 'MP Materials separation output and magnet-plant ramp-up'),
      tx('USA Rare Earth 磁体工厂投产和客户合同', 'USA Rare Earth magnet-plant start-up and customer contracts'),
      tx('氧化镨钕价格及中美价差', 'NdPr oxide prices and the gap between China and the US'),
    ],
  },

  gold: {
    updated: '2026-12-24',
    summary: tx(
      '金价主要受央行购金、实际利率、美元和避险需求驱动。近几年各国央行持续增持黄金，削弱了金价与实际利率的传统反向关系，对财政赤字和美元信用的担忧也在推高需求。金矿股对金价有杠杆效应：金价上涨时利润增速远高于金价涨幅，但成本上升、产量不达标也会让它们跑输金价；流权公司不直接开矿，成本固定、波动更小。',
      'Gold is driven by central-bank buying, real interest rates, the dollar and safe-haven demand. Steady central-bank buying in recent years has weakened gold’s traditional inverse link to real rates, and worries about fiscal deficits and the dollar add to demand. Miners give leverage to the gold price: profits grow much faster than gold when it rises, but rising costs or missed output can make them lag. Streaming companies don’t run mines, so their costs are fixed and their swings smaller.',
    ),
    logic: [
      tx('央行为分散储备持续买金，地缘风险和财政赤字担忧增加避险需求。', 'Central banks keep buying gold to diversify reserves, and geopolitical and deficit worries add safe-haven demand.'),
      tx('降息周期降低实际利率，持有黄金的机会成本下降，吸引投资资金流入。', 'Rate cuts lower real rates and the opportunity cost of holding gold, drawing investment flows.'),
      tx('金价上涨而开采成本相对稳定时，金矿利润率大幅扩张。', 'When gold rises and costs hold steady, miners’ margins expand sharply.'),
      tx('利润扩张转化为自由现金流，用于分红、回购和并购。', 'Wider margins turn into free cash flow for dividends, buybacks and acquisitions.'),
    ],
    chain: {
      upstream: [
        { id: 'deposit', label: tx('矿山与储量', 'Mines & reserves'), role: tx('储量寿命和品位决定长期产量', 'Reserve life and grades set long-term output') },
        { id: 'cost', label: tx('能源、人工与设备', 'Energy, labor & equipment'), role: tx('开采成本的主要构成', 'The main parts of mining costs') },
      ],
      core: [
        { id: 'miners', label: tx('金矿公司', 'Gold miners'), role: tx('经营杠杆高，受成本和产量影响', 'High operating leverage; exposed to costs and output'), stocks: ['106.NEM', '106.AEM', '106.KGC'] },
        { id: 'stream', label: tx('流权与特许权公司', 'Streaming & royalty companies'), role: tx('预付资金换取低价购金权，成本固定', 'Prepay for the right to buy gold cheaply; fixed costs'), stocks: ['106.WPM', '106.FNV'] },
      ],
      downstream: [
        { id: 'price', label: tx('金价与贵金属市场', 'Gold price & bullion market'), role: tx('矿企和流权公司利润的核心变量', 'The key driver of miner and streamer profits') },
      ],
      demand: [
        { id: 'cb', label: tx('央行购金', 'Central-bank buying'), role: tx('分散外汇储备，近年最重要的买家', 'Diversifying reserves; the key buyer in recent years') },
        { id: 'inv', label: tx('投资与避险', 'Investment & safe haven'), role: tx('ETF、金条，受利率和风险情绪驱动', 'ETFs and bars, driven by rates and risk sentiment') },
        { id: 'jewel', label: tx('首饰与工业', 'Jewelry & industry'), role: tx('对价格敏感，金价高时需求走弱', 'Price-sensitive; weakens when gold is expensive') },
      ],
      edges: [
        { from: 'deposit', to: 'miners', label: tx('产量与储量', 'Output and reserves') },
        { from: 'cost', to: 'miners', label: tx('维持成本', 'Sustaining costs') },
        { from: 'stream', to: 'miners', label: tx('预付开发资金', 'Upfront funding') },
        { from: 'miners', to: 'price', label: tx('黄金产出', 'Gold output') },
        { from: 'price', to: 'cb', label: tx('央行持续买入', 'Steady central-bank buying') },
        { from: 'price', to: 'inv', label: tx('资金流入流出', 'Flows in and out') },
        { from: 'price', to: 'jewel', label: tx('实物消费', 'Physical demand') },
      ],
    },
    drivers: [
      tx('各国央行持续增持黄金储备。', 'Central banks keep adding to gold reserves.'),
      tx('降息周期降低实际利率。', 'Rate cuts lower real interest rates.'),
      tx('地缘冲突和对美元、财政赤字的担忧增加避险需求。', 'Geopolitical conflict and concerns about the dollar and deficits boost safe-haven demand.'),
      tx('金矿公司利润率扩张，分红、回购和行业并购增加。', 'Wider miner margins fund more dividends, buybacks and industry M&A.'),
    ],
    risks: [
      tx('实际利率回升或美元走强会压制金价。', 'Higher real rates or a stronger dollar would weigh on gold.'),
      tx('央行购金放缓，失去关键买家；金价涨多后投资资金也可能快速流出。', 'Slower central-bank buying would remove a key buyer, and investment money can exit fast after a big run.'),
      tx('能源、人工和设备成本上升，侵蚀金矿利润。', 'Rising energy, labor and equipment costs eat into miner profits.'),
      tx('单个矿山事故、产量不达标或高价并购，会让个股明显跑输金价。', 'Mine accidents, missed output or expensive acquisitions can make a stock lag gold badly.'),
    ],
    watch: [
      tx('美国实际利率（通胀保值国债收益率）和美元指数', 'US real yields (TIPS) and the dollar index'),
      tx('世界黄金协会公布的央行购金数据', 'Central-bank buying data from the World Gold Council'),
      tx('全球黄金 ETF 持仓变化', 'Changes in global gold ETF holdings'),
      tx('金矿公司的全部维持成本（AISC）和产量指引', 'Miners’ all-in sustaining costs (AISC) and output guidance'),
    ],
  },
}
