/**
 * Black-Scholes 欧式期权定价（不计分红）。
 * 美股个股期权是美式，这里只作近似：对不分红的认购完全一致，对认沽和高分红标的会略有偏差。
 */

const SQRT_2PI = Math.sqrt(2 * Math.PI)

function pdf(x: number): number {
  return Math.exp(-0.5 * x * x) / SQRT_2PI
}

/** 标准正态累积分布（Abramowitz-Stegun 7.1.26，误差 < 1.5e-7） */
function cdf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2)
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-(x * x) / 2)
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y)
}

export type Side = 'call' | 'put'

type Input = { side: Side; S: number; K: number; T: number; r: number; sigma: number }

function d1d2({ S, K, T, r, sigma }: Input) {
  const v = sigma * Math.sqrt(T)
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / v
  return [d1, d1 - v] as const
}

export function price(input: Input): number {
  const { side, S, K, T, r } = input
  const [d1, d2] = d1d2(input)
  const disc = K * Math.exp(-r * T)
  return side === 'call' ? S * cdf(d1) - disc * cdf(d2) : disc * cdf(-d2) - S * cdf(-d1)
}

export function greeks(input: Input) {
  const { side, S, K, T, r, sigma } = input
  const [d1, d2] = d1d2(input)
  const disc = K * Math.exp(-r * T)
  const delta = side === 'call' ? cdf(d1) : cdf(d1) - 1
  const gamma = pdf(d1) / (S * sigma * Math.sqrt(T))
  const decay = -(S * pdf(d1) * sigma) / (2 * Math.sqrt(T))
  const theta = (side === 'call' ? decay - r * disc * cdf(d2) : decay + r * disc * cdf(-d2)) / 365
  const vega = (S * pdf(d1) * Math.sqrt(T)) / 100
  return { delta, gamma, theta, vega }
}

/** 由市价反推隐含波动率（二分法）。价格低于内在价值或无解时返回 null。 */
export function impliedVol(target: number, base: Omit<Input, 'sigma'>): number | null {
  const { side, S, K, T, r } = base
  const floor = side === 'call' ? Math.max(S - K * Math.exp(-r * T), 0) : Math.max(K * Math.exp(-r * T) - S, 0)
  if (!(target > floor) || T <= 0) return null
  let lo = 0.005
  let hi = 5
  if (price({ ...base, sigma: hi }) < target) return null
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (price({ ...base, sigma: mid }) > target) hi = mid
    else lo = mid
    if (hi - lo < 1e-5) break
  }
  const sigma = (lo + hi) / 2
  return sigma <= 0.006 ? null : sigma
}
