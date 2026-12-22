package frontendregistry

import (
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"testing"
)

// The design module is the one look-bearing module (handbook decision 0006). Its CSS sits in its
// own layers after foundation, so the application's unlayered rules still win.
func TestDesignLayers(t *testing.T) {
	tokens := stripComments(readSource(t, "sources/design/tokens.css"))
	components := stripComments(readSource(t, "sources/design/components.css"))
	// theme and base first: a Tailwind preflight (@layer base) loses against the components;
	// design.brand between tokens and a11y: a brand file wins over defaults, user settings win over it.
	if !strings.HasPrefix(strings.TrimSpace(tokens), "@layer theme, base, foundation, design.tokens, design.brand, design.a11y, design.components;") {
		t.Fatal("tokens.css must declare the layer order theme, base, foundation, design.tokens, design.brand, design.a11y, design.components first")
	}
	if !strings.Contains(tokens, "@layer design.tokens {") || !strings.HasPrefix(strings.TrimSpace(components), "@layer design.components {") {
		t.Fatal("tokens.css and components.css must sit wholly in their layers")
	}
	for name, css := range map[string]string{"tokens.css": tokens, "components.css": components} {
		if strings.Contains(css, "!important") {
			t.Fatalf("%s uses !important: in a layer it beats every application rule", name)
		}
	}
}

// Owner rule: every value is a central variable. components.css writes no literal length,
// duration, colour, decimal or z-index; only @media/@container conditions (they cannot read
// variables), 100vw/100dvh/1em, zero fallbacks and percentages are left.
func TestDesignComponentsUseTokensOnly(t *testing.T) {
	css := stripComments(readSource(t, "sources/design/components.css"))
	conditions := regexp.MustCompile(`@(media|container)[^{]*\{`)
	body := conditions.ReplaceAllString(css, "{")
	checks := []struct {
		name    string
		pattern *regexp.Regexp
		allow   map[string]bool
	}{
		{"length or duration", regexp.MustCompile(`(?:^|[^\w.-])(\d*\.?\d+)(px|rem|em|vw|vh|dvh|svh|lvh|cqi|ms|s|deg)\b`), map[string]bool{"100vw": true, "100dvh": true, "1em": true, "0px": true, "0s": true}},
		{"decimal", regexp.MustCompile(`(?:^|[^\w.#-])(\d*\.\d+)(?:[^\w%]|$)`), nil},
		{"hex colour", regexp.MustCompile(`#[0-9a-fA-F]{3,8}\b`), nil},
		// (a relative colour derived from a variable, oklch(from var(…) …), is no literal)
		{"colour function", regexp.MustCompile(`(?:^|[^\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\((?:from var\()?`), map[string]bool{"oklch(from var(": true}},
		{"z-index", regexp.MustCompile(`z-index\s*:\s*-?\d`), nil},
		{"font-weight", regexp.MustCompile(`font-weight\s*:\s*\d`), nil},
	}
	for _, check := range checks {
		for _, match := range check.pattern.FindAllString(body, -1) {
			literal := strings.TrimLeft(match, " \t\n:(,{;*/+-")
			literal = strings.TrimRight(literal, " ;),}")
			if check.allow[literal] {
				continue
			}
			t.Errorf("components.css: %s %q outside a token", check.name, strings.TrimSpace(match))
		}
	}
	// The media and container conditions use exactly the breakpoint tokens.
	tokens := readSource(t, "sources/design/tokens.css")
	bp := map[string]string{}
	for _, m := range regexp.MustCompile(`--ds-bp-(\w+):\s*(\d+)px;`).FindAllStringSubmatch(tokens, -1) {
		bp[m[2]] = m[1]
	}
	if len(bp) != 8 {
		t.Fatalf("expected eight breakpoint tokens (narrow, tablet, desk, split, wide, xwide, huge, full), got %v", bp)
	}
	// Container widths (--ds-cq-*): each is the sum of the columns it makes room for.
	cq := map[string]bool{}
	px := func(name string) int {
		m := regexp.MustCompile(`--ds-` + name + `:\s*var\(--ds-size-(\d+)\)`).FindStringSubmatch(tokens)
		if m == nil {
			t.Fatalf("tokens.css: --ds-%s is not a --ds-size-* token", name)
		}
		n, _ := strconv.Atoi(m[1])
		return n
	}
	gutter := 20 // --ds-gutter below 1600 (--ds-space-20); the container query only matters there
	table := px("col-date") + px("col-medium") + px("col-short") + px("col-amount") + px("col-title-min")
	// The main beside a side column holds a column of boxes and the narrowest table (date, title, amount)
	main := max(px("cols-min"), px("col-date")+px("col-title-min")+px("col-amount"))
	sums := map[string]int{
		"aside":       main + gutter + px("aside-w"),
		"aside-start": main + gutter + px("aside-start-w"),
		"table-1":     table,
		"table-2":     table - px("col-short"),
		"detail-2":    px("measure") + gutter + px("aside-detail-max"),
		"detail-3":    px("measure") + 2*gutter + 2*px("aside-w"),
		"hero":        px("col-title-min") + 24 + px("aside-w"), // gap: --ds-space-24 beside the sidebar
		"pair":        2*px("aside-extra-min") + gutter,
		"stats":       4*px("stat-basis") + 3*24, // StatBand: column gap 2 × --ds-space-12
	}
	for _, m := range regexp.MustCompile(`--ds-cq-([\w-]+):\s*(\d+)px;`).FindAllStringSubmatch(tokens, -1) {
		cq[m[2]] = true
		v, _ := strconv.Atoi(m[2])
		want, ok := sums[m[1]]
		if !ok {
			t.Errorf("tokens.css: --ds-cq-%s has no known sum", m[1])
		} else if v != want {
			t.Errorf("tokens.css: --ds-cq-%s is %d, the sum of its columns is %d", m[1], v, want)
		}
	}
	if len(cq) != len(sums) {
		t.Errorf("expected %d container width tokens, got %v", len(sums), cq)
	}
	for _, m := range regexp.MustCompile(`\((?:min-|max-)?width\s*(?:[<>]=?|:)\s*(\d+)px\)`).FindAllStringSubmatch(css, -1) {
		if _, ok := bp[m[1]]; !ok && !cq[m[1]] {
			t.Errorf("components.css: condition width %spx is not a --ds-bp-* or --ds-cq-* token", m[1])
		}
	}
	// The JS constants (useBreakpoint, Sheet) carry the same numbers.
	core := readSource(t, "sources/design/design-core.ts")
	for value, name := range bp {
		if !regexp.MustCompile(`\b` + name + `:\s*` + value + `\b`).MatchString(core) {
			t.Errorf("design-core.ts BREAKPOINTS lacks %s: %s", name, value)
		}
	}
}

