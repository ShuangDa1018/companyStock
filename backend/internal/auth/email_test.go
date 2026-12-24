package auth

import (
	"testing"
	"time"
)

func TestCodeBook(t *testing.T) {
	b := &codeBook{codes: map[string]*pendingCode{}}
	now := time.Now()
	code := b.issue(purposeRegister, "a@b.co", now)
	if len(code) != 6 {
		t.Fatalf("code %q", code)
	}
	if b.issue(purposeRegister, "a@b.co", now.Add(10*time.Second)) != "" {
		t.Fatal("冷却期内不该再发")
	}
	if b.check(purposeReset, "a@b.co", code, now) {
		t.Fatal("用途不同不该通过")
	}
	if !b.check(purposeRegister, "a@b.co", code, now) {
		t.Fatal("正确验证码应通过")
	}
	if b.check(purposeRegister, "a@b.co", code, now) {
		t.Fatal("验证码只能用一次")
	}

	// 过期
	code = b.issue(purposeReset, "x@y.co", now)
	if b.check(purposeReset, "x@y.co", code, now.Add(codeTTL+time.Second)) {
		t.Fatal("过期不该通过")
	}

	// 输错太多次作废
	code = b.issue(purposeReset, "z@y.co", now)
	for i := 0; i < codeMaxTries; i++ {
		b.check(purposeReset, "z@y.co", "000000x", now)
	}
	if b.check(purposeReset, "z@y.co", code, now) {
		t.Fatal("输错太多次后应作废")
	}
}
