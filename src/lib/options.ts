export type OptionConcept = {
  id: string
  title: string
  /** 英文原名 / 缩写；希腊字母这类本身是英文的，这里放中文含义 */
  en?: string
  /** 数学符号，如 Δ、σ、K */
  symbol?: string
  summary: string
  detail: string[]
  related?: string[]
}

export type OptionSection = {
  id: string
  title: string
  en?: string
  intro: string
  concepts: OptionConcept[]
}

/** 期权知识库：按栏目扩展 concepts / sections 即可。 */
export const OPTION_SECTIONS: OptionSection[] = [
  {
    id: 'basics',
    en: 'Basics',
    title: '基础概念',
    intro: '先把合约在说什么搞清楚：权利、义务、行权价和到期日。',
    concepts: [
      {
        id: 'what-is-option',
        title: '期权是什么',
        en: 'Option',
        summary: '买方用权利金买下一份在约定时间、按约定价格买卖标的的权利；卖方收取权利金，承担对应义务。',
        detail: [
          '期权是标准化合约。买方付出权利金，获得权利；卖方收到权利金，在买方行权时必须履约。',
          '和股票不同：期权有明确到期日。到期未行权（或未平仓），合约作废，买方最多亏掉已付权利金。',
          '标的可以是个股、ETF、指数等。本站当前以概念说明为主，后续可接到具体合约与策略工具。',
        ],
        related: ['call-put', 'premium', 'expiration'],
      },
      {
        id: 'call-put',
        title: '认购与认沽',
        en: 'Call / Put',
        symbol: 'C / P',
        summary: '认购（Call）是买的权利；认沽（Put）是卖的权利。方向不同，赔赚逻辑相反。',
        detail: [
          '认购期权（Call Option）：买方有权在约定条件买进标的。看涨、或想用有限成本博取上涨时常用。',
          '认沽期权（Put Option）：买方有权在约定条件卖出标的。看跌、或给持仓做下跌保险时常用。',
          '记住：买期权亏有上限（权利金）；卖无保护期权理论上亏损可以很大，要先搞清义务。',
        ],
        related: ['what-is-option', 'moneyness'],
      },
      {
        id: 'strike',
        title: '行权价',
        en: 'Strike Price',
        symbol: 'K',
        summary: '合约约定的买卖价格。同一标的、同一到期日，会挂出一串不同行权价的合约。',
        detail: [
          '行权价（Strike，记作 K）决定「值不值行权」：认购要标的价高于行权价才有内在价值；认沽则相反。',
          '实值、平值、虚值都相对行权价与现价的关系而言，不是绝对好坏。',
          '选行权价等于在选杠杆、胜率和权利金成本之间的折中。',
        ],
        related: ['moneyness', 'intrinsic-time'],
      },
      {
        id: 'expiration',
        title: '到期日与行权方式',
        en: 'Expiration · American / European',
        symbol: 'T',
        summary: '到期日是合约生命的终点。美式可提前行权，欧式通常只能到期行权。',
        detail: [
          '美式（American）可在到期前任意交易日行权；欧式（European）只能在到期日行权。',
          'A 股个股期权等品种有自己的行权与交割规则，下单前要看交易所说明，不要套用美股习惯。',
          '临近到期，时间价值衰减（Time Decay）加快；虚值合约更容易归零。',
          '多数交易者更常「平仓了结」（Close），而不是真的等到行权交割。',
        ],
        related: ['theta', 'premium'],
      },
      {
        id: 'premium',
        title: '权利金',
        en: 'Premium',
        summary: '买方付给卖方的价格，也是期权的市价。由内在价值与时间价值组成。',
        detail: [
          '权利金随标的价格、波动率、剩余时间和利率等因素变动。',
          '买方最大亏损通常是已付权利金；卖方利润上限也常常是收到的权利金。',
          '实际金额 = 报价 × 合约乘数（Multiplier），别只看单价。',
        ],
        related: ['intrinsic-time', 'implied-vol'],
      },
    ],
  },
  {
    id: 'pricing',
    en: 'Pricing',
    title: '价格与价值',
    intro: '市价为什么涨跌：内在价值、时间价值，以及市场对波动的定价。',
    concepts: [
      {
        id: 'moneyness',
        title: '实值 · 平值 · 虚值',
        en: 'Moneyness · ITM / ATM / OTM',
        symbol: 'S vs K',
        summary: '描述行权价相对现价的位置，直接影响内在价值和杠杆感。',
        detail: [
          '实值（ITM，In The Money）：立刻行权已有内在价值。权利金更贵，杠杆通常更低。',
          '平值（ATM，At The Money）：行权价接近现价。时间价值占比高，对波动和方向都敏感。',
          '虚值（OTM，Out of The Money）：立刻行权没有内在价值。更便宜、杠杆更高，也更容易到期归零。',
        ],
        related: ['strike', 'intrinsic-time'],
      },
      {
        id: 'intrinsic-time',
        title: '内在价值与时间价值',
        en: 'Intrinsic Value / Time Value',
        summary: '权利金 ≈ 内在价值 + 时间价值。时间在流逝，虚值合约主要靠「还有机会」定价。',
        detail: [
          '内在价值（Intrinsic Value）：立刻行权能锁住的那部分。认购 = max(S − K, 0)，认沽 = max(K − S, 0)，S 是标的现价。',
          '时间价值（Time Value，也叫 Extrinsic Value）：市场愿意为剩余时间、波动预期付出的溢价；到期趋近于零。',
          '即使方向判断对了，若买得太贵或持有太久，时间损耗也可能吃掉利润。',
        ],
        related: ['theta', 'implied-vol'],
      },
      {
        id: 'implied-vol',
        title: '隐含波动率',
        en: 'Implied Volatility · IV',
        symbol: 'σ',
        summary: '把期权市价反推出来的「市场预期波动」。IV 升，同类期权往往更贵。',
        detail: [
          'IV 不是历史波动率（HV，Historical Volatility），而是定价里嵌着的预期。财报、事件前后常见 IV 抬升。',
          '「买波动」和「买方向」不是一回事：标的横盘但 IV 大跌，多头期权也可能亏。',
          '比较贵贱时，常看 IV Rank（IV 排名）/ IV Percentile（IV 百分位），而不是只看权利金绝对值。',
        ],
        related: ['vega', 'premium'],
      },
    ],
  },
  {
    id: 'greeks',
    en: 'The Greeks',
    title: '希腊字母',
    intro: '用几个灵敏度指标，把「价格会怎么动」拆开看。',
    concepts: [
      {
        id: 'delta',
        title: 'Delta',
        en: '方向敏感度',
        symbol: 'Δ',
        summary: 'Δ ≈ 期权价格变动 ÷ 标的价格变动。标的涨 1 元，期权大约涨 Δ 元；也可粗读成「到期实值概率」的近似。',
        detail: [
          '认购 Delta 通常在 0～1，认沽在 -1～0。绝对值越大，越像标的本身。',
          '平值附近 Delta 约 ±0.5；深度实值接近 ±1，深度虚值接近 0。',
          '组合的净 Delta 用来衡量方向敞口；对冲到零附近叫 Delta 中性（Delta Neutral）。',
        ],
        related: ['gamma', 'call-put'],
      },
      {
        id: 'gamma',
        title: 'Gamma',
        en: 'Delta 的变化率',
        symbol: 'Γ',
        summary: 'Γ ≈ Delta 变动 ÷ 标的价格变动，即 Delta 变化的速度。Gamma 大，仓位的方向敏感度变化快。',
        detail: [
          '平值、临近到期的合约 Gamma 往往更高：价格稍动，Delta 就跳。',
          '买期权通常是正 Gamma（Long Gamma）；卖期权是负 Gamma（Short Gamma），平静市更容易赚、剧震市更危险。',
          '管 Gamma，本质是管「敞口会不会突然变大」。',
        ],
        related: ['delta', 'theta'],
      },
      {
        id: 'theta',
        title: 'Theta',
        en: '时间损耗',
        symbol: 'Θ',
        summary: 'Θ = 时间每过一天，权利金大约变动多少（买方通常为负）。买方付时间，卖方收时间。',
        detail: [
          '其他条件不变时，临近到期 Theta 衰减往往加速，尤其是平值附近。',
          '周末、长假的时间损耗会压缩进交易日定价，不是「休市就不衰减」。',
          '靠卖出赚 Theta，必须同时管好大行情和波动率飙升的尾部风险。',
        ],
        related: ['expiration', 'intrinsic-time'],
      },
      {
        id: 'vega',
        title: 'Vega',
        en: '波动率敏感度',
        symbol: 'ν',
        summary: 'ν = 隐含波动率（σ）变动 1 个百分点时，期权价格大约变动多少。',
        detail: [
          'Vega 不是真正的希腊字母，习惯上借 ν（nu）当符号。长期限、平值合约的 Vega 通常更大，对 IV 变化更敏感。',
          '事件交易要分清：你是在赌方向，还是在赌 IV 升/降。',
          '「IV Crush」（波动率骤降）常见于财报后：即便方向对了，IV 回落也可能让权利金缩水。',
        ],
        related: ['implied-vol', 'theta'],
      },
      {
        id: 'rho',
        title: 'Rho',
        en: '利率敏感度',
        symbol: 'ρ',
        summary: 'ρ = 无风险利率变动 1 个百分点时，期权价格大约变动多少。多数短期限个股期权里，Rho 不是主矛盾。',
        detail: [
          '利率上升通常利好认购、利空认沽（在 Black-Scholes 等经典定价框架下），但影响幅度常小于 Delta/Vega。',
          '长期限、深度实值合约对利率更敏感一些。',
          '先把 Delta、Theta、Vega 盯紧，再按需看 Rho。',
        ],
        related: ['delta', 'vega'],
      },
      {
        id: 'gamma-exposure',
        title: 'Gamma 墙',
        en: 'Gamma Exposure · GEX',
        summary: '把全市场持仓的 Gamma 按行权价加总，看做市商对冲会在哪些价位集中买卖，进而影响波动。',
        detail: [
          '每档 GEX = Gamma × 持仓量（OI）× 100 股 × 现价² × 1%，含义是标的每变动 1%，做市商为维持 Delta 中性需要买卖的金额。',
          '常见假设：客户净买认沽、净卖认购，做市商因此在认购端是正 Gamma（Long Gamma）、认沽端是负 Gamma（Short Gamma）。真实方向公开数据看不到，所以这只是近似。',
          '认购墙（Call Wall）是认购 Gamma 最集中的行权价，常被视作上方阻力；认沽墙（Put Wall）是认沽 Gamma 最集中处，常被视作下方支撑。',
          '翻转点（Zero Gamma / Gamma Flip）：现价在其上方时净 Gamma 为正，做市商高抛低吸、压低波动；跌破后净 Gamma 转负，对冲方向变成追涨杀跌，波动容易放大。',
          '持仓量每天盘后才更新；临近到期、尤其是大型月度到期日前后，Gamma 墙的影响最明显，到期后会突然消失。',
        ],
        related: ['gamma', 'delta'],
      },
    ],
  },
  {
    id: 'practice',
    en: 'Strategies & Risks',
    title: '用法与风险',
    intro: '概念落到交易里：常见动机、组合思路，以及最容易踩的坑。可继续加策略专页。',
    concepts: [
      {
        id: 'why-options',
        title: '为什么用期权',
        en: 'Why Options',
        summary: '杠杆表达观点、限定最大亏损、给持仓买保险，或做收入型卖权——目的不同，结构就不同。',
        detail: [
          '替代部分底仓：用认购表达看涨，资金占用更小，但有到期归零风险。',
          '保护性认沽（Protective Put）：持股同时买 Put，类似保险，代价是持续支付权利金。',
          '卖出权利金（Short Premium）：在有抵押或有对冲的前提下收取溢价，换的是义务与尾部风险。',
        ],
        related: ['covered-call', 'protective-put'],
      },
      {
        id: 'covered-call',
        title: '备兑开仓',
        en: 'Covered Call',
        summary: '持有标的的同时卖出认购，用潜在上行空间换权利金收入。',
        detail: [
          '适合：温和看涨或震荡、愿意在行权价附近被叫走筹码。',
          '标的大涨时，上行收益被行权价盖住；标的大跌时，权利金只能小幅缓冲。',
          '这是「持仓增强」不是「空仓投机」；没有底仓的裸卖认购（Naked Call）风险完全不同。',
        ],
        related: ['why-options', 'call-put'],
      },
      {
        id: 'protective-put',
        title: '保护性认沽',
        en: 'Protective Put',
        summary: '持股同时买入认沽，把下行风险大致锁在行权价附近，代价是权利金。',
        detail: [
          '保险越实值、期限越长，通常越贵。',
          '若长期不上涨，反复买保险会侵蚀收益，需要和仓位、事件窗口匹配。',
          '也可看成把「无限下跌」改成「最大亏损大致可知」。',
        ],
        related: ['why-options', 'put-spread'],
      },
      {
        id: 'put-spread',
        title: '垂直价差（入门）',
        en: 'Vertical Spread',
        summary: '同向买卖两个不同行权价的期权，用「卖出一条腿」降低成本，同时限定盈亏区间。',
        detail: [
          '牛市认购价差（Bull Call Spread）、熊市认沽价差（Bear Put Spread）等，都是用价差换取更明确的最大盈亏。',
          '代价是：上行/下行利润被另一条腿卡住，不再是「理论上无限」。',
          '价差是后续策略库的基础积木，可继续扩展到日历价差（Calendar Spread）、铁鹰（Iron Condor）等。',
        ],
        related: ['why-options', 'risks'],
      },
      {
        id: 'risks',
        title: '主要风险',
        en: 'Risks',
        summary: '到期归零、波动率误判、流动性滑点（Slippage）、保证金与行权规则——期权亏钱往往很快。',
        detail: [
          '买方：方向、力度、时间三者要大致同时对；只对一个维度仍可能亏。',
          '卖方：利润有限、亏损可以很大；缺口与剧烈波动是主要杀手。',
          '还有：合约乘数（Multiplier）、保证金（Margin）、停牌、提前行权（Early Exercise）、交割方式（Settlement）——细则以交易所与券商为准。',
        ],
        related: ['theta', 'implied-vol', 'premium'],
      },
    ],
  },
]

export function findConcept(id: string): OptionConcept | undefined {
  for (const section of OPTION_SECTIONS) {
    const hit = section.concepts.find((item) => item.id === id)
    if (hit) return hit
  }
  return undefined
}
