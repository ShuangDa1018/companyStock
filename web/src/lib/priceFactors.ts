import type { Text } from './stocks'

/**
 * “股价受什么影响”理论页的内容。
 * 框架：股价 = 每股收益 × 市盈率。所有因素要么改变盈利（E），要么改变估值倍数（P/E），
 * 短期里还有资金和情绪让价格偏离两者。每个因素标出作用渠道和起作用的时间尺度。
 */

/** 作用渠道：改变盈利 / 改变估值 / 改变资金和情绪 */
export type Channel = 'earnings' | 'valuation' | 'flow'
/** 起作用的时间尺度：几天到几周 / 几个季度 / 几年 */
export type Horizon = 'short' | 'mid' | 'long'

export type Factor = {
  id: string
  title: Text
  summary: Text
  detail: Text[]
  /** 例子：一句真实或典型的情形 */
  example?: Text
  channel: Channel[]
  horizon: Horizon[]
  /** 站内哪里能看到这个因素的数据 */
  see?: { to: string; label: Text }
}

export type FactorSection = { id: string; title: Text; intro: Text; factors: Factor[] }

const tx = (zh: string, en: string): Text => ({ zh, en })

export const CHANNEL_TEXT: Record<Channel, Text> = {
  earnings: tx('影响盈利', 'Earnings'),
  valuation: tx('影响估值', 'Valuation'),
  flow: tx('影响资金', 'Flows'),
}

export const HORIZON_TEXT: Record<Horizon, Text> = {
  short: tx('短期', 'Short term'),
  mid: tx('中期', 'Medium term'),
  long: tx('长期', 'Long term'),
}

/** 页首的时间尺度说明：越短越看资金和情绪，越长越看盈利 */
export const HORIZONS: { id: Horizon; span: Text; main: Text }[] = [
  { id: 'short', span: tx('几天到几周', 'Days to weeks'), main: tx('资金、情绪、新闻事件', 'Flows, sentiment and news') },
  { id: 'mid', span: tx('几个季度', 'A few quarters'), main: tx('业绩与预期的差距、利率', 'Results versus expectations, interest rates') },
  { id: 'long', span: tx('几年', 'Years'), main: tx('盈利增长和资本回报', 'Earnings growth and return on capital') },
]

const SAMPLE = '/c/105.AAPL'

