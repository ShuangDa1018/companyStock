package market

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/anthropics/anthropic-sdk-go/v2"
)

// 单个公司的 AI 产业链分析。格式和前端的投资主题、GICS 行业分析一样（web/src/lib/themeAnalysis.ts）：
// 结论、固定 4 列产业链（上游 / 公司本身 / 下游与渠道 / 需求方）、投资逻辑、驱动、风险、跟踪指标。
//
// 不在每次访问时调用模型：第一次有登录用户打开时后台生成，存进 Postgres，之后所有人读缓存，按季度刷新。
// 资料：公司概况与营收构成、美股的 SEC 年报竞争段落，外加联网搜索（查最新的大客户、供应商）。
// 模型给出的每家公司都用东方财富搜索校验，搜不到的只保留文字、不挂代码。

var (
	chainMu   sync.Mutex
	chainBusy = map[string]bool{}
	// 带联网搜索的生成要一两分钟，和竞品分开排队，最多同时两个
	chainSlot = make(chan struct{}, 2)
)

// ChainText 中英双语文字，对应前端的 Text。
type ChainText struct {
	Zh string `json:"zh"`
	En string `json:"en"`
}

type ChainNode struct {
	ID    string     `json:"id"`
	Label ChainText  `json:"label"`
	Role  *ChainText `json:"role,omitempty"`
	// Detail 悬停显示的详情：具体产品、金额、占比等（带期间）
	Detail *ChainText `json:"detail,omitempty"`
	// Facts 详情卡里逐行显示的“标签：数值”（产品、金额、量、份额……）
	Facts []ChainFact `json:"facts,omitempty"`
	// Supply 是否紧缺
	Supply *ChainSupply `json:"supply,omitempty"`
	// RevenueShare 这一环占本公司营收的百分比：本公司各业务必填，下游 / 需求方只在披露了客户集中度时填
	RevenueShare *ChainShare `json:"revenueShare,omitempty"`
	Stocks       []string    `json:"stocks,omitempty"`
	// Rivals 和本公司这块业务直接竞争的对手代码（同 /api/insight 对手的 code），只在本公司各业务上有；
	// 由离线标注补进已存的分析（cmd/chainrivals），AI 生成时不填
	Rivals []string `json:"rivals,omitempty"`
}

// ChainShare 占本公司营收的百分比（0–100）和对应期间。
type ChainShare struct {
	Pct    float64   `json:"pct"`
	Period ChainText `json:"period"`
}

type ChainFact struct {
	Label ChainText `json:"label"`
	Value ChainText `json:"value"`
}

// ChainSupply 供需状态：Level 取 shortage（紧缺）/ tight（偏紧）/ balanced（平衡）/ surplus（过剩）。
type ChainSupply struct {
	Level string    `json:"level"`
	Note  ChainText `json:"note"`
}

var supplyLevels = map[string]bool{"shortage": true, "tight": true, "balanced": true, "surplus": true}

type ChainEdge struct {
	From   string     `json:"from"`
	To     string     `json:"to"`
	Label  *ChainText `json:"label,omitempty"`
	Detail *ChainText `json:"detail,omitempty"`
}

// CompanyChain 存库、返回给前端的分析。Names 是图里出现的公司 secid → 名称（前端显示用）。
type CompanyChain struct {
	Summary ChainText   `json:"summary"`
	Logic   []ChainText `json:"logic"`
	Chain   struct {
		Upstream   []ChainNode `json:"upstream"`
		Core       []ChainNode `json:"core"`
		Downstream []ChainNode `json:"downstream"`
		Demand     []ChainNode `json:"demand"`
		Edges      []ChainEdge `json:"edges"`
	} `json:"chain"`
	Drivers []ChainText       `json:"drivers"`
	Risks   []ChainText       `json:"risks"`
	Watch   []ChainText       `json:"watch"`
	Names   map[string]string `json:"names"`
}

