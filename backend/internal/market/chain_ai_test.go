package market

import (
	"context"
	"encoding/json"
	"testing"
)

func TestChainSchemaIsValidJSON(t *testing.T) {
	var v map[string]any
	if err := json.Unmarshal(chainSchema, &v); err != nil {
		t.Fatalf("chainSchema 不是合法 JSON：%v", err)
	}
}

// 不挂公司的节点不需要联网校验：检查列上限、重复 id、悬空的边
func TestVerifyChainStructure(t *testing.T) {
	raw := &rawChain{Summary: ChainText{Zh: "结论", En: "Summary"}}
	node := func(id string) rawChainNode {
		return rawChainNode{ID: id, Label: ChainText{Zh: id, En: id}, Role: ChainText{Zh: "角色", En: "role"}}
	}
	raw.Chain.Upstream = []rawChainNode{node("a"), node("b"), node("c"), node("d")}
	raw.Chain.Core = []rawChainNode{node("core"), node("a")}
	raw.Chain.Demand = []rawChainNode{node("buyer")}
	raw.Chain.Edges = []rawChainEdge{{From: "a", To: "core"}, {From: "d", To: "core"}}
	out := verifyChain(context.Background(), &Identity{Secid: "105.TEST"}, raw, nil)
	if len(out.Chain.Upstream) != 3 {
		t.Errorf("上游应截到 3 个，得到 %d", len(out.Chain.Upstream))
	}
	if len(out.Chain.Core) != 1 || out.Chain.Core[0].ID != "core" {
		t.Errorf("核心列应去掉重复的 a，得到 %+v", out.Chain.Core)
	}
	if out.Chain.Downstream == nil || len(out.Chain.Downstream) != 0 {
		t.Errorf("空列应是空数组而不是 null")
	}
	if len(out.Chain.Edges) != 1 || out.Chain.Edges[0].From != "a" {
		t.Errorf("指向被截掉节点 d 的边应丢弃，得到 %+v", out.Chain.Edges)
	}
}
