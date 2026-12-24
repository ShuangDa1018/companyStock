import { type Text } from '../stocks'
import type { IndustryAnalysis } from '../gicsAnalysis'

/** 金融板块（GICS 40）6 个行业的分析（写法见 ../gicsAnalysis.ts） */

const tx = (zh: string, en: string): Text => ({ zh, en })

export const FINANCIALS_ANALYSIS: Record<string, IndustryAnalysis> = {
  // ───────────── 银行 ─────────────
  '401010': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx('利率曲线决定的净息差，加上信用损失和存款成本。', 'Net interest margin set by the yield curve, net of credit losses and deposit costs.'),
    summary: tx(
      '银行吸收存款、发放贷款、买入债券，主要赚存贷之间的利差，再加上信用卡、财富管理、投行和交易等手续费收入。美国银行业分成两层：几家全国性大银行业务全面、存款基础稳，区域性银行更依赖本地贷款和商业地产。现在的利润主要看利率曲线形状、存款是否继续往高息产品搬家，以及信用卡和商业地产的坏账走势。市场争论的是降息后息差能否守住，以及监管资本要求放松能释放多少回购和放贷空间。',
      'Banks take deposits, make loans and buy bonds, earning mainly the spread between the two, plus fees from cards, wealth management, investment banking and trading. The US industry has two tiers: a handful of national banks with broad businesses and sticky deposits, and regional banks that rely more on local lending and commercial real estate. Profits now hinge on the shape of the yield curve, whether deposits keep moving to higher-yielding products, and losses on cards and commercial property. The debate is whether margins hold up as rates fall, and how much looser capital rules free up for buybacks and lending.',
    ),
    logic: [
      tx('低成本存款是银行最核心的资产，存款越稳、付的利息越少，利差越厚。', 'Low-cost deposits are a bank’s core asset: the stickier and cheaper they are, the wider the spread.'),
      tx('贷款和债券收益跟着利率走，曲线变陡时“借短贷长”最赚钱。', 'Loan and bond yields follow rates, and borrowing short to lend long pays best when the curve steepens.'),
      tx('经济放缓时坏账上升，拨备会吃掉一部分利差，信用周期决定利润波动。', 'When the economy slows, bad loans rise and provisions eat into the spread, so the credit cycle drives profit swings.'),
      tx('规模大的银行能把同一批客户卖给卡、财富、投行等多条线，手续费让收入更稳。', 'Large banks sell cards, wealth and investment banking to the same customers, and fees make their income steadier.'),
      tx('资本充足率要求决定能拿多少利润去回购分红，监管松紧直接影响股东回报。', 'Capital requirements set how much profit can go to buybacks and dividends, so regulation directly shapes shareholder returns.'),
    ],
    chain: {
      upstream: [
        { id: 'deposits', label: tx('存款', 'Deposits'), role: tx('最便宜、最稳定的资金来源', 'The cheapest and most stable funding') },
        { id: 'wholesale', label: tx('批发融资与央行', 'Wholesale funding & the Fed'), role: tx('联邦基金利率、联邦住房贷款银行和债券融资', 'Fed policy rate, home loan banks and bond funding') },
      ],
      core: [
        { id: 'diversified', label: tx('综合性大银行', 'Diversified banks'), role: tx('全国网点、信用卡、投行和交易一体', 'National branches plus cards, investment banking and trading'), stocks: ['106.JPM', '106.BAC', '106.WFC', '106.C', '106.USB'] },
        { id: 'regional', label: tx('区域性银行', 'Regional banks'), role: tx('本地企业和商业地产贷款为主', 'Mostly local business and commercial property loans'), stocks: ['106.FITB', '106.MTB', '105.HBAN', '106.CFG', '106.RF'] },
      ],
      downstream: [
        { id: 'networks', label: tx('卡组织与支付网络', 'Card & payment networks'), role: tx('银行发的卡在这里清算', 'Where bank-issued cards clear'), stocks: ['106.V', '106.MA'], gics: '402010' },
        { id: 'capmkts', label: tx('资本市场业务', 'Capital markets'), role: tx('承销、交易和财富管理', 'Underwriting, trading and wealth'), gics: '402030' },
      ],
      demand: [
        { id: 'households', label: tx('家庭', 'Households'), role: tx('房贷、信用卡、存款和理财', 'Mortgages, cards, deposits and savings') },
        { id: 'business', label: tx('企业', 'Businesses'), role: tx('经营贷款、现金管理和融资', 'Loans, cash management and financing') },
        { id: 'cre', label: tx('商业地产', 'Commercial real estate'), role: tx('区域银行贷款集中的领域', 'Where regional bank loans concentrate'), gics: '602010' },
      ],
      edges: [
        { from: 'deposits', to: 'diversified', label: tx('低成本存款', 'Low-cost deposits') },
        { from: 'deposits', to: 'regional', label: tx('本地存款', 'Local deposits') },
        { from: 'wholesale', to: 'regional', label: tx('补充资金', 'Supplementary funding') },
        { from: 'diversified', to: 'networks', label: tx('发卡', 'Card issuing') },
        { from: 'diversified', to: 'capmkts', label: tx('投行与交易', 'Banking & trading') },
        { from: 'networks', to: 'households', label: tx('消费支付', 'Consumer spending') },
        { from: 'regional', to: 'cre', label: tx('地产贷款', 'Property loans') },
      ],
    },
    drivers: [
      tx('收益率曲线变陡，资产重新定价快于存款成本。', 'A steeper yield curve, with assets repricing faster than deposit costs.'),
      tx('资本监管放松，释放回购、分红和放贷能力。', 'Looser capital rules freeing room for buybacks, dividends and lending.'),
      tx('企业贷款需求和并购、发债活动回暖，带动大银行的投行与交易收入。', 'Recovering loan demand and deal and bond activity lifting big-bank investment banking and trading.'),
      tx('区域银行之间的合并，摊薄合规和科技成本。', 'Consolidation among regional banks spreading compliance and technology costs.'),
    ],
    risks: [
      tx('经济衰退带来信用卡、消费贷和企业贷款坏账上升。', 'A recession lifting losses on cards, consumer loans and business loans.'),
      tx('写字楼等商业地产贷款违约，区域银行敞口较集中。', 'Defaults on office and other commercial property loans, where regional banks are concentrated.'),
      tx('存款外流或快速搬家导致流动性压力，挤兑可以在几天内发生。', 'Deposit flight causing liquidity stress; runs can happen within days.'),
      tx('降息过快压缩息差，或长期债券浮亏侵蚀资本。', 'Fast rate cuts squeezing margins, or bond losses eroding capital.'),
    ],
    watch: [
      tx('2 年期与 10 年期美债利差', 'The 2-year/10-year Treasury spread'),
      tx('各银行净息差和存款成本（存款 beta）', 'Bank net interest margins and deposit costs (deposit beta)'),
      tx('美联储 H.8 周度存款与贷款数据', 'Fed H.8 weekly deposit and loan data'),
      tx('信用卡和商业地产贷款的核销率与逾期率', 'Charge-off and delinquency rates on cards and commercial property loans'),
      tx('巴塞尔协议终版、压力测试与资本缓冲规则', 'Basel endgame, stress tests and capital buffer rules'),
    ],
  },

  // ───────────── 金融服务 ─────────────
  '402010': {
    updated: '2026-12-24',
    style: 'growth',
    driver: tx('消费支付金额的增长和现金、支票向电子支付的迁移，加上伯克希尔等控股公司的投资收益。', 'Growth in consumer spending and the shift from cash and checks to electronic payments, plus investment returns at holding companies such as Berkshire.'),
    summary: tx(
      '这个行业是几类业务拼在一起：卡组织和支付处理商（Visa、万事达、PayPal、Block）、伯克希尔这类多元控股公司、房贷发放与房贷保险，以及专业金融。按市值看，支付是主体：Visa 和万事达不承担信用风险，按每笔交易金额抽成，利润率高、跟着全社会消费额增长。现在的变量是跨境旅游支付、数字钱包和先买后付的竞争，以及稳定币等链上支付会不会绕开卡组织。房贷相关公司则主要跟着利率和再融资周期走。',
      'This industry bundles several businesses: card networks and payment processors (Visa, Mastercard, PayPal, Block), multi-sector holding companies such as Berkshire, mortgage origination and mortgage insurance, and specialized finance. By market value, payments dominate: Visa and Mastercard take no credit risk and earn a cut of every transaction, with high margins that grow with overall spending. Current swing factors are cross-border travel spending, competition from digital wallets and buy-now-pay-later, and whether stablecoins and on-chain payments bypass the card networks. Mortgage-related companies mostly follow rates and the refinancing cycle.',
    ),
    logic: [
      tx('消费者每刷一次卡，卡组织和处理商就按金额抽一点，收入随名义消费增长。', 'Every card swipe pays the networks and processors a small cut, so revenue grows with nominal spending.'),
      tx('现金和支票继续向卡和电子钱包迁移，跨境交易费率更高，是额外增量。', 'Cash and checks keep moving to cards and wallets, and higher-fee cross-border transactions add extra growth.'),
      tx('卡组织不放贷、不承担坏账，网络效应强，利润率和资本回报很高。', 'Networks do not lend or bear credit losses and have strong network effects, giving very high margins and returns.'),
      tx('钱包、处理商和先买后付在争夺商户和消费者入口，费率是主要战场。', 'Wallets, processors and buy-now-pay-later compete for merchants and consumers, with fees as the main battleground.'),
      tx('房贷发放和房贷保险跟着利率和房屋成交量走，是行业里周期性较强的部分。', 'Mortgage origination and insurance follow rates and home sales, the more cyclical part of the industry.'),
    ],
    chain: {
      upstream: [
        { id: 'issuers', label: tx('发卡行与收单行', 'Issuing & acquiring banks'), role: tx('发卡、承担信用风险、给商户结算', 'Issue cards, bear credit risk and settle merchants'), stocks: ['106.JPM', '106.COF'], gics: '401010' },
        { id: 'funding', label: tx('证券化与资本市场', 'Securitization & capital markets'), role: tx('为房贷和专业金融提供资金', 'Fund mortgages and specialty lending'), gics: '402030' },
      ],
      core: [
        { id: 'payments', label: tx('卡组织与支付处理', 'Networks & payment processing'), role: tx('按交易金额抽成，不承担信用风险', 'Take a cut of volume without credit risk'), stocks: ['106.V', '106.MA', '105.PYPL', '106.XYZ', '106.CPAY'] },
        { id: 'mortgage', label: tx('房贷发放与房贷保险', 'Mortgage finance & insurance'), role: tx('跟着利率和再融资周期', 'Follows rates and refinancing'), stocks: ['106.RKT', '106.ESNT', '105.NMIH', '106.WD'] },
        { id: 'holdings', label: tx('多元控股与专业金融', 'Holdings & specialized finance'), role: tx('保险浮存金投资、专项贷款', 'Investing insurance float; niche lending'), stocks: ['106.BRK_B', '106.JEF', '105.CACC', '106.HASI'] },
      ],
      downstream: [
        { id: 'merchants', label: tx('商户与电商平台', 'Merchants & e-commerce'), role: tx('支付手续费的直接承担者', 'Pay the transaction fees'), gics: '255030' },
        { id: 'wallets', label: tx('数字钱包与链上支付', 'Wallets & on-chain payments'), role: tx('既是合作方也是潜在替代者', 'Partners and potential substitutes'), stocks: ['105.COIN'], theme: 'stablecoins' },
      ],
      demand: [
        { id: 'consumers', label: tx('消费者', 'Consumers'), role: tx('消费额决定交易量', 'Spending sets payment volume') },
        { id: 'homebuyers', label: tx('购房与再融资者', 'Homebuyers & refinancers'), role: tx('对房贷利率最敏感', 'Most sensitive to mortgage rates') },
      ],
      edges: [
        { from: 'issuers', to: 'payments', label: tx('发卡与收单', 'Issuing & acquiring') },
        { from: 'funding', to: 'mortgage', label: tx('证券化资金', 'Securitization funding') },
        { from: 'payments', to: 'merchants', label: tx('交易处理', 'Transaction processing') },
        { from: 'payments', to: 'wallets', label: tx('卡绑定钱包', 'Cards in wallets') },
        { from: 'merchants', to: 'consumers', label: tx('线上线下消费', 'Online and in-store spending') },
        { from: 'wallets', to: 'consumers', label: tx('移动支付', 'Mobile payments') },
        { from: 'mortgage', to: 'homebuyers', label: tx('房贷', 'Mortgages') },
      ],
    },
    drivers: [
      tx('名义消费额增长和电子支付渗透率继续提高。', 'Nominal spending growth and further adoption of electronic payments.'),
      tx('跨境旅游和跨境电商带来高费率交易。', 'Cross-border travel and e-commerce bringing higher-fee transactions.'),
      tx('增值服务（风控、数据、令牌化、企业支付）收入占比提升。', 'A growing share from value-added services: fraud tools, data, tokenization and business payments.'),
      tx('利率下行带动房贷再融资和成交回暖。', 'Lower rates reviving mortgage refinancing and home sales.'),
    ],
    risks: [
      tx('刷卡手续费的诉讼和立法（如强制多网络路由）压低费率。', 'Litigation and legislation on swipe fees, such as mandatory routing choice, cutting rates.'),
      tx('稳定币、实时支付和账户直付绕开卡网络。', 'Stablecoins, real-time payments and account-to-account transfers bypassing card networks.'),
      tx('钱包和处理商之间价格战，PayPal、Block 等利润承压。', 'Price wars among wallets and processors pressuring PayPal, Block and peers.'),
      tx('房贷利率居高不下让发放量长期低迷。', 'Persistently high mortgage rates keeping origination volume depressed.'),
    ],
    watch: [
      tx('Visa、万事达的支付金额增速和跨境交易增速', 'Visa and Mastercard payment-volume and cross-border growth'),
      tx('美国零售销售与个人消费支出', 'US retail sales and personal consumption'),
      tx('信用卡竞争法案和刷卡费诉讼进展', 'Progress of card competition bills and swipe-fee litigation'),
      tx('稳定币立法落地和链上支付规模', 'Stablecoin rules and on-chain payment volume'),
      tx('30 年期房贷利率和 MBA 再融资申请指数', '30-year mortgage rate and the MBA refinance index'),
    ],
  },

  // ───────────── 消费金融 ─────────────
  '402020': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('信用卡和消费贷的收益率减去资金成本和坏账，坏账跟着就业周期走。', 'Card and consumer-loan yields minus funding costs and credit losses, with losses tracking the job cycle.'),
    summary: tx(
      '消费金融公司发信用卡、做汽车贷款和个人贷款，收的利率远高于银行普通贷款，同时承担更高的坏账。代表公司有运通（高端持卡人、收年费和商户费）、Capital One（大众信用卡，已并购 Discover 拥有自己的网络）、Synchrony（零售商联名卡）、Ally（汽车贷款）以及 Chime、SoFi 这类数字银行。利润的关键是就业和收入：失业率不升，坏账就可控，高收益率能转化为高回报。争论在于中低收入群体的还款压力，以及监管对滞纳金和利率的限制。',
      'Consumer finance companies issue credit cards and make auto and personal loans, charging far higher rates than ordinary bank loans while taking more credit losses. Examples include American Express (affluent cardholders, annual and merchant fees), Capital One (mass-market cards, now with its own network after buying Discover), Synchrony (store cards), Ally (auto loans) and digital banks such as Chime and SoFi. Jobs and income are the key: if unemployment stays low, losses stay manageable and high yields turn into high returns. The debate is about repayment strain among lower-income borrowers and regulatory caps on late fees and rates.',
    ),
    logic: [
      tx('用存款和资产证券化融资，以高利率借给消费者，赚很宽的利差。', 'Fund with deposits and securitizations and lend to consumers at high rates, earning a wide spread.'),
      tx('利差的大部分会被坏账吃掉，坏账高低取决于失业率和家庭负债。', 'Much of that spread goes to credit losses, which depend on unemployment and household debt.'),
      tx('经济下行前要提前计提拨备，所以利润在周期拐点上波动最大。', 'Provisions are booked ahead of a downturn, so profits swing most at turning points.'),
      tx('自有网络、高端客群或零售合作伙伴能带来手续费，降低对利差的依赖。', 'An owned network, affluent customers or retail partners add fee income and reduce reliance on the spread.'),
      tx('数字银行靠低获客成本抢客户，但要经历一次完整信用周期才能证明风控。', 'Digital banks win customers at low cost but must survive a full credit cycle to prove their underwriting.'),
    ],
    chain: {
      upstream: [
        { id: 'funding', label: tx('存款与证券化融资', 'Deposits & securitization'), role: tx('资金成本决定利差下限', 'Funding cost sets the floor on spreads'), gics: '402030' },
        { id: 'bureaus', label: tx('征信与数据', 'Credit bureaus & data'), role: tx('信用评分和反欺诈', 'Credit scores and fraud checks'), gics: '202020' },
      ],
      core: [
        { id: 'cards', label: tx('信用卡与联名卡', 'Credit & store cards'), role: tx('利息、年费和商户回佣', 'Interest, annual fees and merchant fees'), stocks: ['106.AXP', '106.COF', '106.SYF'] },
        { id: 'auto', label: tx('汽车与个人贷款', 'Auto & personal loans'), role: tx('担保贷款，二手车价格影响回收', 'Secured lending; used-car prices drive recoveries'), stocks: ['106.ALLY', '105.CACC'] },
        { id: 'digital', label: tx('数字银行', 'Digital banks'), role: tx('手机开户，低成本获客', 'App-based, low-cost customer acquisition'), stocks: ['105.CHYM', '105.SOFI'], theme: 'online-brokers' },
      ],
      downstream: [
        { id: 'networks', label: tx('卡组织', 'Card networks'), role: tx('交易清算，运通和 Capital One 自有网络', 'Clearing; AmEx and Capital One own networks'), stocks: ['106.V', '106.MA'], gics: '402010' },
        { id: 'retailers', label: tx('零售合作商户', 'Retail partners'), role: tx('联名卡和分期的获客渠道', 'Channel for store cards and installments'), gics: '255030' },
        { id: 'dealers', label: tx('汽车经销商', 'Auto dealers'), role: tx('车贷的发放渠道', 'Where auto loans originate'), gics: '255040' },
      ],
      demand: [
        { id: 'consumers', label: tx('消费者', 'Consumers'), role: tx('借款人，还款能力看就业和收入', 'Borrowers whose ability to repay rests on jobs and income') },
      ],
      edges: [
        { from: 'funding', to: 'cards', label: tx('资金', 'Funding') },
        { from: 'funding', to: 'auto', label: tx('车贷证券化', 'Auto ABS') },
        { from: 'bureaus', to: 'cards', label: tx('信用评分', 'Credit scores') },
        { from: 'cards', to: 'networks', label: tx('交易清算', 'Transaction clearing') },
        { from: 'cards', to: 'retailers', label: tx('联名卡', 'Store cards') },
        { from: 'auto', to: 'dealers', label: tx('车贷', 'Auto loans') },
        { from: 'networks', to: 'consumers', label: tx('刷卡消费', 'Card spending') },
      ],
    },
    drivers: [
      tx('就业稳定、工资增长，坏账率维持在可控水平。', 'Stable jobs and wage growth keeping losses in check.'),
      tx('信用卡余额和消费额增长，带动利息与手续费收入。', 'Growing card balances and spending lifting interest and fee income.'),
      tx('Capital One 整合 Discover 网络，自有网络节省费用。', 'Capital One integrating Discover’s network and saving fees.'),
      tx('降息降低存款和证券化成本，而卡利率下调较慢。', 'Rate cuts lowering deposit and securitization costs while card rates adjust slowly.'),
    ],
    risks: [
      tx('失业率上升导致坏账快速攀升，中低收入客群首当其冲。', 'Rising unemployment pushing losses up fast, hitting lower-income borrowers first.'),
      tx('监管限制滞纳金或信用卡利率上限。', 'Regulatory limits on late fees or caps on card interest rates.'),
      tx('二手车价格下跌，降低车贷违约后的回收。', 'Falling used-car prices reducing recoveries on defaulted auto loans.'),
      tx('先买后付和金融科技分流优质客户。', 'Buy-now-pay-later and fintechs taking the best customers.'),
    ],
    watch: [
      tx('美国失业率和首次申领失业金人数', 'US unemployment rate and initial jobless claims'),
      tx('各发卡行月度核销率和 30 天以上逾期率', 'Issuers’ monthly charge-off and 30+ day delinquency rates'),
      tx('纽约联储家庭债务与信用报告', 'New York Fed household debt and credit report'),
      tx('Manheim 二手车价格指数', 'Manheim used vehicle value index'),
      tx('信用卡利率上限、滞纳金规则等监管动向', 'Regulatory moves on card rate caps and late-fee rules'),
    ],
  },

  // ───────────── 资本市场 ─────────────
  '402030': {
    updated: '2026-12-24',
    style: 'cyclical',
    driver: tx('资产价格和交易、融资活跃度：管理规模、成交量、并购与发行量。', 'Asset prices and market activity: assets under management, trading volume, and deal and issuance flow.'),
    summary: tx(
      '资本市场行业帮钱找到去处：投行承销股票债券、做并购顾问和交易；券商替个人和机构执行交易、管理财富；资管和另类资管（贝莱德、黑石、KKR、Apollo）按管理规模收费；交易所和数据公司（标普全球、芝商所、ICE、穆迪）收交易、清算、指数和评级费用。收入大多和市场涨跌、成交量、并购与 IPO 活跃度挂钩，周期性明显，但交易所和评级的收费模式更稳定。当前看点是并购与 IPO 回暖、私募信贷和另类资产扩张，以及零售交易的热度。',
      'Capital markets move money to where it is needed: investment banks underwrite stocks and bonds, advise on mergers and make markets; brokers execute trades and manage wealth; traditional and alternative managers (BlackRock, Blackstone, KKR, Apollo) charge fees on assets; and exchanges and data firms (S&P Global, CME, ICE, Moody’s) collect trading, clearing, index and ratings fees. Most revenue follows market levels, trading volume and deal and IPO activity, so the industry is cyclical, though exchange and ratings fees are steadier. The current focus is the recovery in M&A and IPOs, the growth of private credit and alternatives, and retail trading enthusiasm.',
    ),
    logic: [
      tx('市场上涨抬高管理规模，资管按比例收费，收入自动增长。', 'Rising markets lift assets under management, and fee income grows with them.'),
      tx('信心恢复时企业更愿意并购和上市，投行承销和顾问费随之放大。', 'When confidence returns, companies do more deals and IPOs, amplifying underwriting and advisory fees.'),
      tx('波动和成交量提升交易所、清算所和做市业务收入，市场越乱它们越忙。', 'Volatility and volume lift exchange, clearing and market-making revenue; turbulence keeps them busy.'),
      tx('资金从银行贷款和公开市场流向私募信贷与另类资产，另类资管拿走更高的费率。', 'Money shifts from bank loans and public markets to private credit and alternatives, where managers earn higher fees.'),
      tx('指数、评级和数据靠订阅和必需的使用场景收费，是行业里最稳的一块。', 'Indexes, ratings and data earn subscription-like, must-have fees, the steadiest part of the industry.'),
    ],
    chain: {
      upstream: [
        { id: 'infra', label: tx('交易所、清算与数据', 'Exchanges, clearing & data'), role: tx('市场的基础设施，收交易、指数和评级费', 'Market plumbing; trading, index and ratings fees'), stocks: ['106.SPGI', '105.CME', '106.ICE', '106.MCO', '105.NDAQ'], theme: 'crypto' },
      ],
      core: [
        { id: 'ib', label: tx('投行与交易', 'Investment banking & trading'), role: tx('承销、并购顾问和做市', 'Underwriting, M&A advice and market-making'), stocks: ['106.GS', '106.MS', '106.LAZ'] },
        { id: 'brokers', label: tx('经纪与财富平台', 'Brokerage & wealth platforms'), role: tx('客户资产、利息收入和交易佣金', 'Client assets, interest income and commissions'), stocks: ['106.SCHW', '105.IBKR', '105.HOOD'], theme: 'online-brokers' },
        { id: 'am', label: tx('资管、另类与托管', 'Asset managers, alternatives & custody'), role: tx('按管理规模和业绩收费', 'Fees on assets and performance'), stocks: ['106.BLK', '106.BX', '106.KKR', '106.APO', '106.BNY'] },
      ],
      downstream: [
        { id: 'advisors', label: tx('财富顾问与退休计划', 'Advisors & retirement plans'), role: tx('把产品分发给个人', 'Distribute products to individuals') },
        { id: 'insurers', label: tx('保险公司资产负债表', 'Insurer balance sheets'), role: tx('另类资管的长期资金来源', 'Long-term capital for alternative managers'), gics: '403010' },
      ],
      demand: [
        { id: 'corporates', label: tx('企业与发行人', 'Companies & issuers'), role: tx('上市、发债、并购的买方', 'Pay for IPOs, bonds and M&A') },
        { id: 'savers', label: tx('个人与机构投资者', 'Individual & institutional investors'), role: tx('养老金、捐赠基金和家庭储蓄', 'Pensions, endowments and household savings') },
      ],
      edges: [
        { from: 'infra', to: 'ib', label: tx('交易与清算', 'Trading & clearing') },
        { from: 'infra', to: 'brokers', label: tx('行情与执行', 'Quotes & execution') },
        { from: 'ib', to: 'corporates', label: tx('融资与顾问', 'Financing & advice') },
        { from: 'brokers', to: 'savers', label: tx('账户与交易', 'Accounts & trading') },
        { from: 'am', to: 'advisors', label: tx('基金与 ETF', 'Funds & ETFs') },
        { from: 'am', to: 'insurers', label: tx('年金与私募信贷', 'Annuities & private credit') },
        { from: 'advisors', to: 'savers', label: tx('财富管理', 'Wealth management') },
      ],
    },
    drivers: [
      tx('并购、IPO 和发债活动从低位回升。', 'M&A, IPO and bond issuance recovering from low levels.'),
      tx('股市上涨推高管理规模和财富平台客户资产。', 'Rising stocks lifting managed assets and client assets on wealth platforms.'),
      tx('私募信贷、基础设施等另类资产持续募资，并进入个人财富渠道。', 'Private credit, infrastructure and other alternatives keep raising money and reaching individual investors.'),
      tx('波动率和交易量处于高位，零售交易和加密资产交易活跃。', 'High volatility and volume, with active retail and crypto trading.'),
    ],
    risks: [
      tx('股市大跌同时压低管理规模、交易和投行收入。', 'A market sell-off hitting managed assets, trading and banking revenue at once.'),
      tx('私募信贷信用事件，或流动性错配引发赎回压力。', 'A credit event in private credit, or liquidity mismatches triggering redemption pressure.'),
      tx('被动投资和费率战继续压低传统资管收费。', 'Passive investing and fee wars further squeezing traditional managers.'),
      tx('降息减少券商客户现金的利息收入。', 'Rate cuts reducing brokers’ interest income on client cash.'),
    ],
    watch: [
      tx('全球并购金额和 IPO 数量', 'Global M&A value and IPO count'),
      tx('美股日均成交量与 VIX 波动率指数', 'US average daily equity volume and the VIX'),
      tx('另类资管的募资额和管理规模', 'Fundraising and assets at alternative managers'),
      tx('券商月度新增客户资产和净新增账户', 'Brokers’ monthly net new assets and accounts'),
      tx('芝商所、ICE 的月度期货期权成交量', 'Monthly futures and options volume at CME and ICE'),
    ],
  },

  // ───────────── 抵押贷款 REIT ─────────────
  '402040': {
    updated: '2026-12-24',
    style: 'rate',
    driver: tx('资产收益率与回购融资成本之间的利差，以及利率波动对账面净值的冲击。', 'The spread between asset yields and repo funding costs, and how rate volatility hits book value.'),
    summary: tx(
      '抵押贷款 REIT 不拥有房子，而是持有房贷和房贷证券：Annaly、AGNC 等买入政府机构担保的住房抵押贷款证券（机构 MBS），用回购借钱加杠杆，赚长期收益与短期融资之间的利差；Starwood 等商业型做写字楼、公寓等商业地产贷款；Rithm 还持有抵押贷款服务权。按规定要把大部分利润分红，所以股息率高，但账面净值随利率和利差波动。当前关键是短端利率下降带来的融资成本下行，以及 MBS 相对国债的利差是否收窄。',
      'Mortgage REITs own loans and mortgage securities rather than buildings. Annaly, AGNC and similar firms buy government-agency-backed mortgage securities (agency MBS) and lever them with repo borrowing, earning the gap between long-term yields and short-term funding. Commercial lenders such as Starwood make loans on offices, apartments and other properties, and Rithm also holds mortgage servicing rights. They must pay out most earnings, so dividend yields are high, but book value swings with rates and spreads. The key now is whether falling short-term rates cut funding costs and whether MBS spreads over Treasuries tighten.',
    ),
    logic: [
      tx('机构 MBS 由政府机构担保，信用风险很小，风险主要来自利率和提前还款。', 'Agency MBS carry government-agency guarantees, so risk comes mainly from rates and prepayments, not credit.'),
      tx('用回购融资加数倍杠杆，把较薄的利差放大成两位数的股息。', 'Repo funding at several times leverage turns a thin spread into double-digit dividends.'),
      tx('短端利率下降压低融资成本，利率波动减小让对冲成本下降，利差扩大。', 'Lower short rates cut funding costs, and calmer rates lower hedging costs, widening the spread.'),
      tx('MBS 利差收窄时持仓升值、净值上升；利率剧烈波动时净值受损，往往被迫降杠杆。', 'Tighter MBS spreads lift holdings and book value; sharp rate swings hurt book value and often force deleveraging.'),
      tx('商业型 mREIT 更像放贷人，利润取决于商业地产借款人的还款能力。', 'Commercial mREITs act as lenders, so profits depend on property borrowers’ ability to repay.'),
    ],
    chain: {
      upstream: [
        { id: 'origination', label: tx('房贷发放与机构证券化', 'Origination & agency securitization'), role: tx('房利美、房地美、吉利美担保打包成 MBS', 'Fannie, Freddie and Ginnie guarantee and package MBS'), stocks: ['106.RKT'], gics: '402010' },
        { id: 'repo', label: tx('回购融资', 'Repo funding'), role: tx('交易商和银行提供短期杠杆', 'Dealers and banks provide short-term leverage'), gics: '402030' },
      ],
      core: [
        { id: 'agency', label: tx('机构 MBS 型', 'Agency mREITs'), role: tx('杠杆持有政府担保 MBS', 'Leveraged holders of guaranteed MBS'), stocks: ['106.NLY', '105.AGNC', '106.ARR'] },
        { id: 'commercial', label: tx('商业地产贷款型', 'Commercial mREITs'), role: tx('发放商业地产过桥和开发贷款', 'Bridge and construction loans on property'), stocks: ['106.STWD'] },
        { id: 'msr', label: tx('服务权与多元型', 'Servicing rights & hybrid'), role: tx('利率上升时服务权升值，可对冲', 'Servicing rights gain when rates rise, a natural hedge'), stocks: ['106.RITM'] },
      ],
      downstream: [
        { id: 'cre-owners', label: tx('商业地产业主与开发商', 'Property owners & developers'), role: tx('商业贷款的借款人', 'Borrowers on commercial loans'), gics: '602010' },
      ],
      demand: [
        { id: 'homeowners', label: tx('购房者', 'Homebuyers'), role: tx('MBS 需求压低房贷利率', 'MBS demand helps hold down mortgage rates') },
        { id: 'income', label: tx('收益型投资者', 'Income investors'), role: tx('为高股息买单', 'Buy for the high dividend') },
      ],
      edges: [
        { from: 'origination', to: 'agency', label: tx('机构 MBS', 'Agency MBS') },
        { from: 'origination', to: 'msr', label: tx('服务权', 'Servicing rights') },
        { from: 'repo', to: 'agency', label: tx('短期杠杆', 'Short-term leverage') },
        { from: 'repo', to: 'commercial', label: tx('融资额度', 'Credit lines') },
        { from: 'commercial', to: 'cre-owners', label: tx('地产贷款', 'Property loans') },
        { from: 'agency', to: 'homeowners', label: tx('支撑房贷资金', 'Funding home loans') },
        { from: 'agency', to: 'income', label: tx('高股息', 'High dividends') },
      ],
    },
    drivers: [
      tx('美联储降息降低回购融资成本。', 'Fed rate cuts lowering repo funding costs.'),
      tx('利率波动下降，MBS 相对国债利差收窄，净值修复。', 'Lower rate volatility and tighter MBS spreads over Treasuries, lifting book value.'),
      tx('银行和美联储重新买入 MBS，增加需求。', 'Banks and the Fed returning as MBS buyers.'),
      tx('商业地产价格企稳，商业贷款的坏账和拨备回落。', 'Stabilizing property prices reducing commercial loan losses and reserves.'),
    ],
    risks: [
      tx('利率剧烈波动导致净值大跌，被迫降杠杆、增发或削减股息。', 'Sharp rate moves crushing book value and forcing deleveraging, dilutive issuance or dividend cuts.'),
      tx('回购市场紧张，融资成本跳升或额度收紧。', 'Repo market stress pushing funding costs up or cutting credit lines.'),
      tx('写字楼等商业地产贷款违约，商业型 mREIT 账面损失。', 'Defaults on office and other property loans causing losses at commercial mREITs.'),
      tx('房利美、房地美改革改变机构担保的性质。', 'Reform of Fannie Mae and Freddie Mac changing the nature of the agency guarantee.'),
    ],
    watch: [
      tx('当期息票 MBS 与 10 年期美债的利差', 'Current-coupon MBS spread over the 10-year Treasury'),
      tx('MOVE 债券波动率指数', 'The MOVE bond volatility index'),
      tx('各公司季度每股账面净值与杠杆率', 'Quarterly book value per share and leverage at each company'),
      tx('有担保隔夜融资利率（SOFR）与回购利差', 'SOFR and repo spreads'),
      tx('房利美、房地美改革与上市进展', 'Progress on Fannie Mae and Freddie Mac reform and listing'),
    ],
  },

  // ───────────── 保险 ─────────────
  '403010': {
    updated: '2026-12-24',
    style: 'defensive',
    driver: tx('保费定价是否跑赢理赔成本（承保利润），加上浮存金的投资收益。', 'Whether premiums outrun claims (underwriting profit), plus investment income on the float.'),
    summary: tx(
      '保险公司先收保费、后赔钱，赚两份钱：定价高于实际理赔的承保利润，和赔付前把这笔钱（浮存金）拿去投资的收益。行业分几块：财产险（车险、房屋险、企业险，如安达、Progressive、旅行者）、寿险与年金（大都会、保德信、Aflac）、再保险，以及不承担风险、按保费抽佣的保险经纪（达信、怡安、Gallagher）。保险需求刚性，和经济关系小；利润周期主要来自费率涨跌和巨灾损失。现在的争论是商业险费率涨势见顶后能否守住利润，以及极端天气和诉讼让理赔成本持续上升。',
      'Insurers collect premiums first and pay claims later, earning twice: underwriting profit when prices exceed actual claims, and investment income on the money held in between (the float). The industry spans property & casualty (auto, home and commercial lines, e.g. Chubb, Progressive, Travelers), life and annuities (MetLife, Prudential, Aflac), reinsurance, and brokers (Marsh, Aon, Gallagher) that take commissions without bearing risk. Demand is non-discretionary and barely tied to the economy; the profit cycle comes from rising or falling prices and catastrophe losses. The debate now is whether margins hold as commercial price increases peak, and whether extreme weather and litigation keep pushing claims costs higher.',
    ),
    logic: [
      tx('保险是法律或合同要求必须买的，需求稳定，保费随资产价值和通胀增长。', 'Insurance is required by law or contract, so demand is steady and premiums grow with asset values and inflation.'),
      tx('先收钱后赔付，定价准不准决定承保利润，费率周期在“硬市场”和“软市场”间切换。', 'Cash comes in before claims; pricing accuracy sets underwriting profit, and the market swings between hard and soft pricing.'),
      tx('浮存金主要投资债券，利率越高，投资收益越多。', 'The float is invested mostly in bonds, so higher rates mean more investment income.'),
      tx('巨灾和通胀推高理赔，再保险把尾部风险分出去，同时决定原保险公司的成本。', 'Catastrophes and inflation raise claims; reinsurance takes the tail risk and sets part of primary insurers’ costs.'),
      tx('经纪人不承担风险，按保费抽佣，费率上涨时直接受益，是轻资产的稳定增长。', 'Brokers take no risk and earn commissions on premiums, benefiting directly from price increases with asset-light, steady growth.'),
    ],
    chain: {
      upstream: [
        { id: 'reins', label: tx('再保险', 'Reinsurance'), role: tx('承接巨灾和长寿等尾部风险', 'Takes catastrophe, longevity and other tail risk'), stocks: ['106.RNR', '106.EG', '106.RGA'] },
        { id: 'claims', label: tx('理赔成本', 'Claims costs'), role: tx('修车、医疗、建材和诉讼费用', 'Auto repair, medical, building materials and litigation') },
      ],
      core: [
        { id: 'pc', label: tx('财产与意外险', 'Property & casualty'), role: tx('车险、房屋险和企业险', 'Auto, home and commercial lines'), stocks: ['106.CB', '106.PGR', '106.TRV', '106.ALL', '106.HIG'] },
        { id: 'life', label: tx('寿险、健康险与年金', 'Life, health & annuities'), role: tx('长期负债，利差和死亡率决定利润', 'Long liabilities; spreads and mortality drive profits'), stocks: ['106.MET', '106.PRU', '106.AFL', '105.PFG'] },
        { id: 'multi', label: tx('多元保险', 'Multi-line insurers'), role: tx('同时经营多个险种', 'Several lines under one roof'), stocks: ['106.AIG', '106.L', '106.AIZ'] },
      ],
      downstream: [
        { id: 'brokers', label: tx('保险经纪', 'Insurance brokers'), role: tx('按保费抽佣，不承担风险', 'Earn commissions without bearing risk'), stocks: ['106.MRSH', '106.AON', '106.AJG', '105.WTW', '106.BRO'] },
        { id: 'invest', label: tx('浮存金投资', 'Float investment'), role: tx('债券和私募信贷，常委托另类资管', 'Bonds and private credit, often run by alternative managers'), gics: '402030' },
      ],
      demand: [
        { id: 'households', label: tx('个人与家庭', 'Households'), role: tx('车险、房屋险、寿险和养老', 'Auto, home, life and retirement') },
        { id: 'business', label: tx('企业', 'Businesses'), role: tx('财产、责任、员工福利等商业险', 'Property, liability and employee-benefit cover') },
      ],
      edges: [
        { from: 'reins', to: 'pc', label: tx('巨灾分保', 'Catastrophe cover') },
        { from: 'reins', to: 'life', label: tx('长寿与死亡率分保', 'Longevity and mortality cover') },
        { from: 'claims', to: 'pc', label: tx('赔付支出', 'Claims paid') },
        { from: 'pc', to: 'brokers', label: tx('佣金', 'Commissions') },
        { from: 'life', to: 'invest', label: tx('长期资金', 'Long-term assets') },
        { from: 'pc', to: 'households', label: tx('个人险', 'Personal lines') },
        { from: 'brokers', to: 'business', label: tx('商业险方案', 'Commercial programs') },
      ],
    },
    drivers: [
      tx('财产险、车险多年提价后费率仍高于理赔成本增长。', 'After years of increases, auto and property prices still outpace claims growth.'),
      tx('较高的债券收益率提升浮存金投资收益。', 'Higher bond yields boosting investment income on the float.'),
      tx('退休储蓄需求带动年金销售，另类资管加大对寿险资产的投入。', 'Retirement saving driving annuity sales, with alternative managers investing in life insurers.'),
      tx('经纪人受益于保费增长和并购整合。', 'Brokers benefiting from premium growth and roll-up acquisitions.'),
    ],
    risks: [
      tx('飓风、山火等巨灾损失超出预期，再保险成本上升。', 'Hurricane, wildfire and other catastrophe losses beyond expectations, lifting reinsurance costs.'),
      tx('“社会通胀”：诉讼和赔偿金额上升，导致以往年度准备金不足。', 'Social inflation: rising lawsuits and jury awards leaving prior-year reserves short.'),
      tx('费率周期转软，竞争压低定价和承保利润。', 'A softening price cycle as competition erodes pricing and underwriting margins.'),
      tx('利率快速下行压低再投资收益，寿险面临利差压力。', 'Rapidly falling rates lowering reinvestment yields and squeezing life insurers’ spreads.'),
    ],
    watch: [
      tx('各公司综合成本率（Combined Ratio）', 'Combined ratios at each insurer'),
      tx('商业险费率指数（如达信全球保险市场指数）', 'Commercial price indexes such as Marsh’s Global Insurance Market Index'),
      tx('每年 1 月和 6 月再保险续转价格', 'January and June reinsurance renewal pricing'),
      tx('大西洋飓风季和重大巨灾损失估计', 'Atlantic hurricane season and major catastrophe loss estimates'),
      tx('以往年度准备金调整（准备金释放或补提）', 'Prior-year reserve development (releases or charges)'),
    ],
  },
}