// ChainResult /api/chain 的返回。
//
//	ok        有分析（Analysis 非空）；过期了也照常返回，同时后台刷新
//	pending   正在生成，前端稍后再取
//	login     还没生成，登录后打开才会触发生成（防止匿名访问刷 API 费用）
//	disabled  没配 API key
//	failed    上次生成失败，隔天会重试
type ChainResult struct {
	Status    string        `json:"status"`
	Analysis  *CompanyChain `json:"analysis,omitempty"`
	Generated string        `json:"generated,omitempty"`
	Basis     string        `json:"basis,omitempty"`
	Model     string        `json:"model,omitempty"`
}

// LoadChain 读取一家公司的产业链分析；没有或过期时，canGenerate 为真才在后台生成。
func LoadChain(ctx context.Context, secid string, canGenerate bool) (*ChainResult, error) {
	id := ParseSecid(secid)
	if id == nil {
		return nil, &BadRequest{Msg: "代码格式不正确"}
	}
	rec, err := chains.getChain(ctx, id.Secid)
	if err != nil {
		return nil, err
	}
	now := time.Now()
	generating := false
	if (rec == nil || rec.stale(now)) && aiEnabled() && canGenerate {
		generating = startChain(id)
	}
	chainMu.Lock()
	busy := chainBusy[id.Secid]
	chainMu.Unlock()

	if rec != nil && rec.Status == "ok" {
		var a CompanyChain
		if err := json.Unmarshal(rec.Data, &a); err != nil {
			return nil, err
		}
		return &ChainResult{
			Status:    "ok",
			Analysis:  &a,
			Generated: rec.UpdatedAt.In(shanghai()).Format("2006-01-02"),
			Basis:     rec.Basis,
			Model:     rec.Model,
		}, nil
	}
	switch {
	case generating || busy:
		return &ChainResult{Status: "pending"}, nil
	case !aiEnabled():
		return &ChainResult{Status: "disabled"}, nil
	case rec != nil && !rec.stale(now):
		return &ChainResult{Status: "failed"}, nil
	default:
		return &ChainResult{Status: "login"}, nil
	}
}

// startChain 后台生成；同一家公司同时只有一个任务。返回是否在生成中。
func startChain(id *Identity) bool {
	chainMu.Lock()
	if chainBusy[id.Secid] {
		chainMu.Unlock()
		return true
	}
	chainBusy[id.Secid] = true
	chainMu.Unlock()

	go func() {
		defer func() {
			chainMu.Lock()
			delete(chainBusy, id.Secid)
			chainMu.Unlock()
		}()
		select {
		case chainSlot <- struct{}{}:
			defer func() { <-chainSlot }()
		case <-bgCtx.Done():
			return
		}
		ctx, cancel := context.WithTimeout(bgCtx, 8*time.Minute)
		defer cancel()
		started := time.Now()
		rec := generateChain(ctx, id)
		if err := chains.putChain(ctx, rec); err != nil {
			log.Printf("[chain] 保存 %s 失败：%v", id.Secid, err)
			return
		}
		log.Printf("[chain] %s 生成完成 status=%s basis=%q err=%q 用时 %s",
			id.Secid, rec.Status, rec.Basis, rec.Error, time.Since(started).Round(time.Second))
	}()
	return true
}