// Only the base level of tokens.css writes literal values, each once; semantic and component
// tokens reference it.
func TestDesignTokenLevels(t *testing.T) {
	tokens := stripComments(readSource(t, "sources/design/tokens.css"))
	raw := readSource(t, "sources/design/tokens.css")
	start := strings.Index(raw, "================= 1. Base")
	semantic := strings.Index(raw, "================= 2. Semantic")
	component := strings.Index(raw, "================= 3. Component")
	end := strings.Index(raw, "/* Hairline")
	if start < 0 || semantic < start || component < semantic || end < component {
		t.Fatal("tokens.css lost its level markers (1. Base, 2. Semantic, 3. Component)")
	}
	decl := regexp.MustCompile(`(--[\w-]+):\s*([^;]+);`)
	// Within a family (--ds-size-*, --ds-alpha-*, --ds-gray-* …) each literal is written once.
	base := map[string][]string{}
	for _, m := range decl.FindAllStringSubmatch(stripComments(raw[start:semantic]), -1) {
		if strings.Contains(m[2], "var(") {
			continue
		}
		family := m[1][:strings.LastIndex(m[1], "-")]
		key := family + " " + strings.TrimSpace(m[2])
		base[key] = append(base[key], m[1])
	}
	for value, names := range base {
		if len(names) > 1 {
			sort.Strings(names)
			t.Errorf("base value %q is written %d times: %v", value, len(names), names)
		}
	}
	literal := regexp.MustCompile(`#[0-9a-fA-F]{3,8}\b|(?:^|[^\w-])(?:rgba?|hsla?|oklch)\(|(?:^|[^\w.-])\d*\.?\d+(?:px|rem|ms)\b`)
	for _, m := range decl.FindAllStringSubmatch(stripComments(raw[semantic:end]), -1) {
		if strings.HasPrefix(m[1], "--ds-bp-") || strings.HasPrefix(m[1], "--ds-cq-") {
			continue // media and container queries cannot read variables; components.css repeats them (tested)
		}
		for _, found := range literal.FindAllString(m[2], -1) {
			if regexp.MustCompile(`^\D*0(px|ms)$`).MatchString(found) {
				continue // env(…, 0px) fallbacks
			}
			t.Errorf("%s writes the literal %q: semantic and component tokens reference base tokens", m[1], strings.TrimSpace(found))
		}
	}
	if !strings.Contains(tokens, "color-scheme: dark") || !strings.Contains(tokens, "light-dark(") {
		t.Fatal("tokens.css lost the dark mode (color-scheme and light-dark)")
	}
}

