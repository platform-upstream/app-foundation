package designdocs

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/platform-upstream/app-foundation/frontendregistry"
)

// Finding is one problem in a snippet: the rule id as ESLint or Stylelint names it
// ("design/no-raw-input"), its message and fix from rules.json, and the usage rules it guards.
type Finding struct {
	Line    int      `json:"line"`
	Rule    string   `json:"rule"`
	Level   string   `json:"level"`
	Message string   `json:"message"`
	Fix     string   `json:"fix,omitempty"`
	Usage   []string `json:"usage,omitempty"`
	// By is the check that found it: "lint" (the module's lint rules, in Go), "design-check" (the
	// module's script for raw look values) or "docs" (unknown components and props).
	By string `json:"by"`
}

// Report is the result of Check.
type Report struct {
	Kind     string    `json:"kind"`
	Findings []Finding `json:"findings"`
	// Notes say what could not be checked (no Node for design-check).
	Notes []string `json:"notes,omitempty"`
}

// Rule ids of the checks only Check has (not in the module's lint configs).
const (
	UnknownImport = "design-docs/unknown-component"
	UnknownProp   = "design-docs/unknown-prop"
)

// Implemented are the lint rule ids (rules.json lint) Check reproduces, by tool. design/tokens-only
// and design/undefined-token come from running design-check.mjs, the rest from Go checks that
// mirror eslint-design.mjs and stylelint-design.mjs.
var Implemented = map[string][]string{
	"eslint": {"design/no-raw-input", "design/no-raw-select", "design/no-raw-textarea", "design/no-number-input",
		"design/no-raw-button", "design/no-raw-dialog", "design/no-raw-table", "design/icon-name", "design/one-primary",
		"design/no-alert", "design/tokens-only"},
	"stylelint": {"design/tokens-only", "design/undefined-token", "design/no-fixed-layer"},
}

// MaxSnippet is the largest snippet Check reads.
const MaxSnippet = 256 << 10

// GuessKind is "css" for a snippet that reads as a style sheet and "tsx" otherwise.
func GuessKind(code string) string {
	if regexp.MustCompile(`<[A-Za-z>]|\bimport\b|=>|\breturn\b|\bconst\b|\bfunction\b`).MatchString(code) {
		return "tsx"
	}
	if regexp.MustCompile(`(?s)[^{}]+\{[^{}]*[\w-]+\s*:[^{}]*\}`).MatchString(code) || regexp.MustCompile(`^\s*[\w-]+\s*:\s*[^;]+;`).MatchString(code) {
		return "css"
	}
	return "tsx"
}

// Check reviews a TSX or CSS snippet (kind "tsx", "css" or empty to guess): the module's lint
// rules in Go, unknown components and props against the docs, and the raw look values of
// design-check.mjs, run with Node (a note says so when Node is missing).
func Check(ctx context.Context, code, kind string) (Report, error) {
	if len(code) > MaxSnippet {
		return Report{}, fmt.Errorf("snippet of %d bytes: at most %d", len(code), MaxSnippet)
	}
	if kind == "" {
		kind = GuessKind(code)
	}
	if kind != "tsx" && kind != "css" {
		return Report{}, fmt.Errorf("kind %q: tsx or css", kind)
	}
	set, err := Rules()
	if err != nil {
		return Report{}, err
	}
	report := Report{Kind: kind, Findings: []Finding{}}
	var raw []rawFinding
	if kind == "tsx" {
		raw, err = checkTSX(code)
		if err != nil {
			return Report{}, err
		}
	} else {
		raw = checkCSS(code)
	}
	look, note := runDesignCheck(ctx, code, kind)
	if note != "" {
		report.Notes = append(report.Notes, note)
	}
	raw = append(raw, look...)
	tool := map[string]string{"tsx": "eslint", "css": "stylelint"}[kind]
	for _, f := range raw {
		finding := Finding{Line: f.line, Rule: f.rule, Level: "error", Message: f.message, Fix: f.fix, By: f.by}
		if lint, ok := set.LintRule(f.rule, tool); ok {
			finding.Level, finding.Usage = lint.Level, lint.Rules
			finding.Message = fill(lint.Message, f.data)
			finding.Fix = lint.Fix
			if f.fix != "" {
				finding.Fix += "; " + f.fix
			}
		}
		report.Findings = append(report.Findings, finding)
	}
	sort.SliceStable(report.Findings, func(i, j int) bool { return report.Findings[i].Line < report.Findings[j].Line })
	return report, nil
}

type rawFinding struct {
	line    int
	rule    string
	data    map[string]string
	message string // only for rules without a lint entry
	fix     string // added to the lint entry's fix
	by      string
}

