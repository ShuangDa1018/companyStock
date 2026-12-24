import { type Text } from '../stocks'
import type { ThemeAnalysis } from '../themeAnalysis'

const tx = (zh: string, en: string): Text => ({ zh, en })

export const FINANCE_ENTERTAINMENT_ANALYSIS: Record<string, ThemeAnalysis> = {
  // ───────────── 数字金融 ─────────────
  'online-brokers': {
    updated: '2026-12-24',
    summary: tx(
      '互联网券商用手机 App 和零佣金把年轻人拉进股市，现在的看点是这些用户的资产在变多，并且从传统券商和银行搬过来。收入主要有三块：交易相关收入（股票、期权、加密）、客户现金和融资的利息、以及订阅和银行类产品。Robinhood 和 SoFi 代表新一代平台，盈透证券面向活跃交易者和海外客户，嘉信理财是传统龙头。板块对市场交易热度和利率都很敏感。',
      'Online brokers pulled younger people into markets with mobile apps and zero commissions; the story now is that these users are getting richer and moving assets over from traditional brokers and banks. Revenue comes from three places: trading (stocks, options, crypto), interest on client cash and margin loans, and subscriptions and banking products. Robinhood and SoFi represent the new platforms, Interactive Brokers serves active traders and overseas clients, and Schwab is the incumbent leader. The group is sensitive to both market activity and interest rates.',
    ),
    logic: [
      tx('年轻用户收入和资产随年龄增长，账户里的钱越来越多。', 'Younger users earn and save more as they age, so their account balances keep growing.'),
      tx('平台推出退休账户、银行卡、财富管理等产品，吸引用户把资产从老牌机构转进来。', 'Platforms add retirement accounts, cards and wealth products to pull assets away from incumbents.'),
      tx('资产越多，利息收入和融资收入越多；交易越活跃，交易收入越多。', 'More assets mean more interest and margin income; more trading means more transaction revenue.'),
      tx('平台成本相对固定，收入增长大部分转化为利润，经营杠杆高。', 'Platform costs are fairly fixed, so most revenue growth drops to profit.'),
      tx('加密、期权、预测市场等新产品打开增量，但也让收入更依赖市场情绪。', 'Crypto, options and prediction markets add growth but make revenue more dependent on market mood.'),
    ],
    chain: {
      upstream: [
        { id: 'venues', label: tx('交易所与做市商', 'Exchanges & market makers'), role: tx('撮合成交，做市商为订单流付费', 'Match trades; market makers pay for order flow'), stocks: ['105.CME'] },
        { id: 'rates', label: tx('利率与客户现金', 'Rates & client cash'), role: tx('客户闲置现金和融资利息是主要利润来源', 'Interest on idle cash and margin loans is a key profit source') },
      ],
      core: [
        { id: 'apps', label: tx('新一代交易 App', 'App-based brokers'), role: tx('零佣金、移动优先，向银行和财富管理扩张', 'Zero-commission, mobile-first, expanding into banking and wealth'), stocks: ['105.HOOD', '105.SOFI'] },
        { id: 'pro', label: tx('专业与全球券商', 'Pro & global brokers'), role: tx('低成本、多市场，面向活跃交易者和海外客户', 'Low-cost, multi-market, for active traders and overseas clients'), stocks: ['105.IBKR'] },
        { id: 'incumbent', label: tx('传统券商龙头', 'Incumbent brokers'), role: tx('资产规模大，靠利息和资管费赚钱', 'Huge asset base earning interest and advisory fees'), stocks: ['106.SCHW'] },
      ],
      downstream: [
        { id: 'products', label: tx('期权、退休与银行产品', 'Options, retirement & banking'), role: tx('提高每个用户的收入和黏性', 'Raise revenue and stickiness per user') },
        { id: 'crypto', label: tx('加密交易', 'Crypto trading'), role: tx('在股票之外提供币交易，收入弹性大', 'Crypto alongside stocks, with volatile revenue'), theme: 'crypto' },
      ],
      demand: [
        { id: 'young', label: tx('年轻散户', 'Younger retail investors'), role: tx('资产在增长，正在形成长期理财习惯', 'Growing assets and forming long-term habits') },
        { id: 'active', label: tx('活跃交易者', 'Active traders'), role: tx('交易频繁，贡献大部分交易收入', 'Trade often and drive most transaction revenue') },
      ],
      edges: [
        { from: 'venues', to: 'apps', label: tx('订单流付费', 'Payment for order flow') },
        { from: 'rates', to: 'incumbent', label: tx('利息收入', 'Interest income') },
        { from: 'apps', to: 'products', label: tx('产品扩张', 'Product expansion') },
        { from: 'apps', to: 'crypto', label: tx('零售交易入口', 'Retail access') },
        { from: 'products', to: 'young', label: tx('资产迁入', 'Asset transfers') },
        { from: 'crypto', to: 'active', label: tx('高频交易', 'Frequent trading') },
        { from: 'pro', to: 'active', label: tx('低成本多市场', 'Low-cost, multi-market') },
      ],
    },
    drivers: [
      tx('客户资产持续净流入，尤其是从传统机构转入。', 'Steady net inflows of client assets, especially transfers from incumbents.'),
      tx('股票、期权和加密交易活跃度提升。', 'Higher trading activity in stocks, options and crypto.'),
      tx('订阅会员、银行卡、退休账户等产品提高每用户收入。', 'Subscriptions, cards and retirement accounts lift revenue per user.'),
      tx('国际扩张和代币化股票等新业务。', 'International expansion and new lines such as tokenized stocks.'),
    ],
    risks: [
      tx('市场转冷时交易量下滑，交易收入波动大。', 'Trading volume falls when markets cool, making transaction revenue volatile.'),
      tx('降息直接压缩客户现金和融资的利息收入。', 'Rate cuts directly shrink interest on client cash and margin.'),
      tx('订单流付费、预测市场、加密等业务面临监管变化。', 'Order-flow payments, prediction markets and crypto face regulatory change.'),
      tx('传统券商降价、加大数字化投入，竞争加剧。', 'Incumbents cutting prices and investing in digital raise competition.'),
    ],
    watch: [
      tx('每月公布的客户资产、净存入和融资余额', 'Monthly client assets, net deposits and margin balances'),
      tx('日均成交笔数（DARTs）和期权、加密交易量', 'Daily average revenue trades (DARTs) and options and crypto volumes'),
      tx('付费会员数和每用户平均收入', 'Paid subscribers and average revenue per user'),
      tx('美联储利率路径', 'The Federal Reserve’s rate path'),
      tx('SEC 对订单流和新产品的监管动向', 'SEC actions on order flow and new products'),
    ],
  },

  crypto: {
    updated: '2026-12-24',
    summary: tx(
      '加密相关股票本质上是比特币价格和交易活跃度的杠杆：币价涨、交易量大，交易所佣金就涨，持币公司和矿企的资产也跟着涨。美国监管从对抗转向立规则，现货 ETF 让传统资金更容易进入，这是近年最大的变化。Coinbase 的收入正从交易佣金扩展到托管、质押和稳定币分成；不少矿企则把电力和机房转租给 AI 算力客户。整个板块仍高度依赖币价周期。',
      'Crypto stocks are essentially leveraged bets on bitcoin prices and trading activity: when prices and volumes rise, exchange fees rise, and the assets of holders and miners climb too. US regulation has shifted from confrontation to rule-setting, and spot ETFs make it easier for traditional money to come in — the biggest change of recent years. Coinbase is broadening from trading fees into custody, staking and stablecoin revenue, while many miners are leasing their power and sites to AI computing customers. The whole group still rides the crypto price cycle.',
    ),
    logic: [
      tx('币价上涨吸引更多用户和资金入场。', 'Rising coin prices draw in more users and money.'),
      tx('交易更活跃，交易所和券商的佣金收入随之增长。', 'More trading lifts commission revenue at exchanges and brokers.'),
      tx('现货 ETF 和监管明朗让机构更容易配置，托管和衍生品需求增加。', 'Spot ETFs and clearer rules make it easier for institutions to invest, raising custody and derivatives demand.'),
      tx('持币公司和矿企的资产随币价重估，股价波动往往比币价更大。', 'Holders and miners are revalued with coin prices, and their shares often swing more than the coins.'),
      tx('币价下跌时上述链条反向运行，跌幅同样被放大。', 'When prices fall the chain runs in reverse, and losses are amplified too.'),
    ],
    chain: {
      upstream: [
        { id: 'power', label: tx('电力与矿机', 'Power & mining rigs'), role: tx('挖矿成本主要是电费', 'Electricity is the main mining cost'), theme: 'power-producers' },
      ],
      core: [
        { id: 'miners', label: tx('比特币矿企', 'Bitcoin miners'), role: tx('收入跟币价和全网算力走，部分转型做 AI 机房', 'Revenue tracks price and network difficulty; some pivot to AI hosting'), stocks: ['105.MARA', '105.RIOT'] },
        { id: 'exchange', label: tx('加密交易所', 'Crypto exchanges'), role: tx('交易佣金、托管、质押和稳定币分成', 'Trading fees, custody, staking and stablecoin revenue'), stocks: ['105.COIN'] },
        { id: 'treasury', label: tx('持币公司', 'Bitcoin-treasury companies'), role: tx('融资买币，股价相当于带杠杆的比特币', 'Raise money to buy bitcoin; shares act like leveraged bitcoin'), stocks: ['105.MSTR'] },
      ],
      downstream: [
        { id: 'brokers', label: tx('零售券商', 'Retail brokers'), role: tx('在股票之外提供加密交易', 'Offer crypto alongside stocks'), stocks: ['105.HOOD'], theme: 'online-brokers' },
        { id: 'futures', label: tx('期货交易所', 'Futures exchanges'), role: tx('受监管的比特币期货和期权', 'Regulated bitcoin futures and options'), stocks: ['105.CME'] },
        { id: 'stable', label: tx('稳定币', 'Stablecoins'), role: tx('链上交易的结算货币', 'The settlement currency for on-chain trading'), stocks: ['106.CRCL'], theme: 'stablecoins' },
      ],
      demand: [
        { id: 'retail', label: tx('散户与交易者', 'Retail & traders'), role: tx('交易量的主要来源，情绪驱动', 'Main source of volume, driven by sentiment') },
        { id: 'inst', label: tx('ETF 与机构', 'ETFs & institutions'), role: tx('把传统资金带进来，需要托管和对冲', 'Bring in traditional money; need custody and hedging') },
      ],
      edges: [
        { from: 'power', to: 'miners', label: tx('电力供应', 'Power supply') },
        { from: 'miners', to: 'exchange', label: tx('卖出新币', 'Sell new coins') },
        { from: 'exchange', to: 'stable', label: tx('稳定币分成', 'Stablecoin revenue') },
        { from: 'exchange', to: 'inst', label: tx('ETF 托管', 'ETF custody') },
        { from: 'futures', to: 'inst', label: tx('对冲工具', 'Hedging tools') },
        { from: 'brokers', to: 'retail', label: tx('交易入口', 'Trading access') },
        { from: 'inst', to: 'treasury', label: tx('资金流入推高币价', 'Inflows lift coin prices') },
      ],
    },
    drivers: [
      tx('比特币价格上涨和交易活跃度回升。', 'Rising bitcoin prices and trading activity.'),
      tx('美国监管走向明确，合规业务空间扩大。', 'Clearer US rules widen room for compliant businesses.'),
      tx('现货 ETF 持续吸引机构和财富管理资金。', 'Spot ETFs keep drawing institutional and wealth-management money.'),
      tx('收入多元化：托管、质押、稳定币、衍生品，以及矿企转做 AI 机房。', 'Diversification into custody, staking, stablecoins, derivatives and miners’ AI hosting.'),
    ],
    risks: [
      tx('币价大跌时交易量和收入同步萎缩。', 'Volumes and revenue shrink together when prices crash.'),
      tx('交易所被盗或行业暴雷打击信心。', 'Exchange hacks or industry blowups damage trust.'),
      tx('持币公司靠融资买币，币价下跌时溢价消失、压力加倍。', 'Treasury companies depend on financing; in downturns their premium vanishes and pressure doubles.'),
      tx('比特币减半和全网算力上升压缩矿企利润。', 'Halvings and rising network hashrate squeeze miner margins.'),
    ],
    watch: [
      tx('比特币价格和现货 ETF 资金流向', 'Bitcoin price and spot-ETF flows'),
      tx('交易所现货交易量和零售用户活跃度', 'Exchange spot volume and retail user activity'),
      tx('Coinbase 订阅与服务收入占比', 'Share of subscription and services revenue at Coinbase'),
      tx('持币公司股价相对所持比特币价值的溢价', 'Treasury companies’ share-price premium over their bitcoin holdings'),
      tx('矿企的 AI 机房租约签订进展', 'Miners’ progress signing AI hosting leases'),
    ],
  },

  stablecoins: {
    updated: '2026-12-24',
    summary: tx(
      '稳定币是和美元一比一挂钩、在区块链上流通的数字货币。发行方把用户的钱投在短期国债和现金上赚利息，所以收入主要取决于流通规模和利率。美国已建立联邦稳定币监管框架，合规发行方（Circle）和主要流通渠道（Coinbase）最直接受益；Visa、Mastercard、PayPal 在把稳定币接入结算和跨境支付，既是机会也可能被分流。',
      'Stablecoins are dollar-pegged digital currencies that move on blockchains. Issuers invest user funds in short-term Treasuries and cash and keep the interest, so revenue mainly depends on supply and interest rates. The US now has a federal stablecoin framework, which most directly helps compliant issuers such as Circle and major distributors such as Coinbase. Visa, Mastercard and PayPal are plugging stablecoins into settlement and cross-border payments — an opportunity that could also divert some of their business.',
    ),
    logic: [
      tx('用户用美元换稳定币，用于加密交易、跨境转账和链上结算。', 'Users swap dollars for stablecoins to trade crypto, send money abroad and settle on-chain.'),
      tx('发行方把储备投在短期国债和现金上，赚取利息。', 'Issuers hold reserves in short-term Treasuries and cash and earn interest.'),
      tx('收入约等于流通规模乘以利率，再分一部分给分销渠道。', 'Revenue is roughly supply times rates, with part shared with distributors.'),
      tx('监管明确后，银行、支付公司和企业更愿意使用，流通规模有望继续扩大。', 'Clear rules make banks, payment firms and businesses more willing to use them, supporting further growth.'),
    ],
    chain: {
      upstream: [
        { id: 'reserves', label: tx('短期国债与现金', 'T-bills & cash'), role: tx('储备的利息是发行方的主要收入', 'Interest on reserves is the issuer’s main income') },
        { id: 'chains', label: tx('公链与托管银行', 'Blockchains & custodian banks'), role: tx('稳定币运行的网络和储备的保管方', 'The networks coins run on and the banks holding reserves') },
      ],
      core: [
        { id: 'issuer', label: tx('稳定币发行方', 'Stablecoin issuers'), role: tx('按监管要求足额储备、发行和赎回', 'Issue and redeem against full reserves under regulation'), stocks: ['106.CRCL'] },
      ],
      downstream: [
        { id: 'exchange', label: tx('加密交易所', 'Crypto exchanges'), role: tx('最大的流通场景，分走部分利息', 'The largest venue; takes a share of interest'), stocks: ['105.COIN'], theme: 'crypto' },
        { id: 'payments', label: tx('支付网络与钱包', 'Payment networks & wallets'), role: tx('用稳定币做结算和跨境支付', 'Use stablecoins for settlement and cross-border payments'), stocks: ['106.V', '106.MA', '105.PYPL'] },
      ],
      demand: [
        { id: 'traders', label: tx('链上交易者', 'On-chain traders'), role: tx('交易和抵押用的美元', 'Dollars for trading and collateral') },
        { id: 'payers', label: tx('汇款与企业结算', 'Remittances & business settlement'), role: tx('7×24 小时、即时到账的美元', 'Dollars that move instantly, around the clock') },
      ],
      edges: [
        { from: 'reserves', to: 'issuer', label: tx('利息收入', 'Interest income') },
        { from: 'chains', to: 'issuer', label: tx('发行网络与托管', 'Rails & custody') },
        { from: 'issuer', to: 'exchange', label: tx('发行流通', 'Distribution') },
        { from: 'issuer', to: 'payments', label: tx('结算合作', 'Settlement partnerships') },
        { from: 'exchange', to: 'traders', label: tx('交易与抵押', 'Trading & collateral') },
        { from: 'payments', to: 'payers', label: tx('支付结算', 'Payments') },
        { from: 'exchange', to: 'issuer', label: tx('分走部分利息', 'Takes a share of interest') },
      ],
    },
    drivers: [
      tx('联邦监管框架落地，合规稳定币更受信任。', 'A federal framework makes compliant stablecoins more trusted.'),
      tx('跨境支付和企业结算开始采用稳定币。', 'Cross-border payments and business settlement start adopting stablecoins.'),
      tx('加密交易活跃时，稳定币需求同步增加。', 'Active crypto trading lifts stablecoin demand.'),
      tx('支付公司和银行接入，扩大分销渠道。', 'Payment firms and banks joining widen distribution.'),
    ],
    risks: [
      tx('降息直接减少发行方的利息收入。', 'Rate cuts directly reduce issuers’ interest income.'),
      tx('分销渠道分走大部分利息，发行方利润率受限。', 'Distributors take much of the interest, capping issuer margins.'),
      tx('银行、科技和支付公司推出自有稳定币，竞争加剧。', 'Banks, tech and payment firms launching their own coins intensify competition.'),
      tx('脱锚、储备或合规问题可能引发挤兑。', 'A depeg or reserve and compliance problems could trigger runs.'),
    ],
    watch: [
      tx('主要稳定币的流通规模和份额变化', 'Supply and share shifts among major stablecoins'),
      tx('美联储利率路径', 'The Federal Reserve’s rate path'),
      tx('发行方与分销渠道的利息分成条款', 'Interest-sharing terms between issuers and distributors'),
      tx('支付公司和银行的稳定币结算业务落地', 'Stablecoin settlement launches at payment firms and banks'),
      tx('稳定币监管细则的实施进度', 'Implementation of detailed stablecoin rules'),
    ],
  },

  // ───────────── 数字娱乐与体验 ─────────────
  gaming: {
    updated: '2026-12-24',
    summary: tx(
      '游戏行业靠爆款和长线运营赚钱：大作发行带来收入高峰，持续更新的在线游戏和游戏内消费提供稳定现金流。Take-Two 的核心看点是重磅大作的发行节奏，Roblox 代表用户创作平台，看用户时长和付费，Unity 提供开发引擎和广告工具。行业整体增速已经放缓，增量来自更长的游戏生命周期、新兴市场和移动端；AI 能降低开发成本，但也可能让内容供给更泛滥。',
      'Games make money from hits and live operations: big releases create revenue spikes, while continuously updated online games and in-game spending provide steady cash. Take-Two hinges on its blockbuster release schedule, Roblox represents user-created platforms where engagement and spending matter, and Unity supplies the engine and ad tools. Industry growth has slowed, with gains coming from longer game lifecycles, emerging markets and mobile. AI can cut development costs but may also flood the market with content.',
    ),
    logic: [
      tx('爆款大作发行后短期内带来大量收入，并带动后续多年的在线收入。', 'A blockbuster earns heavily at launch and drives years of online revenue after.'),
      tx('在线运营和游戏内购把一次性收入变成持续收入。', 'Live service and in-game purchases turn one-off sales into recurring revenue.'),
      tx('用户创作平台把内容生产交给玩家，规模越大内容越多、黏性越强。', 'User-created platforms hand content creation to players; scale brings more content and stickier users.'),
      tx('主机、应用商店和 PC 平台抽成，买量广告也是大笔支出，二者决定发行商的利润率。', 'Console, app-store and PC platform fees plus user-acquisition ads largely set publisher margins.'),
    ],
    chain: {
      upstream: [
        { id: 'engines', label: tx('游戏引擎', 'Game engines'), role: tx('开发游戏的基础软件，也做广告变现', 'Core software for building games, plus ad monetization'), stocks: ['106.U'] },
        { id: 'chips', label: tx('图形芯片', 'Graphics chips'), role: tx('PC 和主机的画面算力', 'Graphics power for PCs and consoles'), stocks: ['105.NVDA', '105.AMD'] },
      ],
      core: [
        { id: 'publishers', label: tx('游戏发行商', 'Publishers'), role: tx('大作与长线运营的在线游戏', 'Blockbusters and live-service games'), stocks: ['105.TTWO'] },
        { id: 'ugc', label: tx('用户创作平台', 'User-created platforms'), role: tx('玩家自己做游戏，平台分成', 'Players build games; the platform takes a share'), stocks: ['106.RBLX'] },
      ],
      downstream: [
        { id: 'console', label: tx('主机与 PC 平台', 'Consoles & PC stores'), role: tx('硬件加商店抽成', 'Hardware plus store commissions'), stocks: ['106.SONY', '105.MSFT'] },
        { id: 'mobile', label: tx('移动应用商店', 'Mobile app stores'), role: tx('手游的主要分发和支付渠道', 'Main distribution and payment channel for mobile games'), stocks: ['105.AAPL', '105.GOOGL'] },
        { id: 'ads', label: tx('买量广告平台', 'User-acquisition ads'), role: tx('游戏获取新玩家的主要渠道', 'Where games buy new players'), stocks: ['105.APP'], theme: 'digital-ads' },
      ],
      demand: [
        { id: 'players', label: tx('玩家付费与时长', 'Player spending & time'), role: tx('买断、内购、订阅和广告', 'Purchases, in-game items, subscriptions and ads') },
      ],
      edges: [
        { from: 'engines', to: 'publishers', label: tx('开发工具', 'Dev tools') },
        { from: 'chips', to: 'console', label: tx('硬件算力', 'Hardware') },
        { from: 'publishers', to: 'console', label: tx('上架发行', 'Release') },
        { from: 'ugc', to: 'mobile', label: tx('移动端分发', 'Mobile distribution') },
        { from: 'publishers', to: 'ads', label: tx('买量获客', 'Buy users') },
        { from: 'console', to: 'players', label: tx('销售与订阅', 'Sales & subscriptions') },
        { from: 'mobile', to: 'players', label: tx('下载与内购', 'Downloads & purchases') },
      ],
    },
    drivers: [
      tx('重磅大作发行带来的收入高峰。', 'Revenue spikes from blockbuster releases.'),
      tx('在线运营游戏的内购和订阅收入持续增长。', 'Steady growth in in-game and subscription revenue from live games.'),
      tx('用户创作平台的时长、付费和广告收入提升。', 'Rising engagement, spending and ad revenue on user-created platforms.'),
      tx('AI 工具降低美术和开发成本。', 'AI tools lowering art and development costs.'),
    ],
    risks: [
      tx('大作延期会让收入和利润预期大幅后移。', 'Delays to big releases push revenue and profit expectations out.'),
      tx('开发成本持续上升，单款游戏失败代价很大。', 'Rising development costs make a single flop very expensive.'),
      tx('用户创作平台面临儿童安全和内容监管压力。', 'User-created platforms face child-safety and content regulation.'),
      tx('应用商店抽成规则和主机价格的变化。', 'Changes in app-store fee rules and console pricing.'),
    ],
    watch: [
      tx('重点大作的发行日期和首发销量', 'Release dates and launch sales of major titles'),
      tx('Roblox 的日活用户、用户时长和预订收入', 'Roblox daily users, engagement hours and bookings'),
      tx('在线运营收入占比和玩家留存', 'Share of live-service revenue and player retention'),
      tx('新一代主机的发布节奏和销量', 'Timing and sales of next-generation consoles'),
      tx('应用商店支付规则的诉讼和监管进展', 'Litigation and regulation over app-store payment rules'),
    ],
  },

  streaming: {
    updated: '2026-12-24',
    summary: tx(
      '流媒体已经从烧钱抢用户进入赚钱阶段：头部平台靠提价、打击共享账号、广告套餐和体育直播提高收入，内容投入趋于理性。Netflix 是规模和利润最好的视频平台，Spotify 在音乐上靠提价和有声内容改善利润，迪士尼把流媒体和乐园、体育一起经营。行业在整合，小平台可能被并购或打包，竞争焦点转向体育版权和广告。',
      'Streaming has moved from spending to win users to making money: leading platforms grow revenue through price increases, password-sharing crackdowns, ad tiers and live sports, while content spending becomes more disciplined. Netflix is the video platform with the best scale and margins, Spotify is improving music margins with price rises and audio content, and Disney runs streaming alongside parks and sports. The industry is consolidating, smaller services may be acquired or bundled, and competition is shifting to sports rights and advertising.',
    ),
    logic: [
      tx('订阅用户规模大了以后，平台有能力定期提价，流失不明显。', 'Once subscriber bases are large, platforms can raise prices regularly without much churn.'),
      tx('广告套餐用低价吸引新用户，再靠广告收入补回来，打开第二条增长线。', 'Ad tiers attract new users at lower prices and make it back through ads, a second growth line.'),
      tx('内容成本相对固定，用户和收入增长让利润率逐步提高。', 'Content costs are fairly fixed, so user and revenue growth lift margins over time.'),
      tx('体育直播是传统电视最后的阵地，转到流媒体后会进一步拉动订阅和广告。', 'Live sports, the last stronghold of traditional TV, further lift subscriptions and ads as they move to streaming.'),
    ],
    chain: {
      upstream: [
        { id: 'rights', label: tx('影视制作与体育版权', 'Studios & sports rights'), role: tx('内容授权和赛事转播权，成本最大的一块', 'Licensed content and broadcast rights — the biggest cost'), stocks: ['105.CMCSA'] },
        { id: 'cloud', label: tx('云与内容分发网络', 'Cloud & CDN'), role: tx('视频存储、转码和传输', 'Video storage, encoding and delivery'), stocks: ['105.AMZN'], theme: 'cloud-computing' },
      ],
      core: [
        { id: 'video', label: tx('视频流媒体', 'Video streaming'), role: tx('会员订阅加广告，体育直播是新战场', 'Subscriptions plus ads; live sports are the new battleground'), stocks: ['105.NFLX', '106.DIS'] },
        { id: 'music', label: tx('音乐与音频', 'Music & audio'), role: tx('订阅为主，靠提价和有声书、播客扩张', 'Mainly subscriptions, growing via price rises, audiobooks and podcasts'), stocks: ['106.SPOT'] },
      ],
      downstream: [
        { id: 'devices', label: tx('智能电视与设备系统', 'Smart TVs & device platforms'), role: tx('用户打开应用的入口，参与分成', 'The gateway users open apps from; takes a share'), stocks: ['105.AAPL', '105.GOOGL'] },
        { id: 'adtech', label: tx('联网电视广告', 'Connected-TV ads'), role: tx('程序化购买广告套餐的库存', 'Programmatic buying of ad-tier inventory'), stocks: ['105.TTD'], theme: 'digital-ads' },
      ],
      demand: [
        { id: 'subs', label: tx('订阅用户', 'Subscribers'), role: tx('按月付费，对价格和内容敏感', 'Pay monthly; sensitive to price and content') },
        { id: 'advertisers', label: tx('品牌广告主', 'Brand advertisers'), role: tx('预算从传统电视转向流媒体', 'Shifting budgets from linear TV to streaming') },
      ],
      edges: [
        { from: 'rights', to: 'video', label: tx('授权与转播权', 'Licensing & rights') },
        { from: 'cloud', to: 'video', label: tx('视频传输', 'Delivery') },
        { from: 'video', to: 'devices', label: tx('应用分发', 'App distribution') },
        { from: 'music', to: 'devices', label: tx('应用分发', 'App distribution') },
        { from: 'video', to: 'adtech', label: tx('广告库存', 'Ad inventory') },
        { from: 'devices', to: 'subs', label: tx('订阅付费', 'Subscriptions') },
        { from: 'advertisers', to: 'adtech', label: tx('电视预算迁移', 'TV budgets move over') },
      ],
    },
    drivers: [
      tx('定期提价和打击共享账号提高每用户收入。', 'Regular price increases and password-sharing crackdowns lift revenue per user.'),
      tx('广告套餐用户增长，电视广告预算向流媒体迁移。', 'Ad-tier growth as TV ad budgets shift to streaming.'),
      tx('体育直播和直播活动带来新用户和高价广告。', 'Live sports and events bring new users and premium ads.'),
      tx('行业整合减少竞争，内容支出趋于理性。', 'Consolidation reduces competition and disciplines content spending.'),
    ],
    risks: [
      tx('提价过度或消费降级导致用户流失。', 'Overpricing or consumer trade-down drives cancellations.'),
      tx('体育版权竞价推高成本，侵蚀利润。', 'Bidding wars for sports rights raise costs and eat into profit.'),
      tx('短视频和用户创作内容抢走观看时长。', 'Short video and user-created content take viewing time.'),
      tx('AI 生成内容可能降低内容门槛，冲击版权价值。', 'AI-generated content may lower barriers and erode the value of libraries.'),
    ],
    watch: [
      tx('提价后的用户流失率和净增用户', 'Churn and net adds after price increases'),
      tx('广告套餐用户规模和广告收入增速', 'Ad-tier user base and ad revenue growth'),
      tx('主要体育赛事版权的归属和价格', 'Who wins major sports rights and at what price'),
      tx('平台利润率和内容支出变化', 'Platform margins and content spending'),
      tx('媒体公司的并购和打包合作', 'Media mergers and bundling deals'),
    ],
  },

  travel: {
    updated: '2026-12-24',
    summary: tx(
      '旅游出行已走完疫情后的报复性复苏，进入稳定增长阶段，关键看消费者是否继续把钱花在体验上。在线旅游平台（Booking、Expedia、Airbnb）赚撮合佣金和广告，资产轻、现金流好；邮轮、酒店、航空是重资产，经营杠杆大，景气时利润弹性高、下行时跌得也狠。AI 助手可能改变人们搜索和预订旅行的入口，是平台面临的新变量。',
      'Travel has finished its post-pandemic rebound and settled into steady growth; the key question is whether consumers keep spending on experiences. Online travel platforms such as Booking, Expedia and Airbnb earn commissions and ad revenue with light assets and strong cash flow. Cruises, hotels and airlines are asset-heavy with high operating leverage: profits jump in good times and fall hard in bad ones. AI assistants could change where people search for and book trips, a new variable for the platforms.',
    ),
    logic: [
      tx('消费者越来越愿意为旅行和体验花钱，中高收入群体尤其明显。', 'Consumers, especially higher earners, keep prioritizing travel and experiences.'),
      tx('在线平台聚集流量和供给，靠佣金和广告变现，规模效应强。', 'Online platforms aggregate demand and supply and earn commissions and ads, with strong scale effects.'),
      tx('邮轮、酒店、航空的成本相对固定，上座率和价格的小幅提升会放大利润。', 'Cruise, hotel and airline costs are fairly fixed, so small gains in occupancy and price magnify profit.'),
      tx('旅行需求对经济、油价和突发事件敏感，周期性明显。', 'Travel demand is sensitive to the economy, fuel prices and shocks, making it cyclical.'),
    ],
    chain: {
      upstream: [
        { id: 'hotels', label: tx('酒店集团', 'Hotel groups'), role: tx('靠品牌和会员体系收管理费、加盟费', 'Earn management and franchise fees from brands and loyalty'), stocks: ['105.MAR', '105.HLT'] },
        { id: 'airlines', label: tx('航空公司', 'Airlines'), role: tx('受油价和运力影响大', 'Heavily exposed to fuel and capacity') },
      ],
      core: [
        { id: 'ota', label: tx('在线旅游平台', 'Online travel agencies'), role: tx('酒店、机票、租车一站式预订', 'One-stop booking for hotels, flights and cars'), stocks: ['105.BKNG', '105.EXPE'] },
        { id: 'rentals', label: tx('短租平台', 'Short-term rentals'), role: tx('民宿和整套房源，扩展到体验服务', 'Homes and apartments, expanding into experiences'), stocks: ['105.ABNB'] },
        { id: 'cruise', label: tx('邮轮', 'Cruise lines'), role: tx('重资产、高经营杠杆', 'Asset-heavy with high operating leverage'), stocks: ['106.RCL', '106.CCL'] },
      ],
      downstream: [
        { id: 'search', label: tx('搜索与 AI 助手', 'Search & AI assistants'), role: tx('旅行规划的流量入口，可能被 AI 改写', 'Where trips start; AI may reshape it'), stocks: ['105.GOOGL'], theme: 'digital-ads' },
        { id: 'rides', label: tx('网约车', 'Ride-hailing'), role: tx('到达目的地后的出行', 'Getting around at the destination'), stocks: ['106.UBER'], theme: 'autonomous-driving' },
      ],
      demand: [
        { id: 'travelers', label: tx('旅客', 'Travelers'), role: tx('休闲和商务出行，看收入和消费信心', 'Leisure and business trips, driven by income and confidence') },
      ],
      edges: [
        { from: 'hotels', to: 'ota', label: tx('房源分销', 'Room distribution') },
        { from: 'airlines', to: 'ota', label: tx('机票分销', 'Ticket distribution') },
        { from: 'ota', to: 'search', label: tx('买流量', 'Buy traffic') },
        { from: 'rentals', to: 'search', label: tx('买流量', 'Buy traffic') },
        { from: 'search', to: 'travelers', label: tx('搜索与预订', 'Search & book') },
        { from: 'cruise', to: 'travelers', label: tx('直接预订', 'Direct booking') },
        { from: 'rides', to: 'travelers', label: tx('目的地出行', 'Local trips') },
      ],
    },
    drivers: [
      tx('消费者持续把预算向旅行和体验倾斜。', 'Consumers keep shifting budgets toward travel and experiences.'),
      tx('平台的会员、广告和另类住宿业务带来增量。', 'Loyalty programs, ads and alternative stays add growth at platforms.'),
      tx('邮轮新船投放和票价提升带动利润增长。', 'New ships and higher fares lift cruise profits.'),
      tx('国际长途旅行仍在扩张。', 'International long-haul travel is still expanding.'),
    ],
    risks: [
      tx('经济放缓或失业上升，可选消费首当其冲。', 'A slowdown or rising unemployment hits discretionary spending first.'),
      tx('AI 助手绕过平台直接预订，削弱平台的流量优势。', 'AI assistants booking directly could weaken platforms’ traffic advantage.'),
      tx('油价上涨压缩航空和邮轮利润。', 'Higher fuel costs squeeze airline and cruise margins.'),
      tx('地缘冲突、疫情和城市短租监管冲击出行和供给。', 'Geopolitical conflict, outbreaks and city rules on short-term rentals disrupt travel and supply.'),
    ],
    watch: [
      tx('在线平台的间夜量和总预订额增速', 'Room nights and gross bookings growth at platforms'),
      tx('酒店每间可售房收入（RevPAR）', 'Hotel revenue per available room (RevPAR)'),
      tx('邮轮的预订曲线和船票价格', 'Cruise booking curves and ticket pricing'),
      tx('平台与 AI 助手的预订合作进展', 'Booking partnerships between platforms and AI assistants'),
      tx('消费者信心和可选消费数据', 'Consumer confidence and discretionary spending data'),
    ],
  },
}