const chainSystem = `You write a value-chain analysis of ONE listed company for an investor research site. Readers are Chinese-speaking retail investors; every text field is bilingual: "zh" in plain, concise Simplified Chinese (no marketing tone) and "en" in natural, plain English.

Use the company facts provided, and use web search to check the latest annual report, earnings calls and recent news for: revenue segments, major customers (customer concentration), key suppliers and manufacturing partners, distribution channels, and end demand. Prefer the company's own filings. Do not invent relationships; if a supplier or customer is not publicly known, describe the category instead of naming a company.

Output (JSON matching the schema):
- summary: 3-4 sentences — what the company sells, how it makes money, what drives it now, the key debate.
- logic: 3-5 steps that chain together, explaining how the company creates and captures value.
- chain: FIXED four columns, each 1-3 nodes (core must be non-empty; another column may be empty only if truly nothing):
  - upstream: suppliers, manufacturing partners, key inputs, licensed technology.
  - core: the company itself, split into its main business segments (the largest first). Do NOT list the company's own ticker in core.
  - downstream: only a channel that is a material, named part of how revenue reaches customers (e.g. carriers, distributors, app stores, resellers with disclosed share). Leave it empty when the company mainly sells direct; never add a generic "direct sales" or "sales team" node. Describe the route to customers in the edge detail instead. The page shows downstream and demand together as one Customers column.
  - demand: who ultimately pays (named major customers where public, otherwise customer types).
  - Each node: id (short lowercase ascii, unique), label, role (one short phrase), detail, companies (0-4 listed companies representing the node, e.g. named suppliers or customers). Each company: code (exchange ticker on its home listing), market ("US", "A" for mainland China A-shares, "HK" for Hong Kong, "OTHER" for anything else or private), name.
  - detail (shown on hover): 2-3 concrete sentences — specific products/models, amounts, share of revenue, customer concentration, purchase commitments, market share — each figure with its period (e.g. "FY2026"). Core nodes: segment revenue, share and growth, flagship products. Only figures you found in filings, earnings calls or reliable reports; otherwise stay qualitative.
  - facts: 2-5 short rows {label, value} shown line by line in the hover card, chosen from: products (models, brands), revenue / spend / contract value, volume (units shipped, capacity, users, output, reserves, assets), share (of company revenue, market share, customer concentration), price, growth, lead time. Each value short and dated; skip rows you cannot source, but always give products.
  - supply: required on upstream and core nodes, optional elsewhere: level "shortage" | "tight" | "balanced" | "surplus", and a one-sentence dated note on the evidence (lead times, inventory, pricing, utilization, management comments; for banks, funding or credit conditions).
  - revenueShare: this node's share of the company's total revenue, {pct: number 0-100, period}. Required on every core node (latest fiscal year or trailing four quarters, the same period for all core nodes, so they add up to about 100). On downstream / demand nodes only when the company discloses that customer's or channel's share (customer concentration), otherwise null; these shares are shown side by side, so they must be non-overlapping slices of total revenue for the same period (never one figure for a channel and another for the end customers the same money reaches). Upstream: null.
  - edges: 5-12, every node on at least one, between node ids, pointing left to right (upstream → core → downstream → demand); label is a very short phrase like "supplies wafers"; detail is 1-2 sentences on what flows along the link and how much.
  - rivals: only on core nodes, and only when a list of direct competitors is given in the prompt: the codes from that list that compete with this segment (a competitor may appear on several segments; leave a segment empty if none of them compete there). Every other node: empty array.
- drivers 3-4, risks 3-4, watch 3-5 concrete indicators to track (metrics the company reports, data series, events).
Rules: summary, logic, drivers and risks stay mostly qualitative (no share prices); put the hard numbers in the detail fields. Naming segments, customers and suppliers is encouraged. No citations or URLs in the text.`

