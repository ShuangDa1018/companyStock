package market

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"
)

// Gemini 通道：没配 Anthropic key、配了 GEMINI_API_KEY 时，竞品和产业链改用 Gemini 生成（免费层可用）。
// 带 Google 搜索时 Gemini 不支持强制 JSON 输出，所以把 JSON Schema 写进提示词，再从回复里取出 JSON 对象。

// 免费层的可用型号常变、也常因为拥挤返回 503：按顺序试，前一个不可用就换下一个
var geminiModels = []string{"gemini-3.6-flash", "gemini-3.5-flash", "gemini-3-flash-preview"}

func geminiEnabled() bool { return os.Getenv("GEMINI_API_KEY") != "" }

func anthropicEnabled() bool {
	return os.Getenv("ANTHROPIC_API_KEY") != "" || os.Getenv("ANTHROPIC_AUTH_TOKEN") != ""
}

func geminiModel() string {
	if m := os.Getenv("GEMINI_MODEL"); m != "" {
		return m
	}
	return geminiModels[0]
}

func geminiModelList() []string {
	if m := os.Getenv("GEMINI_MODEL"); m != "" {
		return []string{m}
	}
	return geminiModels
}

var geminiClient = &http.Client{Timeout: 6 * time.Minute}

type geminiPart struct {
	Text string `json:"text,omitempty"`
}

type geminiContent struct {
	Role  string       `json:"role,omitempty"`
	Parts []geminiPart `json:"parts"`
}

// askGemini 按型号顺序试，遇到 503（拥挤）、404（型号下线）、429（限额）换下一个。
func askGemini(ctx context.Context, system, prompt string, schema json.RawMessage, search bool) ([]byte, error) {
	var last error
	for _, model := range geminiModelList() {
		out, err := askGeminiModel(ctx, model, system, prompt, schema, search)
		if err == nil {
			return out, nil
		}
		last = err
		var se *geminiStatusError
		if !errors.As(err, &se) || (se.code != 503 && se.code != 404 && se.code != 429) {
			return nil, err
		}
	}
	return nil, last
}

type geminiStatusError struct {
	code int
	msg  string
}

func (e *geminiStatusError) Error() string {
	return fmt.Sprintf("Gemini 返回 %d：%s", e.code, e.msg)
}

// askGeminiModel 发一轮请求，search 为真时带 Google 搜索；返回模型给出的 JSON 文本。
func askGeminiModel(ctx context.Context, model, system, prompt string, schema json.RawMessage, search bool) ([]byte, error) {
	instruction := system + "\n\nReturn ONLY one JSON object, no markdown fences and no text before or after it, that validates against this JSON Schema:\n" + string(schema)
	body := map[string]any{
		"systemInstruction": geminiContent{Parts: []geminiPart{{Text: instruction}}},
		"contents":          []geminiContent{{Role: "user", Parts: []geminiPart{{Text: prompt}}}},
		"generationConfig":  map[string]any{"maxOutputTokens": 32768, "temperature": 0.4},
	}
	if search {
		body["tools"] = []map[string]any{{"google_search": map[string]any{}}}
	} else {
		cfg := body["generationConfig"].(map[string]any)
		cfg["responseMimeType"] = "application/json"
	}
	data, err := json.Marshal(body)
	if err != nil {
		return nil, err
	}
	url := "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent"
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", os.Getenv("GEMINI_API_KEY"))
	res, err := geminiClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	raw, err := io.ReadAll(res.Body)
	if err != nil {
		return nil, err
	}
	if res.StatusCode != http.StatusOK {
		msg := string(raw)
		if len(msg) > 300 {
			msg = msg[:300]
		}
		return nil, &geminiStatusError{code: res.StatusCode, msg: msg}
	}
	var out struct {
		Candidates []struct {
			Content      geminiContent `json:"content"`
			FinishReason string        `json:"finishReason"`
		} `json:"candidates"`
		PromptFeedback *struct {
			BlockReason string `json:"blockReason"`
		} `json:"promptFeedback"`
	}
	if err := json.Unmarshal(raw, &out); err != nil {
		return nil, err
	}
	if out.PromptFeedback != nil && out.PromptFeedback.BlockReason != "" {
		return nil, fmt.Errorf("Gemini 拒绝了请求：%s", out.PromptFeedback.BlockReason)
	}
	if len(out.Candidates) == 0 {
		return nil, errors.New("Gemini 没有返回结果")
	}
	c := out.Candidates[0]
	if c.FinishReason == "MAX_TOKENS" {
		return nil, errors.New("模型输出被截断")
	}
	var text strings.Builder
	for _, p := range c.Content.Parts {
		text.WriteString(p.Text)
	}
	obj := extractJSONObject(text.String())
	if obj == "" {
		return nil, fmt.Errorf("Gemini 回复里没有 JSON（finish=%s）", c.FinishReason)
	}
	return []byte(obj), nil
}

// extractJSONObject 取回复里第一个 { 到最后一个 } 之间的内容（去掉 ```json 围栏和前后说明文字）。
func extractJSONObject(s string) string {
	start := strings.Index(s, "{")
	end := strings.LastIndex(s, "}")
	if start < 0 || end <= start {
		return ""
	}
	return s[start : end+1]
}
