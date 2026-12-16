# 投研社 Invest Hub · 公司研究

搜索一家公司，阅读它的生意、估值、财务与风险，得到当前股价和一份可追溯的买入评分。

以下命令都从仓库根目录开始（`docker-compose.yml`、`Dockerfile` 在根目录）：

```bash
# 1. 数据库（Postgres）
docker compose up -d db

# 2. 后端（Go，http://127.0.0.1:8080，自动读 backend/.env）
cd backend && go run ./cmd/server

# 3. 前台（http://127.0.0.1:5173，/api 代理到 8080）
cd web && npm install && npm run dev

# 4. 后台（可选，admin/）
cd admin && npm install && npm run dev
```

整套一起跑（一个镜像里后端托管前台和 /admin 后台，http://127.0.0.1:8080）：

```bash
docker compose up -d --build
```

后端环境变量：

| 变量 | 说明 |
|---|---|
| `ADDR` | 监听地址，默认 `127.0.0.1:8080` |
| `STATIC_DIR` | 前端构建产物目录；设置后同时托管页面 |
| `DATABASE_URL` | Postgres 连接串；不设则 AI 竞品只存内存，重启即丢 |
| `ANTHROPIC_API_KEY` | 不设则不生成 AI 竞品，只用人工整理表和行业分类 |
| `RIVALS_MODEL` | 生成竞品用的模型，默认 `claude-opus-5-5` |
| `SEC_USER_AGENT` | 访问 SEC 用的 User-Agent，SEC 要求带联系方式，如 `investhub you@example.com` |
| `RANKING` | 设为 `off` 不跑排行榜任务（本地开发不想每次重启都抓 500 家时用） |
| `RANKING_POOL` | 排行榜股票池大小，默认 `500`（美股市值前 N 家） |

## 技术栈

- React 19 + React Router 7 + Vite 7
- UI：HeroUI v3（基于 react-aria，组件可访问）+ Tailwind CSS v4
- 视觉参考 TradingView：深色画布、`#2962ff` 强调色、细边框数据面板、等宽数字；支持深浅色切换
- 后端：Go（`backend/`，标准库 net/http + pgx），Postgres；聚合腾讯、东方财富公开接口；美股期权链来自 Nasdaq 公开接口（延迟约 15 分钟），IV 与希腊字母在服务端用 Black-Scholes 推算

## 目录

```
backend/                Go 后端（JSON 与 shared/types.ts 一一对应）
  cmd/server/main.go   路由表（参数校验 400、缓存头）、托管前端静态文件
  internal/market/
    types.go           shared/types.ts 的 Go 版
    helpers.go cache.go secid.go   抓取、宽松 JSON、TTL+LRU+并发合并缓存、secid 解析
    data*.go           行情、K 线、搜索、公司资料、财报、分部收入、一致预期、分红
    products.go        A 股主营产品与经营数据（同花顺 F10）
    news.go english.go 个股新闻（东方财富 / Nasdaq）、美股英文资料
    insight.go         公司画像与同行（/api/insight）
    uspeers.go         美股同行：按 Nasdaq 细分行业取
    options.go blackscholes.go   美股期权链 + IV/希腊字母推算
    rivals*.go         直接竞争对手：人工整理表 → AI 整理（存库）→ 退回行业分类
    score.go           买入评分的数值部分（移植自 src/lib/score.ts，score_test.go 对照两边结果）
    ranking.go         美股长线排行榜：每个交易日收盘后（纽约 17:00）给市值前 500 家打分，存库
    sec.go             SEC 年报（10-K / 20-F）里讲竞争的段落，作为 AI 的依据
    store.go           竞品、排行榜存储（Postgres / 内存）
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

## 评分规则改动

买入评分前后端各有一份：公司页用前端 `src/lib/score.ts`（含说明文字），排行榜用后端 `backend/internal/market/score.go`（只算分）。
改了任一边的分档、权重或规则，两边都要改，然后：

```bash
cd web && npm run score-fixtures                       # 用前端规则重算对照分数
cd ../backend && go test ./internal/market            # TestScoreParity 检查两边一致
```

对照数据（`backend/internal/market/testdata/score/companies.json`）想换成最新行情时：
`cd backend && SCORE_FIXTURES=1 go test ./internal/market -run TestGenerateScoreFixtures`，再执行上面两步。
