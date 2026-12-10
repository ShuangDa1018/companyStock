import type { OptionsLearnText } from './optionsLearn.zh'

/** 期权知识库的英文内容，结构与 optionsLearn.zh.ts 一致。sub 为空表示标题旁不放小字。 */
export const optionsLearnEn: OptionsLearnText = {
  sections: {
    basics: {
      title: 'Basics',
      sub: '',
      intro: 'Start with what the contract actually says: rights, obligations, strike and expiration.',
    },
    pricing: {
      title: 'Pricing',
      sub: '',
      intro: 'Why option prices move: intrinsic value, time value, and how the market prices volatility.',
    },
    greeks: {
      title: 'The Greeks',
      sub: '',
      intro: 'A few sensitivity measures that break down how an option’s price will move.',
    },
    practice: {
      title: 'Strategies & Risks',
      sub: '',
      intro: 'Putting the concepts to work: common reasons to trade options, basic structures, and the most common mistakes.',
    },
  },
  concepts: {
    'what-is-option': {
      title: 'What Is an Option',
      sub: '',
      summary: 'The buyer pays a premium for the right to buy or sell the underlying at a set price by a set date; the seller collects the premium and takes on the matching obligation.',
      detail: [
        'Options are standardized contracts. The buyer pays the premium and gets a right; the seller receives the premium and must perform if the buyer exercises.',
        'Unlike stock, an option has a hard expiration date. If it is not exercised (or closed) by then, it expires worthless, and the most the buyer can lose is the premium paid.',
        'The underlying can be a stock, an ETF or an index. This guide focuses on concepts for now; contract-level and strategy tools will build on it.',
      ],
    },
    'call-put': {
      title: 'Calls and Puts',
      sub: '',
      summary: 'A call is the right to buy; a put is the right to sell. They point in opposite directions, so they win and lose in opposite markets.',
      detail: [
        'Call option: the buyer has the right to buy the underlying on the agreed terms. Used to express a bullish view, or to bet on upside with limited cost.',
        'Put option: the buyer has the right to sell the underlying on the agreed terms. Used to express a bearish view, or to insure a position against a drop.',
        'Remember: a long option can lose at most the premium; selling an uncovered option can lose far more in theory, so understand the obligation first.',
      ],
    },
    strike: {
      title: 'Strike Price',
      sub: '',
      summary: 'The price written into the contract. For the same underlying and expiration, there is a ladder of contracts at different strikes.',
      detail: [
        'The strike (K) decides whether exercising is worth it: a call has intrinsic value only when the underlying is above the strike; a put is the reverse.',
        'In-, at- and out-of-the-money describe where the strike sits relative to the current price. None of them is good or bad by itself.',
        'Picking a strike is a trade-off between leverage, probability of profit and premium cost.',
      ],
    },
    expiration: {
      title: 'Expiration and Exercise Style',
      sub: '',
      summary: 'Expiration is the end of the contract’s life. American options can be exercised early; European options usually only at expiration.',
      detail: [
        'American-style options can be exercised on any trading day before expiration; European-style options only on the expiration date.',
        'Other markets (China-listed options, for example) have their own exercise and settlement rules. Check the exchange’s rules rather than assuming US conventions.',
        'Time decay speeds up as expiration approaches, and out-of-the-money contracts are more likely to go to zero.',
        'Most traders close their positions before expiration rather than actually exercising and taking delivery.',
      ],
    },
    premium: {
      title: 'Premium',
      sub: '',
      summary: 'What the buyer pays the seller — the option’s market price. It is made up of intrinsic value and time value.',
      detail: [
        'The premium moves with the underlying price, volatility, time to expiration and interest rates.',
        'A buyer’s maximum loss is usually the premium paid; a seller’s maximum profit is usually the premium received.',
        'Actual cost = quoted price × contract multiplier (usually 100 shares for US equity options). Don’t look at the quote alone.',
      ],
    },
    moneyness: {
      title: 'Moneyness: ITM / ATM / OTM',
      sub: '',
      summary: 'Where the strike sits relative to the current price. It drives intrinsic value and how leveraged the position feels.',
      detail: [
        'In the money (ITM): exercising now would already be worth something. Higher premium, usually less leverage.',
        'At the money (ATM): the strike is close to the current price. Mostly time value, and sensitive to both direction and volatility.',
        'Out of the money (OTM): no intrinsic value if exercised now. Cheaper and more leveraged, but more likely to expire worthless.',
      ],
    },
    'intrinsic-time': {
      title: 'Intrinsic Value and Time Value',
      sub: '',
      summary: 'Premium ≈ intrinsic value + time value. As time passes, out-of-the-money contracts are priced almost entirely on “there’s still a chance.”',
      detail: [
        'Intrinsic value: what you could lock in by exercising right now. Call = max(S − K, 0), put = max(K − S, 0), where S is the underlying price.',
        'Time value (also called extrinsic value): the extra the market pays for remaining time and expected volatility. It shrinks toward zero at expiration.',
        'Even if you get the direction right, paying too much or holding too long can let time decay eat the profit.',
      ],
    },
    'implied-vol': {
      title: 'Implied Volatility',
      sub: 'IV',
      summary: 'The volatility the market is pricing in, backed out from option prices. When IV rises, comparable options get more expensive.',
      detail: [
        'IV is not historical volatility (HV); it is the expectation embedded in prices. IV typically rises into earnings and other events.',
        'Buying volatility and buying direction are different bets: if the stock goes nowhere and IV collapses, long options can lose money.',
        'To judge whether options are cheap or rich, look at IV Rank or IV Percentile rather than the dollar premium.',
      ],
    },
    delta: {
      title: 'Delta',
      sub: 'Directional exposure',
      summary: 'Δ ≈ change in option price ÷ change in underlying price. If the stock rises $1, the option gains about $Δ. It is also a rough proxy for the probability of finishing in the money.',
      detail: [
        'Call delta runs from 0 to 1; put delta from −1 to 0. The larger the absolute value, the more the option behaves like the stock itself.',
        'At the money, delta is about ±0.5; deep in the money it approaches ±1, deep out of the money it approaches 0.',
        'A portfolio’s net delta measures its directional exposure; hedging it to roughly zero is called being delta neutral.',
      ],
    },
    gamma: {
      title: 'Gamma',
      sub: 'Rate of change of delta',
      summary: 'Γ ≈ change in delta ÷ change in underlying price — how fast delta moves. High gamma means your directional exposure changes quickly.',
      detail: [
        'Gamma is highest for at-the-money contracts close to expiration: a small move in the stock makes delta jump.',
        'Buying options makes you long gamma; selling makes you short gamma — which tends to pay in quiet markets and hurts in violent ones.',
        'Managing gamma is really about managing whether your exposure can suddenly balloon.',
      ],
    },
    theta: {
      title: 'Theta',
      sub: 'Time decay',
      summary: 'Θ = how much the premium changes as one day passes (usually negative for buyers). Buyers pay for time; sellers collect it.',
      detail: [
        'All else equal, decay accelerates into expiration, especially near the money.',
        'Weekend and holiday decay gets priced into the surrounding trading days; the market being closed doesn’t stop it.',
        'If you sell options to earn theta, you also have to manage the tail risk of big moves and volatility spikes.',
      ],
    },
    vega: {
      title: 'Vega',
      sub: 'Volatility sensitivity',
      summary: 'ν = roughly how much the option price changes when implied volatility (σ) moves by one percentage point.',
      detail: [
        'Vega isn’t actually a Greek letter; ν (nu) is borrowed as its symbol. Longer-dated, at-the-money contracts have the most vega and react most to IV changes.',
        'When trading events, be clear whether you are betting on direction or on IV rising or falling.',
        'IV crush is common right after earnings: even if you call the direction, falling IV can shrink the premium.',
      ],
    },
    rho: {
      title: 'Rho',
      sub: 'Interest-rate sensitivity',
      summary: 'ρ = roughly how much the option price changes when the risk-free rate moves one percentage point. For most short-dated stock options, rho is a minor factor.',
      detail: [
        'Higher rates generally help calls and hurt puts (in classic models such as Black-Scholes), but the effect is usually smaller than delta or vega.',
        'Long-dated, deep in-the-money contracts are somewhat more rate-sensitive.',
        'Keep a close eye on delta, theta and vega first; check rho as needed.',
      ],
    },
    'gamma-exposure': {
      title: 'Gamma Exposure (GEX)',
      sub: 'Dealer hedging map',
      summary: 'Sum open-interest gamma by strike to see where dealer hedging is likely to concentrate buying and selling — and how that can dampen or amplify volatility.',
      detail: [
        'GEX per strike = gamma × open interest × 100 shares × spot² × 1%: the dollar amount dealers must trade to stay delta neutral for each 1% move in the underlying.',
        'The standard assumption: customers are net buyers of puts and net sellers of calls, so dealers are long gamma on calls and short gamma on puts. Actual positioning isn’t public, so this is an approximation.',
        'The call wall is the strike with the most call gamma, often read as overhead resistance; the put wall is where put gamma is heaviest, often read as support.',
        'Zero gamma (the gamma flip): above it, net gamma is positive and dealers sell rallies and buy dips, damping volatility; below it, net gamma turns negative and hedging chases the move, so volatility tends to expand.',
        'Open interest updates only once a day after the close. Gamma walls matter most into expiration — especially big monthly expirations — and can vanish right after.',
      ],
    },
    'why-options': {
      title: 'Why Use Options',
      sub: '',
      summary: 'Express a view with leverage, cap your maximum loss, insure a position, or sell premium for income — different goals call for different structures.',
      detail: [
        'Stock replacement: use calls to express a bullish view with less capital, at the risk of the option expiring worthless.',
        'Protective put: buy puts against shares you own — like insurance, at the ongoing cost of the premium.',
        'Short premium: collect premium while covered or hedged, in exchange for taking on obligations and tail risk.',
      ],
    },
    'covered-call': {
      title: 'Covered Call',
      sub: '',
      summary: 'Own the stock and sell calls against it, trading away some upside for premium income.',
      detail: [
        'Fits a mildly bullish or range-bound view when you’re willing to have the shares called away near the strike.',
        'If the stock rallies hard, gains are capped at the strike; if it falls hard, the premium only cushions a little.',
        'This is a way to enhance a position you already hold, not a speculative trade. Selling calls without the shares (naked calls) carries entirely different risk.',
      ],
    },
    'protective-put': {
      title: 'Protective Put',
      sub: '',
      summary: 'Buy puts while holding the stock to roughly cap the downside near the strike, at the cost of the premium.',
      detail: [
        'The deeper in the money and the longer dated the protection, the more it usually costs.',
        'If the stock goes sideways for a long time, repeatedly buying protection erodes returns — size it to the position and the event window.',
        'Think of it as turning open-ended downside into a roughly known maximum loss.',
      ],
    },
    'put-spread': {
      title: 'Vertical Spreads (Intro)',
      sub: '',
      summary: 'Buy one option and sell another of the same type at a different strike: the short leg lowers the cost and defines both maximum profit and maximum loss.',
      detail: [
        'Bull call spreads, bear put spreads and similar structures all trade open-ended payoff for a clearly defined max gain and max loss.',
        'The cost: profit is capped by the other leg, so it’s no longer unlimited in theory.',
        'Spreads are the building blocks for more advanced strategies such as calendar spreads and iron condors.',
      ],
    },
    risks: {
      title: 'Key Risks',
      sub: '',
      summary: 'Expiring worthless, misjudging volatility, slippage in thin markets, margin and exercise rules — option losses tend to come fast.',
      detail: [
        'Buyers need direction, magnitude and timing to all roughly line up; being right on only one can still lose money.',
        'Sellers have limited profit and potentially large losses; gaps and violent moves are the main killers.',
        'Also watch the contract multiplier, margin, trading halts, early exercise and settlement method — the exchange’s and your broker’s rules govern the details.',
      ],
    },
  },
}