var chainSchema = json.RawMessage(`{
  "type": "object",
  "additionalProperties": false,
  "required": ["summary", "logic", "chain", "drivers", "risks", "watch"],
  "$defs": {
    "text": {
      "type": "object", "additionalProperties": false, "required": ["zh", "en"],
      "properties": {"zh": {"type": "string"}, "en": {"type": "string"}}
    },
    "texts": {"type": "array", "items": {"$ref": "#/$defs/text"}},
    "node": {
      "type": "object", "additionalProperties": false, "required": ["id", "label", "role", "detail", "facts", "supply", "revenueShare", "companies", "rivals"],
      "properties": {
        "id": {"type": "string"},
        "label": {"$ref": "#/$defs/text"},
        "role": {"$ref": "#/$defs/text"},
        "detail": {"$ref": "#/$defs/text"},
        "facts": {
          "type": "array",
          "items": {
            "type": "object", "additionalProperties": false, "required": ["label", "value"],
            "properties": {"label": {"$ref": "#/$defs/text"}, "value": {"$ref": "#/$defs/text"}}
          }
        },
        "supply": {
          "anyOf": [
            {"type": "null"},
            {
              "type": "object", "additionalProperties": false, "required": ["level", "note"],
              "properties": {
                "level": {"type": "string", "enum": ["shortage", "tight", "balanced", "surplus"]},
                "note": {"$ref": "#/$defs/text"}
              }
            }
          ]
        },
        "revenueShare": {
          "anyOf": [
            {"type": "null"},
            {
              "type": "object", "additionalProperties": false, "required": ["pct", "period"],
              "properties": {"pct": {"type": "number"}, "period": {"$ref": "#/$defs/text"}}
            }
          ]
        },
        "rivals": {"type": "array", "items": {"type": "string"}},
        "companies": {
          "type": "array",
          "items": {
            "type": "object", "additionalProperties": false, "required": ["code", "market", "name"],
            "properties": {
              "code": {"type": "string"},
              "market": {"type": "string", "enum": ["US", "A", "HK", "OTHER"]},
              "name": {"type": "string"}
            }
          }
        }
      }
    },
    "nodes": {"type": "array", "items": {"$ref": "#/$defs/node"}}
  },
  "properties": {
    "summary": {"$ref": "#/$defs/text"},
    "logic": {"$ref": "#/$defs/texts"},
    "chain": {
      "type": "object", "additionalProperties": false,
      "required": ["upstream", "core", "downstream", "demand", "edges"],
      "properties": {
        "upstream": {"$ref": "#/$defs/nodes"},
        "core": {"$ref": "#/$defs/nodes"},
        "downstream": {"$ref": "#/$defs/nodes"},
        "demand": {"$ref": "#/$defs/nodes"},
        "edges": {
          "type": "array",
          "items": {
            "type": "object", "additionalProperties": false, "required": ["from", "to", "label", "detail"],
            "properties": {"from": {"type": "string"}, "to": {"type": "string"}, "label": {"$ref": "#/$defs/text"}, "detail": {"$ref": "#/$defs/text"}}
          }
        }
      }
    },
    "drivers": {"$ref": "#/$defs/texts"},
    "risks": {"$ref": "#/$defs/texts"},
    "watch": {"$ref": "#/$defs/texts"}
  }
}`)

// 模型的原始输出（公司还没校验）
type rawChainCompany struct {
	Code   string `json:"code"`
	Market string `json:"market"`
	Name   string `json:"name"`
}

type rawChainNode struct {
	ID        string            `json:"id"`
	Label     ChainText         `json:"label"`
	Role      ChainText         `json:"role"`
	Detail    ChainText         `json:"detail"`
	Facts     []ChainFact       `json:"facts"`
	Supply    *ChainSupply      `json:"supply"`
	Share     *ChainShare       `json:"revenueShare"`
	Companies []rawChainCompany `json:"companies"`
	Rivals    []string          `json:"rivals"`
}

type rawChainEdge struct {
	From   string    `json:"from"`
	To     string    `json:"to"`
	Label  ChainText `json:"label"`
	Detail ChainText `json:"detail"`
}

type rawChain struct {
	Summary ChainText   `json:"summary"`
	Logic   []ChainText `json:"logic"`
	Chain   struct {
		Upstream   []rawChainNode `json:"upstream"`
		Core       []rawChainNode `json:"core"`
		Downstream []rawChainNode `json:"downstream"`
		Demand     []rawChainNode `json:"demand"`
		Edges      []rawChainEdge `json:"edges"`
	} `json:"chain"`
	Drivers []ChainText `json:"drivers"`
	Risks   []ChainText `json:"risks"`
	Watch   []ChainText `json:"watch"`
}

