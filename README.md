# 稳票 · 公司研究

搜索一家公司，阅读它的生意、估值、财务与风险，得到当前股价和一份可追溯的买入评分。

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # 类型检查 + 打包
npm run preview   # 预览打包结果（/api 同样可用）
```

## 技术栈

- React 19 + React Router 7 + Vite 7
- UI：HeroUI v3（基于 react-aria，组件可访问）+ Tailwind CSS v4
- 视觉参考 TradingView：深色画布、`#2962ff` 强调色、细边框数据面板、等宽数字；支持深浅色切换
- 数据：Vite 插件在 dev / preview 服务器上挂 `/api/*`，服务端聚合腾讯、东方财富公开接口；美股期权链来自 Nasdaq 公开接口（延迟约 15 分钟），IV 与希腊字母在服务端用 Black-Scholes 推算

## 目录

```
server/
  plugin.ts            路由表（参数校验 400、缓存头）+ 挂到 Vite
  data.ts              上游数据源抓取与清洗（行情、财报、分部收入、一致预期：A 股东财 / 美股 Nasdaq、A 股分红）
  products.ts          A 股主营产品与经营数据（同花顺 F10：产量、销量、产能等）
  news.ts              个股最新新闻标题（东方财富个股资讯，A/港/美通用）
  insight.ts           公司画像：主营、核心竞争力、题材、同行（/api/insight）
  usPeers.ts           美股同行：按 Nasdaq 细分行业取（东方财富美股板块太粗）
  options.ts           美股期权链（Nasdaq）+ IV/希腊字母推算
  lib/blackScholes.ts  Black-Scholes 定价、希腊字母、隐含波动率反推
  lib/cache.ts         TTL + 条目上限 + 并发请求合并
shared/types.ts        前后端共用类型

src/
  App.tsx              路由；首页同步加载，其余页面懒加载
  index.css            设计令牌：覆盖 HeroUI 语义变量 + 涨跌色 + 工具类
  hooks/
    useApi.ts          GET 请求 hook（命中缓存首帧即有数据）
    useTheme.ts        深浅色主题
    misc.ts            useDocumentTitle / useDebounced / useScrollSpy
  lib/
    api.ts             fetch 封装 + 前端缓存 + 接口地址
    score.ts           买入评分规则（纯函数）
    narrative.ts       把数据写成段落（纯函数）
    format.ts          数字 / 货币格式化
    markets.ts         首页展示的公司
    options.ts         期权知识库内容
  components/
    layout/            AppShell、Header、ErrorBoundary
    ui/                Panel、StatGrid、Change、PageLoader
    SearchBox.tsx      搜索（防抖、键盘导航、“/” 与 ⌘K 聚焦、最近读过）
    PriceChart.tsx     面积 / K 线、十字光标、最新价标签
    BusinessMap.tsx    营收构成（canvas）
  pages/
    Home.tsx  Method.tsx  NotFound.tsx
    options/           期权（一级导航：公司研究 / 期权链 / 期权学堂；评分规则在页脚和评分卡）
      OptionsHome.tsx  /options          搜美股、常用标的、概念入口
      Chain.tsx        /options/:symbol  T 型期权链（?m 月份 ?e 到期日 ?v=greeks|gex），盘中每 60 秒自动刷新
      GammaWall.tsx    Gamma 墙：各行权价 GEX、认购墙/认沽墙、翻转点
      Learn.tsx        /learn            期权学堂（?c=delta 定位条目）
    company/           公司页：CompanyPage 组装，SymbolHeader、SectionNav、
                       ChartPanel、ScoreCard、KeyStats、sections（各段图表）、
                       Profile（一句话看懂 + 全景图 + 核心竞争力）、
                       Peers（市值座次、增长×利润定位图、同行表）
```

## 约定

- 颜色只用语义类：`bg-surface`、`text-muted`、`border-border`、`text-up` / `text-down`，不写死色值。
- 数字统一加 `num` 类（等宽、等高数字）。
- 涨跌色沿用 A 股习惯：红涨绿跌（`--up` / `--down`，在 `index.css` 改）。
- 公司页新增段落：在 `lib/narrative.ts` 加 section，再在 `pages/company/sections.tsx` 的 `SECTION_SLOTS` 挂图表。