export const FACTOR_SECTIONS: FactorSection[] = [
  {
    id: 'basics',
    title: tx('股价怎么定', 'How a price is set'),
    intro: tx('先有框架，再看具体因素。', 'The framework first, then the individual factors.'),
    factors: [
      {
        id: 'eps-pe',
        title: tx('股价 = 每股收益 × 市盈率', 'Price = EPS × P/E'),
        summary: tx('所有因素最终都通过这两项之一起作用。', 'Every factor works through one of these two terms.'),
        detail: [
          tx(
            '每股收益（E）是公司赚了多少钱，市盈率（P/E）是市场愿意为每 1 元利润付多少钱。前者由经营决定，后者由利率、增长预期和风险偏好决定。',
            'Earnings per share (E) is what the company earns; the P/E multiple is what the market will pay for each dollar of it. Operations drive the first; interest rates, growth expectations and risk appetite drive the second.',
          ),
          tx(
            '同样是涨 20%，可能是利润涨了 20%、估值不变，也可能是利润没动、估值从 25 倍升到 30 倍。前一种更扎实，后一种更容易回吐。',
            'A 20% gain can come from earnings up 20% at a steady multiple, or flat earnings with the multiple rising from 25x to 30x. The first is sturdier; the second is easier to give back.',
          ),
        ],
        channel: ['earnings', 'valuation'],
        horizon: ['long'],
      },
      {
        id: 'expectations',
        title: tx('涨跌来自预期差', 'Moves come from surprises'),
        summary: tx(
          '股价已经反映了市场的预期，只有超出或低于预期的部分才会推动价格。',
          'The price already reflects expectations; only the gap versus them moves it.',
        ),
        detail: [
          tx(
            '好消息不一定涨。如果市场预期营收增长 30%，公司交出 25%，即使增长很快，股价也可能下跌。反过来，坏公司“没那么坏”也会涨。',
            'Good news does not guarantee a rise. If the market expects 30% revenue growth and the company delivers 25%, the stock can fall despite strong growth. Conversely, a weak company that is “less bad” can rally.',
          ),
          tx(
            '所以看一个因素，要问的是“这件事市场知道吗、已经算进去多少”，而不只是“这件事是好是坏”。',
            'So for any factor, ask “does the market already know, and how much is priced in?”, not just “is this good or bad?”.',
          ),
        ],
        channel: ['earnings', 'valuation'],
        horizon: ['short', 'mid'],
      },
      {
        id: 'horizon',
        title: tx('短期看资金，长期看盈利', 'Flows in the short run, earnings in the long run'),
        summary: tx('时间越长，股价越贴近盈利；时间越短，噪音越大。', 'The longer the horizon, the more price tracks earnings; the shorter, the more noise.'),
        detail: [
          tx(
            '一天的涨跌大多由大盘、资金流和新闻决定，和公司基本面关系很小。拉长到五年、十年，股价涨幅和每股收益的增长高度一致。',
            'A single day’s move is mostly market direction, flows and news, with little to do with fundamentals. Over five or ten years, share price gains line up closely with earnings-per-share growth.',
          ),
          tx('判断一个因素有多重要，先确定你关心的时间尺度。', 'To judge how much a factor matters, first decide which horizon you care about.'),
        ],
        channel: ['earnings', 'flow'],
        horizon: ['short', 'long'],
      },
    ],
  },
  {
    id: 'earnings',
    title: tx('公司基本面', 'Company fundamentals'),
    intro: tx('改变每股收益（E）的因素。', 'Factors that change earnings per share (E).'),
    factors: [
      {
        id: 'growth',
        title: tx('营收增长', 'Revenue growth'),
        summary: tx('利润的源头，也是市场给高估值的主要理由。', 'The source of profit and the main reason markets pay high multiples.'),
        detail: [
          tx(
            '营收增长来自卖得更多（量）或卖得更贵（价）。量的增长看行业空间和市场份额，价的增长看定价权。',
            'Revenue grows by selling more (volume) or charging more (price). Volume depends on market size and share; price depends on pricing power.',
          ),
          tx(
            '增速的变化往往比增速本身更重要：从 40% 放缓到 20%，股价常常承压。',
            'Changes in growth matter more than the level: slowing from 40% to 20% often weighs on the stock.',
          ),
        ],
        channel: ['earnings', 'valuation'],
        horizon: ['mid', 'long'],
        see: { to: `${SAMPLE}#finance`, label: tx('公司页「盈利与成长」', 'Company page: Profit & growth') },
      },
      {
        id: 'margins',
        title: tx('利润率', 'Profit margins'),
        summary: tx('同样的营收，能留下多少利润。', 'How much profit stays from the same revenue.'),
        detail: [
          tx(
            '毛利率反映产品竞争力和成本，经营利润率还包含研发、销售等费用。固定成本高的公司，营收增长时利润率会快速提升（经营杠杆），下滑时也跌得快。',
            'Gross margin reflects product strength and costs; operating margin also includes R&D and selling expenses. Companies with high fixed costs see margins expand quickly when revenue grows (operating leverage) and shrink just as fast when it falls.',
          ),
        ],
        example: tx(
          '原材料涨价时，没有定价权的制造商利润率被挤压，股价往往先于财报下跌。',
          'When input costs rise, manufacturers without pricing power see margins squeezed, and the stock often falls before the report.',
        ),
        channel: ['earnings'],
        horizon: ['mid', 'long'],
      },
      {
        id: 'results',
        title: tx('财报与业绩指引', 'Earnings reports and guidance'),
        summary: tx('每季度一次的集中检验，短期波动最大的时刻之一。', 'A quarterly test and one of the biggest short-term movers.'),
        detail: [
          tx(
            '市场同时看三样：实际业绩与分析师一致预期的差距、管理层对下季度或全年的指引、以及电话会上透露的需求信号。指引往往比当季数字更重要。',
            'Markets watch three things: results versus consensus, management’s guidance for the next quarter or year, and demand signals from the call. Guidance often matters more than the quarter itself.',
          ),
          tx('大型科技股财报后单日涨跌 5%~10% 很常见。', 'Single-day moves of 5–10% after reports are common for large tech stocks.'),
        ],
        channel: ['earnings'],
        horizon: ['short', 'mid'],
      },
      {
        id: 'capital',
        title: tx('回购、分红与增发', 'Buybacks, dividends and dilution'),
        summary: tx('不改变公司赚多少，但改变每股能分到多少。', 'They do not change total profit, but change the amount per share.'),
        detail: [
          tx(
            '回购减少股本，每股收益随之上升；增发和股权激励增加股本，摊薄每股收益。分红直接把现金交给股东，稳定分红的公司更受偏好收益的资金青睐。',
            'Buybacks shrink the share count and lift EPS; new issuance and stock compensation dilute it. Dividends hand cash to shareholders, and steady payers attract income-seeking money.',
          ),
        ],
        channel: ['earnings', 'flow'],
        horizon: ['mid', 'long'],
      },
      {
        id: 'moat',
        title: tx('竞争格局与护城河', 'Competition and moat'),
        summary: tx('决定高利润能维持多久。', 'Determines how long high profits can last.'),
        detail: [
          tx(
            '品牌、网络效应、转换成本、规模和专利让对手难以抢走利润。护城河越深，市场越敢给更长期的增长假设，估值也越高。',
            'Brands, network effects, switching costs, scale and patents keep rivals from taking profits. The deeper the moat, the longer the growth runway markets will assume, and the higher the multiple.',
          ),
          tx('新对手进入或技术路线改变，可能在盈利下滑之前就压低估值。', 'A new entrant or a technology shift can cut the multiple before profits fall.'),
        ],
        channel: ['earnings', 'valuation'],
        horizon: ['long'],
        see: { to: `${SAMPLE}#business`, label: tx('公司页「主营业务」的对手', 'Company page: rivals in Business') },
      },
    ],
  },
  {
    id: 'macro',
    title: tx('宏观与政策', 'Macro and policy'),
    intro: tx('主要改变市盈率（P/E），也会影响盈利。', 'Mainly change the P/E multiple, and earnings too.'),
    factors: [
      {
        id: 'rates',
        title: tx('利率', 'Interest rates'),
        summary: tx('影响估值最大的单一宏观因素。', 'The single biggest macro driver of valuation.'),
        detail: [
          tx(
            '股票的价值是未来利润的折现。利率上升，折现率升高，未来利润在今天值得更少，市盈率下降。利润越靠后的成长股，对利率越敏感。',
            'A stock is worth its discounted future profits. Higher rates raise the discount rate, so future profits are worth less today and multiples fall. Growth stocks, whose profits lie further out, are the most sensitive.',
          ),
          tx(
            '利率还通过借贷成本影响盈利：高负债公司和地产、汽车等靠贷款消费的行业受冲击更大。',
            'Rates also hit earnings through borrowing costs: heavily indebted firms and loan-financed industries like housing and autos suffer most.',
          ),
        ],
        example: tx(
          '2022 年美联储快速加息，纳斯达克全年下跌约三分之一，主要是估值收缩，而不是盈利下滑。',
          'In 2022 the Fed raised rates rapidly and the Nasdaq fell about a third for the year, mostly from multiple compression rather than falling earnings.',
        ),
        channel: ['valuation', 'earnings'],
        horizon: ['mid'],
      },
      {
        id: 'inflation',
        title: tx('通胀', 'Inflation'),
        summary: tx('通过利率和成本两条路影响股价。', 'Works through both rates and costs.'),
        detail: [
          tx(
            '通胀高时央行倾向加息，压低估值；同时原材料和人工成本上升。能把成本转嫁给客户的公司受影响小，转嫁不了的利润率被挤压。',
            'High inflation pushes central banks to hike, compressing multiples, while raising material and labour costs. Companies that can pass costs on are shielded; those that cannot see margins squeezed.',
          ),
        ],
        channel: ['valuation', 'earnings'],
        horizon: ['mid'],
      },
      {
        id: 'cycle',
        title: tx('经济与行业周期', 'Economic and industry cycles'),
        summary: tx('周期股的盈利随经济大起大落。', 'Cyclical earnings swing with the economy.'),
        detail: [
          tx(
            '钢铁、化工、半导体、航运等行业的需求和价格随周期剧烈波动。周期股常在盈利最差、市盈率最高时见底，在盈利最好、市盈率最低时见顶，和直觉相反。',
            'Demand and prices in steel, chemicals, semiconductors and shipping swing hard with the cycle. Cyclicals often bottom when earnings are worst and P/E looks highest, and peak when earnings are best and P/E looks cheapest, the opposite of intuition.',
          ),
          tx(
            '消费必需品、公用事业等防御行业受周期影响小，经济下行时相对抗跌。',
            'Defensive sectors such as staples and utilities are less cyclical and hold up better in downturns.',
          ),
        ],
        channel: ['earnings', 'valuation'],
        horizon: ['mid', 'long'],
        see: { to: '/industry', label: tx('行业分析', 'Industry analysis') },
      },
      {
        id: 'policy',
        title: tx('政策与监管', 'Policy and regulation'),
        summary: tx('可以一夜之间改变一个行业的盈利前景。', 'Can change an industry’s outlook overnight.'),
        detail: [
          tx(
            '关税、出口管制、反垄断、补贴、行业整顿都直接改变盈利或增长空间。A 股对产业政策尤其敏感，政策支持的方向常获得更高估值。',
            'Tariffs, export controls, antitrust, subsidies and industry crackdowns change earnings or growth room directly. A-shares are especially sensitive to industrial policy, and favoured sectors often earn higher multiples.',
          ),
        ],
        example: tx(
          '美国对华芯片出口管制让相关公司直接失去部分中国收入，消息公布当天股价即下跌。',
          'US chip export controls on China cut affected companies’ Chinese revenue outright, and their shares fell on the day of the announcement.',
        ),
        channel: ['earnings', 'valuation'],
        horizon: ['short', 'long'],
      },
      {
        id: 'fx',
        title: tx('汇率', 'Exchange rates'),
        summary: tx('海外收入多的公司，换算回本币时受汇率影响。', 'Companies with large overseas revenue are hit when translating back.'),
        detail: [
          tx(
            '美元走强时，美国跨国公司的海外收入换算成美元会变少；出口型企业则相反，本币贬值利好出口。外资流向也随汇率变化。',
            'A stronger dollar shrinks US multinationals’ overseas revenue in dollar terms; exporters benefit from a weaker home currency. Foreign capital flows also follow currencies.',
          ),
        ],
        channel: ['earnings', 'flow'],
        horizon: ['mid'],
      },
    ],
  },
  {
    id: 'flow',
    title: tx('资金与情绪', 'Flows and sentiment'),
    intro: tx('短期让价格偏离基本面的力量。', 'Forces that push price away from fundamentals in the short run.'),
    factors: [
      {
        id: 'beta',
        title: tx('大盘与行业联动', 'Market and sector moves'),
        summary: tx('单只股票的日涨跌，很大一部分只是跟着大盘和行业走。', 'Much of a stock’s daily move simply follows the market and its sector.'),
        detail: [
          tx(
            'Beta 衡量股票对大盘的敏感度：Beta 为 1.5 意味着大盘涨 1% 时它平均涨 1.5%。同行业的股票往往一起涨跌，一家公司的财报会带动整个板块。',
            'Beta measures sensitivity to the market: a beta of 1.5 means the stock rises 1.5% on average when the market rises 1%. Stocks in one sector move together, and one company’s report can move the whole group.',
          ),
        ],
        channel: ['flow'],
        horizon: ['short'],
        see: { to: `${SAMPLE}#market`, label: tx('公司页「股价走势」', 'Company page: Price chart') },
      },
      {
        id: 'funds',
        title: tx('资金流向', 'Fund flows'),
        summary: tx('买的人多于卖的人，价格就涨，不管原因是什么。', 'More buyers than sellers lifts the price, whatever the reason.'),
        detail: [
          tx(
            '纳入或剔除指数会引发被动基金集中买卖；大型机构调仓、外资进出、ETF 申赎都会在短期内推高或压低价格。季度末、年末的调仓也会放大波动。',
            'Index inclusions and deletions trigger concentrated passive buying or selling; large institutional rebalancing, foreign inflows and ETF creations move prices in the short run. Quarter-end and year-end rebalancing amplifies swings.',
          ),
        ],
        channel: ['flow'],
        horizon: ['short'],
      },
      {
        id: 'narrative',
        title: tx('主题与叙事', 'Themes and narratives'),
        summary: tx('一个好故事能让整个板块的估值同时抬升。', 'A compelling story can lift a whole group’s valuation at once.'),
        detail: [
          tx(
            'AI、新能源、减肥药这类主题吸引资金集中涌入，估值往往先于盈利上涨。叙事退潮时，没有盈利兑现的公司跌得最多。',
            'Themes like AI, clean energy or weight-loss drugs pull in concentrated money, and multiples often rise ahead of earnings. When the story fades, companies without earnings to show fall the hardest.',
          ),
        ],
        channel: ['valuation', 'flow'],
        horizon: ['short', 'mid'],
        see: { to: '/sectors', label: tx('投资主题', 'Investment themes') },
      },
      {
        id: 'positioning',
        title: tx('空头与期权仓位', 'Short interest and options positioning'),
        summary: tx('仓位拥挤时，小消息也能引发大波动。', 'When positioning is crowded, small news can cause big moves.'),
        detail: [
          tx(
            '空头比例高的股票遇到利好，空头被迫回补，可能出现“逼空”急涨。期权做市商为对冲而买卖正股，大量期权集中在某个行权价时，会让股价被吸附或加速。',
            'Heavily shorted stocks can spike on good news as shorts are forced to cover (a squeeze). Options dealers trade the stock to hedge, and heavy open interest at a strike can pin the price or accelerate moves.',
          ),
        ],
        channel: ['flow'],
        horizon: ['short'],
        see: { to: '/options', label: tx('期权链与 Gamma 墙', 'Option chain and gamma wall') },
      },
      {
        id: 'sentiment',
        title: tx('市场情绪与风险偏好', 'Market sentiment and risk appetite'),
        summary: tx('贪婪时高估值被接受，恐慌时好公司也被抛售。', 'Greed accepts rich multiples; fear sells even good companies.'),
        detail: [
          tx(
            '风险偏好高时，资金追逐高增长、高波动的股票；恐慌时资金涌向现金、国债和防御股。VIX 波动率指数常被用来衡量市场恐慌程度。',
            'When risk appetite is high, money chases high-growth, high-volatility stocks; in a panic it flees to cash, Treasuries and defensives. The VIX volatility index is a common gauge of fear.',
          ),
        ],
        channel: ['valuation', 'flow'],
        horizon: ['short', 'mid'],
      },
    ],
  },
  {
    id: 'events',
    title: tx('公司事件', 'Company events'),
    intro: tx('突发的、一次性的冲击。', 'Sudden, one-off shocks.'),
    factors: [
      {
        id: 'analyst',
        title: tx('分析师评级与目标价', 'Analyst ratings and targets'),
        summary: tx('评级调整会改变市场预期，尤其是知名机构。', 'Rating changes shift expectations, especially from well-known firms.'),
        detail: [
          tx(
            '上调或下调评级、修改盈利预测，代表市场预期在变化，常带来单日几个百分点的波动。一致预期的变化方向比单个目标价更有参考意义。',
            'Upgrades, downgrades and estimate revisions signal shifting expectations and often move a stock a few percent in a day. The direction of consensus revisions is more useful than any single target.',
          ),
        ],
        channel: ['valuation', 'flow'],
        horizon: ['short'],
        see: { to: `${SAMPLE}#market`, label: tx('公司页的机构预期', 'Company page: analyst expectations') },
      },
      {
        id: 'ma',
        title: tx('并购重组', 'Mergers and acquisitions'),
        summary: tx('被收购方通常大涨，收购方常常下跌。', 'Targets usually jump; acquirers often fall.'),
        detail: [
          tx(
            '收购方一般要支付溢价，被收购方股价会向收购价靠拢。收购方股价则取决于市场是否认可协同效应，以及是否用增发股份支付而摊薄股东。',
            'Acquirers usually pay a premium, so the target moves toward the offer price. The acquirer’s stock depends on whether the market believes in the synergies and whether paying in new shares dilutes holders.',
          ),
        ],
        channel: ['earnings', 'valuation'],
        horizon: ['short'],
      },
      {
        id: 'shocks',
        title: tx('诉讼、事故与管理层变动', 'Lawsuits, accidents and management changes'),
        summary: tx('难以预测，但可能永久改变公司价值。', 'Hard to predict, but can change value permanently.'),
        detail: [
          tx(
            '重大诉讼、产品召回、安全事故、财务造假和核心管理层离职都会引发急跌。判断是一次性损失还是长期影响，决定股价能否恢复。',
            'Major lawsuits, recalls, accidents, accounting fraud and key departures trigger sharp drops. Whether the hit is one-off or lasting decides if the price recovers.',
          ),
        ],
        channel: ['earnings', 'valuation'],
        horizon: ['short', 'long'],
      },
      {
        id: 'supply',
        title: tx('解禁与大股东减持', 'Lock-up expiries and insider selling'),
        summary: tx('新增可卖出的股票增多，短期压制股价。', 'More shares available to sell weighs on the price short term.'),
        detail: [
          tx(
            '上市公司的限售股到期解禁、大股东或高管公布减持计划，会增加市场上的卖盘。A 股和新上市公司尤其明显。内部人增持则通常被视为积极信号。',
            'Lock-up expiries and announced sales by major holders or executives add supply. The effect is strongest in A-shares and recent IPOs. Insider buying is usually read as a positive signal.',
          ),
        ],
        channel: ['flow'],
        horizon: ['short'],
      },
    ],
  },
]