func chainPrompt(id *Identity, c *Company, filing *SecFiling, rivals []Rival) string {
	var b strings.Builder
	fmt.Fprintf(&b, "Company: %s (%s, listed on %s)\n", c.Name, id.Code, marketNames[id.Kind])
	field := func(label string, v *string) {
		if v != nil && *v != "" {
			fmt.Fprintf(&b, "%s: %s\n", label, *v)
		}
	}
	field("English name", c.EnglishName)
	field("Full name", c.FullName)
	field("Industry", c.Industry)
	field("Main business", c.Business)
	field("Profile", c.Profile)
	if c.Mix != nil && c.Mix.Product != nil {
		names := make([]string, 0, len(c.Mix.Product.Items))
		for _, s := range c.Mix.Product.Items {
			if !s.Sub {
				names = append(names, fmt.Sprintf("%s %.0f%%", s.Name, s.Ratio*100))
			}
		}
		if len(names) > 0 {
			fmt.Fprintf(&b, "Revenue by segment (%s): %s\n", c.Mix.Product.Period, strings.Join(names, ", "))
		}
	}
	if c.Mix != nil && c.Mix.Region != nil {
		names := make([]string, 0, len(c.Mix.Region.Items))
		for _, s := range c.Mix.Region.Items {
			if !s.Sub {
				names = append(names, fmt.Sprintf("%s %.0f%%", s.Name, s.Ratio*100))
			}
		}
		if len(names) > 0 {
			fmt.Fprintf(&b, "Revenue by region (%s): %s\n", c.Mix.Region.Period, strings.Join(names, ", "))
		}
	}
	if len(c.Annual) > 0 {
		years := make([]string, 0, len(c.Annual))
		for _, y := range c.Annual {
			if y.Revenue != nil {
				line := fmt.Sprintf("FY%s revenue %.2fB", y.Year, *y.Revenue/1e9)
				if y.Profit != nil {
					line += fmt.Sprintf(", net income %.2fB", *y.Profit/1e9)
				}
				years = append(years, line)
			}
		}
		if len(years) > 0 {
			fmt.Fprintf(&b, "Annual results (reporting currency): %s\n", strings.Join(years, "; "))
		}
	}
	if filing != nil && filing.Competition != "" {
		fmt.Fprintf(&b, "\nExcerpts from the company's %s filed %s:\n<filing>\n%s\n</filing>\n", filing.Form, filing.FiledAt, filing.Competition)
	}
	if len(rivals) > 0 {
		b.WriteString("\nDirect competitors (code — where they compete); assign them to core nodes via the rivals field:\n")
		for _, r := range rivals {
			fmt.Fprintf(&b, "- %s — %s\n", rivalCode(r.ID), r.En)
		}
	}
	fmt.Fprintf(&b, "\nToday is %s. Write the value-chain analysis of this company.", time.Now().Format("2006-01-02"))
	return b.String()
}

// askChain 调模型（带联网搜索），服务端工具循环暂停（pause_turn）时接着跑，最多续 4 次。
func askChain(ctx context.Context, prompt string) (*rawChain, error) {
	if !anthropicEnabled() {
		data, err := askGemini(ctx, chainSystem+geminiNoSearchNote, prompt, chainSchema, false)
		if err != nil {
			return nil, err
		}
		var out rawChain
		if err := json.Unmarshal(data, &out); err != nil {
			return nil, fmt.Errorf("模型输出不是合法 JSON：%w", err)
		}
		return &out, nil
	}
	client := anthropic.NewClient()
	messages := []anthropic.BetaMessageParam{anthropic.NewBetaUserMessage(anthropic.NewBetaTextBlock(prompt))}
	for round := 0; round < 5; round++ {
		msg, err := client.Beta.Messages.New(ctx, anthropic.BetaMessageNewParams{
			Model:     anthropic.Model(rivalModel()),
			MaxTokens: 32000,
			System:    []anthropic.BetaTextBlockParam{{Text: chainSystem}},
			Messages:  messages,
			Tools: []anthropic.BetaToolUnionParam{
				{OfWebSearchTool20260318: &anthropic.BetaWebSearchTool20260318Param{MaxUses: anthropic.Int(6)}},
			},
			OutputConfig: anthropic.BetaOutputConfigParam{
				Effort: anthropic.BetaOutputConfigEffortHigh,
				Format: anthropic.BetaJSONOutputFormatParam{Schema: chainSchema},
			},
			// 被安全分类器拒绝时由服务端自动换模型重试
			Betas:     []anthropic.AnthropicBeta{anthropic.AnthropicBetaServerSideFallback2026_07_01},
			Fallbacks: anthropic.BetaFallbacksParamOfDefault(),
		})
		if err != nil {
			return nil, err
		}
		switch msg.StopReason {
		case anthropic.BetaStopReasonPauseTurn:
			messages = append(messages, msg.ToParam())
			continue
		case anthropic.BetaStopReasonRefusal:
			return nil, errors.New("模型拒绝了请求")
		case anthropic.BetaStopReasonMaxTokens:
			return nil, errors.New("模型输出被截断")
		}
		// 结构化输出：最后一个文本块是 JSON（前面可能有搜索过程中的文字）
		var last string
		for _, block := range msg.Content {
			if t, ok := block.AsAny().(anthropic.BetaTextBlock); ok && strings.TrimSpace(t.Text) != "" {
				last = t.Text
			}
		}
		var out rawChain
		if err := json.Unmarshal([]byte(last), &out); err != nil {
			return nil, fmt.Errorf("模型输出不是合法 JSON：%w", err)
		}
		return &out, nil
	}
	return nil, errors.New("联网搜索轮次过多，没有得到结果")
}

