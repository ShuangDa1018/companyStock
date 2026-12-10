package market

// Black-Scholes 欧式期权定价（不计分红），对应 server/lib/blackScholes.ts。
// 美股个股期权是美式，这里只作近似：对不分红的认购完全一致，对认沽和高分红标的会略有偏差。

import "math"

// 注意：arm64 上 Go 会把 a*b+c 融合成 FMA，结果与 JS 不同；凡乘积参与加减都用 float64(...) 包一层阻止融合。

var bsSqrt2Pi = math.Sqrt(2 * math.Pi)

func bsPdf(x float64) float64 {
	return bsExp(-0.5*x*x) / bsSqrt2Pi
}

// bsCdf 标准正态累积分布（Abramowitz-Stegun 7.1.26，误差 < 1.5e-7）
func bsCdf(x float64) float64 {
	t := 1 / (1 + float64(0.3275911*math.Abs(x)/math.Sqrt2))
	poly := float64(float64(float64(float64(1.061405429*t)-1.453152027)*t) + 1.421413741)
	poly = float64(float64(float64(poly*t)-0.284496736)*t) + 0.254829592
	y := 1 - float64(poly*t*bsExp(-(x*x)/2))
	if x >= 0 {
		return 0.5 * (1 + y)
	}
	return 0.5 * (1 - y)
}

type bsSide string

const (
	bsCall bsSide = "call"
	bsPut  bsSide = "put"
)

type bsInput struct {
	Side  bsSide
	S     float64
	K     float64
	T     float64
	R     float64
	Sigma float64
}

func bsD1D2(in bsInput) (float64, float64) {
	v := float64(in.Sigma * math.Sqrt(in.T))
	d1 := (bsLog(in.S/in.K) + float64((in.R+float64(0.5*in.Sigma*in.Sigma))*in.T)) / v
	return d1, d1 - v
}

func bsPrice(in bsInput) float64 {
	d1, d2 := bsD1D2(in)
	disc := in.K * bsExp(-in.R*in.T)
	if in.Side == bsCall {
		return float64(in.S*bsCdf(d1)) - float64(disc*bsCdf(d2))
	}
	return float64(disc*bsCdf(-d2)) - float64(in.S*bsCdf(-d1))
}

type bsGreeks struct {
	Delta, Gamma, Theta, Vega float64
}

func bsGreeksOf(in bsInput) bsGreeks {
	S, K, T, r, sigma := in.S, in.K, in.T, in.R, in.Sigma
	d1, d2 := bsD1D2(in)
	disc := K * bsExp(-r*T)
	var delta float64
	if in.Side == bsCall {
		delta = bsCdf(d1)
	} else {
		delta = bsCdf(d1) - 1
	}
	gamma := bsPdf(d1) / (S * sigma * math.Sqrt(T))
	decay := -(S * bsPdf(d1) * sigma) / (2 * math.Sqrt(T))
	var theta float64
	if in.Side == bsCall {
		theta = (decay - float64(r*disc*bsCdf(d2))) / 365
	} else {
		theta = (decay + float64(r*disc*bsCdf(-d2))) / 365
	}
	vega := (S * bsPdf(d1) * math.Sqrt(T)) / 100
	return bsGreeks{Delta: delta, Gamma: gamma, Theta: theta, Vega: vega}
}

// bsImpliedVol 由市价反推隐含波动率（二分法）。价格低于内在价值或无解时返回 nil。
// base.Sigma 被忽略。
func bsImpliedVol(target float64, base bsInput) *float64 {
	S, K, T, r := base.S, base.K, base.T, base.R
	var floor float64
	if base.Side == bsCall {
		floor = math.Max(S-float64(K*bsExp(-r*T)), 0)
	} else {
		floor = math.Max(float64(K*bsExp(-r*T))-S, 0)
	}
	if !(target > floor) || T <= 0 {
		return nil
	}
	lo, hi := 0.005, 5.0
	with := func(sigma float64) bsInput {
		in := base
		in.Sigma = sigma
		return in
	}
	if bsPrice(with(hi)) < target {
		return nil
	}
	for i := 0; i < 60; i++ {
		mid := (lo + hi) / 2
		if bsPrice(with(mid)) > target {
			hi = mid
		} else {
			lo = mid
		}
		if hi-lo < 1e-5 {
			break
		}
	}
	sigma := (lo + hi) / 2
	if sigma <= 0.006 {
		return nil
	}
	return &sigma
}

// ---- 与 V8 一致的 exp / log ----
// V8 的 Math.exp / Math.log 是 fdlibm 的 C++ 移植（src/base/ieee754.cc），由 clang 编译，
// 单个表达式里的 a*b±c 会被收缩成 FMA（实测 macOS arm64 上的 Node 如此）。Go 的 math.Exp（arm64 汇编）
// 与 math.Log 末位都和 V8 差 1 ulp，所以这里逐行移植 fdlibm，并在 clang 会收缩的位置显式用 math.FMA。
// 已对 4 万个随机输入与 Node 的 Math.exp / Math.log 逐位比对一致。
// 其余乘积一律 float64(...) 包住：Go 会跨语句把 a*b+c 融合成 FMA，只有显式转换能阻止。

const (
	bsLn2Hi    = 6.93147180369123816490e-01
	bsLn2Lo    = 1.90821492927058770002e-10
	bsInvLn2   = 1.44269504088896338700e+00
	bsTwo54    = 1.80143985094819840000e+16
	bsTwoM1000 = 9.33263618503218878990e-302
	bsTwo1023  = 8.988465674311579539e307
	bsE        = 2.718281828459045
	bsP1       = 1.66666666666666019037e-01
	bsP2       = -2.77777777770155933842e-03
	bsP3       = 6.61375632143793436117e-05
	bsP4       = -1.65339022054652515390e-06
	bsP5       = 4.13813679705723846039e-08
	bsLg1      = 6.666666666666735130e-01
	bsLg2      = 3.999999999940941908e-01
	bsLg3      = 2.857142874366239149e-01
	bsLg4      = 2.222219843214978396e-01
	bsLg5      = 1.818357216161805012e-01
	bsLg6      = 1.531383769920937332e-01
	bsLg7      = 1.479819860511658591e-01
)

