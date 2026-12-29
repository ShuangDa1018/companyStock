package market

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"strings"
	"time"

	"github.com/anthropics/anthropic-sdk-go/v2"
)

// AI 整理直接竞争对手。
//
// 行业分类给不出真正的对手（英伟达在 Nasdaq 归 Semiconductors，同组是存储、设备厂商；
// 它在 AI 芯片上的对手谷歌却归在互联网）。所以让模型按主营业务判断，依据是：
//   - 美股：SEC 年报（10-K / 20-F）里讲竞争的原文段落，公司自己点名的对手最可靠；
//   - 所有市场：公司简介、主营业务、行业。
// 模型给出的每个代码都要用东方财富搜索校验（真实存在、同一市场），通不过的丢掉。

const (
	rivalMax          = 6
	rivalDefaultModel = "claude-opus-5-5"
)

func rivalModel() string {
	if !anthropicEnabled() && geminiEnabled() {
		return geminiModel()
	}
	if m := os.Getenv("RIVALS_MODEL"); m != "" {
		return m
	}
	return rivalDefaultModel
}

// aiEnabled 配了 Anthropic 或 Gemini 的 key 才生成；都没配时只用人工表和行业分类。优先用 Anthropic。
func aiEnabled() bool {
	return anthropicEnabled() || geminiEnabled()
}

const rivalSystem = `You identify a listed company's direct business competitors for an investor research site.

Rules:
- Direct competitors only: companies that sell competing products or services to the same customers. Exclude suppliers, customers, distributors and partners unless they also sell a competing product (e.g. a cloud provider that builds its own AI chips does compete with a GPU maker).
- Only companies listed on the SAME market as the target (given below), because the site compares market cap and P/E side by side in one currency. A US-listed target gets US-listed rivals only (NYSE/Nasdaq/NYSE American; ADRs count). An A-share target gets Shanghai/Shenzhen/Beijing A-shares only. A Hong Kong target gets HKEX-listed companies only. Leave out strong rivals listed elsewhere.
- At most 6, ordered from most to least direct. Fewer is fine; an empty list is fine if nothing qualifies. Do not pad with loosely related companies.
- When an annual-report excerpt is provided, prefer the competitors the company itself names there, but still apply the rules above (filings also name suppliers and customers).
- code: the exchange ticker as listed on that market — US like "AMD" or "BRK.B"; A-share 6 digits like "300014"; Hong Kong 5 digits like "09988". Use the primary common-stock line, not preferreds, warrants or B-shares.
- zh / en: one short phrase naming the business where they compete, specific to the product (e.g. "数据中心 GPU" / "Data-center GPUs"), in Simplified Chinese and English respectively. No full sentences.
- Only include companies you are confident are currently listed under that code.`

// rivalSchema 结构化输出的 JSON Schema。
var rivalSchema = json.RawMessage(`{
  "type": "object",
  "additionalProperties": false,
  "required": ["rivals"],
  "properties": {
    "rivals": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["code", "name", "zh", "en"],
        "properties": {
          "code": {"type": "string", "description": "Ticker on the target's market"},
          "name": {"type": "string", "description": "Company name"},
          "zh": {"type": "string", "description": "Where they compete, Simplified Chinese phrase"},
          "en": {"type": "string", "description": "Where they compete, English phrase"}
        }
      }
    }
  }
}`)

type rivalCandidate struct {
	Code string `json:"code"`
	Name string `json:"name"`
	Zh   string `json:"zh"`
	En   string `json:"en"`
}

var marketNames = map[MarketKind]string{
	KindUS: "US (NYSE / Nasdaq / NYSE American)",
	KindA:  "China A-shares (Shanghai / Shenzhen / Beijing)",
	KindHK: "Hong Kong (HKEX)",
}

