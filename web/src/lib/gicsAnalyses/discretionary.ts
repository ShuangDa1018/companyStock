import { type Text } from '../stocks'
import type { IndustryAnalysis } from '../gicsAnalysis'

/** 25 非必需消费：汽车、耐用品与服装、消费者服务、经销与零售（写法见 ../gicsAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

const U = '2026-12-24'

export const DISCRETIONARY_ANALYSIS: Record<string, IndustryAnalysis> = {
  // ───────────── 汽车与零部件 ─────────────
  '251010': {
    updated: U,
    style: 'cyclical',
    driver: tx('整车厂的产量和车型结构，加上原材料与人工成本能否转嫁。', 'Automaker production volumes and mix, plus whether material and labor costs can be passed on.'),
    summary: tx(
      '汽车零部件公司给整车厂供应电子、安全系统、内饰、座椅和轮胎，大部分收入跟着全球汽车产量走，轮胎和售后件还有一块替换市场。利润薄，主要看产能利用率和年度降价谈判，原材料和人工上涨能否转嫁给车厂是关键。现在的争论是电动化放缓和关税：燃油车和混动零件寿命被拉长，但为电动车投入的产能可能闲置，跨境供应链的成本也在重新分配。',
      'Auto parts makers supply electronics, safety systems, interiors, seats and tires to automakers. Most revenue follows global vehicle production, while tires and aftermarket parts also have a replacement market. Margins are thin and depend on plant utilization and annual price-down negotiations; passing through materials and labor costs is the key. The debate now is slower EV adoption and tariffs: parts for gas and hybrid cars last longer, but capacity built for EVs may sit idle and cross-border supply chain costs are being reshuffled.',
    ),
    logic: [
      tx('车厂按车型平台定点供应商，一个项目通常覆盖整个车型周期。', 'Automakers award suppliers by vehicle platform, and a program usually lasts the life of the model.'),
      tx('拿到定点后收入随产量走，产量高时固定成本被摊薄，利润弹性大。', 'Once awarded, revenue follows production; higher volumes spread fixed costs and lift margins sharply.'),
      tx('每车配套价值提升（更多电子、安全和电动化部件）是跑赢产量的主要方式。', 'Rising content per vehicle (more electronics, safety and electrification parts) is the main way to outgrow production.'),
      tx('年度降价和成本上涨挤压利润，能把成本转嫁回车厂的公司更稳。', 'Annual price-downs and cost inflation squeeze margins; suppliers that can pass costs back to automakers hold up better.'),
      tx('替换胎和售后件跟着车辆保有量和行驶里程走，比新车配套更稳定。', 'Replacement tires and aftermarket parts follow the car fleet and miles driven, which is steadier than new-car supply.'),
    ],
    chain: {
      upstream: [
        { id: 'materials', label: tx('钢铝、橡胶与化工', 'Steel, aluminum, rubber & chemicals'), role: tx('成本大头，价格波动大', 'Largest cost item; volatile prices'), gics: '151040' },
        { id: 'chips', label: tx('汽车芯片', 'Auto chips'), role: tx('电子和电动化部件的核心器件', 'Core devices for electronics and EV parts'), gics: '453010' },
      ],
      core: [
        { id: 'systems', label: tx('电子、安全与动力系统', 'Electronics, safety & powertrain'), role: tx('单车价值随电子化提升', 'Content rises with vehicle electronics'), stocks: ['106.APTV', '106.ALV', '106.BWA', '105.GNTX'], theme: 'autonomous-driving' },
        { id: 'interiors', label: tx('座椅与内饰', 'Seating & interiors'), role: tx('劳动密集，利润薄', 'Labor-intensive with thin margins'), stocks: ['106.LEA'] },
        { id: 'tires', label: tx('轮胎', 'Tires'), role: tx('原配加替换两个市场', 'Both original-equipment and replacement markets'), stocks: ['105.GT'] },
      ],
      downstream: [
        { id: 'oem', label: tx('整车厂', 'Automakers'), role: tx('定点、压价，决定产量', 'Award programs, push prices and set volumes'), stocks: ['105.TSLA', '105.GM', '106.F'], gics: '251020' },
        { id: 'aftermarket', label: tx('售后与零部件零售', 'Aftermarket & parts retail'), role: tx('替换需求的渠道', 'Channel for replacement demand'), stocks: ['106.GPC', '106.AZO', '105.ORLY'], gics: '255040' },
      ],
      demand: [
        { id: 'drivers', label: tx('购车者与车主', 'Car buyers & owners'), role: tx('新车购买和日常维修保养', 'Buy new cars and pay for upkeep') },
      ],
      edges: [
        { from: 'materials', to: 'interiors', label: tx('钢材、泡沫与面料', 'Steel, foam and fabric') },
        { from: 'materials', to: 'tires', label: tx('橡胶与炭黑', 'Rubber and carbon black') },
        { from: 'chips', to: 'systems', label: tx('控制与传感芯片', 'Control and sensor chips') },
        { from: 'systems', to: 'oem', label: tx('按平台配套', 'Supplied by platform') },
        { from: 'interiors', to: 'oem', label: tx('准时配送', 'Just-in-time delivery') },
        { from: 'tires', to: 'aftermarket', label: tx('替换胎', 'Replacement tires') },
        { from: 'oem', to: 'drivers', label: tx('新车', 'New vehicles') },
      ],
    },
    drivers: [
      tx('北美和全球汽车产量，以及车厂库存是否需要补充。', 'North American and global vehicle production, and whether dealer inventories need rebuilding.'),
      tx('混动车型增加，延长了传统动力零件的生命周期。', 'More hybrid models extend the life of conventional powertrain parts.'),
      tx('辅助驾驶、安全法规和电子架构升级提高单车配套价值。', 'Driver assistance, safety rules and new electronic architectures raise content per vehicle.'),
      tx('车龄变老、里程增加支撑替换胎和售后需求。', 'An aging fleet and more miles driven support replacement and aftermarket demand.'),
    ],
    risks: [
      tx('关税和原产地规则改变，跨境供应链成本上升且难以全部转嫁。', 'Tariffs and rules-of-origin changes raise cross-border costs that cannot all be passed on.'),
      tx('电动车项目推迟或取消，前期投入的产能和研发难以回收。', 'Delayed or cancelled EV programs leave capacity and R&D spending stranded.'),
      tx('车厂停产、罢工或芯片短缺导致产量突然下降。', 'Plant shutdowns, strikes or chip shortages cut volumes suddenly.'),
      tx('中国零部件企业出海，价格竞争加剧。', 'Chinese suppliers expanding abroad intensify price competition.'),
    ],
    watch: [
      tx('北美与全球轻型车产量预测', 'North American and global light-vehicle production forecasts'),
      tx('美国经销商库存天数', 'US dealer inventory days'),
      tx('各公司新订单（定点）金额和电动车项目调整', 'Company new-business awards and EV program changes'),
      tx('汽车零部件关税与美墨加协定原产地规则', 'Auto parts tariffs and USMCA rules of origin'),
      tx('美国替换胎出货量', 'US replacement tire shipments'),
    ],
  },

  '251020': {
    updated: U,
    style: 'cyclical',
    driver: tx('新车销量、售价与折扣，以及电动车能否赚钱。', 'New-vehicle sales, pricing and incentives, and whether EVs can make money.'),
    summary: tx(
      '整车厂设计、制造并通过经销商或直营卖车，利润来自规模、车型结构（皮卡和大型 SUV 最赚钱）和定价，另有汽车金融和软件服务。行业重资产、高固定成本，销量一下滑利润就大幅缩水，利率高时车贷成本又压制需求。当下的核心问题是电动化路线：特斯拉靠成本和软件领先，传统车厂电动车业务仍在亏损并放慢投入、转向混动；关税和中国车企的低价竞争是新变量。特斯拉的估值主要建立在自动驾驶和机器人预期上，而非卖车本身。',
      'Automakers design, build and sell vehicles through dealers or directly. Profit comes from scale, mix (pickups and large SUVs earn the most) and pricing, plus auto finance and software services. The business is asset-heavy with high fixed costs, so profits shrink fast when volumes fall, and high rates raise loan costs and damp demand. The core question is the EV path: Tesla leads on cost and software, while legacy automakers still lose money on EVs and are slowing spending and shifting toward hybrids. Tariffs and low-priced Chinese competition are new variables. Tesla’s valuation rests mainly on autonomy and robotics hopes rather than selling cars.',
    ),
    logic: [
      tx('汽车是大额可选消费，销量跟着就业、收入和车贷利率走。', 'Cars are big-ticket discretionary purchases; sales follow jobs, income and auto-loan rates.'),
      tx('工厂固定成本高，产量和产能利用率决定利润弹性。', 'High fixed plant costs mean volume and utilization drive profit swings.'),
      tx('库存偏紧时折扣少、售价高，库存偏多时价格战迅速侵蚀利润。', 'Tight inventory means fewer discounts and higher prices; excess inventory quickly turns into price wars.'),
      tx('电动车要做到和燃油车同等利润，取决于电池成本和规模。', 'EVs reach parity with gas cars on profit only through battery cost and scale.'),
      tx('自动驾驶和软件订阅可能改变盈利模式，但兑现时间不确定。', 'Autonomy and software subscriptions could change the profit model, but timing is uncertain.'),
    ],
    chain: {
      upstream: [
        { id: 'parts', label: tx('零部件供应商', 'Parts suppliers'), role: tx('提供整车大部分价值', 'Supply most of a vehicle’s value'), stocks: ['106.APTV', '106.BWA', '106.LEA'], gics: '251010' },
        { id: 'battery', label: tx('电池与锂', 'Batteries & lithium'), role: tx('电动车成本的大头', 'Biggest cost in an EV'), stocks: ['106.ALB'], theme: 'lithium' },
        { id: 'chips', label: tx('汽车芯片与算力', 'Auto chips & compute'), role: tx('电子架构和辅助驾驶的基础', 'Basis for electronics and driver assistance'), stocks: ['105.NVDA', '105.MBLY'], gics: '453010' },
      ],
      core: [
        { id: 'legacy', label: tx('传统车厂', 'Legacy automakers'), role: tx('靠皮卡和 SUV 赚钱，电动车仍亏损', 'Earn on pickups and SUVs; EVs still lose money'), stocks: ['105.GM', '106.F'] },
        { id: 'ev', label: tx('电动车企', 'EV makers'), role: tx('成本与软件领先或仍在烧钱', 'Cost and software leaders, or still burning cash'), stocks: ['105.TSLA', '105.RIVN'], theme: 'autonomous-driving' },
        { id: 'rv', label: tx('摩托车与房车', 'Motorcycles & RVs'), role: tx('更依赖收入和消费信心', 'More dependent on income and confidence'), stocks: ['106.HOG', '106.WGO'] },
      ],
      downstream: [
        { id: 'dealers', label: tx('经销商与汽车零售', 'Dealers & auto retail'), role: tx('库存、销售和售后服务', 'Inventory, sales and service'), stocks: ['106.PAG', '106.CVNA'], gics: '255040' },
        { id: 'finance', label: tx('汽车金融', 'Auto finance'), role: tx('车贷和租赁决定月供', 'Loans and leases set the monthly payment'), stocks: ['106.COF', '106.SYF'], gics: '402020' },
      ],
      demand: [
        { id: 'consumers', label: tx('个人购车者', 'Individual buyers'), role: tx('对月供和油价敏感', 'Sensitive to payments and fuel prices') },
        { id: 'fleets', label: tx('车队与网约车', 'Fleets & ride-hailing'), role: tx('商用和未来自动驾驶车队', 'Commercial and future robotaxi fleets'), stocks: ['106.UBER'] },
      ],
      edges: [
        { from: 'parts', to: 'legacy', label: tx('零部件配套', 'Component supply') },
        { from: 'battery', to: 'ev', label: tx('电芯与材料', 'Cells and materials') },
        { from: 'chips', to: 'ev', label: tx('辅助驾驶算力', 'Driver-assist compute') },
        { from: 'legacy', to: 'dealers', label: tx('批发给经销商', 'Wholesale to dealers') },
        { from: 'dealers', to: 'consumers', label: tx('零售与售后', 'Retail and service') },
        { from: 'finance', to: 'consumers', label: tx('车贷与租赁', 'Loans and leases') },
        { from: 'ev', to: 'fleets', label: tx('直营与自动驾驶', 'Direct sales and autonomy') },
      ],
    },
    drivers: [
      tx('车贷利率下行会直接降低月供，释放被压抑的换车需求。', 'Lower auto-loan rates cut monthly payments and release pent-up replacement demand.'),
      tx('美国车龄创新高，替换需求在积累。', 'The US fleet is the oldest on record, building replacement demand.'),
      tx('混动车型兼顾油耗和利润，成为传统车厂的过渡方案。', 'Hybrids balance fuel economy and profit, serving as legacy automakers’ bridge.'),
      tx('自动驾驶出租车和软件服务可能带来新的利润来源。', 'Robotaxis and software services could add new profit pools.'),
    ],
    risks: [
      tx('关税提高进口车和零部件成本，挤压利润或推高售价。', 'Tariffs raise costs of imported vehicles and parts, squeezing margins or lifting prices.'),
      tx('中国车企在海外市场以低价扩张，冲击全球份额和定价。', 'Chinese automakers expanding abroad at low prices pressure global share and pricing.'),
      tx('电动车补贴和排放规则变化，打乱产品规划和投资回报。', 'Changes to EV subsidies and emissions rules disrupt product plans and returns.'),
      tx('库存回升引发折扣战，二手车价格下跌拖累租赁和金融业务。', 'Rising inventory triggers discounting, and falling used-car prices hurt leasing and finance.'),
    ],
    watch: [
      tx('美国月度新车销量（经季调年化）', 'US monthly new-vehicle sales (SAAR)'),
      tx('经销商库存天数与平均折扣', 'Dealer inventory days and average incentives'),
      tx('平均新车成交价与车贷利率', 'Average transaction prices and auto-loan rates'),
      tx('曼海姆二手车价格指数', 'Manheim used-vehicle value index'),
      tx('特斯拉交付量与自动驾驶出租车落地进展', 'Tesla deliveries and robotaxi rollout'),
    ],
  },

  // ───────────── 耐用消费品与服装 ─────────────
  '252010': {
    updated: U,
    style: 'rate',
    driver: tx('房贷利率决定的购房负担，以及由此带动的新房、换房和装修需求。', 'Mortgage-rate-driven affordability and the new-home, moving and furnishing demand it creates.'),
    summary: tx(
      '家庭耐用品包括住宅建筑商、家具、地毯、家电、家居用品和消费电子，其中市值最大的是住宅建筑商。房建商买地、盖房、卖房，利润看售价、土地成本和给买家的利率补贴；家具家电则跟着房屋交易和装修走。美国二手房供给被低利率房贷“锁住”，新房反而成了主要供给，大房建商靠利率买低让利维持销量。关键争论是利率何时下行，以及让利能撑多久。',
      'Household durables include homebuilders, furniture, flooring, appliances, housewares and consumer electronics, with homebuilders the largest by value. Builders buy land, build and sell homes, earning on price, land cost and the rate buydowns they offer buyers; furniture and appliances follow home sales and remodeling. US resale supply is locked up by owners with low-rate mortgages, so new homes have become a main source of supply, and large builders keep sales moving with rate buydowns. The key debate is when rates come down and how long incentives can last.',
    ),
    logic: [
      tx('美国住房长期供给不足，家庭形成仍在增加，需求有底。', 'The US has a long-term housing shortage and household formation continues, which puts a floor under demand.'),
      tx('房贷利率决定月供，月供决定买家能否进场。', 'Mortgage rates set monthly payments, and payments decide whether buyers can enter.'),
      tx('二手房被锁住，大房建商用规模和自有贷款业务让利，拿到更多份额。', 'With resale supply locked, large builders use scale and in-house mortgage arms to offer incentives and gain share.'),
      tx('土地储备和施工效率决定毛利，轻资产拿地（期权地）降低风险。', 'Land holdings and build efficiency set gross margins; optioned land lowers risk.'),
      tx('成交起来后带动家具、地板和家电的需求，但滞后几个月。', 'Once transactions pick up, furniture, flooring and appliance demand follows with a lag of months.'),
    ],
    chain: {
      upstream: [
        { id: 'land', label: tx('土地与开发', 'Land & development'), role: tx('最大的资本占用', 'Biggest use of capital') },
        { id: 'materials', label: tx('建材与建筑产品', 'Building materials & products'), role: tx('木材、水泥、门窗和管线', 'Lumber, cement, windows and fixtures'), stocks: ['106.MAS', '106.VMC'], gics: '201020' },
      ],
      core: [
        { id: 'builders', label: tx('住宅建筑商', 'Homebuilders'), role: tx('新房供给主力，利率买低维持销量', 'Main new-home supply; rate buydowns keep sales moving'), stocks: ['106.DHI', '106.LEN', '106.PHM', '106.NVR', '106.TOL'] },
        { id: 'furnish', label: tx('家具、地板与家电', 'Furniture, flooring & appliances'), role: tx('跟着房屋交易和装修走', 'Follow home sales and remodeling'), stocks: ['106.MHK', '106.SGI', '106.WHR', '106.SN'] },
        { id: 'electronics', label: tx('消费电子与家居用品', 'Consumer electronics & housewares'), role: tx('品牌驱动，换新周期', 'Brand-driven with upgrade cycles'), stocks: ['106.GRMN', '105.SONO', '105.NWL'], theme: 'edge-ai' },
      ],
      downstream: [
        { id: 'mortgage', label: tx('房贷机构', 'Mortgage lenders'), role: tx('决定买家的月供', 'Set buyers’ monthly payments'), stocks: ['106.RKT'], gics: '402010' },
        { id: 'retail', label: tx('家装与家居零售', 'Home improvement & furnishing retail'), role: tx('家具家电的销售渠道', 'Sales channel for furnishings and appliances'), stocks: ['106.HD', '106.LOW', '106.WSM'], gics: '255040' },
      ],
      demand: [
        { id: 'households', label: tx('购房家庭', 'Home-buying households'), role: tx('首次购房者和换房者', 'First-time buyers and move-up buyers') },
      ],
      edges: [
        { from: 'land', to: 'builders', label: tx('成品地块', 'Finished lots') },
        { from: 'materials', to: 'builders', label: tx('建材', 'Materials') },
        { from: 'builders', to: 'households', label: tx('新房', 'New homes') },
        { from: 'mortgage', to: 'households', label: tx('房贷', 'Mortgages') },
        { from: 'furnish', to: 'retail', label: tx('批发', 'Wholesale') },
        { from: 'electronics', to: 'retail', label: tx('零售铺货', 'Retail placement') },
        { from: 'retail', to: 'households', label: tx('装修与添置', 'Furnishing and upgrades') },
      ],
    },
    drivers: [
      tx('30 年房贷利率回落会直接改善购房负担。', 'Lower 30-year mortgage rates directly improve affordability.'),
      tx('长期住房短缺和千禧一代进入购房年龄。', 'A long-term housing shortage and millennials reaching home-buying age.'),
      tx('二手房“锁定效应”让新房占交易的比重提高。', 'The resale lock-in effect raises new homes’ share of transactions.'),
      tx('房屋交易回暖后，家具和家电需求随之修复。', 'A pickup in home sales brings furniture and appliance demand back.'),
    ],
    risks: [
      tx('利率居高不下，房建商让利越来越多，毛利下滑。', 'Rates stay high and builders give away more in incentives, eroding margins.'),
      tx('关税和移民政策推高建材和人工成本。', 'Tariffs and immigration policy push up material and labor costs.'),
      tx('部分南部市场新房库存偏多，房价承压。', 'Some Sun Belt markets have high new-home inventory, pressuring prices.'),
      tx('就业转弱会同时打击购房和大件消费。', 'A weaker job market would hit both home buying and big-ticket spending.'),
    ],
    watch: [
      tx('30 年期房贷利率', '30-year mortgage rate'),
      tx('新屋开工、新屋销售与在售新房库存', 'Housing starts, new-home sales and new-home inventory'),
      tx('NAHB 住宅建筑商信心指数', 'NAHB homebuilder sentiment index'),
      tx('房建商订单、取消率和让利幅度', 'Builder orders, cancellation rates and incentive levels'),
      tx('二手房成交量', 'Existing-home sales'),
    ],
  },

  '252020': {
    updated: U,
    style: 'cyclical',
    driver: tx('消费者对玩具、船、房车和户外装备等非必需品的支出意愿，以及渠道库存。', 'Consumers’ willingness to spend on toys, boats, RVs and outdoor gear, plus channel inventory.'),
    summary: tx(
      '休闲产品包括玩具和游戏（孩之宝、美泰）、高尔夫装备、游艇发动机和房车。玩具公司靠品牌和 IP 授权赚钱，越来越多地把 IP 拿去做电影、数字游戏和授权；船和房车单价高，多数靠贷款购买，对利率和消费信心非常敏感。疫情期间需求被大幅提前，之后经历了几年去库存。现在的问题是需求何时回到正常增长，以及关税对以亚洲生产为主的玩具成本的影响。',
      'Leisure products include toys and games (Hasbro, Mattel), golf equipment, boat engines and RVs. Toy companies earn on brands and IP licensing, increasingly taking IP into films, digital games and licensing; boats and RVs are high-ticket items mostly bought on credit and are very sensitive to rates and confidence. Pandemic demand was pulled forward heavily and followed by years of destocking. The questions now are when demand returns to normal growth and how tariffs affect toy costs, which are mostly made in Asia.',
    ),
    logic: [
      tx('休闲产品是最容易被推迟的消费，收入和信心一转弱就先砍。', 'Leisure goods are among the easiest purchases to delay, and are cut first when income or confidence weakens.'),
      tx('船和房车依赖经销商库存和消费贷，利率决定批发订单。', 'Boats and RVs depend on dealer inventory and consumer loans, so rates drive wholesale orders.'),
      tx('经销商去库存时，厂商出货会比终端零售跌得更多，补库时反之。', 'When dealers destock, shipments fall more than retail sales; restocking reverses that.'),
      tx('玩具公司的价值在 IP，授权和数字游戏的利润率远高于实体玩具。', 'Toy companies’ value is in IP; licensing and digital games earn much higher margins than physical toys.'),
    ],
    chain: {
      upstream: [
        { id: 'factories', label: tx('亚洲代工与原材料', 'Asian contract makers & materials'), role: tx('塑料、金属和代工生产', 'Plastics, metals and contract manufacturing') },
        { id: 'ip', label: tx('影视与游戏 IP', 'Film & game IP'), role: tx('授权和联名带动销量', 'Licensing and tie-ins drive sales'), stocks: ['106.DIS'], gics: '502020' },
      ],
      core: [
        { id: 'toys', label: tx('玩具与游戏', 'Toys & games'), role: tx('品牌、IP 授权和数字游戏', 'Brands, IP licensing and digital games'), stocks: ['105.HAS', '105.MAT'], theme: 'gaming' },
        { id: 'marine', label: tx('船艇、房车与户外', 'Boats, RVs & outdoor'), role: tx('高单价，靠贷款购买', 'High-ticket, bought on credit'), stocks: ['106.BC', '106.THO'] },
        { id: 'golf', label: tx('高尔夫装备', 'Golf equipment'), role: tx('高收入人群，品牌粘性强', 'Affluent buyers with loyal brands'), stocks: ['106.GOLF'] },
      ],
      downstream: [
        { id: 'retailers', label: tx('大型零售与电商', 'Mass retail & e-commerce'), role: tx('玩具主要销售渠道', 'Main channel for toys'), stocks: ['105.WMT', '106.TGT', '105.AMZN'], gics: '255030' },
        { id: 'dealers', label: tx('船艇与房车经销商', 'Boat & RV dealers'), role: tx('持有库存，依赖库存融资', 'Hold inventory on floor-plan financing') },
      ],
      demand: [
        { id: 'families', label: tx('家庭与休闲爱好者', 'Families & hobbyists'), role: tx('节日和可支配收入驱动', 'Driven by holidays and disposable income') },
      ],
      edges: [
        { from: 'factories', to: 'toys', label: tx('代工生产', 'Contract production') },
        { from: 'ip', to: 'toys', label: tx('IP 授权', 'IP licenses') },
        { from: 'toys', to: 'retailers', label: tx('节前铺货', 'Holiday shipments') },
        { from: 'marine', to: 'dealers', label: tx('批发出货', 'Wholesale shipments') },
        { from: 'golf', to: 'retailers', label: tx('专业与大型零售', 'Specialty and mass retail') },
        { from: 'retailers', to: 'families', label: tx('零售', 'Retail') },
        { from: 'dealers', to: 'families', label: tx('零售与贷款', 'Retail and financing') },
      ],
    },
    drivers: [
      tx('利率下行降低船和房车的月供和经销商库存成本。', 'Lower rates cut monthly payments on boats and RVs and dealers’ inventory carrying costs.'),
      tx('渠道库存已大幅出清，补库时出货会快于零售。', 'Channel inventory has been cleared, so restocking would lift shipments faster than retail.'),
      tx('IP 改编电影、数字游戏和授权提高玩具公司利润率。', 'IP films, digital games and licensing lift toy company margins.'),
      tx('高收入人群的户外和高尔夫消费较稳定。', 'Outdoor and golf spending by affluent households is relatively steady.'),
    ],
    risks: [
      tx('关税提高从亚洲进口的玩具和零件成本。', 'Tariffs raise the cost of toys and parts imported from Asia.'),
      tx('中低收入家庭消费疲弱，节日季销售不及预期。', 'Weak spending by lower- and middle-income households leads to soft holiday seasons.'),
      tx('经销商融资成本高，进一步削减库存。', 'High financing costs push dealers to cut inventory further.'),
      tx('大型零售商压缩货架和库存，议价力强。', 'Large retailers shrink shelf space and inventory and hold strong bargaining power.'),
    ],
    watch: [
      tx('美国玩具零售销售（节日季）', 'US toy retail sales (holiday season)'),
      tx('房车批发出货量（RVIA）', 'RV wholesale shipments (RVIA)'),
      tx('船艇零售注册量与经销商库存', 'Boat retail registrations and dealer inventory'),
      tx('密歇根大学消费者信心指数', 'University of Michigan consumer sentiment'),
      tx('玩具进口关税变化', 'Tariff changes on imported toys'),
    ],
  },

  '252030': {
    updated: U,
    style: 'cyclical',
    driver: tx('品牌热度和定价权，以及渠道库存与折扣力度。', 'Brand heat and pricing power, plus channel inventory and discounting.'),
    summary: tx(
      '服装、鞋类和奢侈品公司做品牌和设计，生产大多外包给亚洲代工厂，通过批发和直营（门店加电商）销售。利润来自品牌溢价：品牌热时可以少打折、多直营，毛利高；品牌冷时库存积压、只能降价。近几年耐克等老品牌被新兴运动品牌分流，Deckers（HOKA、UGG）、昂跑等跑出，lululemon 在美国增速放缓。核心争论是品牌周期轮动，以及关税下的成本转嫁。',
      'Apparel, footwear and luxury companies own brands and design, outsource most production to Asian factories, and sell through wholesale and direct channels (stores plus e-commerce). Profit comes from brand premium: a hot brand discounts less, sells more direct and earns high margins; a cold one piles up inventory and marks down. Recently legacy brands like Nike have lost ground to challengers, Deckers (HOKA, UGG) and On have broken out, and lululemon has slowed in the US. The core debate is rotation between brands and cost pass-through under tariffs.',
    ),
    logic: [
      tx('品牌是核心资产，产品设计和营销决定消费者愿意付多少溢价。', 'The brand is the core asset; design and marketing decide how much premium shoppers will pay.'),
      tx('直营比例越高，毛利越高，也越能掌握消费者数据。', 'A higher direct-to-consumer share means higher margins and more customer data.'),
      tx('产品要提前很多个月下单，判断错了就要打折清库存。', 'Products are ordered many months ahead; wrong calls mean markdowns to clear stock.'),
      tx('品牌热度会轮动，新兴品牌从老品牌手里抢份额。', 'Brand heat rotates, and challengers take share from incumbents.'),
      tx('奢侈品依赖高收入人群和中国游客，周期性比大众品牌弱但不是没有。', 'Luxury depends on affluent shoppers and Chinese travelers; it is less cyclical than mass brands, but not immune.'),
    ],
    chain: {
      upstream: [
        { id: 'fiber', label: tx('棉花与化纤', 'Cotton & synthetic fiber'), role: tx('原料成本', 'Raw material cost'), gics: '151010' },
        { id: 'oem', label: tx('亚洲代工厂', 'Asian contract factories'), role: tx('越南、中国、印尼等地生产', 'Production in Vietnam, China, Indonesia and others') },
      ],
      core: [
        { id: 'athletic', label: tx('运动服饰与鞋', 'Athletic apparel & footwear'), role: tx('品牌轮动最快的赛道', 'Where brand rotation is fastest'), stocks: ['106.NKE', '105.LULU', '106.DECK', '105.CROX'] },
        { id: 'fashion', label: tx('时尚与轻奢', 'Fashion & accessible luxury'), role: tx('靠品牌定位和少打折', 'Rely on positioning and fewer markdowns'), stocks: ['106.RL', '106.TPR', '106.VFC'] },
        { id: 'footwear', label: tx('休闲鞋', 'Casual footwear'), role: tx('批发为主，跟着潮流走', 'Mainly wholesale and fashion-driven'), stocks: ['105.SHOO', '106.WWW'] },
      ],
      downstream: [
        { id: 'wholesale', label: tx('百货与专业零售', 'Department & specialty stores'), role: tx('批发渠道，压价和退货', 'Wholesale channel; pressure on price and returns'), stocks: ['106.DKS', '106.TJX'], gics: '255040' },
        { id: 'dtc', label: tx('直营门店与电商', 'Own stores & e-commerce'), role: tx('高毛利，掌握客户数据', 'High margin with customer data'), stocks: ['105.AMZN'] },
      ],
      demand: [
        { id: 'shoppers', label: tx('全球消费者', 'Global consumers'), role: tx('美国、欧洲和中国为主', 'Mainly the US, Europe and China') },
      ],
      edges: [
        { from: 'fiber', to: 'oem', label: tx('面料', 'Fabric') },
        { from: 'oem', to: 'athletic', label: tx('代工', 'Contract manufacturing') },
        { from: 'oem', to: 'fashion', label: tx('代工', 'Contract manufacturing') },
        { from: 'athletic', to: 'wholesale', label: tx('批发', 'Wholesale') },
        { from: 'athletic', to: 'dtc', label: tx('直营', 'Direct sales') },
        { from: 'wholesale', to: 'shoppers', label: tx('零售', 'Retail') },
        { from: 'dtc', to: 'shoppers', label: tx('线上线下', 'Online and in store') },
      ],
    },
    drivers: [
      tx('新品和爆款带来的品牌热度，决定能否少打折。', 'Brand heat from new products and hits decides how little a brand needs to discount.'),
      tx('直营和会员体系提升毛利与复购。', 'Direct channels and membership programs lift margins and repeat purchases.'),
      tx('运动休闲化和跑步、户外潮流长期存在。', 'Athleisure and running and outdoor trends are long-lasting.'),
      tx('国际市场（尤其亚洲）带来增量。', 'International markets, especially Asia, add growth.'),
    ],
    risks: [
      tx('关税推高从亚洲进口的成本，提价可能伤害销量。', 'Tariffs raise costs from Asia, and price increases may hurt volumes.'),
      tx('品牌失去热度后库存积压，折扣侵蚀利润。', 'Brands that lose heat pile up inventory, and discounting erodes margins.'),
      tx('中国消费疲弱拖累奢侈品和运动品牌。', 'Weak Chinese consumption hurts luxury and athletic brands.'),
      tx('新兴品牌和低价电商分流份额。', 'Challenger brands and low-price e-commerce take share.'),
    ],
    watch: [
      tx('各品牌库存增速与收入增速对比', 'Inventory growth versus sales growth by brand'),
      tx('毛利率与折扣力度', 'Gross margins and markdown levels'),
      tx('直营收入占比', 'Direct-to-consumer share of revenue'),
      tx('美国服装与鞋类零售销售', 'US apparel and footwear retail sales'),
      tx('服装鞋类进口关税', 'Tariffs on apparel and footwear imports'),
    ],
  },

  // ───────────── 消费者服务 ─────────────
  '253010': {
    updated: U,
    style: 'cyclical',
    driver: tx('出行和外出就餐的人次与客单价，以及人工、食材成本。', 'Traffic and spend per visit in travel and dining, plus labor and food costs.'),
    summary: tx(
      '这个行业包括在线旅游平台、酒店、邮轮、赌场、健身与主题乐园，以及餐饮连锁。酒店集团和快餐巨头多是轻资产加盟模式，靠品牌收费，利润稳定；邮轮、赌场和乐园重资产，入住率或上座率一变利润就大幅波动；在线旅游平台抽佣，规模效应强。疫情后体验消费持续强于商品消费，邮轮和高端旅游表现突出。现在的争论是中低收入人群消费降级对快餐和平价连锁的冲击，以及高收入人群的旅游消费能否持续。',
      'This industry covers online travel platforms, hotels, cruise lines, casinos, gyms and theme parks, and restaurant chains. Hotel groups and fast-food giants are mostly asset-light franchisors earning steady brand fees; cruise lines, casinos and parks are asset-heavy, so profits swing with occupancy or attendance; online travel platforms take commissions with strong scale effects. Since the pandemic, spending on experiences has stayed stronger than on goods, with cruises and premium travel standing out. The debates are how trade-down by lower- and middle-income consumers hits fast food and value chains, and whether affluent travel spending lasts.',
    ),
    logic: [
      tx('消费者越来越愿意把钱花在体验上，旅游和外出就餐需求长期增长。', 'Consumers increasingly spend on experiences, so travel and dining out grow over time.'),
      tx('轻资产加盟模式按收入收费，不承担开店成本，利润稳定、回报高。', 'Asset-light franchisors charge fees on revenue without bearing store costs, earning steady, high returns.'),
      tx('重资产业务固定成本高，入住率、上座率一提升利润就大幅放大。', 'Asset-heavy businesses carry high fixed costs, so higher occupancy or attendance magnifies profit.'),
      tx('在线旅游平台连接分散的供给和需求，规模越大获客成本越低。', 'Online travel platforms connect fragmented supply and demand; scale lowers customer acquisition costs.'),
      tx('餐饮的关键是客流和价格的平衡，人工和食材成本决定门店利润。', 'In restaurants the key is balancing traffic and price; labor and food costs set store margins.'),
    ],
    chain: {
      upstream: [
        { id: 'food', label: tx('食品供应与配送', 'Food supply & distribution'), role: tx('食材成本和配送', 'Food costs and delivery'), stocks: ['106.SYY', '106.USFD'], gics: '301010' },
        { id: 'property', label: tx('酒店物业与业主', 'Hotel property owners'), role: tx('出资建店，交品牌费', 'Fund properties and pay brand fees'), gics: '601030' },
      ],
      core: [
        { id: 'lodging', label: tx('在线旅游、酒店与邮轮', 'Online travel, hotels & cruises'), role: tx('平台抽佣、品牌收费、邮轮重资产', 'Platform commissions, brand fees, asset-heavy cruises'), stocks: ['105.BKNG', '105.ABNB', '105.MAR', '105.HLT', '106.RCL'], theme: 'travel' },
        { id: 'restaurants', label: tx('餐饮连锁', 'Restaurant chains'), role: tx('加盟收费或直营，看客流', 'Franchise fees or company-run stores; traffic is key'), stocks: ['106.MCD', '105.SBUX', '106.CMG', '106.YUM', '106.DRI'] },
        { id: 'casinos', label: tx('赌场与休闲设施', 'Casinos & leisure facilities'), role: tx('重资产，澳门和拉斯维加斯为主', 'Asset-heavy; Macau and Las Vegas'), stocks: ['106.LVS', '105.WYNN', '106.MGM', '106.PLNT', '106.LTH'] },
      ],
      downstream: [
        { id: 'delivery', label: tx('外卖平台', 'Delivery platforms'), role: tx('带来订单，也抽佣', 'Bring orders and take a cut'), stocks: ['105.DASH', '106.UBER'], gics: '253020' },
        { id: 'payments', label: tx('支付与信用卡', 'Payments & cards'), role: tx('旅游消费的支付通道', 'Payment rails for travel spending'), stocks: ['106.V', '106.MA', '106.AXP'], gics: '402010' },
      ],
      demand: [
        { id: 'travelers', label: tx('游客与商务出行者', 'Leisure & business travelers'), role: tx('高收入人群贡献大', 'Affluent travelers contribute most') },
        { id: 'diners', label: tx('外出就餐消费者', 'Diners'), role: tx('对价格敏感，会消费降级', 'Price-sensitive and willing to trade down') },
      ],
      edges: [
        { from: 'food', to: 'restaurants', label: tx('食材', 'Food supplies') },
        { from: 'property', to: 'lodging', label: tx('品牌加盟与管理', 'Franchise and management') },
        { from: 'lodging', to: 'travelers', label: tx('住宿、预订与航线', 'Stays, bookings and sailings') },
        { from: 'casinos', to: 'travelers', label: tx('博彩与娱乐', 'Gaming and entertainment') },
        { from: 'restaurants', to: 'delivery', label: tx('外卖订单', 'Delivery orders') },
        { from: 'delivery', to: 'diners', label: tx('配送到家', 'Delivered to the door') },
        { from: 'payments', to: 'travelers', label: tx('信用卡消费', 'Card spending') },
      ],
    },
    drivers: [
      tx('体验消费偏好和高收入人群的财富效应。', 'Preference for experiences and the wealth effect among affluent households.'),
      tx('邮轮需求强，新船交付有限，价格和预订都处于高位。', 'Strong cruise demand with limited new ships keeps pricing and bookings high.'),
      tx('酒店集团持续开新店，收费收入稳定增长并回购股票。', 'Hotel groups keep opening new properties, growing fee income and buying back stock.'),
      tx('餐饮巨头靠数字化、会员和外卖提升客流。', 'Restaurant giants use digital, loyalty and delivery to lift traffic.'),
    ],
    risks: [
      tx('中低收入消费者削减外出就餐，快餐和平价连锁客流下滑。', 'Lower- and middle-income consumers cut dining out, hurting fast-food and value-chain traffic.'),
      tx('经济放缓时旅游和博彩支出下降，重资产公司利润波动大。', 'An economic slowdown cuts travel and gaming spend, with large profit swings for asset-heavy firms.'),
      tx('最低工资和食材价格上涨挤压餐饮利润。', 'Minimum-wage and food-cost increases squeeze restaurant margins.'),
      tx('澳门博彩依赖中国经济和政策。', 'Macau gaming depends on China’s economy and policy.'),
    ],
    watch: [
      tx('美国酒店每间可售房收入（RevPAR）', 'US hotel revenue per available room (RevPAR)'),
      tx('TSA 安检人数与航空客流', 'TSA checkpoint counts and air traffic'),
      tx('餐饮连锁同店销售与客流', 'Restaurant same-store sales and traffic'),
      tx('澳门月度博彩收入与拉斯维加斯博彩收入', 'Macau monthly and Las Vegas gaming revenue'),
      tx('邮轮公司预订曲线与净收益率', 'Cruise booking curves and net yields'),
    ],
  },

  '253020': {
    updated: U,
    style: 'growth',
    driver: tx('平台和订阅用户的增长与变现能力，以及殡葬、报税等刚需服务的定价。', 'User growth and monetization at platforms and subscriptions, plus pricing in essential services like funerals and tax prep.'),
    summary: tx(
      '综合消费者服务是一组很杂的业务：外卖与本地配送平台（DoorDash）、在线和线下教育（多邻国等）、殡葬服务（SCI）、家庭安防、房屋保修和报税服务。市值最大的是 DoorDash，它连接餐厅、骑手和消费者，靠佣金、配送费和会员费赚钱，正在扩展到商超和国际市场。殡葬和报税需求稳定、定价权强，偏防御；教育部分逆周期，经济差时入学增加。核心争论是平台能否在扩张中保持盈利，以及 AI 对在线教育和报税的冲击。',
      'Diversified consumer services is a mixed group: delivery and local-commerce platforms (DoorDash), online and offline education (such as Duolingo), funeral services (SCI), home security, home warranties and tax preparation. DoorDash is by far the largest; it connects restaurants, couriers and consumers and earns commissions, delivery fees and memberships, while expanding into grocery and international markets. Funeral and tax services have steady demand and strong pricing, which is defensive; education is partly countercyclical, with enrollment rising when the economy weakens. The key debates are whether platforms stay profitable while expanding, and how AI affects online education and tax prep.',
    ),
    logic: [
      tx('本地配送平台的网络效应：商家越多、用户越多，骑手效率越高。', 'Local delivery has network effects: more merchants and users make couriers more efficient.'),
      tx('订单密度提升后，单均成本下降，平台从烧钱转向盈利。', 'As order density rises, unit costs fall and platforms move from burning cash to profit.'),
      tx('会员订阅和广告提高用户粘性和变现率。', 'Memberships and ads lift engagement and monetization.'),
      tx('殡葬、报税等刚需服务靠品牌、网点和预付合同获得稳定现金流。', 'Essential services like funerals and tax prep earn steady cash from brands, locations and prepaid contracts.'),
      tx('在线教育靠产品和 AI 提升学习效果，付费转化决定收入。', 'Online education uses product and AI to improve learning, and paid conversion drives revenue.'),
    ],
    chain: {
      upstream: [
        { id: 'merchants', label: tx('餐厅与商户', 'Restaurants & merchants'), role: tx('外卖平台的供给方', 'Supply side of delivery platforms'), stocks: ['106.MCD', '106.CMG'], gics: '253010' },
        { id: 'tech', label: tx('云与 AI 模型', 'Cloud & AI models'), role: tx('支撑平台和在线教育', 'Power platforms and online learning'), theme: 'ai-applications' },
      ],
      core: [
        { id: 'platforms', label: tx('本地配送平台', 'Local delivery platforms'), role: tx('佣金、配送费和会员费', 'Commissions, delivery fees and memberships'), stocks: ['105.DASH'] },
        { id: 'education', label: tx('教育服务', 'Education services'), role: tx('在线订阅与学历教育', 'Online subscriptions and degree programs'), stocks: ['105.DUOL', '106.LRN', '105.LAUR', '106.GHC'] },
        { id: 'essential', label: tx('殡葬、安防与报税', 'Funerals, security & tax prep'), role: tx('刚需，定价稳定', 'Essential with steady pricing'), stocks: ['106.SCI', '106.HRB', '106.ADT', '105.FTDR'] },
      ],
      downstream: [
        { id: 'apps', label: tx('应用商店与数字广告', 'App stores & digital ads'), role: tx('获客渠道', 'Customer acquisition channels'), stocks: ['105.AAPL'], theme: 'digital-ads' },
        { id: 'couriers', label: tx('骑手与零工', 'Couriers & gig workers'), role: tx('最后一公里运力', 'Last-mile capacity') },
      ],
      demand: [
        { id: 'households', label: tx('城市家庭与个人', 'Urban households & individuals'), role: tx('为便利、学习和刚需服务付费', 'Pay for convenience, learning and essential services') },
      ],
      edges: [
        { from: 'merchants', to: 'platforms', label: tx('上架商品', 'Listings') },
        { from: 'tech', to: 'education', label: tx('AI 教学', 'AI tutoring') },
        { from: 'platforms', to: 'couriers', label: tx('派单', 'Dispatch') },
        { from: 'couriers', to: 'households', label: tx('配送', 'Delivery') },
        { from: 'education', to: 'apps', label: tx('应用分发', 'App distribution') },
        { from: 'apps', to: 'households', label: tx('获客', 'Acquisition') },
        { from: 'essential', to: 'households', label: tx('上门与预付服务', 'In-home and prepaid services') },
      ],
    },
    drivers: [
      tx('外卖向商超、便利店和国际市场扩张。', 'Delivery expands into grocery, convenience and international markets.'),
      tx('会员订阅和平台广告提高变现率。', 'Memberships and platform ads raise monetization.'),
      tx('人口老龄化支撑殡葬服务需求和预售合同。', 'An aging population supports funeral demand and prepaid contracts.'),
      tx('AI 提升在线学习体验和付费转化。', 'AI improves online learning and paid conversion.'),
    ],
    risks: [
      tx('骑手劳动保障和最低收入立法推高配送成本。', 'Courier protections and minimum-pay laws raise delivery costs.'),
      tx('与 Uber、亚马逊等巨头竞争，补贴战侵蚀利润。', 'Competition with Uber, Amazon and others can turn into subsidy wars.'),
      tx('AI 工具可能替代报税和部分教育服务。', 'AI tools may replace tax prep and parts of education services.'),
      tx('教育行业受政府贷款和监管政策影响。', 'Education is exposed to government lending and regulation.'),
    ],
    watch: [
      tx('DoorDash 订单量、交易额与会员数', 'DoorDash orders, gross order value and members'),
      tx('多邻国日活与付费用户数', 'Duolingo daily active and paid users'),
      tx('美国死亡人数与殡葬预售合同', 'US death counts and prepaid funeral contracts'),
      tx('各州零工劳动立法', 'State gig-worker legislation'),
    ],
  },

  // ───────────── 经销与零售 ─────────────
  '255010': {
    updated: U,
    style: 'cyclical',
    driver: tx('汽配、泳池和餐饮服务等终端的维修与替换量，以及经销商的采购和物流效率。', 'Repair and replacement volumes in auto parts, pools and food services, plus distributors’ purchasing and logistics efficiency.'),
    summary: tx(
      '这里的经销商在厂商和小客户之间做批发：Genuine Parts（NAPA 汽配和工业零件）、LKQ（回收和替换车件）、Pool Corp（泳池耗材和设备），以及 Aramark（团餐和设施服务）。它们赚的是规模采购的差价和物流效率，网点密度越高、送货越快，对修理厂和承包商越有吸引力。需求很大一块是维修和替换，比新品销售稳定，但泳池新建、工业零件和二手件仍跟着房地产和经济走。近几年这些公司增长放缓，正在通过并购和降本找回利润。',
      'The distributors here wholesale between manufacturers and small customers: Genuine Parts (NAPA auto and industrial parts), LKQ (recycled and replacement vehicle parts), Pool Corp (pool supplies and equipment) and Aramark (food and facilities services). They earn the spread from bulk buying and logistics efficiency; denser networks and faster delivery attract repair shops and contractors. Much demand is repair and replacement, which is steadier than new sales, but new pool construction, industrial parts and used parts still track housing and the economy. Growth has slowed recently, and these companies are using acquisitions and cost cuts to restore margins.',
    ),
    logic: [
      tx('下游客户分散、量小，自己找厂商采购不划算，需要经销商。', 'Customers are fragmented and small, so buying direct from manufacturers does not pay; they need distributors.'),
      tx('经销商集中采购拿到更低价格，赚取差价。', 'Distributors buy in bulk at lower prices and earn the spread.'),
      tx('网点密度和库存广度决定送货速度，这是和电商竞争的护城河。', 'Branch density and inventory breadth set delivery speed, the moat against e-commerce.'),
      tx('维修和替换需求稳定，并购小同行带来额外增长。', 'Repair and replacement demand is steady, and buying small rivals adds growth.'),
    ],
    chain: {
      upstream: [
        { id: 'makers', label: tx('零件与设备制造商', 'Parts & equipment makers'), role: tx('汽配、泳池设备和工业件', 'Auto parts, pool equipment and industrial parts'), stocks: ['106.BWA', '106.ITW'], gics: '251010' },
        { id: 'foodsupply', label: tx('食品与设施供应', 'Food & facility supplies'), role: tx('团餐和设施服务的原料', 'Inputs for food and facility services'), stocks: ['106.SYY'], gics: '301010' },
      ],
      core: [
        { id: 'autoparts', label: tx('汽配经销', 'Auto parts distribution'), role: tx('新件和回收件，服务修理厂', 'New and recycled parts for repair shops'), stocks: ['106.GPC', '105.LKQ'] },
        { id: 'pool', label: tx('泳池用品经销', 'Pool supplies distribution'), role: tx('耗材稳定，新建跟房地产', 'Steady consumables; new builds follow housing'), stocks: ['105.POOL'] },
        { id: 'services', label: tx('团餐与设施服务', 'Food & facilities services'), role: tx('长期合同，客户是学校、医院和球场', 'Long contracts with schools, hospitals and stadiums'), stocks: ['106.ARMK'] },
      ],
      downstream: [
        { id: 'shops', label: tx('修理厂与承包商', 'Repair shops & contractors'), role: tx('专业客户，要求快速送货', 'Professional customers needing fast delivery') },
        { id: 'insurers', label: tx('车险公司', 'Auto insurers'), role: tx('事故维修选择回收件', 'Choose recycled parts for collision repairs'), gics: '403010' },
      ],
      demand: [
        { id: 'owners', label: tx('车主与房主', 'Car & home owners'), role: tx('维修、保养和泳池维护', 'Repair, maintenance and pool upkeep') },
        { id: 'institutions', label: tx('学校、医院与场馆', 'Schools, hospitals & venues'), role: tx('团餐服务的买家', 'Buyers of food services') },
      ],
      edges: [
        { from: 'makers', to: 'autoparts', label: tx('采购', 'Purchasing') },
        { from: 'makers', to: 'pool', label: tx('采购', 'Purchasing') },
        { from: 'foodsupply', to: 'services', label: tx('食材与用品', 'Food and supplies') },
        { from: 'autoparts', to: 'shops', label: tx('多次日配', 'Multiple daily deliveries') },
        { from: 'pool', to: 'shops', label: tx('批发给承包商', 'Wholesale to contractors') },
        { from: 'shops', to: 'owners', label: tx('维修服务', 'Repair services') },
        { from: 'services', to: 'institutions', label: tx('合同服务', 'Contract services') },
      ],
    },
    drivers: [
      tx('车龄老化、里程增加支撑汽配维修需求。', 'An aging fleet and more miles driven support auto repair demand.'),
      tx('已建泳池的维护和耗材是稳定的经常性需求。', 'Maintenance and supplies for existing pools are steady recurring demand.'),
      tx('行业集中度低，并购小同行带来增长和协同。', 'Fragmented markets let leaders grow and gain synergies by buying rivals.'),
      tx('降本和网点优化提升利润率。', 'Cost cuts and branch optimization lift margins.'),
    ],
    risks: [
      tx('房地产和消费疲软，新建泳池和工业件需求下滑。', 'Weak housing and spending cut new pool and industrial parts demand.'),
      tx('电商和厂商直销分流部分标准化商品。', 'E-commerce and direct sales take share in standardized products.'),
      tx('关税提高进口零件成本，转嫁存在滞后。', 'Tariffs raise imported part costs, with lagged pass-through.'),
      tx('电动车零件少、维修少，长期压缩汽配需求。', 'EVs have fewer parts and need less repair, a long-term headwind for auto parts.'),
    ],
    watch: [
      tx('美国车辆行驶里程与平均车龄', 'US vehicle miles traveled and average vehicle age'),
      tx('新建泳池许可数', 'New pool construction permits'),
      tx('各公司同店（可比）销售与毛利率', 'Company comparable sales and gross margins'),
      tx('工业生产指数（ISM 制造业）', 'Industrial production (ISM manufacturing)'),
    ],
  },

  '255030': {
    updated: U,
    style: 'growth',
    driver: tx('电商渗透率、物流效率，以及广告、会员和云等高毛利业务的占比。', 'E-commerce penetration, logistics efficiency, and the share of high-margin ads, memberships and cloud.'),
    summary: tx(
      '综合零售以亚马逊为绝对主导，还有拉美的 MercadoLibre、eBay、Etsy 等平台和折扣店。它们卖的品类最全，靠规模、物流网络和第三方卖家生态取胜；真正的利润越来越多来自高毛利的副业：广告（零售媒体）、会员费、卖家服务，亚马逊还有云业务 AWS。电商渗透率仍在提高，当日达和更密的物流网络拉开差距。争论在于低价跨境电商（Temu、Shein）的竞争、关税对进口商品的影响，以及亚马逊在 AI 和数据中心上的巨额投入回报。',
      'Broadline retail is dominated by Amazon, alongside Latin America’s MercadoLibre, marketplaces like eBay and Etsy, and discount stores. They sell the widest assortment and win on scale, logistics networks and third-party seller ecosystems. Profits increasingly come from high-margin side businesses: advertising (retail media), membership fees and seller services, plus Amazon’s AWS cloud. E-commerce penetration keeps rising, and same-day delivery and denser networks widen the gap. The debates are competition from low-price cross-border platforms (Temu, Shein), tariffs on imported goods, and returns on Amazon’s huge AI and data center spending.',
    ),
    logic: [
      tx('品类多、价格低、送得快吸引用户，用户多又吸引更多第三方卖家。', 'Wide selection, low prices and fast delivery attract shoppers, who in turn attract more third-party sellers.'),
      tx('物流网络是重投入，但订单密度上来后单件成本下降。', 'Logistics networks require heavy investment, but unit costs fall as order density rises.'),
      tx('卖货本身利润薄，广告、会员和卖家服务把流量变成高毛利收入。', 'Selling goods earns thin margins; ads, memberships and seller services turn traffic into high-margin revenue.'),
      tx('新兴市场电商和金融科技（如 MercadoLibre）仍处于高速渗透期。', 'Emerging-market e-commerce and fintech, like MercadoLibre, are still in fast adoption.'),
    ],
    chain: {
      upstream: [
        { id: 'brands', label: tx('品牌商与第三方卖家', 'Brands & third-party sellers'), role: tx('提供商品，付佣金和广告费', 'Supply goods and pay commissions and ad fees'), stocks: ['106.NKE', '105.HAS'], gics: '252030' },
        { id: 'logistics', label: tx('物流与快递', 'Logistics & parcel carriers'), role: tx('干线和末端配送', 'Line-haul and last-mile delivery'), stocks: ['106.UPS', '106.FDX'], gics: '203010' },
      ],
      core: [
        { id: 'amazon', label: tx('亚马逊', 'Amazon'), role: tx('电商、广告、会员和云', 'E-commerce, ads, Prime and cloud'), stocks: ['105.AMZN'], theme: 'cloud-computing' },
        { id: 'marketplaces', label: tx('电商平台', 'Marketplaces'), role: tx('拉美电商加金融，或细分市场平台', 'Latin American commerce plus fintech, or niche marketplaces'), stocks: ['105.MELI', '105.EBAY', '106.ETSY'] },
        { id: 'discount', label: tx('折扣零售', 'Discount retail'), role: tx('清仓尾货，价格敏感客群', 'Closeouts for price-sensitive shoppers'), stocks: ['105.OLLI'] },
      ],
      downstream: [
        { id: 'ads', label: tx('零售媒体广告', 'Retail media ads'), role: tx('高毛利，按购买转化收费', 'High-margin, priced on purchase conversion'), theme: 'digital-ads' },
        { id: 'payments', label: tx('支付', 'Payments'), role: tx('信用卡和数字钱包', 'Cards and digital wallets'), stocks: ['106.V', '106.MA', '105.PYPL'], gics: '402010' },
      ],
      demand: [
        { id: 'shoppers', label: tx('线上消费者', 'Online shoppers'), role: tx('看重价格、品类和速度', 'Value price, selection and speed') },
      ],
      edges: [
        { from: 'brands', to: 'amazon', label: tx('第三方卖家入驻', 'Third-party listings') },
        { from: 'brands', to: 'marketplaces', label: tx('开店', 'Storefronts') },
        { from: 'logistics', to: 'marketplaces', label: tx('配送', 'Delivery') },
        { from: 'amazon', to: 'ads', label: tx('站内广告', 'On-site ads') },
        { from: 'amazon', to: 'shoppers', label: tx('当日达与会员', 'Same-day delivery and Prime') },
        { from: 'marketplaces', to: 'shoppers', label: tx('线上交易', 'Online transactions') },
        { from: 'payments', to: 'shoppers', label: tx('结算', 'Checkout') },
      ],
    },
    drivers: [
      tx('电商在零售总额中的占比持续提升。', 'E-commerce keeps gaining share of total retail.'),
      tx('零售媒体广告高速增长，利润率远高于卖货。', 'Retail media ads grow fast with margins far above selling goods.'),
      tx('物流网络区域化降低单件配送成本。', 'Regionalized logistics lowers per-package delivery costs.'),
      tx('拉美电商和金融科技渗透率仍低。', 'Latin American e-commerce and fintech penetration is still low.'),
    ],
    risks: [
      tx('Temu、Shein 等低价跨境平台抢夺价格敏感客群。', 'Low-price cross-border platforms like Temu and Shein take price-sensitive shoppers.'),
      tx('关税和小额包裹免税政策变化提高进口商品成本。', 'Tariffs and changes to de minimis exemptions raise imported goods costs.'),
      tx('反垄断监管可能限制平台的自营和捆绑做法。', 'Antitrust action could limit platforms’ own-brand and bundling practices.'),
      tx('AI 和数据中心资本开支过大，压缩自由现金流。', 'Heavy AI and data center capex compresses free cash flow.'),
    ],
    watch: [
      tx('美国电商销售占零售总额比例（人口普查局季度数据）', 'US e-commerce share of retail sales (Census quarterly)'),
      tx('亚马逊广告收入与 AWS 增速', 'Amazon ad revenue and AWS growth'),
      tx('亚马逊资本开支与自由现金流', 'Amazon capex and free cash flow'),
      tx('MercadoLibre 交易额与信贷资产质量', 'MercadoLibre volume and credit book quality'),
      tx('小额包裹免税和进口关税政策', 'De minimis and import tariff policy'),
    ],
  },

  '255040': {
    updated: U,
    style: 'cyclical',
    driver: tx('同店销售（客流乘客单价）和毛利率，背后是房屋交易、消费信心和品类竞争。', 'Same-store sales (traffic times ticket) and gross margins, driven by home sales, confidence and category competition.'),
    summary: tx(
      '专业零售按品类卖货：家装（家得宝、劳氏）、汽配（AutoZone、O’Reilly）、折扣服装（TJX、Ross）、电子产品（百思买）、美妆、宠物、体育用品和汽车经销。各子行业周期性差别很大：汽配零售跟着车龄走，偏防御；折扣服装在经济差时反而受益于消费降级；家装和家居与房屋交易和利率密切相关；电子产品看换机周期。共同点是规模采购、门店网络和会员体系决定成本优势。当前争论集中在家装需求何时随房市回暖，以及关税对进口商品的影响。',
      'Specialty retail sells by category: home improvement (Home Depot, Lowe’s), auto parts (AutoZone, O’Reilly), off-price apparel (TJX, Ross), electronics (Best Buy), beauty, pet, sporting goods and auto dealers. Cyclicality varies widely: auto parts retail follows vehicle age and is defensive; off-price benefits from trade-down in a weak economy; home improvement and furnishings track home sales and rates; electronics follows upgrade cycles. What they share is that purchasing scale, store networks and loyalty programs decide cost advantage. The debates center on when home improvement recovers with housing, and how tariffs affect imported goods.',
    ),
    logic: [
      tx('专业零售在单一品类做深，品类专业度和库存广度是和综合电商竞争的关键。', 'Specialty retailers go deep in one category; expertise and assortment are key against broadline e-commerce.'),
      tx('同店销售增长加上开新店带来收入增长。', 'Same-store sales growth plus new stores drive revenue.'),
      tx('规模采购和自有品牌提升毛利，门店固定成本带来经营杠杆。', 'Purchasing scale and private labels lift margins, and fixed store costs create operating leverage.'),
      tx('家装零售服务专业承包商，房屋交易和翻新周期决定大件需求。', 'Home improvement serves pros, and home sales and remodeling cycles drive big-ticket demand.'),
      tx('折扣零售和汽配零售在经济差时更抗跌，是行业里的防守部分。', 'Off-price and auto parts retail hold up better in downturns and are the defensive part of the group.'),
    ],
    chain: {
      upstream: [
        { id: 'goods', label: tx('品牌商与制造商', 'Brands & manufacturers'), role: tx('服装、电子、建材和汽配', 'Apparel, electronics, building products and auto parts'), stocks: ['106.NKE', '105.AAPL', '106.MAS'], gics: '252030' },
        { id: 'durables', label: tx('家具与家电', 'Furniture & appliances'), role: tx('家居和家装的大件商品', 'Big-ticket goods for home retail'), stocks: ['106.WHR', '106.MHK'], gics: '252010' },
      ],
      core: [
        { id: 'home', label: tx('家装与家居零售', 'Home improvement & furnishings'), role: tx('跟房屋交易和翻新走', 'Follows home sales and remodeling'), stocks: ['106.HD', '106.LOW', '106.FND', '106.WSM', '106.RH'] },
        { id: 'auto', label: tx('汽配与汽车零售', 'Auto parts & auto retail'), role: tx('车龄老化支撑，偏防御', 'Supported by aging cars; defensive'), stocks: ['106.AZO', '105.ORLY', '106.CVNA', '106.PAG'] },
        { id: 'apparel', label: tx('折扣服装与其他专业零售', 'Off-price & other specialty'), role: tx('消费降级受益，美妆和宠物稳定', 'Benefits from trade-down; beauty and pet steady'), stocks: ['106.TJX', '105.ROST', '106.BBY', '105.ULTA', '105.TSCO'] },
      ],
      downstream: [
        { id: 'pros', label: tx('专业承包商与修理厂', 'Pro contractors & repair shops'), role: tx('高频大单的专业客户', 'Frequent, large-ticket professional buyers') },
        { id: 'credit', label: tx('零售信用卡与分期', 'Store cards & installments'), role: tx('支撑大件消费', 'Support big-ticket purchases'), stocks: ['106.SYF'], gics: '402020' },
      ],
      demand: [
        { id: 'households', label: tx('房主与家庭', 'Homeowners & households'), role: tx('装修、维修和日常消费', 'Remodeling, repairs and everyday spending') },
      ],
      edges: [
        { from: 'goods', to: 'apparel', label: tx('采购与尾货', 'Purchasing and closeouts') },
        { from: 'goods', to: 'auto', label: tx('汽配采购', 'Parts purchasing') },
        { from: 'durables', to: 'home', label: tx('大件商品', 'Big-ticket goods') },
        { from: 'home', to: 'pros', label: tx('专业客户销售', 'Pro sales') },
        { from: 'auto', to: 'pros', label: tx('商用汽配', 'Commercial parts') },
        { from: 'pros', to: 'households', label: tx('装修与维修', 'Remodeling and repairs') },
        { from: 'credit', to: 'households', label: tx('分期付款', 'Financing') },
      ],
    },
    drivers: [
      tx('房屋交易和翻新回暖带动家装大件和专业客户需求。', 'Recovery in home sales and remodeling lifts big-ticket and pro demand.'),
      tx('美国车龄老化支撑汽配零售。', 'An aging US car fleet supports auto parts retail.'),
      tx('消费降级让折扣零售客流增长、货源充足。', 'Trade-down boosts off-price traffic and supply of closeout goods.'),
      tx('AI 设备换机周期可能带动电子产品零售。', 'An AI device upgrade cycle could lift electronics retail.'),
    ],
    risks: [
      tx('关税提高进口商品成本，转嫁会抑制销量。', 'Tariffs raise imported goods costs, and passing them on suppresses volumes.'),
      tx('利率居高不下，家装和家居大件需求继续疲弱。', 'Rates stay high and big-ticket home demand stays weak.'),
      tx('亚马逊等综合电商在标准化品类持续抢份额。', 'Amazon and other broadline players keep taking share in standardized categories.'),
      tx('库存失窃和人工成本上升压缩门店利润。', 'Theft and rising labor costs squeeze store margins.'),
    ],
    watch: [
      tx('美国月度零售销售（分品类）', 'US monthly retail sales by category'),
      tx('二手房成交量与房屋翻新支出指数', 'Existing-home sales and remodeling spending index'),
      tx('各公司同店销售、客流与客单价', 'Company same-store sales, traffic and ticket'),
      tx('库存周转与毛利率', 'Inventory turnover and gross margins'),
      tx('进口商品关税', 'Tariffs on imported goods'),
    ],
  },
}