// fill puts data into a lint message: {{name}} (ESLint) and {name} (Stylelint).
func fill(message string, data map[string]string) string {
	for k, v := range data {
		message = strings.ReplaceAll(message, "{{"+k+"}}", v)
		message = strings.ReplaceAll(message, "{"+k+"}", v)
	}
	return message
}

// INPUT_USE of eslint-design.mjs: what to use instead of <input type=…>; "" reports nothing.
var inputUse = map[string]string{
	"checkbox": "Row check, Row toggle, Row select or SwitchButton", "radio": "Group choice with Row option, Segment or ChoiceCards",
	"range": "Slider", "search": "Search", "number": "Field with inputMode=\"decimal\"", "hidden": "", "file": "", "submit": "Button type=\"submit\"", "button": "Button",
}

var rawElements = map[string]string{
	"select": "design/no-raw-select", "textarea": "design/no-raw-textarea", "button": "design/no-raw-button",
	"dialog": "design/no-raw-dialog", "table": "design/no-raw-table",
}

func checkTSX(code string) ([]rawFinding, error) {
	icons, err := Icons()
	if err != nil {
		return nil, err
	}
	known := map[string]bool{}
	for _, icon := range icons {
		known[icon.Name] = true
	}
	s := scan(code)
	var out []rawFinding
	add := func(off int, rule string, data map[string]string) {
		out = append(out, rawFinding{line: s.line(off), rule: rule, data: data, by: "lint"})
	}
	byParent := map[int][]*element{}
	for _, el := range s.elements {
		n := el.base()
		switch {
		case n == "input":
			t := "text"
			if v, ok := el.literal("type"); ok {
				t = strings.ToLower(v)
			}
			if t != "number" {
				use, listed := inputUse[t]
				if !listed {
					use = "Field"
				}
				if use != "" {
					add(el.off, "design/no-raw-input", map[string]string{"type": t, "use": use})
				}
			}
		case rawElements[n] != "":
			add(el.off, rawElements[n], nil)
		}
		if a := el.attr("type"); a != nil && a.literal != nil && strings.ToLower(*a.literal) == "number" {
			add(a.off, "design/no-number-input", nil)
		}
		checkIcon := func(a *attribute) {
			if a != nil && a.literal != nil && !known[*a.literal] {
				add(a.off, "design/icon-name", map[string]string{"name": *a.literal})
			}
		}
		if n == "Icon" {
			checkIcon(el.attr("name"))
		}
		if n != "" && n[0] >= 'A' && n[0] <= 'Z' {
			checkIcon(el.attr("icon"))
		}
		// direct children of an element (not of a fragment), as JSXElement.children in ESLint
		if el.parent >= 0 && s.elements[el.parent].name != "" && (n == "Button" || n == "ButtonLink") {
			byParent[el.parent] = append(byParent[el.parent], el)
		}
	}
	for _, p := range s.iconProps {
		if !known[p.value] {
			add(p.off, "design/icon-name", map[string]string{"name": p.value})
		}
	}
	parents := make([]int, 0, len(byParent))
	for p := range byParent {
		parents = append(parents, p)
	}
	sort.Ints(parents)
	for _, p := range parents {
		seen := 0
		for _, el := range byParent[p] {
			if v, ok := el.literal("variant"); ok && (v == "primary" || v == "ink" || v == "tinted") {
				if seen++; seen > 1 {
					add(el.off, "design/one-primary", map[string]string{"variant": v})
				}
			}
		}
	}
	for _, c := range s.calls {
		add(c.off, "design/no-alert", map[string]string{"name": c.name})
	}
	docs, err := checkDocs(code, s)
	return append(out, docs...), err
}

var (
	importRe     = regexp.MustCompile(`(?s)\bimport\s+(type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]`)
	foundationRe = regexp.MustCompile(`(?:^|/)foundation/(Design|DesignShell|DesignKit)(?:\.js|\.jsx|\.ts|\.tsx)?$`)
	exportRe     = regexp.MustCompile(`(?m)^export\s+(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)`)
	exportsOnce  sync.Once
	exportsOf    map[string]map[string]bool
	exportsErr   error
)

// moduleExports are the exported names of Design.tsx, DesignShell.tsx and DesignKit.tsx.
func moduleExports() (map[string]map[string]bool, error) {
	exportsOnce.Do(func() {
		exportsOf = map[string]map[string]bool{}
		for _, file := range []string{"Design", "DesignShell", "DesignKit"} {
			src, err := frontendregistry.DesignSource(file + ".tsx")
			if err != nil {
				exportsErr = err
				return
			}
			names := map[string]bool{}
			for _, m := range exportRe.FindAllSubmatch(src, -1) {
				names[string(m[1])] = true
			}
			exportsOf[file] = names
		}
	})
	return exportsOf, exportsErr
}