// rivalPrompt 拼出给模型的资料：公司基本信息 + 年报竞争段落。
func rivalPrompt(id *Identity, c *Company, filing *SecFiling) string {
	var b strings.Builder
	fmt.Fprintf(&b, "Target market: %s\n", marketNames[id.Kind])
	fmt.Fprintf(&b, "Target: %s (%s)\n", c.Name, id.Code)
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
	if filing != nil && filing.Competition != "" {
		fmt.Fprintf(&b, "\nExcerpts about competition from the company's %s filed %s:\n<filing>\n%s\n</filing>\n",
			filing.Form, filing.FiledAt, filing.Competition)
	}
	b.WriteString("\nList this company's direct competitors.")
	return b.String()
}

// askRivals 调模型拿候选对手（未校验）。
func askRivals(ctx context.Context, prompt string) ([]rivalCandidate, error) {
	if !anthropicEnabled() {
		data, err := askGemini(ctx, rivalSystem, prompt, rivalSchema, false)
		if err != nil {
			return nil, err
		}
		var out struct {
			Rivals []rivalCandidate `json:"rivals"`
		}
		if err := json.Unmarshal(data, &out); err != nil {
			return nil, fmt.Errorf("模型输出不是合法 JSON：%w", err)
		}
		return out.Rivals, nil
	}
	client := anthropic.NewClient()
	msg, err := client.Beta.Messages.New(ctx, anthropic.BetaMessageNewParams{
		Model:     anthropic.Model(rivalModel()),
		MaxTokens: 16000,
		System:    []anthropic.BetaTextBlockParam{{Text: rivalSystem}},
		Messages: []anthropic.BetaMessageParam{
			anthropic.NewBetaUserMessage(anthropic.NewBetaTextBlock(prompt)),
		},
		OutputConfig: anthropic.BetaOutputConfigParam{
			Effort: anthropic.BetaOutputConfigEffortHigh,
			Format: anthropic.BetaJSONOutputFormatParam{Schema: rivalSchema},
		},
		// 被安全分类器拒绝时由服务端自动换模型重试
		Betas:     []anthropic.AnthropicBeta{anthropic.AnthropicBetaServerSideFallback2026_07_01},
		Fallbacks: anthropic.BetaFallbacksParamOfDefault(),
	})
	if err != nil {
		return nil, err
	}
	if msg.StopReason == anthropic.BetaStopReasonRefusal {
		return nil, errors.New("模型拒绝了请求")
	}
	if msg.StopReason == anthropic.BetaStopReasonMaxTokens {
		return nil, errors.New("模型输出被截断")
	}
	var text strings.Builder
	for _, block := range msg.Content {
		if t, ok := block.AsAny().(anthropic.BetaTextBlock); ok {
			text.WriteString(t.Text)
		}
	}
	var out struct {
		Rivals []rivalCandidate `json:"rivals"`
	}
	if err := json.Unmarshal([]byte(text.String()), &out); err != nil {
		return nil, fmt.Errorf("模型输出不是合法 JSON：%w", err)
	}
	return out.Rivals, nil
}

// normalizeRivalCode 把模型给的代码规整成东方财富的写法。
func normalizeRivalCode(kind MarketKind, code string) string {
	code = strings.TrimSpace(strings.ToUpper(code))
	code = strings.TrimSuffix(strings.TrimSuffix(strings.TrimSuffix(code, ".HK"), ".SH"), ".SZ")
	switch kind {
	case KindUS:
		// 东方财富美股的 BRK.B 写作 BRK_B
		return strings.NewReplacer(".", "_", "-", "_", "/", "_").Replace(code)
	case KindHK:
		for len(code) < 5 {
			code = "0" + code
		}
	}
	return code
}