func bsHi(x float64) uint32 { return uint32(math.Float64bits(x) >> 32) }
func bsLo(x float64) uint32 { return uint32(math.Float64bits(x)) }
func bsWords(hi, lo uint32) float64 {
	return math.Float64frombits(uint64(hi)<<32 | uint64(lo))
}

// bsExp 移植自 V8 ieee754::exp。
func bsExp(x float64) float64 {
	const oThreshold = 7.09782712893383973096e+02
	const uThreshold = -7.45133219101941108420e+02
	hx := bsHi(x)
	xsb := int((hx >> 31) & 1)
	hx &= 0x7fffffff
	halF := [2]float64{0.5, -0.5}

	if hx >= 0x40862E42 { // |x| >= 709.78...
		if hx >= 0x7ff00000 {
			if (hx&0xfffff)|bsLo(x) != 0 {
				return x + x // NaN
			}
			if xsb == 0 {
				return x
			}
			return 0
		}
		if x > oThreshold {
			return math.Inf(1)
		}
		if x < uThreshold {
			return 0
		}
	}

	var hi, lo float64
	k := 0
	if hx > 0x3fd62e42 { // |x| > 0.5 ln2
		if hx < 0x3FF0A2B2 { // and |x| < 1.5 ln2
			if x == 1.0 { // V8 特判 exp(1)
				return bsE
			}
			if xsb == 0 {
				hi, lo, k = x-bsLn2Hi, bsLn2Lo, 1
			} else {
				hi, lo, k = x+bsLn2Hi, -bsLn2Lo, -1
			}
		} else {
			k = int(math.FMA(bsInvLn2, x, halF[xsb]))
			t := float64(k)
			hi = math.FMA(-t, bsLn2Hi, x) // t*ln2HI is exact here
			lo = float64(t * bsLn2Lo)
		}
		x = hi - lo
	} else if hx < 0x3e300000 { // |x| < 2**-28
		return 1 + x
	}

	t := float64(x * x)
	var twopk float64
	if k >= -1021 {
		twopk = bsWords(uint32(0x3ff00000+(k<<20)), 0)
	} else {
		twopk = bsWords(uint32(0x3ff00000+((k+1000)<<20)), 0)
	}
	poly := math.FMA(t, bsP5, bsP4)
	poly = math.FMA(t, poly, bsP3)
	poly = math.FMA(t, poly, bsP2)
	poly = math.FMA(t, poly, bsP1)
	c := math.FMA(-t, poly, x)
	if k == 0 {
		return 1 - (float64(float64(x*c)/(c-2.0)) - x)
	}
	y := 1 - ((lo - float64(float64(x*c)/(2.0-c))) - hi)
	if k >= -1021 {
		if k == 1024 {
			return y * 2.0 * bsTwo1023
		}
		return y * twopk
	}
	return y * twopk * bsTwoM1000
}

// bsLog 移植自 V8 ieee754::log。
func bsLog(x float64) float64 {
	hx := int32(bsHi(x))
	lx := bsLo(x)
	k := int32(0)
	if hx < 0x00100000 { // x < 2**-1022
		if (hx&0x7fffffff)|int32(lx) == 0 {
			return math.Inf(-1)
		}
		if hx < 0 {
			return math.NaN()
		}
		k -= 54
		x *= bsTwo54
		hx = int32(bsHi(x))
	}
	if hx >= 0x7ff00000 {
		return x + x
	}
	k += (hx >> 20) - 1023
	hx &= 0x000fffff
	i := (hx + 0x95f64) & 0x100000
	x = bsWords(uint32(hx|(i^0x3ff00000)), bsLo(x)) // normalize x or x/2
	k += i >> 20
	f := x - 1.0
	dk := float64(k)
	if (0x000fffff & (2 + hx)) < 3 { // -2**-20 <= f < 2**-20
		if f == 0 {
			if k == 0 {
				return 0
			}
			return math.FMA(dk, bsLn2Hi, float64(dk*bsLn2Lo))
		}
		R := float64(float64(f*f) * math.FMA(-0.33333333333333333, f, 0.5))
		if k == 0 {
			return f - R
		}
		return math.FMA(dk, bsLn2Hi, -(math.FMA(-dk, bsLn2Lo, R) - f))
	}
	s := f / (2.0 + f)
	z := float64(s * s)
	i = hx - 0x6147a
	w := float64(z * z)
	j := 0x6b851 - hx
	t1 := float64(w * math.FMA(w, math.FMA(w, bsLg6, bsLg4), bsLg2))
	t2 := float64(z * math.FMA(w, math.FMA(w, math.FMA(w, bsLg7, bsLg5), bsLg3), bsLg1))
	i |= j
	R := t2 + t1
	if i > 0 {
		hfsq := float64(float64(0.5*f) * f)
		if k == 0 {
			return f - math.FMA(-s, hfsq+R, hfsq)
		}
		return math.FMA(dk, bsLn2Hi, -((hfsq - math.FMA(s, hfsq+R, float64(dk*bsLn2Lo))) - f))
	}
	if k == 0 {
		return math.FMA(-s, f-R, f)
	}
	return math.FMA(dk, bsLn2Hi, -(math.FMA(s, f-R, -float64(dk*bsLn2Lo)) - f))
}