// HTML attributes a component that passes on native attributes takes besides its own props.
var htmlAttributes = map[string]bool{}

func init() {
	for _, a := range strings.Fields(`key ref className style id children type name value defaultValue defaultChecked checked
		disabled form formAction formMethod formNoValidate formTarget title tabIndex role hidden lang dir autoFocus href
		target rel download hrefLang ping referrerPolicy accessKey contentEditable draggable spellCheck translate
		inputMode enterKeyHint autoComplete autoCapitalize autoCorrect placeholder readOnly required min max step
		minLength maxLength pattern multiple size accept capture list rows cols wrap dangerouslySetInnerHTML
		suppressHydrationWarning popover popoverTarget popoverTargetAction inert slot nonce media`) {
		htmlAttributes[a] = true
	}
}

// checkDocs reports components imported from the module that it does not export and props the
// documented components do not take.
func checkDocs(code string, s *scanner) ([]rawFinding, error) {
	exports, err := moduleExports()
	if err != nil {
		return nil, err
	}
	list, err := Components()
	if err != nil {
		return nil, err
	}
	components := map[string]Component{}
	for _, c := range list {
		components[c.Name] = c
	}
	var out []rawFinding
	local := map[string]string{} // local name → module export
	foreign := map[string]bool{} // imported from elsewhere
	for _, m := range importRe.FindAllStringSubmatchIndex(code, -1) {
		from := code[m[6]:m[7]]
		module := foundationRe.FindStringSubmatch(from)
		for _, part := range strings.Split(code[m[4]:m[5]], ",") {
			part = strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(part), "type "))
			if part == "" {
				continue
			}
			name, alias, ok := strings.Cut(part, " as ")
			name = strings.TrimSpace(name)
			if !ok {
				alias = name
			}
			alias = strings.TrimSpace(alias)
			if module == nil {
				foreign[alias] = true
				continue
			}
			local[alias] = name
			if !exports[module[1]][name] {
				names := sortedKeys(exports[module[1]])
				out = append(out, rawFinding{line: s.line(m[4] + strings.Index(code[m[4]:m[5]], name)), rule: UnknownImport, by: "docs",
					message: fmt.Sprintf("%s is not exported by foundation/%s.", name, module[1]),
					fix:     "did you mean " + strings.Join(Closest(name, names, 3), ", ") + "? (search_components lists the components)"})
			}
		}
	}
	for _, el := range s.elements {
		name := el.name
		if foreign[name] {
			continue
		}
		if real, ok := local[name]; ok {
			name = real
		}
		c, ok := components[name]
		if !ok || len(c.Props) == 0 {
			continue
		}
		props := map[string]bool{"key": true}
		var propNames []string
		for _, p := range c.Props {
			props[p.Name] = true
			propNames = append(propNames, p.Name)
		}
		native := c.Native != ""
		for _, a := range el.attrs {
			if a.spread || props[a.name] {
				continue
			}
			if native && (htmlAttributes[a.name] || strings.HasPrefix(a.name, "aria-") || strings.HasPrefix(a.name, "data-") ||
				(len(a.name) > 2 && strings.HasPrefix(a.name, "on") && a.name[2] >= 'A' && a.name[2] <= 'Z')) {
				continue
			}
			takes := "its props"
			if native {
				takes = "its props and " + c.Native
			}
			out = append(out, rawFinding{line: s.line(a.off), rule: UnknownProp, by: "docs",
				message: fmt.Sprintf("%s has no prop %q: it takes %s.", c.Name, a.name, takes),
				fix:     "one of " + strings.Join(Closest(a.name, propNames, 3), ", ") + " (get_component " + c.Name + " lists the props)"})
		}
	}
	return out, nil
}

var (
	fixedRe      = regexp.MustCompile(`position\s*:\s*fixed\b`)
	allowLineRe  = regexp.MustCompile(`design-allow:\s*\S`)
	allowFileRe  = regexp.MustCompile(`design-allow-file:\s*\S`)
	cssCommentRe = regexp.MustCompile(`(?s)/\*.*?\*/`)
)

