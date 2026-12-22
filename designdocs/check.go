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
	UnknownImport    = "design-docs/unknown-component"
	UnknownProp      = "design-docs/unknown-prop"
	UnknownElement   = "design-docs/unknown-element"
	UnknownValue     = "design-docs/unknown-value"
	MissingProp      = "design-docs/missing-prop"
	EmptyLabel       = "design-docs/empty-label"
	FieldsOutsideRow = "design-docs/field-row"
)

// Implemented are the lint rule ids (rules.json lint) Check reproduces, by tool. design/tokens-only
// and design/undefined-token come from running design-check.mjs, the rest from Go checks that
// mirror eslint-design.mjs and stylelint-design.mjs.
var Implemented = map[string][]string{
	"eslint": {"design/no-raw-input", "design/no-raw-select", "design/no-raw-textarea", "design/no-number-input",
		"design/no-date-field", "design/no-raw-button", "design/no-raw-dialog", "design/no-raw-table", "design/icon-name", "design/one-primary",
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
		finding := Finding{Line: f.line, Rule: f.rule, Level: "error", Message: f.message, Fix: f.fix, By: f.by, Usage: f.usage}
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
	usage   []string // the usage rules a docs check guards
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
	"checkbox": "CheckboxField, Row check, Row toggle or SwitchButton", "radio": "RadioGroupField, Group choice with Row option, Segment or ChoiceCards",
	"range": "Slider", "search": "Search", "number": "AmountField or NumberField", "date": "DatePicker or DateField", "hidden": "", "file": "", "submit": "Button type=\"submit\"", "button": "Button",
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
		if a := el.attr("type"); n == "Field" && a != nil && a.literal != nil {
			if t := strings.ToLower(*a.literal); t == "date" || t == "datetime-local" {
				add(a.off, "design/no-date-field", map[string]string{"type": t})
			}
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
	importRe     = regexp.MustCompile(`(?s)\bimport\s+(type\s+|[A-Za-z_$][\w$]*\s*,\s*)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]`)
	importNameRe = regexp.MustCompile(`\bimport\s+(?:type\s+)?(?:\*\s*as\s+)?([A-Za-z_$][\w$]*)\s*(?:,\s*\{[^}]*\}\s*)?from\b`)
	foundationRe = regexp.MustCompile(`(?:^|/)foundation/(Design(?:[A-Z]\w*)?)(?:\.js|\.jsx|\.ts|\.tsx)?$`)
	exportRe     = regexp.MustCompile(`(?m)^export\s+(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)`)
	exportListRe = regexp.MustCompile(`(?m)^export\s+(?:type\s+)?\{([^}]*)\}`)
	exportsOf    loaded[map[string]map[string]bool]
)

// moduleExports are the exported names per component file of the module ("Design", "DesignForm" …),
// read from the sources: every Design*.tsx the registry holds, so a new file needs no entry here.
func moduleExports() (map[string]map[string]bool, error) {
	return exportsOf.get(func() (map[string]map[string]bool, error) {
		files, err := frontendregistry.DesignComponentFiles()
		if err != nil {
			return nil, err
		}
		out := map[string]map[string]bool{}
		for _, file := range files {
			src, err := frontendregistry.DesignSource(file)
			if err != nil {
				return nil, err
			}
			out[strings.TrimSuffix(file, ".tsx")] = exportedNames(string(src))
		}
		return out, nil
	})
}

// exportedNames are a TS source's named exports: declarations and `export { a, b as c }` lists. A
// default export has no name to import.
func exportedNames(src string) map[string]bool {
	names := map[string]bool{}
	for _, m := range exportRe.FindAllStringSubmatch(src, -1) {
		names[m[1]] = true
	}
	for _, m := range exportListRe.FindAllStringSubmatch(src, -1) {
		for _, part := range strings.Split(m[1], ",") {
			if words := strings.Fields(part); len(words) > 0 && words[len(words)-1] != "default" {
				names[words[len(words)-1]] = true
			}
		}
	}
	return names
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

// checkDocs reports components imported from the module that it does not export, and props and prop
// values the documented components do not take.
func checkDocs(code string, s *scanner) ([]rawFinding, error) {
	exports, err := moduleExports()
	if err != nil {
		return nil, err
	}
	list, err := Components()
	if err != nil {
		return nil, err
	}
	declared, err := declaredTypes()
	if err != nil {
		return nil, err
	}
	components := map[string]Component{}
	for _, c := range list {
		components[c.Name] = c
	}
	known := map[string]bool{}
	for _, names := range exports {
		for n := range names {
			known[n] = true
		}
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
				message := fmt.Sprintf("%s is not exported by foundation/%s.", name, module[1])
				if exports[module[1]] == nil {
					message = fmt.Sprintf("foundation/%s is no file of the design module (%s).", module[1], strings.Join(sortedKeys(exports), ", "))
				}
				fix := "did you mean " + strings.Join(Closest(name, sortedKeys(known), 3), ", ") + "? (search_components lists the components)"
				for _, file := range sortedKeys(exports) {
					if exports[file][name] {
						fix = fmt.Sprintf("import { %s } from './foundation/%s.js';", name, file)
						break
					}
				}
				out = append(out, rawFinding{line: s.line(m[4] + strings.Index(code[m[4]:m[5]], name)), rule: UnknownImport, by: "docs", message: message, fix: fix})
			}
		}
	}
	// import X from, import X, { … } from, import * as X from
	for _, m := range importNameRe.FindAllStringSubmatch(code, -1) {
		foreign[m[1]] = true
	}
	defined := map[string]bool{}
	for _, re := range []*regexp.Regexp{definedRe, renamedRe} {
		for _, m := range re.FindAllStringSubmatch(code, -1) {
			defined[m[1]] = true
		}
	}
	unknown := map[string]bool{}
	fieldsIn := map[int][]*element{} // Field-like children per parent element
	for _, el := range s.elements {
		name := el.name
		if foreign[name] {
			continue
		}
		if real, ok := local[name]; ok {
			name = real
		} else if defined[name] {
			continue // the snippet's own component of that name
		}
		// A capitalised tag that is neither the module's, imported nor defined in the snippet
		if name != "" && name[0] >= 'A' && name[0] <= 'Z' && !strings.Contains(name, ".") && !known[name] && !defined[name] && !unknown[name] {
			unknown[name] = true
			out = append(out, rawFinding{line: s.line(el.off), rule: UnknownElement, by: "docs",
				message: fmt.Sprintf("<%s> is no component of the design module and is not imported or defined in the snippet.", name),
				fix:     "did you mean " + strings.Join(suggest(name, components), ", ") + "? (search_components finds the component for a need)"})
		}
		// An empty name: the control has no accessible name (a placeholder is no label)
		for _, a := range el.attrs {
			if (a.name == "label" || a.name == "aria-label") && a.literal != nil && strings.TrimSpace(*a.literal) == "" {
				out = append(out, rawFinding{line: s.line(a.off), rule: EmptyLabel, by: "docs",
					message: fmt.Sprintf("<%s %s=\"\"> has no name: a screen reader says nothing, and a placeholder is no label.", el.name, a.name),
					fix:     "give the visible label (Field) or the action's word (IconButton label=\"Löschen\")"})
			}
		}
		if fieldLike[name] && el.parent >= 0 {
			fieldsIn[el.parent] = append(fieldsIn[el.parent], el)
		}
		c, ok := components[name]
		if !ok && known[name] {
			c = Component{Name: name} // new in the sources, not yet in the docs data: its values alone
		}
		for i := range el.attrs {
			a := &el.attrs[i]
			p := Prop{Name: a.name}
			for _, x := range c.Props {
				if x.Name == a.name {
					p = x
				}
			}
			if f, ok := checkValue(c, p, a); ok {
				f.line = s.line(a.off)
				out = append(out, f)
			}
		}
		if !ok || len(c.Props) == 0 {
			continue
		}
		spread := false
		for _, a := range el.attrs {
			spread = spread || a.spread
		}
		for _, p := range c.Props {
			if !p.Required || optional(c, p) || p.Name == "children" || spread || el.attr(p.Name) != nil {
				continue
			}
			out = append(out, rawFinding{line: s.line(el.off), rule: MissingProp, by: "docs",
				message: fmt.Sprintf("<%s> needs the prop %s (%s).", c.Name, p.Name, p.Type),
				fix:     strings.TrimSuffix(strings.TrimSpace("add "+p.Name+": "+firstSentence(p.Description)), ":")})
		}
		props := map[string]bool{"key": true, "ref": true}
		var propNames []string
		for _, p := range c.Props {
			props[p.Name] = true
			propNames = append(propNames, p.Name)
		}
		for name := range declared[c.Name] {
			props[name] = true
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
	// Two or more fields side by side in an own flex or grid box instead of FieldRow
	parents := make([]int, 0, len(fieldsIn))
	for p := range fieldsIn {
		parents = append(parents, p)
	}
	sort.Ints(parents)
	for _, p := range parents {
		box := s.elements[p]
		if len(fieldsIn[p]) < 2 || !ownLayout(box) {
			continue
		}
		out = append(out, rawFinding{line: s.line(box.off), rule: FieldsOutsideRow, by: "docs", usage: []string{"field.row", "forms.field-row"},
			message: fmt.Sprintf("%d fields side by side in <%s> with its own flex or grid: their labels, help and heights drift apart.", len(fieldsIn[p]), box.name),
			fix:     "put them in <FieldRow> (one under the other on a phone, top edges aligned)"})
	}
	return out, nil
}

// suggest are components for an unknown tag: what search finds for its words ("DatePicker" →
// date, picker), else the nearest names.
func suggest(name string, components map[string]Component) []string {
	if hits, err := SearchComponents(splitCamel(name), 3); err == nil && len(hits) > 0 {
		return names(hits)
	}
	return Closest(name, sortedKeys(components), 3)
}

func names(list []Component) []string {
	out := make([]string, len(list))
	for i, c := range list {
		out[i] = c.Name
	}
	return out
}

// fieldLike are the module's labelled inputs that FieldRow lays out.
var fieldLike = map[string]bool{"Field": true, "NumberField": true, "SelectField": true, "TextArea": true, "Select": true}

var (
	definedRe = regexp.MustCompile(`\b(?:function|const|let|var|class)\s+([A-Z][A-Za-z0-9_$]*)`)
	// function A({ icon: Icon }): the component comes in as a prop
	renamedRe = regexp.MustCompile(`[{,]\s*\w+\s*:\s*([A-Z][A-Za-z0-9_$]*)\s*[,}=]`)
	layoutRe  = regexp.MustCompile(`display\s*:\s*['"]?(?:inline-)?(?:flex|grid)|\b(?:flex|grid|d-flex|row|columns|cols)\b|grid-template|gridTemplate`)
)

// ownLayout is whether a box lays out its children itself: a flex or grid style or class.
func ownLayout(el *element) bool {
	if el.base() == "FieldRow" {
		return false
	}
	for _, name := range []string{"style", "className"} {
		if a := el.attr(name); a != nil {
			text := a.expr
			if a.literal != nil {
				text = *a.literal
			}
			if layoutRe.MatchString(text) {
				return true
			}
		}
	}
	return false
}

// firstSentence is the text up to its first full stop.
func firstSentence(s string) string {
	if i := strings.Index(s, ". "); i >= 0 {
		return s[:i+1]
	}
	return s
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
		File  string `json:"file"`
		Line  int    `json:"line"`
		Rule  string `json:"rule"`
		Text  string `json:"text"`
		Level string `json:"level"`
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
		// Its usage rules (level "warn") are the lint rules the Go checks have reported
		if !strings.HasPrefix(r.File, "src/snippet.") || r.Level == "warn" {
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