// verifyRivals 用东方财富搜索校验每个候选：须真实存在、同一市场、不是自己。
// 美股返回代码，A 股、港股返回 secid（与人工表一致）。
func verifyRivals(ctx context.Context, id *Identity, cands []rivalCandidate) []Rival {
	out := []Rival{}
	seen := map[string]bool{id.Secid: true, id.Code: true}
	for _, c := range cands {
		if len(out) >= rivalMax {
			break
		}
		zh, en := strings.TrimSpace(c.Zh), strings.TrimSpace(c.En)
		if zh == "" || en == "" {
			continue
		}
		hit := findListing(ctx, id.Kind, normalizeRivalCode(id.Kind, c.Code), strings.TrimSpace(c.Name))
		if hit == nil {
			log.Printf("[rivals] %s: 丢弃 %s %s（搜不到同市场的这只股票）", id.Secid, c.Code, c.Name)
			continue
		}
		key := hit.Secid
		if id.Kind == KindUS {
			key = hit.Code
		}
		if seen[key] || seen[hit.Secid] {
			continue
		}
		seen[key], seen[hit.Secid] = true, true
		out = append(out, Rival{ID: key, Zh: zh, En: en})
	}
	return out
}

// findListing 先按代码精确匹配；代码对不上再按名称找同市场的第一条，名称须互相包含。
func findListing(ctx context.Context, kind MarketKind, code, name string) *SearchHit {
	if code != "" {
		hits, err := SearchCompanies(ctx, code)
		if err == nil {
			for i := range hits {
				if hits[i].Kind == kind && strings.EqualFold(hits[i].Code, code) {
					return &hits[i]
				}
			}
		}
	}
	if name == "" {
		return nil
	}
	hits, err := SearchCompanies(ctx, name)
	if err != nil {
		return nil
	}
	lower := strings.ToLower(name)
	for i := range hits {
		h := strings.ToLower(hits[i].Name)
		if hits[i].Kind == kind && h != "" && (strings.Contains(h, lower) || strings.Contains(lower, h)) {
			return &hits[i]
		}
	}
	return nil
}

// generateRivals 生成并校验一家公司的竞品，返回待存的记录（失败也返回记录，用于退避）。
func generateRivals(ctx context.Context, key string, id *Identity, company *Company) *rivalRecord {
	rec := &rivalRecord{Key: key, Kind: id.Kind, Model: rivalModel(), UpdatedAt: time.Now()}
	var filing *SecFiling
	if id.Kind == KindUS {
		f, err := LatestAnnualFiling(ctx, id.Code)
		if err != nil {
			log.Printf("[rivals] %s: 取不到 SEC 年报：%v", key, err)
		} else {
			filing = f
			rec.Basis = fmt.Sprintf("%s %s", f.Form, f.FiledAt)
		}
	}
	cands, err := askRivals(ctx, rivalPrompt(id, company, filing))
	if err != nil {
		rec.Status, rec.Error = "failed", err.Error()
		return rec
	}
	rec.Items = verifyRivals(ctx, id, cands)
	rec.Status = "ok"
	if len(rec.Items) == 0 {
		rec.Status = "empty"
	}
	return rec
}

// ImportRivals 把离线整理好的竞品（格式同模型输出 {"rivals": [...]}，另带 basis）校验后存库，
// 给 cmd/rivalimport 用。返回保留和丢弃（搜不到同市场股票）的家数。
func ImportRivals(ctx context.Context, secid string, data []byte, model string) (kept, dropped int, err error) {
	id := ParseSecid(secid)
	if id == nil {
		return 0, 0, fmt.Errorf("代码格式不正确：%s", secid)
	}
	var raw struct {
		Rivals []rivalCandidate `json:"rivals"`
		Basis  string           `json:"basis"`
	}
	if err := json.Unmarshal(data, &raw); err != nil {
		return 0, 0, err
	}
	key := id.Secid
	if id.Kind == KindUS {
		key = id.Code
	}
	rec := &rivalRecord{Key: key, Kind: id.Kind, Model: model, Basis: raw.Basis, UpdatedAt: time.Now()}
	rec.Items = verifyRivals(ctx, id, raw.Rivals)
	rec.Status = "ok"
	if len(rec.Items) == 0 {
		rec.Status = "empty"
	}
	n := len(raw.Rivals)
	if n > rivalMax {
		n = rivalMax
	}
	return len(rec.Items), n - len(rec.Items), store.put(ctx, rec)
}