// Every --ds-* the components and React read is defined, except the run-time variables that the
// components set themselves (each read with a fallback).
func TestDesignVariablesDefined(t *testing.T) {
	tokens := readSource(t, "sources/design/tokens.css")
	defined := map[string]bool{}
	for _, m := range regexp.MustCompile(`(--(?:ds|brand)-[\w-]+)\s*:`).FindAllStringSubmatch(tokens, -1) {
		defined[m[1]] = true
	}
	runtime := regexp.MustCompile(`^--ds-(seg-[inwx]|check-color|tick|progress|range|fill-to|swipe-[xwm]s?|ichip-bg|ichip-fg|initials-bg|initials-fg|monthhead-top|progress-color|tiles-columns|stacks|stack-col|stack-top|stack-span|skel-[hw]|stat-scale|inspector-block|lookpick-n|table-min|chart-[xy]|chart-color|tile|tile-ink|chart-ground|bar|share|edge-fade-[\w-]+)$`)
	files := []string{"components.css", "Design.tsx", "DesignShell.tsx", "DesignKit.tsx", "DesignAppInfo.tsx", "DesignChart.tsx", "DesignCommand.tsx", "DesignFile.tsx", "DesignAi.tsx"}
	used := regexp.MustCompile(`var\((--(?:ds|brand)-[\w-]+)`)
	for _, file := range files {
		source := readSource(t, "sources/design/"+file)
		// Variables set in the same file (a component's own run-time state) count as defined.
		local := map[string]bool{}
		for _, m := range regexp.MustCompile(`(--ds-[\w-]+)['"]?\s*:`).FindAllStringSubmatch(source, -1) {
			local[m[1]] = true
		}
		for _, m := range used.FindAllStringSubmatch(source, -1) {
			if !defined[m[1]] && !local[m[1]] && !runtime.MatchString(m[1]) {
				t.Errorf("%s reads %s, which tokens.css does not define", file, m[1])
			}
		}
	}
	core := readSource(t, "sources/design/design-core.ts")
	keys := regexp.MustCompile(`'(--brand-[\w-]+)'`).FindAllStringSubmatch(core[strings.Index(core, "BRAND_KEYS"):strings.Index(core, "] as const")], -1)
	if len(keys) < 20 {
		t.Fatalf("BRAND_KEYS lost entries: %d", len(keys))
	}
	for _, k := range keys {
		if !defined[k[1]] {
			t.Errorf("BRAND_KEYS lists %s without a default in tokens.css", k[1])
		}
	}
	for name := range defined {
		if strings.HasPrefix(name, "--brand-") && !strings.Contains(core, "'"+name+"'") {
			t.Errorf("tokens.css defines %s, but BRAND_KEYS (the runtime override) does not list it", name)
		}
	}
}

// The React files render the classes and read tokens; they never carry a look value of their own.
func TestDesignReactHasNoLookValues(t *testing.T) {
	look := regexp.MustCompile(`['"\x60]#[0-9a-fA-F]{3,8}['"\x60]|\d+px\b|\brgba?\(\s*\d|backdropFilter`)
	for _, file := range []string{"Design.tsx", "DesignForm.tsx", "DesignCalendar.tsx", "DesignShell.tsx", "DesignKit.tsx", "DesignAppInfo.tsx", "DesignChart.tsx", "DesignCommand.tsx", "DesignFile.tsx", "DesignAi.tsx"} {
		source := readSource(t, "sources/design/"+file)
		for i, line := range strings.Split(source, "\n") {
			code := line
			if c := strings.Index(code, "//"); c >= 0 && !strings.Contains(code[:c], "'") && !strings.Contains(code[:c], "\"") {
				code = code[:c]
			}
			if found := look.FindString(code); found != "" {
				t.Errorf("%s:%d: look value %q (use a token)", file, i+1, found)
			}
		}
	}
}

// The tab capsule floats in the nav slot of pwa-shell: never position: fixed (the shell
// publishes --shell-nav-height from the slot), glass only on the floating layers.
func TestDesignNavInFlowAndGlassOnlyFloating(t *testing.T) {
	css := stripComments(readSource(t, "sources/design/components.css"))
	rules := regexp.MustCompile(`([^{}]+)\{([^{}]*)\}`).FindAllStringSubmatch(css, -1)
	glass := regexp.MustCompile(`backdrop-filter\s*:\s*var\(`)
	floating := regexp.MustCompile(`\.ds-(tabbar|topbar__band|sheet|popover|menu|toast|actionbar|search--sticky|monthhead)|dialog`)
	for _, r := range rules {
		selector, body := strings.TrimSpace(r[1]), r[2]
		if regexp.MustCompile(`\.ds-(dock|tabbar)\b|app-shell-nav`).MatchString(selector) && regexp.MustCompile(`position\s*:\s*fixed`).MatchString(body) {
			t.Errorf("%s: the nav must stay in the shell's flow (never position: fixed)", selector)
		}
		if glass.MatchString(body) && !floating.MatchString(selector) {
			t.Errorf("%s: glass (backdrop-filter) belongs to the floating layers only", selector)
		}
	}
	if !strings.Contains(css, ".app-shell-column[data-dock] > .app-shell-nav") {
		t.Fatal("the floating dock must overlap the content from the nav slot (.app-shell-column[data-dock] > .app-shell-nav, set by TabBar)")
	}
}

