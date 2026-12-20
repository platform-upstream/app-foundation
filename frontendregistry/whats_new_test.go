package frontendregistry

import (
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// Module whats-new: installs and checks its three files beside design, and its CSS sits in the
// design components layer with every look value a design token (no literal length, colour,
// weight; media conditions only at the tablet breakpoint).
func TestWhatsNewModule(t *testing.T) {
	registry, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if got := registry.manifest.Modules["whats-new"].Requires; len(got) != 1 || got[0] != "design" {
		t.Fatalf("whats-new requires %v, want [design]", got)
	}
	target := t.TempDir()
	if err := registry.Install(target, "whats-new"); err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"src/foundation/whats-new.ts", "src/foundation/WhatsNew.tsx", "src/foundation/whats-new.css"} {
		if _, err := os.Stat(filepath.Join(target, filepath.FromSlash(name))); err != nil {
			t.Fatalf("%s: %v", name, err)
		}
	}
	if differences, err := registry.Check(target, "whats-new"); err != nil || len(differences) != 0 {
		t.Fatalf("check after install: %v %v", differences, err)
	}

	css := stripComments(readSource(t, "sources/whats-new/whats-new.css"))
	if !strings.HasPrefix(strings.TrimSpace(css), "@layer design.components {") || strings.Contains(css, "!important") {
		t.Fatal("whats-new.css must sit in @layer design.components without !important")
	}
	for _, m := range regexp.MustCompile(`@media[^{]*\{`).FindAllString(css, -1) {
		if m != "@media (min-width: 744px) {" {
			t.Errorf("whats-new.css: media condition %q, only the tablet breakpoint (744px) is used", m)
		}
	}
	body := regexp.MustCompile(`@media[^{]*\{`).ReplaceAllString(css, "{")
	for _, check := range []struct{ name, pattern string }{
		{"length", `(?:^|[^\w.-])\d*\.?\d+(px|rem|em|vw|vh|ms|s)\b`},
		{"hex colour", `#[0-9a-fA-F]{3,8}\b`},
		{"colour function", `(?:^|[^\w-])(rgba?|hsla?|oklab|oklch)\(`},
		{"font-weight", `font-weight\s*:\s*\d`},
	} {
		for _, match := range regexp.MustCompile(check.pattern).FindAllString(body, -1) {
			t.Errorf("whats-new.css: %s %q outside a token", check.name, strings.TrimSpace(match))
		}
	}
	tokens := readSource(t, "sources/design/tokens.css")
	for _, m := range regexp.MustCompile(`var\((--ds-[\w-]+)\)`).FindAllStringSubmatch(body, -1) {
		if !strings.Contains(tokens, m[1]+":") {
			t.Errorf("whats-new.css reads %s, which tokens.css does not define", m[1])
		}
	}
	if !strings.Contains(tokens, "--ds-bp-tablet: 744px;") {
		t.Error("the tablet breakpoint moved: update whats-new.css and this test")
	}
}

func TestWhatsNewLogic(t *testing.T) {
	runNodeTSTest(t, "whats_new_test.mjs", "whats-new/whats-new.ts")
}