var chainMarkets = map[string]MarketKind{"US": KindUS, "A": KindA, "HK": KindHK}

// verifyChain 把模型输出整理成前端格式：公司用东方财富搜索校验，通过的挂 secid；边只保留两端都存在的。
func verifyChain(ctx context.Context, self *Identity, raw *rawChain, rivals []Rival) *CompanyChain {
	allowed := map[string]bool{}
	for _, r := range rivals {
		allowed[rivalCode(r.ID)] = true
	}
	out := &CompanyChain{
		Summary: raw.Summary, Logic: raw.Logic, Drivers: raw.Drivers, Risks: raw.Risks, Watch: raw.Watch,
		Names: map[string]string{},
	}
	cache := map[string]*SearchHit{}
	lookups := 0
	ids := map[string]bool{}
	convert := func(nodes []rawChainNode) []ChainNode {
		list := []ChainNode{}
		for i, n := range nodes {
			if i >= 3 {
				break
			}
			nodeID := strings.TrimSpace(n.ID)
			if nodeID == "" || ids[nodeID] || n.Label.Zh == "" {
				continue
			}
			ids[nodeID] = true
			node := ChainNode{ID: nodeID, Label: n.Label}
			if n.Role.Zh != "" {
				role := n.Role
				node.Role = &role
			}
			if n.Detail.Zh != "" {
				detail := n.Detail
				node.Detail = &detail
			}
			for _, f := range n.Facts {
				if f.Label.Zh != "" && f.Value.Zh != "" && len(node.Facts) < 5 {
					node.Facts = append(node.Facts, f)
				}
			}
			if n.Supply != nil && supplyLevels[n.Supply.Level] {
				supply := *n.Supply
				node.Supply = &supply
			}
			if n.Share != nil && n.Share.Pct > 0 && n.Share.Pct <= 100 {
				share := *n.Share
				node.RevenueShare = &share
			}
			for _, c := range n.Companies {
				kind, ok := chainMarkets[c.Market]
				if !ok || lookups >= 48 {
					continue
				}
				key := c.Market + ":" + c.Code + ":" + c.Name
				hit, seen := cache[key]
				if !seen {
					lookups++
					hit = findListing(ctx, kind, normalizeRivalCode(kind, c.Code), strings.TrimSpace(c.Name))
					cache[key] = hit
				}
				if hit == nil || hit.Secid == self.Secid {
					continue
				}
				dup := false
				for _, s := range node.Stocks {
					dup = dup || s == hit.Secid
				}
				if !dup {
					node.Stocks = append(node.Stocks, hit.Secid)
					out.Names[hit.Secid] = hit.Name
				}
			}
			for _, code := range n.Rivals {
				code = strings.ToUpper(strings.TrimSpace(code))
				if allowed[code] && !contains(node.Rivals, code) {
					node.Rivals = append(node.Rivals, code)
				}
			}
			list = append(list, node)
		}
		return list
	}
	allowedCore := allowed
	allowed = map[string]bool{}
	out.Chain.Upstream = convert(raw.Chain.Upstream)
	allowed = allowedCore
	out.Chain.Core = convert(raw.Chain.Core)
	allowed = map[string]bool{}
	out.Chain.Downstream = convert(raw.Chain.Downstream)
	out.Chain.Demand = convert(raw.Chain.Demand)
	out.Chain.Edges = []ChainEdge{}
	for _, e := range raw.Chain.Edges {
		if len(out.Chain.Edges) >= 12 || !ids[e.From] || !ids[e.To] || e.From == e.To {
			continue
		}
		edge := ChainEdge{From: e.From, To: e.To}
		if e.Label.Zh != "" {
			label := e.Label
			edge.Label = &label
		}
		if e.Detail.Zh != "" {
			detail := e.Detail
			edge.Detail = &detail
		}
		out.Chain.Edges = append(out.Chain.Edges, edge)
	}
	return out
}