// checkCSS is the Go part of stylelint-design.mjs: position: fixed (design/no-fixed-layer).
func checkCSS(code string) []rawFinding {
	lines := strings.Split(code, "\n")
	head := strings.Join(lines[:min(5, len(lines))], "\n")
	if allowFileRe.MatchString(head) {
		return nil
	}
	blank := cssCommentRe.ReplaceAllStringFunc(code, func(c string) string {
		return regexp.MustCompile(`[^\n]`).ReplaceAllString(c, " ")
	})
	var out []rawFinding
	for i, line := range strings.Split(blank, "\n") {
		if !fixedRe.MatchString(line) || allowLineRe.MatchString(lines[i]) || (i > 0 && allowLineRe.MatchString(lines[i-1])) {
			continue
		}
		out = append(out, rawFinding{line: i + 1, rule: "design/no-fixed-layer", by: "lint"})
	}
	return out
}

var (
	hintsOnce sync.Once
	hints     map[string]string
	hintRe    = regexp.MustCompile(`(?m)^\s*'((?:[^'\\]|\\.)*)':\s*'((?:[^'\\]|\\.)*)',?\s*$`)
)

// lookHints are design-check.mjs's HINTS: what to use instead, per rule.
func lookHints(src []byte) map[string]string {
	hintsOnce.Do(func() {
		hints = map[string]string{}
		start := bytes.Index(src, []byte("export const HINTS = {"))
		if start < 0 {
			return
		}
		block := src[start:]
		if end := bytes.Index(block, []byte("\n};")); end > 0 {
			block = block[:end]
		}
		for _, m := range hintRe.FindAllSubmatch(block, -1) {
			unescape := func(b []byte) string { return strings.ReplaceAll(string(b), `\'`, `'`) }
			hints[unescape(m[1])] = unescape(m[2])
		}
	})
	return hints
}

// NodeCommand is the Node binary design-check runs with; empty finds node on PATH.
var NodeCommand = ""

// runDesignCheck writes the snippet beside the module's token files into a temporary app and
// runs design-check.mjs --json on it. A note says why it did not run.
func runDesignCheck(ctx context.Context, code, kind string) ([]rawFinding, string) {
	name := NodeCommand
	if name == "" {
		name = "node"
	}
	node, err := exec.LookPath(name)
	if err != nil {
		return nil, "design-check (raw look values) did not run: Node is not installed; only the lint checks ran."
	}
	script, err := frontendregistry.DesignCheckSource()
	if err != nil {
		return nil, "design-check did not run: " + err.Error()
	}
	dir, err := os.MkdirTemp("", "design-check-")
	if err != nil {
		return nil, "design-check did not run: " + err.Error()
	}
	defer os.RemoveAll(dir)
	files := map[string][]byte{"design-check.mjs": script, "src/snippet." + kind: []byte(code)}
	// The module's token files make design-check report undefined tokens (src/foundation is
	// allowed, so they are only read for their definitions).
	for source, target := range map[string]string{"tokens.css": "design-tokens.css", "components.css": "design.css"} {
		if data, err := frontendregistry.DesignSource(source); err == nil {
			files["src/foundation/"+target] = data
		}
	}
	for name, data := range files {
		path := filepath.Join(dir, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			return nil, "design-check did not run: " + err.Error()
		}
		if err := os.WriteFile(path, data, 0o644); err != nil {
			return nil, "design-check did not run: " + err.Error()
		}
	}
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, node, filepath.Join(dir, "design-check.mjs"), "--root", dir, "--dir", "src", "--json")
	cmd.Dir = dir
	var stdout, stderr bytes.Buffer
	cmd.Stdout, cmd.Stderr = &stdout, &stderr
	runErr := cmd.Run()
	var results []struct {
		File string `json:"file"`
		Line int    `json:"line"`
		Rule string `json:"rule"`
		Text string `json:"text"`
	}
	if err := json.Unmarshal(stdout.Bytes(), &results); err != nil {
		var exit *exec.ExitError
		if errors.As(runErr, &exit) || runErr != nil {
			return nil, "design-check failed: " + strings.TrimSpace(firstLine(stderr.String()+" "+fmt.Sprint(runErr)))
		}
		return nil, "design-check gave no JSON: " + err.Error()
	}
	h := lookHints(script)
	var out []rawFinding
	for _, r := range results {
		if !strings.HasPrefix(r.File, "src/snippet.") {
			continue
		}
		rule, hint := "design/tokens-only", h[r.Rule]
		if r.Rule == "undefined token" {
			rule, hint = "design/undefined-token", "" // its lint entry says the same
		}
		out = append(out, rawFinding{line: r.Line, rule: rule, data: map[string]string{"rule": r.Rule, "text": r.Text}, fix: hint, by: "design-check"})
	}
	return out, ""
}

func firstLine(s string) string {
	s = strings.TrimSpace(s)
	if i := strings.IndexByte(s, '\n'); i >= 0 {
		return s[:i]
	}
	return s
}