// The registry installs the module with what it needs, and check sees an edited file.
func TestDesignInstall(t *testing.T) {
	registry, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	target := t.TempDir()
	if err := registry.Install(target, "design"); err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{
		"src/foundation/design-tokens.css", "src/foundation/design.css", "src/foundation/Design.tsx", "src/foundation/DesignShell.tsx",
		"src/foundation/DesignKit.tsx", "src/foundation/DesignChart.tsx", "src/foundation/chart-core.ts", "src/foundation/DesignAppInfo.tsx", "src/foundation/app-info.ts", "src/foundation/design-core.ts", "src/foundation/design-icons.ts", "scripts/design-check.mjs", "scripts/design-codemod.mjs",
		"e2e/foundation/design-audit.ts", "src/foundation/AppShell.tsx", "src/foundation/useSheet.ts", "src/foundation/toast.ts",
		"src/foundation/motion.ts", "src/foundation/scroll-edges.ts", "src/foundation/DesignCommand.tsx", "src/foundation/DesignFile.tsx", "src/foundation/DesignAi.tsx", "src/foundation/palette.ts", "src/foundation/shortcuts.ts", "e2e/foundation/phone-audit.ts",
	} {
		if _, err := os.Stat(filepath.Join(target, filepath.FromSlash(path))); err != nil {
			t.Errorf("design install lacks %s: %v", path, err)
		}
	}
	differences, err := registry.Check(target, "design")
	if err != nil || len(differences) != 0 {
		t.Fatalf("fresh install not clean: %v %v", differences, err)
	}
	if err := os.WriteFile(filepath.Join(target, "src", "foundation", "design.css"), []byte("/* edited */"), 0o644); err != nil {
		t.Fatal(err)
	}
	if differences, _ := registry.Check(target, "design"); len(differences) == 0 {
		t.Fatal("check missed an edited design.css")
	}
}

// The design rules of the phone audit in a real Chromium: a clean page passes, a page with each
// defect trips its rule. Needs PHONE_AUDIT_PLAYWRIGHT like TestPhoneAudit.
func TestDesignAudit(t *testing.T) {
	playwright := os.Getenv("PHONE_AUDIT_PLAYWRIGHT")
	if playwright == "" {
		t.Skip("PHONE_AUDIT_PLAYWRIGHT not set (path to the playwright package)")
	}
	node := nodeTS(t)
	command := exec.Command(node, filepath.Join("testdata", "design_audit_test.mjs"), "sources")
	command.Env = append(os.Environ(), "PHONE_AUDIT_PLAYWRIGHT="+playwright)
	if out, err := command.CombinedOutput(); err != nil {
		t.Fatalf("design audit: %v\n%s", err, out)
	}
}

// The design lab (examples/design-lab) is a real app on the registry: it fails here as soon as a
// module changes without `pnpm registry-sync` there, and its own code passes the design check.
// The device matrix (Playwright: WebKit, Chromium, Firefox) runs with DESIGN_LAB_MATRIX=1 and the
// lab's dependencies installed (pnpm install; browsers from `pnpm exec playwright install`).
func TestDesignLab(t *testing.T) {
	registry, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	lab := filepath.Join("..", "examples", "design-lab")
	differences, err := registry.Check(lab, "design", "profile", "pwa", "whats-new")
	if err != nil {
		t.Fatal(err)
	}
	for _, difference := range differences {
		t.Errorf("examples/design-lab/%s: %s (run `pnpm registry-sync` in examples/design-lab)", difference.Target, difference.Reason)
	}
	node := nodeTS(t)
	command := exec.Command(node, filepath.Join("scripts", "design-check.mjs"), "--dir", "src")
	command.Dir = lab
	if out, err := command.CombinedOutput(); err != nil {
		t.Fatalf("design check of the lab: %v\n%s", err, out)
	}
	if os.Getenv("DESIGN_LAB_MATRIX") == "" {
		t.Log("device matrix skipped (DESIGN_LAB_MATRIX not set)")
		return
	}
	pnpm, err := exec.LookPath("pnpm")
	if err != nil {
		t.Fatal("DESIGN_LAB_MATRIX needs pnpm")
	}
	matrix := exec.Command(pnpm, "test:matrix")
	matrix.Dir = lab
	matrix.Env = append(os.Environ(), "CI=1")
	if out, err := matrix.CombinedOutput(); err != nil {
		t.Fatalf("device matrix: %v\n%s", err, out)
	}
}