// ImportChain 导入一份离线写好的分析（格式同模型输出，另带 basis），校验公司代码后存库。
// 给 cmd/chainimport 用：没配 API key 时由人工 / Claude Code 预先生成热门公司。返回校验后丢掉的公司数。
func ImportChain(ctx context.Context, secid string, data []byte, model string) (dropped int, err error) {
	id := ParseSecid(secid)
	if id == nil {
		return 0, fmt.Errorf("代码格式不正确：%s", secid)
	}
	var raw struct {
		rawChain
		Basis string `json:"basis"`
	}
	if err := json.Unmarshal(data, &raw); err != nil {
		return 0, err
	}
	result := verifyChain(ctx, id, &raw.rawChain, nil)
	if len(result.Chain.Core) == 0 || result.Summary.Zh == "" {
		return 0, errors.New("缺少核心环节或结论")
	}
	total, kept := 0, 0
	for _, col := range [][]rawChainNode{raw.Chain.Upstream, raw.Chain.Core, raw.Chain.Downstream, raw.Chain.Demand} {
		for _, n := range col {
			for _, c := range n.Companies {
				if _, ok := chainMarkets[c.Market]; ok {
					total++
				}
			}
		}
	}
	for _, col := range [][]ChainNode{result.Chain.Upstream, result.Chain.Core, result.Chain.Downstream, result.Chain.Demand} {
		for _, n := range col {
			kept += len(n.Stocks)
		}
	}
	out, err := json.Marshal(result)
	if err != nil {
		return 0, err
	}
	rec := &chainRecord{Key: id.Secid, Status: "ok", Data: out, Model: model, Basis: raw.Basis, UpdatedAt: time.Now()}
	return total - kept, chains.putChain(ctx, rec)
}

// generateChain 生成并校验一家公司的产业链分析，返回待存的记录（失败也返回，用于退避）。
func generateChain(ctx context.Context, id *Identity) *chainRecord {
	rec := &chainRecord{Key: id.Secid, Model: rivalModel(), UpdatedAt: time.Now()}
	company, err := LoadCompany(ctx, id.Secid)
	if err != nil || company == nil {
		rec.Status, rec.Error = "failed", fmt.Sprintf("取不到公司资料：%v", err)
		return rec
	}
	var filing *SecFiling
	basis := []string{}
	if id.Kind == KindUS {
		if f, err := LatestAnnualFiling(ctx, id.Code); err != nil {
			log.Printf("[chain] %s: 取不到 SEC 年报：%v", id.Secid, err)
		} else {
			filing = f
			basis = append(basis, fmt.Sprintf("%s %s", f.Form, f.FiledAt))
		}
	}
	if anthropicEnabled() {
		basis = append(basis, "web")
	}
	rec.Basis = strings.Join(basis, " · ")
	rivals := chainRivals(ctx, id, company)
	raw, err := askChain(ctx, chainPrompt(id, company, filing, rivals))
	if err != nil {
		rec.Status, rec.Error = "failed", err.Error()
		return rec
	}
	result := verifyChain(ctx, id, raw, rivals)
	if len(result.Chain.Core) == 0 || result.Summary.Zh == "" {
		rec.Status, rec.Error = "failed", "模型输出缺少核心环节或结论"
		return rec
	}
	data, err := json.Marshal(result)
	if err != nil {
		rec.Status, rec.Error = "failed", err.Error()
		return rec
	}
	rec.Status, rec.Data = "ok", data
	return rec
}