/** 不同类型的公司，最敏感的因素不同 */
export const STYLES: { kind: Text; examples: Text; key: Text }[] = [
  {
    kind: tx('成长股', 'Growth'),
    examples: tx('软件、AI、生物科技', 'Software, AI, biotech'),
    key: tx('增速与预期差、利率', 'Growth versus expectations, interest rates'),
  },
  {
    kind: tx('周期股', 'Cyclicals'),
    examples: tx('钢铁、化工、半导体、航运', 'Steel, chemicals, chips, shipping'),
    key: tx('经济周期、产品价格、库存', 'Economic cycle, product prices, inventories'),
  },
  {
    kind: tx('防御股', 'Defensives'),
    examples: tx('食品饮料、公用事业、医药', 'Staples, utilities, pharma'),
    key: tx('利率、分红、估值高低', 'Interest rates, dividends, valuation level'),
  },
  {
    kind: tx('金融股', 'Financials'),
    examples: tx('银行、保险、券商', 'Banks, insurers, brokers'),
    key: tx('利差、信用风险、交易量', 'Rate spreads, credit risk, trading volumes'),
  },
  {
    kind: tx('A 股整体', 'A-shares overall'),
    examples: tx('沪深两市', 'Shanghai and Shenzhen'),
    key: tx('产业政策、资金面、解禁减持', 'Industrial policy, liquidity, lock-up expiries'),
  },
]
