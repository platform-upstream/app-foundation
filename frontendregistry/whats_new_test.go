package frontendregistry

import (
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// Module whats-new: installs and checks its files beside design, and its CSS sits in the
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
	for _, name := range []string{"src/foundation/whats-new.ts", "src/foundation/WhatsNew.tsx", "src/foundation/WhatsNewCards.tsx", "src/foundation/WhatsNewScenes.tsx", "src/foundation/WhatsNewKit.tsx", "src/foundation/whats-new.css"} {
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
		if rest := strings.NewReplacer("(min-width: 744px)", "", "(max-height: 480px)", "", "(prefers-reduced-motion: no-preference)", "", "(prefers-reduced-motion: reduce)", "", "and", "").Replace(m); strings.TrimSpace(strings.Trim(rest, "@media {")) != "" {
			t.Errorf("whats-new.css: media condition %q, only the tablet breakpoint (744px), a phone on its side (480px high) and reduced motion are used", m)
		}
	}
	for _, m := range regexp.MustCompile(`@container[^{]*\{`).FindAllString(css, -1) {
		if !regexp.MustCompile(`^@container \((min-height: 760px|max-height: 640px)\) \{$`).MatchString(m) {
			t.Errorf("whats-new.css: container condition %q, only the height of the walk-through (760px, 640px) is asked for", m)
		}
	}
	body := regexp.MustCompile(`@(media|container)[^{]*\{`).ReplaceAllString(css, "{")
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

// Every scene name an entry may carry is drawn, and every class a scene uses for a movement has its
// keyframes: a missing one would leave a card without a picture or a part standing still.
func TestWhatsNewScenes(t *testing.T) {
	logic := readSource(t, "sources/whats-new/whats-new.ts")
	scenes := readSource(t, "sources/whats-new/WhatsNewScenes.tsx")
	css := readSource(t, "sources/whats-new/whats-new.css")
	list := regexp.MustCompile(`(?s)WHATS_NEW_SCENES = \[(.*?)\]`).FindStringSubmatch(logic)
	if list == nil {
		t.Fatal("whats-new.ts lost WHATS_NEW_SCENES (the platform's CI reads the names from there)")
	}
	names := regexp.MustCompile(`'([a-z]+)'`).FindAllStringSubmatch(list[1], -1)
	if len(names) < 20 {
		t.Fatalf("only %d scenes", len(names))
	}
	for _, n := range names {
		if !regexp.MustCompile(`(?m)^  ` + n[1] + `: \(`).MatchString(scenes) {
			t.Errorf("scene %s is not drawn", n[1])
		}
	}
	for _, a := range regexp.MustCompile(`\ba="([a-z]+)"|wn-a-([a-z]+)\b`).FindAllStringSubmatch(scenes, -1) {
		if n := a[1] + a[2]; !strings.Contains(css, ".wn-a-"+n+" {") {
			t.Errorf("movement %s has no rule in whats-new.css", n)
		}
	}
	for _, k := range regexp.MustCompile(`--wn-k: ([\w-]+)`).FindAllStringSubmatch(css, -1) {
		if !strings.Contains(css, "@keyframes "+k[1]+" ") {
			t.Errorf("keyframes %s are missing", k[1])
		}
	}
}

func TestWhatsNewLogic(t *testing.T) {
	runNodeTSTest(t, "whats_new_test.mjs", "whats-new/whats-new.ts")
}