// SetChainRivals 给已存的公司产业链补上“哪个对手在和哪块业务竞争”：rivals 是 对手代码 → 本公司业务 id 列表。
// 只改本公司各业务节点的 rivals，其余内容、依据、更新时间都不动（不触发按时间的重新生成）。返回挂上对手的业务数。
func SetChainRivals(ctx context.Context, key string, rivals map[string][]string) (int, error) {
	rec, err := chains.getChain(ctx, key)
	if err != nil {
		return 0, err
	}
	if rec == nil || rec.Status != "ok" {
		return 0, fmt.Errorf("%s 没有可用的产业链分析", key)
	}
	var doc map[string]json.RawMessage
	if err := json.Unmarshal(rec.Data, &doc); err != nil {
		return 0, err
	}
	var chain map[string]json.RawMessage
	if err := json.Unmarshal(doc["chain"], &chain); err != nil {
		return 0, err
	}
	var core []map[string]any
	if err := json.Unmarshal(chain["core"], &core); err != nil {
		return 0, err
	}
	bySegment := map[string][]string{}
	codes := make([]string, 0, len(rivals))
	for code := range rivals {
		codes = append(codes, code)
	}
	sort.Strings(codes)
	for _, code := range codes {
		for _, seg := range rivals[code] {
			bySegment[seg] = append(bySegment[seg], code)
		}
	}
	n := 0
	for _, node := range core {
		id, _ := node["id"].(string)
		if list := bySegment[id]; len(list) > 0 {
			node["rivals"] = list
			n++
		} else {
			delete(node, "rivals")
		}
	}
	if chain["core"], err = json.Marshal(core); err != nil {
		return 0, err
	}
	if doc["chain"], err = json.Marshal(chain); err != nil {
		return 0, err
	}
	if rec.Data, err = json.Marshal(doc); err != nil {
		return 0, err
	}
	return n, chains.putChain(ctx, rec)
}

// geminiNoSearchNote 免费层的 Gemini 不能联网：数字只用给出的资料，别凭记忆编。
const geminiNoSearchNote = `

IMPORTANT: web search is NOT available in this run, and your training data may be out of date. Every figure (revenue, shares, growth, amounts, dates) must come from the company facts, annual results, segment / region data or filing excerpts given in the prompt; use their periods. Where nothing is given, stay qualitative and do not guess numbers. Relationships (suppliers, customers, channels) may come from well-established public knowledge, but name a company only if you are confident the relationship is current. Ignore the instruction above about web search.`

// rivalCode 对手 ID 转成 /api/insight 里 peer.code 的写法：美股本来就是代码，A 股、港股的 secid 取代码部分。
func rivalCode(idText string) string {
	if strings.Contains(idText, ".") {
		if id := ParseSecid(idText); id != nil {
			return strings.ToUpper(id.Code)
		}
	}
	return strings.ToUpper(idText)
}

// chainRivals 生成产业链前先拿到直接对手（人工表 → 已存 AI 结果 → 现场生成一次），好让模型把对手挂到各业务上。
func chainRivals(ctx context.Context, id *Identity, company *Company) []Rival {
	key := id.Secid
	if id.Kind == KindUS {
		key = id.Code
	}
	if list, ok := curatedRivals[key]; ok && len(list) > 0 {
		return list
	}
	if rec, err := store.get(ctx, key); err == nil && rec != nil && rec.Status == "ok" && !rec.stale(time.Now()) {
		return rec.Items
	}
	rec := generateRivals(ctx, key, id, company)
	if err := store.put(ctx, rec); err != nil {
		log.Printf("[chain] 保存 %s 的对手失败：%v", key, err)
	}
	if rec.Status != "ok" {
		return nil
	}
	return rec.Items
}

func contains(list []string, s string) bool {
	for _, v := range list {
		if v == s {
			return true
		}
	}
	return false
}
