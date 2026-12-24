import { type Text } from '../stocks'
import type { IndustryAnalysis } from '../gicsAnalysis'

/** 资本品（2010）下 7 个行业的分析（写法见 ../gicsAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

const CLOUDS = ['105.MSFT', '105.AMZN', '105.GOOGL', '105.META']

export const CAPITAL_GOODS_ANALYSIS: Record<string, IndustryAnalysis> = {
  // ───────────── 航空航天与国防 ─────────────
  '201010': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '全球航空客流决定发动机和零部件售后收入，国防预算决定军工订单。',
      'Global air traffic drives engine and parts aftermarket revenue; defense budgets drive military orders.',
    ),
    summary: tx(
      '行业分两块：民用航空（飞机、发动机、航电和零部件）和国防（战机、导弹、舰艇、军用电子）。民航的利润大头不在卖新飞机，而在发动机和零部件的维修、备件售后，飞得越多赚得越多；整机交付受供应链拖累，积压订单排到多年以后。国防靠政府预算，收入稳定但利润率受合同约束。当前的关键问题是波音和发动机产能能否爬坡，以及地缘冲突带来的军费增长能持续多久。',
      'The industry has two halves: commercial aerospace (aircraft, engines, avionics and parts) and defense (fighters, missiles, ships, military electronics). Commercial profits come less from new planes than from engine and parts aftermarket — more flying means more revenue — while deliveries are held back by the supply chain and backlogs stretch years out. Defense runs on government budgets: steady revenue, but margins capped by contracts. The key questions now are whether Boeing and engine makers can ramp output, and how long conflict-driven defense spending growth lasts.',
    ),
    logic: [
      tx('航空公司要更省油的新飞机，但整机和发动机产能不足，订单积压多年。', 'Airlines want fuel-efficient new jets, but airframe and engine capacity is short and backlogs run for years.'),
      tx('新机交付慢，旧飞机只能多飞、晚退役，维修和备件需求反而更旺。', 'Slow deliveries keep older planes flying longer, which boosts maintenance and spare-parts demand.'),
      tx('发动机和专有零部件的售后是高利润、可持续的收入，价值集中在 GE、RTX 和独家零部件商。', 'Engine and proprietary-parts aftermarket is high-margin recurring revenue, concentrated in GE, RTX and sole-source suppliers.'),
      tx('国防一侧，军费上升带来弹药、导弹防御和舰艇的多年订单，但固定价格合同可能吃掉利润。', 'On defense, rising budgets bring multi-year orders for munitions, missile defense and ships, though fixed-price contracts can erode margins.'),
    ],
    chain: {
      upstream: [
        { id: 'metals', label: tx('特种金属与材料', 'Specialty metals & materials'), role: tx('钛、镍基合金、复合材料', 'Titanium, nickel alloys, composites'), gics: '151040' },
        { id: 'parts', label: tx('锻铸件与专有零部件', 'Castings, forgings & proprietary parts'), role: tx('独家供货，定价权强', 'Sole-source with strong pricing power'), stocks: ['106.HWM', '106.TDG'] },
        { id: 'chips', label: tx('电子元件与芯片', 'Electronics & chips'), role: tx('航电、雷达和导引头的基础', 'Basis of avionics, radar and seekers'), gics: '453010' },
      ],
      core: [
        { id: 'engines', label: tx('航空发动机与系统', 'Engines & aerosystems'), role: tx('装机后靠几十年售后赚钱', 'Earn for decades of aftermarket after install'), stocks: ['106.GE', '106.RTX'] },
        { id: 'airframe', label: tx('整机制造', 'Airframers'), role: tx('交付节奏决定上游排产', 'Delivery pace sets supplier schedules'), stocks: ['106.BA', '106.GD'] },
        { id: 'defense', label: tx('国防主承包商', 'Defense primes'), role: tx('战机、导弹、舰艇和军用电子', 'Fighters, missiles, ships and military electronics'), stocks: ['106.LMT', '106.NOC', '106.LHX'], theme: 'defense-tech' },
      ],
      downstream: [
        { id: 'airlines', label: tx('航空公司与租赁商', 'Airlines & lessors'), role: tx('买飞机，也为维修付费', 'Buy planes and pay for maintenance'), gics: '203020' },
        { id: 'space', label: tx('航天与卫星', 'Space & satellites'), role: tx('发射与卫星新需求', 'New launch and satellite demand'), theme: 'commercial-space' },
      ],
      demand: [
        { id: 'travelers', label: tx('旅客与货主', 'Travelers & shippers'), role: tx('客流决定飞行小时', 'Traffic sets flight hours'), theme: 'travel' },
        { id: 'gov', label: tx('美国及盟国政府', 'US & allied governments'), role: tx('国防预算是唯一买家', 'Defense budgets are the sole buyer') },
      ],
      edges: [
        { from: 'metals', to: 'parts', label: tx('高温合金', 'Superalloys') },
        { from: 'parts', to: 'engines', label: tx('叶片与零件', 'Blades and parts') },
        { from: 'engines', to: 'airframe', label: tx('发动机', 'Engines') },
        { from: 'chips', to: 'defense', label: tx('电子系统', 'Electronics') },
        { from: 'airframe', to: 'airlines', label: tx('飞机交付', 'Aircraft deliveries') },
        { from: 'airlines', to: 'travelers', label: tx('航班', 'Flights') },
        { from: 'defense', to: 'gov', label: tx('武器装备', 'Weapons systems') },
      ],
    },
    drivers: [
      tx('全球航空客流持续增长，飞行小时带动发动机维修和备件收入。', 'Global air traffic keeps growing, and flight hours lift engine overhaul and spare-parts revenue.'),
      tx('整机订单积压很高，产能爬坡本身就是多年的收入增长。', 'Large aircraft backlogs mean ramping output is itself years of revenue growth.'),
      tx('地缘冲突推高美国和盟国军费，弹药和导弹防御需求上升。', 'Geopolitical conflict raises US and allied defense spending, lifting munitions and missile-defense demand.'),
      tx('专有零部件提价能力强，利润率随售后占比提高。', 'Proprietary parts carry strong pricing, so margins rise with aftermarket mix.'),
    ],
    risks: [
      tx('波音质量与产能问题反复，拖累整条供应链。', 'Recurring Boeing quality and output problems drag on the whole supply chain.'),
      tx('经济衰退或疫情类冲击会让客流和售后迅速下滑。', 'A recession or pandemic-type shock quickly cuts traffic and aftermarket.'),
      tx('固定价格国防合同成本超支，可能带来大额减值。', 'Cost overruns on fixed-price defense contracts can lead to large charges.'),
      tx('预算僵局、停摆或政策转向会推迟国防订单。', 'Budget standoffs, shutdowns or policy shifts can delay defense orders.'),
    ],
    watch: [
      tx('波音、空客月度交付量与生产速率', 'Boeing and Airbus monthly deliveries and production rates'),
      tx('全球航空客运量（RPK）与机队利用率', 'Global air passenger traffic (RPK) and fleet utilization'),
      tx('GE、RTX 发动机售后收入增速和车间交付时间', 'GE and RTX engine aftermarket growth and shop turnaround times'),
      tx('美国国防授权法案与拨款进度', 'US NDAA and defense appropriations progress'),
      tx('主承包商订单出货比与合同减值', 'Defense primes’ book-to-bill and contract charges'),
    ],
  },

  // ───────────── 建筑产品 ─────────────
  '201020': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '新房开工、存量房翻修和商业楼宇建设的量，以及能否把原材料涨价转嫁出去。',
      'Volumes in new housing, home repair and remodel, and commercial building, plus the ability to pass on input costs.',
    ),
    summary: tx(
      '建筑产品公司生产暖通空调、门窗、水暖、保温、屋面和楼宇控制等，卖给承包商、经销商和家装零售商。收入一半以上来自已有建筑的更换和翻修，比新建更稳；新建部分跟着住宅开工和商业地产周期走，对利率很敏感。现在的亮点是数据中心冷却和更严的能效、制冷剂法规带来的升级需求，弱点是高利率压着住房成交和翻修。争论在于住房周期何时回暖，以及数据中心相关的暖通需求能否抵消住宅疲软。',
      'Building products companies make HVAC, doors and windows, plumbing, insulation, roofing and building controls, selling through contractors, distributors and home-improvement retailers. More than half of revenue comes from replacement and remodel of existing buildings, which is steadier than new construction; the new-build part follows housing starts and commercial real estate and is rate-sensitive. The bright spot now is data-center cooling and upgrades forced by stricter efficiency and refrigerant rules; the weak spot is high rates holding back home sales and remodeling. The debate is when housing recovers and whether data-center HVAC can offset residential softness.',
    ),
    logic: [
      tx('美国房屋老化、住房长期短缺，更换和翻修需求有底。', 'An aging US housing stock and a long-term shortage put a floor under replacement and remodel demand.'),
      tx('利率决定房屋成交和新开工，成交少翻修也少，这是周期的主要来源。', 'Rates drive home sales and starts; fewer sales mean less remodeling — the main source of cyclicality.'),
      tx('能效和制冷剂新规迫使设备换代，单价和利润率上移。', 'Efficiency and refrigerant rules force equipment upgrades, lifting prices and margins.'),
      tx('数据中心需要大量冷却设备，暖通龙头获得新的高增长业务。', 'Data centers need large amounts of cooling, giving HVAC leaders a new high-growth business.'),
    ],
    chain: {
      upstream: [
        { id: 'materials', label: tx('钢铁、铜铝与化工原料', 'Steel, copper, aluminum & chemicals'), role: tx('成本主要来源', 'Main cost inputs'), gics: '151040' },
        { id: 'components', label: tx('压缩机、电机与控制件', 'Compressors, motors & controls'), role: tx('暖通设备核心部件', 'Core HVAC components'), gics: '201040' },
      ],
      core: [
        { id: 'hvac', label: tx('暖通空调与楼宇控制', 'HVAC & building controls'), role: tx('更换需求为主，受益数据中心冷却', 'Replacement-led; gains from data-center cooling'), stocks: ['106.TT', '106.CARR', '106.JCI'], theme: 'data-centers' },
        { id: 'envelope', label: tx('屋面、门窗与水暖', 'Roofing, windows & plumbing'), role: tx('跟着住宅翻修和新建走', 'Tracks home remodel and new builds'), stocks: ['106.CSL', '106.MAS'] },
      ],
      downstream: [
        { id: 'distrib', label: tx('经销商与承包商', 'Distributors & contractors'), role: tx('专业安装渠道', 'Professional install channel'), gics: '201070' },
        { id: 'retail', label: tx('家装零售', 'Home-improvement retail'), role: tx('自己动手和小承包商渠道', 'DIY and small-contractor channel'), stocks: ['106.HD', '106.LOW'], gics: '255040' },
      ],
      demand: [
        { id: 'homes', label: tx('房主与住宅开发商', 'Homeowners & homebuilders'), role: tx('翻修和新建住房', 'Remodel and new homes'), stocks: ['106.DHI', '106.LEN'], gics: '252010' },
        { id: 'commercial', label: tx('商业楼宇与数据中心', 'Commercial buildings & data centers'), role: tx('大型项目，偏重暖通和控制', 'Large projects, HVAC- and controls-heavy'), stocks: CLOUDS },
      ],
      edges: [
        { from: 'materials', to: 'envelope', label: tx('原材料', 'Raw materials') },
        { from: 'components', to: 'hvac', label: tx('部件', 'Components') },
        { from: 'hvac', to: 'distrib', label: tx('设备', 'Equipment') },
        { from: 'envelope', to: 'retail', label: tx('产品', 'Products') },
        { from: 'distrib', to: 'commercial', label: tx('安装项目', 'Installed projects') },
        { from: 'distrib', to: 'homes', label: tx('更换安装', 'Replacement installs') },
        { from: 'retail', to: 'homes', label: tx('翻修材料', 'Remodel supplies') },
      ],
    },
    drivers: [
      tx('房龄老化带来稳定的更换和维修需求。', 'Aging homes create steady replacement and repair demand.'),
      tx('数据中心建设拉动冷却和楼宇控制订单。', 'Data-center construction pulls cooling and building-controls orders.'),
      tx('能效标准和制冷剂切换推动产品升级和提价。', 'Efficiency standards and refrigerant transitions drive upgrades and price increases.'),
      tx('利率下行会释放被压住的房屋成交和翻修。', 'Lower rates would unlock pent-up home sales and remodeling.'),
    ],
    risks: [
      tx('高利率持续，住房成交和新开工低迷。', 'Persistently high rates keep home sales and starts weak.'),
      tx('渠道库存过高时，出货会比终端需求跌得更快。', 'When channel inventory is high, shipments fall faster than end demand.'),
      tx('钢、铜等原料涨价或关税，挤压利润率。', 'Higher steel and copper costs or tariffs squeeze margins.'),
      tx('商业地产（尤其办公楼）新建持续萎缩。', 'New commercial construction, especially offices, keeps shrinking.'),
    ],
    watch: [
      tx('美国新屋开工、营建许可和成屋销售', 'US housing starts, permits and existing-home sales'),
      tx('30 年期房贷利率', '30-year mortgage rate'),
      tx('哈佛住房研究中心翻修支出领先指标（LIRA）', 'Harvard LIRA remodeling activity indicator'),
      tx('美国建筑师协会建筑账单指数（ABI）', 'AIA Architecture Billings Index'),
      tx('暖通龙头的数据中心订单和渠道库存', 'HVAC leaders’ data-center orders and channel inventory'),
    ],
  },

  // ───────────── 建筑与工程 ─────────────
  '201030': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '电力、数据中心、工厂和基建的资本开支规模，以及项目执行中的成本控制。',
      'Capex on power, data centers, factories and infrastructure, plus cost control on project execution.',
    ),
    summary: tx(
      '建筑与工程公司替业主设计和建造项目：电网线路和变电站、数据中心机电安装、工厂、道路桥梁和水利。它们大多不生产设备，赚的是人工和管理的钱，利润率不高但资本占用小，核心能力是熟练工人和按时按预算交付。当前美国电网改造、数据中心和制造业回流叠加，龙头的积压订单创新高。争论在于这轮资本开支高峰能持续多久，以及熟练电工短缺会不会限制增长或推高成本。',
      'Construction and engineering firms design and build projects for owners: transmission lines and substations, data-center electrical and mechanical work, factories, roads, bridges and water systems. Most do not make equipment; they earn on labor and management, with thin margins but little capital tied up, and their edge is skilled crews and on-time, on-budget delivery. Grid upgrades, data centers and reshoring are stacking up, and leaders’ backlogs are at records. The debate is how long this capex peak lasts and whether a shortage of skilled electricians caps growth or raises costs.',
    ),
    logic: [
      tx('电力公司、云厂商和制造商同时加大美国境内的建设投资。', 'Utilities, cloud companies and manufacturers are all raising US construction spending at once.'),
      tx('设备买得到，但会装的人少：熟练电工和机电团队成了稀缺资源。', 'Equipment can be bought, but the people to install it are scarce: skilled electrical and mechanical crews are the bottleneck.'),
      tx('稀缺让承包商能挑项目、改成成本加成合同，利润率提升。', 'Scarcity lets contractors pick projects and shift to cost-plus terms, lifting margins.'),
      tx('积压订单提供一到两年的收入能见度，但新订单最终跟着业主资本开支走。', 'Backlogs give one to two years of visibility, but new orders ultimately follow owners’ capex.'),
    ],
    chain: {
      upstream: [
        { id: 'equipment', label: tx('电气与机械设备', 'Electrical & mechanical equipment'), role: tx('变压器、开关柜、冷却设备', 'Transformers, switchgear, cooling'), gics: '201040', theme: 'grid-equipment' },
        { id: 'materials', label: tx('建材', 'Construction materials'), role: tx('水泥、骨料、钢材', 'Cement, aggregates, steel'), gics: '151020' },
        { id: 'rental', label: tx('设备租赁', 'Equipment rental'), role: tx('按项目租用机械', 'Machines rented per project'), gics: '201070' },
      ],
      core: [
        { id: 'grid', label: tx('电网与能源施工', 'Grid & energy construction'), role: tx('输电线路、变电站、新能源并网', 'Transmission, substations, renewable hookups'), stocks: ['106.PWR'] },
        { id: 'mep', label: tx('机电安装', 'Electrical & mechanical contractors'), role: tx('数据中心和工厂的机电系统', 'Electrical and mechanical systems for data centers and plants'), stocks: ['106.EME', '106.FIX', '106.APG'] },
        { id: 'design', label: tx('工程设计与咨询', 'Engineering & design'), role: tx('基建、水务和政府项目', 'Infrastructure, water and government projects'), stocks: ['106.J'] },
      ],
      downstream: [],
      demand: [
        { id: 'utilities', label: tx('电力公司', 'Utilities'), role: tx('电网改造和扩容', 'Grid upgrades and expansion'), gics: '551010' },
        { id: 'dc', label: tx('云厂商与数据中心', 'Clouds & data centers'), role: tx('园区建设最大的新增需求', 'Largest new source of demand'), stocks: CLOUDS, theme: 'data-centers' },
        { id: 'public', label: tx('工厂业主与政府', 'Factory owners & government'), role: tx('制造业回流和基建拨款', 'Reshoring and infrastructure funding') },
      ],
      edges: [
        { from: 'equipment', to: 'grid', label: tx('设备安装', 'Equipment to install') },
        { from: 'equipment', to: 'mep', label: tx('设备安装', 'Equipment to install') },
        { from: 'materials', to: 'design', label: tx('建材', 'Materials') },
        { from: 'grid', to: 'utilities', label: tx('线路与变电站', 'Lines and substations') },
        { from: 'mep', to: 'dc', label: tx('机电交付', 'Electrical/mechanical build-out') },
        { from: 'design', to: 'public', label: tx('设计与总包', 'Design and delivery') },
      ],
    },
    drivers: [
      tx('电力公司提高电网资本开支计划，输电和变电站项目增加。', 'Utilities raise grid capex plans, adding transmission and substation work.'),
      tx('数据中心园区越建越大，机电工作量成倍增加。', 'Bigger data-center campuses multiply electrical and mechanical scope.'),
      tx('制造业回流和联邦基建资金带来工厂和公共工程。', 'Reshoring and federal infrastructure money bring factory and public-works projects.'),
      tx('劳动力稀缺带来议价权，合同条款更有利。', 'Labor scarcity brings pricing power and better contract terms.'),
    ],
    risks: [
      tx('云厂商削减资本开支，数据中心项目推迟或取消。', 'Cloud capex cuts delay or cancel data-center projects.'),
      tx('固定总价合同遇到成本超支，单个项目就可能亏损。', 'Cost overruns on fixed-price contracts can make a single project loss-making.'),
      tx('熟练工人短缺和工资上涨，限制扩张速度。', 'Skilled-labor shortages and wage inflation limit growth.'),
      tx('估值已反映长期景气，订单增速放缓就会回调。', 'Valuations price in a long boom; slowing orders would cause pullbacks.'),
    ],
    watch: [
      tx('龙头公司积压订单和订单出货比', 'Leaders’ backlog and book-to-bill'),
      tx('云厂商季度资本开支指引', 'Cloud companies’ quarterly capex guidance'),
      tx('电力公司资本开支计划和输电项目审批', 'Utility capex plans and transmission approvals'),
      tx('美国非住宅建筑支出（人口普查局）', 'US nonresidential construction spending (Census)'),
      tx('毛利率和项目减值', 'Gross margins and project write-downs'),
    ],
  },

  // ───────────── 电气设备 ─────────────
  '201040': {
    updated: '2026-12-24',
    style: 'growth',
    driver: tx(
      '用电需求增长带来的发电、输配电和数据中心配电设备订单，以及产能不足带来的定价权。',
      'Orders for generation, grid and data-center power gear as power demand grows, and pricing power from short capacity.',
    ),
    summary: tx(
      '电气设备公司制造燃气轮机、变压器、开关柜、配电和不间断电源、电机与自动化部件，以及燃料电池和备用发电机。美国用电在多年停滞后重新增长，数据中心是最大的增量，电网老化和电气化也在加码，大型设备交期拉长、积压订单排到几年后。龙头因此获得提价能力和多年收入能见度。争论在于 AI 数据中心投资的持续性，以及大家都扩产后供需何时转松。',
      'Electrical equipment makers build gas turbines, transformers, switchgear, power distribution and UPS systems, motors and automation parts, plus fuel cells and backup generators. US power demand is growing again after years of stagnation, led by data centers, with grid aging and electrification adding more; lead times for large gear have stretched and backlogs run years out. Leaders have gained pricing power and multi-year revenue visibility. The debate is how durable AI data-center investment is, and when supply catches up once everyone expands capacity.',
    ),
    logic: [
      tx('数据中心、工厂和电气化让美国用电重新增长。', 'Data centers, factories and electrification restart US power-demand growth.'),
      tx('发电和输配电设备产能多年没扩，大型设备交期拉长。', 'Generation and grid equipment capacity has not grown for years, so lead times for big gear stretch out.'),
      tx('供不应求让厂商能提价、锁定长期订单，利润率持续上移。', 'Tight supply lets makers raise prices and lock in long orders, lifting margins.'),
      tx('数据中心单机柜功率越来越高，配电和冷却的单位价值随之上升。', 'Rising rack power density increases the value of power distribution and cooling per data center.'),
    ],
    chain: {
      upstream: [
        { id: 'metals', label: tx('铜、电工钢与铝', 'Copper, electrical steel & aluminum'), role: tx('变压器和线缆的主要原料', 'Main inputs for transformers and cables'), theme: 'copper' },
        { id: 'semis', label: tx('功率半导体', 'Power semiconductors'), role: tx('变流和电源管理', 'Power conversion and management'), gics: '453010' },
      ],
      core: [
        { id: 'heavy', label: tx('重型电气设备', 'Heavy electrical equipment'), role: tx('燃气轮机、电网设备、备用电源', 'Gas turbines, grid gear, backup power'), stocks: ['106.GEV', '106.GNRC'], theme: 'grid-equipment' },
        { id: 'dcpower', label: tx('配电与数据中心电源', 'Power distribution & data-center power'), role: tx('开关柜、UPS、配电和冷却', 'Switchgear, UPS, distribution and cooling'), stocks: ['106.ETN', '106.VRT', '106.HUBB'], theme: 'ai-servers' },
        { id: 'components', label: tx('电气部件与自动化', 'Components & automation'), role: tx('电机、仪表、控制和燃料电池', 'Motors, instruments, controls and fuel cells'), stocks: ['106.EMR', '106.AME', '106.ROK', '106.BE'] },
      ],
      downstream: [
        { id: 'epc', label: tx('工程承包与安装', 'Contractors & installers'), role: tx('把设备装进电网和园区', 'Install gear into grids and campuses'), gics: '201030' },
        { id: 'distrib', label: tx('电气分销商', 'Electrical distributors'), role: tx('中小客户的供货渠道', 'Supply channel for smaller customers'), gics: '201070' },
      ],
      demand: [
        { id: 'utilities', label: tx('电力公司与发电商', 'Utilities & power producers'), role: tx('新建电源和电网扩容', 'New generation and grid expansion'), gics: '551010', theme: 'power-producers' },
        { id: 'dc', label: tx('云厂商与数据中心', 'Clouds & data centers'), role: tx('最大的新增需求', 'Largest source of new demand'), stocks: CLOUDS, theme: 'data-centers' },
        { id: 'industry', label: tx('工厂与工业用户', 'Factories & industrial users'), role: tx('自动化和电气化改造', 'Automation and electrification upgrades') },
      ],
      edges: [
        { from: 'metals', to: 'heavy', label: tx('铜与电工钢', 'Copper and steel') },
        { from: 'semis', to: 'dcpower', label: tx('功率器件', 'Power devices') },
        { from: 'heavy', to: 'utilities', label: tx('燃机与电网设备', 'Turbines and grid gear') },
        { from: 'dcpower', to: 'epc', label: tx('配电系统', 'Power systems') },
        { from: 'epc', to: 'dc', label: tx('园区交付', 'Campus build-out') },
        { from: 'components', to: 'distrib', label: tx('部件', 'Components') },
        { from: 'distrib', to: 'industry', label: tx('供货', 'Supply') },
      ],
    },
    drivers: [
      tx('云厂商持续加大数据中心资本开支。', 'Cloud companies keep raising data-center capex.'),
      tx('电力公司为负荷增长扩建发电和电网。', 'Utilities build generation and grid capacity for load growth.'),
      tx('设备交期长、积压订单高，提价能力强。', 'Long lead times and high backlogs support pricing.'),
      tx('制造业回流和电气化带来工业端订单。', 'Reshoring and electrification add industrial orders.'),
    ],
    risks: [
      tx('AI 投资放缓，数据中心相关订单急刹。', 'An AI investment slowdown would abruptly cut data-center orders.'),
      tx('全行业扩产后供需转松，价格和利润率回落。', 'Industry-wide capacity additions could loosen supply and pull down prices and margins.'),
      tx('铜和电工钢涨价或关税压缩利润。', 'Higher copper and electrical-steel costs or tariffs squeeze margins.'),
      tx('估值高，任何订单放缓都会引发大幅回调。', 'High valuations mean any order slowdown triggers sharp pullbacks.'),
    ],
    watch: [
      tx('GE Vernova、伊顿、Vertiv 的订单和积压订单', 'Orders and backlog at GE Vernova, Eaton and Vertiv'),
      tx('大型变压器和燃气轮机交期', 'Lead times for large transformers and gas turbines'),
      tx('云厂商季度资本开支指引', 'Cloud companies’ quarterly capex guidance'),
      tx('电力公司负荷增长预测与资本开支计划', 'Utilities’ load-growth forecasts and capex plans'),
      tx('铜价', 'Copper price'),
    ],
  },

  // ───────────── 工业集团 ─────────────
  '201050': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '旗下各业务所在终端市场的景气度，以及分拆、并购等资产重组能否释放价值。',
      'Health of the end markets their units serve, and whether spin-offs and portfolio moves unlock value.',
    ),
    summary: tx(
      '工业集团同时经营多块不相干的工业业务，比如楼宇自动化、航空零部件、材料、安全产品和工业软件。过去靠多元化平滑周期，但市场普遍给“集团折价”，所以近年霍尼韦尔、3M、杜邦等纷纷拆分，把业务分成更专注的公司。利润跟着工业生产、航空和建筑周期整体波动，同时受重组费用、诉讼等一次性事件影响。现在的看点是拆分后的独立公司能否获得更高估值，以及剩余业务的增长能否提速。',
      'Industrial conglomerates run several unrelated industrial businesses, such as building automation, aerospace parts, materials, safety products and industrial software. Diversification once smoothed cycles, but markets apply a conglomerate discount, so Honeywell, 3M, DuPont and others have been breaking up into more focused companies. Profits track industrial production, aerospace and construction cycles overall, plus one-offs like restructuring costs and litigation. The focus now is whether spun-off companies earn higher valuations and whether remaining businesses can grow faster.',
    ),
    logic: [
      tx('多元化业务让集团不容易被单一行业拖垮，但也难有高增长。', 'Diversification protects against any one market collapsing but makes high growth hard.'),
      tx('投资者偏好专注的公司，集团的估值常低于各业务单独价值之和。', 'Investors prefer focused companies, so conglomerates often trade below the sum of their parts.'),
      tx('管理层通过拆分、出售低增长业务来缩小折价。', 'Management narrows the discount by spinning off or selling slower businesses.'),
      tx('拆分后的价值取决于各块业务的增长和利润率是否真能改善。', 'Post-split value depends on whether each business truly improves growth and margins.'),
    ],
    chain: {
      upstream: [
        { id: 'materials', label: tx('金属与化工原料', 'Metals & chemical feedstocks'), role: tx('材料和制造业务的成本', 'Costs for materials and manufacturing units'), gics: '151010' },
        { id: 'electronics', label: tx('电子与半导体', 'Electronics & semiconductors'), role: tx('自动化和传感产品的部件', 'Parts for automation and sensing'), gics: '452030' },
      ],
      core: [
        { id: 'diversified', label: tx('多元工业集团', 'Diversified industrials'), role: tx('自动化、航空、材料和安全产品', 'Automation, aerospace, materials and safety'), stocks: ['105.HON', '106.MMM'] },
        { id: 'specialty', label: tx('特种材料与产品集团', 'Specialty materials & products groups'), role: tx('电子材料、水处理和专业零部件', 'Electronic materials, water and specialty parts'), stocks: ['106.DD', '106.CSW'] },
      ],
      downstream: [
        { id: 'distrib', label: tx('工业分销商', 'Industrial distributors'), role: tx('通用工业产品渠道', 'Channel for general industrial products'), gics: '201070' },
        { id: 'oem', label: tx('设备与航空制造商', 'Equipment & aerospace OEMs'), role: tx('把部件装进整机', 'Build parts into finished systems'), gics: '201010' },
      ],
      demand: [
        { id: 'buildings', label: tx('楼宇与工厂业主', 'Building & factory owners'), role: tx('自动化、安全和节能升级', 'Automation, safety and efficiency upgrades') },
        { id: 'electronicsend', label: tx('电子与半导体制造', 'Electronics & chip manufacturing'), role: tx('高端材料需求', 'Demand for advanced materials'), gics: '453010' },
        { id: 'airlines', label: tx('航空公司与国防', 'Airlines & defense'), role: tx('航电和零部件售后', 'Avionics and parts aftermarket'), gics: '203020' },
      ],
      edges: [
        { from: 'materials', to: 'specialty', label: tx('原料', 'Feedstocks') },
        { from: 'electronics', to: 'diversified', label: tx('电子部件', 'Electronic parts') },
        { from: 'diversified', to: 'distrib', label: tx('工业产品', 'Industrial products') },
        { from: 'diversified', to: 'oem', label: tx('航电与部件', 'Avionics and parts') },
        { from: 'distrib', to: 'buildings', label: tx('供货', 'Supply') },
        { from: 'specialty', to: 'electronicsend', label: tx('电子材料', 'Electronic materials') },
        { from: 'oem', to: 'airlines', label: tx('整机与售后', 'Aircraft and aftermarket') },
      ],
    },
    drivers: [
      tx('拆分和资产出售释放集团折价。', 'Spin-offs and divestitures unwind the conglomerate discount.'),
      tx('航空售后和楼宇自动化等高质量业务的增长。', 'Growth in quality businesses like aerospace aftermarket and building automation.'),
      tx('工业生产和制造业资本开支回暖。', 'A recovery in industrial production and manufacturing capex.'),
      tx('降本和产品组合优化带来的利润率提升。', 'Margin gains from cost cuts and portfolio pruning.'),
    ],
    risks: [
      tx('拆分执行复杂，费用高，分拆后的公司可能表现平平。', 'Breakups are complex and costly, and spun-off companies may underperform.'),
      tx('环境和产品责任诉讼（如 PFAS）带来大额赔偿。', 'Environmental and product-liability suits (such as PFAS) can bring large payouts.'),
      tx('制造业周期下行时，多数业务同时承压。', 'In a manufacturing downturn most units weaken together.'),
      tx('业务多而杂，外部难以判断真实增长。', 'Many disparate units make underlying growth hard to judge from outside.'),
    ],
    watch: [
      tx('ISM 制造业 PMI', 'ISM Manufacturing PMI'),
      tx('分拆、出售交易的进度和独立后估值', 'Progress on spin-offs and sales, and valuations after separation'),
      tx('各业务分部的有机增长和利润率', 'Segment organic growth and margins'),
      tx('PFAS 等诉讼和解进展', 'Progress on PFAS and other litigation settlements'),
    ],
  },

  // ───────────── 机械 ─────────────
  '201060': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '建筑、采矿、农业、货运和工业客户的设备更新与资本开支周期。',
      'Equipment replacement and capex cycles among construction, mining, farm, freight and industrial customers.',
    ),
    summary: tx(
      '机械行业包括工程和矿山机械、重卡和发动机、铁路设备、农机，以及泵阀、液压、工具、电梯等工业机械和零部件。客户买设备是一笔大的资本开支，经济好时集中下单、差时推迟，所以收入波动大；但龙头靠零部件和服务售后、价格纪律和庞大的装机量，利润比过去更稳。现在基建和数据中心建设支撑工程机械与发电机组，农机和重卡则处在下行或底部。争论在于何时迎来新一轮更新周期，以及关税和高利率对客户购买的压制。',
      'Machinery covers construction and mining equipment, heavy trucks and engines, rail equipment, farm machinery, and industrial machinery and components such as pumps, valves, hydraulics, tools and elevators. Buying equipment is a big capital outlay: customers order in good times and defer in bad, so revenue swings; but leaders now lean on parts and service from a large installed base and price discipline, making profits steadier than before. Infrastructure and data-center construction support construction equipment and generator sets, while farm equipment and heavy trucks are at or near the bottom. The debate is when the next replacement cycle comes and how much tariffs and high rates weigh on purchases.',
    ),
    logic: [
      tx('客户的设备买不买，取决于作物价格、货运量、矿产价格和建设开工。', 'Whether customers buy depends on crop prices, freight volumes, mineral prices and construction activity.'),
      tx('设备有使用寿命，推迟购买会积累更新需求，周期一到就集中释放。', 'Equipment wears out, so deferred purchases build up replacement demand that releases when the cycle turns.'),
      tx('装机量越大，零部件和服务收入越多，这部分利润稳定、毛利高。', 'A bigger installed base means more parts and service revenue, which is steady and high-margin.'),
      tx('龙头保持价格纪律、控制经销商库存，在下行期也能守住利润率。', 'Leaders keep pricing discipline and manage dealer inventory, protecting margins in downturns.'),
    ],
    chain: {
      upstream: [
        { id: 'steel', label: tx('钢铁与铸件', 'Steel & castings'), role: tx('最主要的原材料成本', 'Largest raw-material cost'), stocks: ['106.NUE'], gics: '151040' },
        { id: 'components', label: tx('液压、轴承与传动部件', 'Hydraulics, bearings & drivetrain'), role: tx('整机厂的关键部件', 'Key parts for OEMs'), stocks: ['106.PH', '106.ALSN'] },
      ],
      core: [
        { id: 'construction', label: tx('工程、矿山机械与重型运输设备', 'Construction, mining & heavy transport equipment'), role: tx('挖掘机、重卡、发动机、机车', 'Excavators, trucks, engines, locomotives'), stocks: ['106.CAT', '106.CMI', '105.PCAR', '106.WAB'] },
        { id: 'ag', label: tx('农业机械', 'Farm machinery'), role: tx('拖拉机、收割机和精准农业', 'Tractors, combines and precision ag'), stocks: ['106.DE', '106.CNH', '106.AGCO'] },
        { id: 'industrial', label: tx('工业机械与零部件', 'Industrial machinery & components'), role: tx('泵阀、压缩机、工具、电梯', 'Pumps, compressors, tools, elevators'), stocks: ['106.ITW', '106.IR', '106.OTIS'] },
      ],
      downstream: [
        { id: 'dealers', label: tx('经销商与租赁商', 'Dealers & rental companies'), role: tx('销售、租赁和售后服务', 'Sales, rental and service'), stocks: ['106.URI'], gics: '201070' },
      ],
      demand: [
        { id: 'builders', label: tx('建筑、采矿与能源', 'Construction, mining & energy'), role: tx('基建、矿山和数据中心发电', 'Infrastructure, mines and data-center power'), gics: '201030' },
        { id: 'farmers', label: tx('农场主', 'Farmers'), role: tx('看作物价格和农场收入', 'Driven by crop prices and farm income'), gics: '302020' },
        { id: 'freight', label: tx('货运与铁路公司', 'Truckers & railroads'), role: tx('车队更新', 'Fleet replacement'), gics: '203040' },
      ],
      edges: [
        { from: 'steel', to: 'construction', label: tx('钢材与铸件', 'Steel and castings') },
        { from: 'components', to: 'ag', label: tx('液压与传动', 'Hydraulics and drivetrain') },
        { from: 'construction', to: 'dealers', label: tx('整机', 'Machines') },
        { from: 'ag', to: 'farmers', label: tx('经销商销售', 'Dealer sales') },
        { from: 'dealers', to: 'builders', label: tx('销售与租赁', 'Sales and rental') },
        { from: 'construction', to: 'freight', label: tx('重卡与机车', 'Trucks and locomotives') },
        { from: 'industrial', to: 'builders', label: tx('工业设备', 'Industrial equipment') },
      ],
    },
    drivers: [
      tx('基建拨款和数据中心建设带动工程机械与发电机组。', 'Infrastructure funding and data-center construction lift construction equipment and generator sets.'),
      tx('设备老化积累的更新需求。', 'Replacement demand built up from aging fleets.'),
      tx('零部件和服务售后占比提高，平滑周期。', 'A growing parts-and-service mix smooths the cycle.'),
      tx('排放法规升级推动重卡和发动机换代。', 'Tighter emission rules push truck and engine upgrades.'),
    ],
    risks: [
      tx('农产品价格低迷，农机需求持续下滑。', 'Weak crop prices keep farm-equipment demand falling.'),
      tx('货运衰退让重卡订单大幅下降。', 'A freight recession cuts heavy-truck orders sharply.'),
      tx('钢材关税和原料涨价压缩利润率。', 'Steel tariffs and input inflation squeeze margins.'),
      tx('经销商库存过高时，厂商要大幅减产。', 'High dealer inventory forces deep production cuts.'),
    ],
    watch: [
      tx('ISM 制造业 PMI 与新订单分项', 'ISM Manufacturing PMI and new-orders index'),
      tx('卡特彼勒经销商零售销量与库存', 'Caterpillar dealer retail sales and inventory'),
      tx('美国 8 级重卡订单', 'US Class 8 truck orders'),
      tx('美国农场收入预测与玉米、大豆价格', 'USDA farm-income forecast and corn and soybean prices'),
      tx('各公司积压订单与售后收入占比', 'Company backlogs and aftermarket revenue share'),
    ],
  },

  // ───────────── 贸易公司与经销商 ─────────────
  '201070': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx(
      '工业生产和非住宅建设的活跃度，以及凭规模获得的采购和物流优势。',
      'Activity in industrial production and nonresidential construction, plus purchasing and logistics advantages from scale.',
    ),
    summary: tx(
      '贸易公司与经销商把成千上万种工业品、电气件、水暖和暖通产品，从制造商送到承包商和工厂手里，另外还有设备租赁公司按天或按月出租机械。它们赚的是渠道差价和服务费：库存齐全、送得快、能在现场管理货架，规模越大采购成本越低。收入跟着工业生产和非住宅建设走，通胀时还能顺势提价。当前大型项目（数据中心、工厂、基建）支撑需求，小型商业和住宅项目偏弱；争论在于这种分化能持续多久，以及电商对渠道的冲击。',
      'Trading companies and distributors move tens of thousands of industrial, electrical, plumbing and HVAC products from manufacturers to contractors and plants, and equipment-rental firms rent machines by the day or month. They earn the channel spread and service fees: broad inventory, fast delivery and on-site stocking, with scale lowering purchasing costs. Revenue follows industrial production and nonresidential construction, and inflation lets them raise prices. Big projects (data centers, factories, infrastructure) support demand now while smaller commercial and residential work is soft; the debate is how long that split lasts and how much e-commerce erodes the channel.',
    ),
    logic: [
      tx('制造商卖给大量分散的小客户成本太高，需要经销商代劳。', 'Manufacturers cannot cheaply serve many small, scattered customers, so they rely on distributors.'),
      tx('规模大的经销商采购便宜、网点密、配送快，份额持续向龙头集中。', 'Large distributors buy cheaper, have dense branches and deliver faster, so share keeps consolidating to leaders.'),
      tx('设备租赁让客户不必自己买机械，租赁商在大项目中受益最大。', 'Rental spares customers from owning machines, and rental leaders gain most on big projects.'),
      tx('利润随工业和建设活动量波动，涨价时有库存收益，降价时有通缩压力。', 'Profits swing with industrial and construction activity; inflation brings inventory gains and deflation pressure.'),
    ],
    chain: {
      upstream: [
        { id: 'machinery', label: tx('设备与工具制造商', 'Equipment & tool makers'), role: tx('租赁机队和工具的来源', 'Source of rental fleets and tools'), gics: '201060' },
        { id: 'electrical', label: tx('电气与暖通制造商', 'Electrical & HVAC makers'), role: tx('电气件、暖通和水暖产品', 'Electrical, HVAC and plumbing products'), gics: '201040' },
        { id: 'building', label: tx('建筑产品制造商', 'Building products makers'), role: tx('水暖、管材和建材', 'Plumbing, pipe and building materials'), gics: '201020' },
      ],
      core: [
        { id: 'mro', label: tx('工业品分销（MRO）', 'Industrial MRO distribution'), role: tx('维修、运行和耗材', 'Maintenance, repair and consumables'), stocks: ['106.GWW', '105.FAST'] },
        { id: 'construction', label: tx('建筑与电气、暖通分销', 'Construction, electrical & HVAC distribution'), role: tx('服务承包商和项目', 'Serve contractors and projects'), stocks: ['106.FERG', '106.WCC', '106.WSO'] },
        { id: 'rental', label: tx('设备租赁', 'Equipment rental'), role: tx('按时间出租机械', 'Rent machines by time'), stocks: ['106.URI'] },
      ],
      downstream: [],
      demand: [
        { id: 'contractors', label: tx('承包商', 'Contractors'), role: tx('非住宅和基建项目', 'Nonresidential and infrastructure projects'), gics: '201030' },
        { id: 'factories', label: tx('工厂与工业用户', 'Factories & industrial users'), role: tx('日常维修和运行耗材', 'Routine maintenance and supplies') },
        { id: 'dc', label: tx('数据中心与电力项目', 'Data-center & power projects'), role: tx('电气件和设备租赁大户', 'Big users of electrical gear and rentals'), theme: 'data-centers' },
      ],
      edges: [
        { from: 'machinery', to: 'rental', label: tx('机队采购', 'Fleet purchases') },
        { from: 'electrical', to: 'construction', label: tx('电气与暖通产品', 'Electrical and HVAC products') },
        { from: 'building', to: 'construction', label: tx('水暖与管材', 'Plumbing and pipe') },
        { from: 'mro', to: 'factories', label: tx('耗材与库存管理', 'Supplies and stocking') },
        { from: 'construction', to: 'contractors', label: tx('项目供货', 'Project supply') },
        { from: 'rental', to: 'contractors', label: tx('设备租赁', 'Rentals') },
        { from: 'construction', to: 'dc', label: tx('电气件', 'Electrical gear') },
      ],
    },
    drivers: [
      tx('大型项目（数据中心、工厂、电网、基建）持续开工。', 'Ongoing large projects in data centers, factories, grid and infrastructure.'),
      tx('份额向龙头集中，并购整合小经销商。', 'Share consolidation to leaders and acquisitions of smaller distributors.'),
      tx('通胀和关税推高产品价格，带来名义收入增长。', 'Inflation and tariffs lift product prices and nominal revenue.'),
      tx('数字化和现场自动售货提升客户粘性和效率。', 'Digital ordering and on-site vending raise stickiness and efficiency.'),
    ],
    risks: [
      tx('工业生产下滑，小型商业和住宅项目继续疲软。', 'Falling industrial output and continued weakness in smaller commercial and residential work.'),
      tx('产品价格通缩带来毛利率压力。', 'Product price deflation pressures gross margins.'),
      tx('大型项目推迟时，租赁利用率和价格下滑。', 'When big projects slip, rental utilization and rates fall.'),
      tx('电商平台和厂商直销分流渠道。', 'E-commerce platforms and direct sales from manufacturers divert channel volume.'),
    ],
    watch: [
      tx('ISM 制造业 PMI 与美国工业生产指数', 'ISM Manufacturing PMI and US industrial production'),
      tx('Fastenal、Grainger 月度日均销售', 'Fastenal and Grainger monthly daily sales'),
      tx('美国非住宅建筑支出与道奇动量指数', 'US nonresidential construction spending and Dodge Momentum Index'),
      tx('租赁商机队利用率和租金变化', 'Rental fleet utilization and rental rates'),
      tx('经销商毛利率', 'Distributor gross margins'),
    ],
  },
}
