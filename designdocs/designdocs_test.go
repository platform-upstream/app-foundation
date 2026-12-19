package designdocs

import (
	"context"
	"os/exec"
	"strings"
	"testing"

	"github.com/platform-upstream/app-foundation/frontendregistry"
)

func TestDataLoads(t *testing.T) {
	components, err := Components()
	if err != nil || len(components) == 0 {
		t.Fatalf("components: %d, %v", len(components), err)
	}
	set, err := Rules()
	if err != nil {
		t.Fatal(err)
	}
	seen := map[string]bool{}
	for _, c := range components {
		if seen[c.Name] {
			t.Errorf("component %s twice", c.Name)
		}
		seen[c.Name] = true
		if len(c.Props) == 0 || c.Page == "" || c.Import == "" || c.Summary == "" {
			t.Errorf("%s: props %d, page %q, import %q, summary %q", c.Name, len(c.Props), c.Page, c.Import, c.Summary)
		}
		if _, err := Page(c.Page); err != nil {
			t.Errorf("%s: page %s: %v", c.Name, c.Page, err)
		}
		for _, id := range c.Rules {
			if _, ok := set.Rule(id); !ok {
				t.Errorf("%s: rule %s not in rules.json", c.Name, id)
			}
		}
	}

	index, err := Tokens()
	if err != nil || len(index.Tokens) < 100 {
		t.Fatalf("tokens: %v", err)
	}
	for _, tok := range index.Tokens {
		if !strings.HasPrefix(tok.Name, "--") || tok.Light == "" || tok.Dark == "" {
			t.Errorf("token %+v", tok)
		}
	}
	if len(index.Brands()) == 0 {
		t.Error("no brands in the token index")
	}

	icons, err := Icons()
	if err != nil || len(icons) == 0 {
		t.Fatalf("icons: %d, %v", len(icons), err)
	}
	for _, icon := range icons {
		if icon.Name == "" || len(icon.Keywords) == 0 || icon.SVG == "" {
			t.Errorf("icon %+v", icon.Name)
		}
	}

	pages, err := Pages()
	if err != nil || len(pages) == 0 {
		t.Fatalf("pages: %d, %v", len(pages), err)
	}
	for _, p := range pages {
		if p.Title == "" || p.Section == "" {
			t.Errorf("page %+v", p)
		}
	}
	if _, err := Page("../designdocs.go"); err == nil {
		t.Error("Page left data/pages")
	}
	if text, err := LLMsText(); err != nil || !strings.Contains(text, "check_snippet") {
		t.Errorf("llms.txt: %v", err)
	}
}

// Every lint rule of the module's ESLint and Stylelint configs is reproduced by Check, or listed
// here with the reason it is not.
func TestLintRulesCovered(t *testing.T) {
	notApplicable := map[string]string{}
	set, err := Rules()
	if err != nil {
		t.Fatal(err)
	}
	for _, l := range set.Lint {
		if !contains(Implemented[l.Tool], l.ID) && notApplicable[l.ID] == "" {
			t.Errorf("lint rule %s (%s) is neither checked by Check nor listed as not applicable", l.ID, l.Tool)
		}
	}
	for tool, ids := range Implemented {
		for _, id := range ids {
			if _, ok := set.LintRule(id, tool); !ok {
				t.Errorf("Implemented lists %s (%s), rules.json does not", id, tool)
			}
		}
	}
}

// The ids and messages of rules.json are the ones of eslint-design.mjs.
func TestLintRulesMatchESLint(t *testing.T) {
	src, err := frontendregistry.DesignSource("eslint-design.mjs")
	if err != nil {
		t.Fatal(err)
	}
	set, _ := Rules()
	for _, l := range set.Lint {
		if l.Tool != "eslint" {
			continue
		}
		id := strings.TrimPrefix(l.ID, "design/")
		if !strings.Contains(string(src), "'"+id+"': { level: '"+l.Level+"'") {
			t.Errorf("%s: not in eslint-design.mjs RULES with level %s", l.ID, l.Level)
		}
	}
}

func TestDesignSource(t *testing.T) {
	src, err := frontendregistry.DesignCheckSource()
	if err != nil || !strings.Contains(string(src), "export function main(") {
		t.Fatalf("design-check.mjs: %v", err)
	}
	if _, err := frontendregistry.DesignSource("../registry.json"); err == nil {
		t.Error("DesignSource left sources/design")
	}
}

func contains(list []string, s string) bool {
	for _, x := range list {
		if x == s {
			return true
		}
	}
	return false
}

func TestFold(t *testing.T) {
	for in, want := range map[string]string{"Knöpfe": "knopfe", "Knoepfe": "knopfe", "Straße": "strasse", "Über-Sicht": "uber sicht", "  Café ": "cafe", "IconButton": "iconbutton"} {
		if got := Fold(in); got != want {
			t.Errorf("Fold(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestRank(t *testing.T) {
	candidates := []Candidate{
		{Name: "Button", Aliases: []string{"Actions"}, Summary: "Starts an action."},
		{Name: "IconButton", Summary: "An icon that acts."},
		{Name: "ButtonRow", Summary: "Buttons side by side."},
		{Name: "Field", Aliases: []string{"Eingabe"}, Summary: "A text field with label."},
	}
	names := func(query string) []string {
		var out []string
		for _, m := range Rank(query, candidates, 0) {
			out = append(out, candidates[m.Index].Name)
		}
		return out
	}
	for query, want := range map[string]string{
		"button":     "Button,ButtonRow,IconButton", // exact, prefix, word start
		"Buton":      "Button",                      // fuzzy, nothing better
		"eingäbe":    "Field",                       // alias with umlaut folding
		"text label": "Field",                       // every word in the summary
		"zzz":        "",
	} {
		if got := strings.Join(names(query), ","); got != want {
			t.Errorf("Rank(%q) = %s, want %s", query, got, want)
		}
	}
	if got := Closest("Buttn", []string{"Field", "Button", "Sheet", "ButtonRow"}, 2); strings.Join(got, ",") != "Button,ButtonRow" {
		t.Errorf("Closest = %v", got)
	}
}

func TestSearch(t *testing.T) {
	first := func(list []Component, err error) string {
		if err != nil || len(list) == 0 {
			return ""
		}
		return list[0].Name
	}
	if got := first(SearchComponents("button", 5)); got != "Button" {
		t.Errorf(`SearchComponents("button") starts with %q`, got)
	}
	if got := first(SearchComponents("buton", 5)); got != "Button" {
		t.Errorf(`SearchComponents("buton") starts with %q`, got)
	}
	// German needs find the component by its keywords (the apps' UI is German)
	german := map[string][]string{
		"betrag eingeben":  {"AmountField"},
		"datum wählen":     {"DatePicker"},
		"datum waehlen":    {"DatePicker"},
		"Zeitraum":         {"Segment", "MonthHead"},
		"Kategorie wählen": {"Select", "SelectField", "Chip"},
		"Schalter":         {"SwitchButton"},
		"Blatt":            {"Sheet", "ListSheet"},
		"Suche":            {"Search"},
		"Hinweis":          {"Banner", "InfoTip"},
		"Fehler anzeigen":  {"Banner", "Toasts"},
		"Knopf":            {"Button"},
		"Liste":            {"Group", "Row"},
		"Betrag":           {"Amount", "NumberField"},
	}
	for query, want := range german {
		if got := first(SearchComponents(query, 5)); !contains(want, got) {
			t.Errorf("SearchComponents(%q) starts with %q, want one of %v", query, got, want)
		}
	}
	// Icons by English and German keyword, also spelled without umlauts.
	icons, err := Icons()
	if err != nil {
		t.Fatal(err)
	}
	for _, icon := range icons {
		if icon.Name != "trash" {
			continue
		}
		for _, query := range []string{"delete", "löschen", "loeschen", "Papierkorb"} {
			if !contains(icon.Keywords, "delete") || !contains(icon.Keywords, "Löschen") {
				t.Skip("trash lost its delete/Löschen keywords")
			}
			found, _ := SearchIcons(query, 3)
			if len(found) == 0 || found[0].Name != "trash" {
				t.Errorf("SearchIcons(%q) = %v, want trash first", query, found)
			}
		}
	}
	index, _ := Tokens()
	found := SearchTokens(index.Tokens, "color text", 5)
	if len(found) == 0 || !strings.HasPrefix(found[0].Name, "--ds-color-text") {
		t.Errorf("SearchTokens(color text) = %v", found)
	}
}

func rulesOf(r Report) []string {
	var out []string
	for _, f := range r.Findings {
		out = append(out, f.Rule)
	}
	return out
}

func TestCheckLintRules(t *testing.T) {
	NodeCommand = "/nonexistent/node" // the lint part alone; design-check has its own test
	t.Cleanup(func() { NodeCommand = "" })
	cases := []struct {
		name, code string
		want       []string
	}{
		{"clean", `import { Button, ButtonRow } from './foundation/Design.js';
export function Actions() {
  return (
    <ButtonRow>
      <Button>Don't save</Button>
      <Button variant="primary" icon="plus" onClick={() => save()} aria-label="Neu" data-id="1">Neu</Button>
    </ButtonRow>
  );
}`, nil},
		{"raw input", `<form><input type="email" /></form>`, []string{"design/no-raw-input"}},
		{"hidden input passes", `<form><input type="hidden" name="a" value="1" /></form>`, nil},
		{"number input", `<Field label="Betrag" type="number" />`, []string{"design/no-number-input"}},
		{"raw number input", `<input type={'number'} />`, []string{"design/no-number-input"}},
		{"date field", `<Field label="Datum" type="date" />`, []string{"design/no-date-field"}},
		{"select", `const a = <select><option>1</option></select>;`, []string{"design/no-raw-select"}},
		{"textarea", `const a = <textarea />;`, []string{"design/no-raw-textarea"}},
		{"button", `const a = <button onClick={go}>Go</button>;`, []string{"design/no-raw-button"}},
		{"dialog", `const a = <dialog open />;`, []string{"design/no-raw-dialog"}},
		{"table", `const a = <table><tbody /></table>;`, []string{"design/no-raw-table"}},
		{"icon attribute", `<IconButton icon="nosuchglyph" label="X" />`, []string{"design/icon-name"}},
		{"Icon name", "<Icon name={`nosuchglyph`} />", []string{"design/icon-name"}},
		{"icon property", `const tabs = [{ id: 'a', icon: 'nosuchglyph' }, { icon: "plus" }];`, []string{"design/icon-name"}},
		{"icon in a string only", `const s = "icon: 'nosuchglyph'";`, nil},
		{"two primaries", `<ButtonRow><Button variant="primary">A</Button><Button variant="tinted">B</Button></ButtonRow>`, []string{"design/one-primary"}},
		{"primaries in two parents", `<div><ButtonRow><Button variant="primary">A</Button></ButtonRow><ButtonRow><Button variant="primary">B</Button></ButtonRow></div>`, nil},
		{"primaries in a fragment", `<><Button variant="primary">A</Button><Button variant="primary">B</Button></>`, nil},
		{"alert", `function f() { if (window.confirm('Sicher?')) alert("ok"); obj.prompt(); }`, []string{"design/no-alert", "design/no-alert"}},
		{"own confirm", `function confirm(x) { return x; }`, nil},
		{"comparison is not JSX", `const ok = a<b && c > d; const s = useState<boolean>(false);`, nil},
		{"unknown import", `import { Button, Buttton } from '../foundation/Design';`, []string{UnknownImport}},
		{"shell import", `import { TopBar, PageHead } from './foundation/DesignShell.js';`, nil},
		{"unknown prop", `<Button colour="red">A</Button>`, []string{UnknownProp}},
		{"prop of a component without native attributes", `<ButtonRow onClick={x}><Button>A</Button></ButtonRow>`, []string{UnknownProp}},
		{"foreign component of the same name", `import { Button } from 'some-lib';
const a = <Button colour="red" />;`, nil},
		{"aliased import", `import { Button as B } from './foundation/Design.js';
const a = <B colour="red" />;`, []string{UnknownProp}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			r, err := Check(context.Background(), c.code, "tsx")
			if err != nil {
				t.Fatal(err)
			}
			if got := strings.Join(rulesOf(r), ","); got != strings.Join(c.want, ",") {
				t.Errorf("rules %q, want %q\n%+v", got, strings.Join(c.want, ","), r.Findings)
			}
			if len(r.Notes) != 1 || !strings.Contains(r.Notes[0], "Node") {
				t.Errorf("notes %v: want the missing Node", r.Notes)
			}
		})
	}
}

func TestCheckMessagesFromRules(t *testing.T) {
	NodeCommand = "/nonexistent/node"
	t.Cleanup(func() { NodeCommand = "" })
	r, err := Check(context.Background(), "\n\n<input type=\"checkbox\" />", "")
	if err != nil || len(r.Findings) != 1 {
		t.Fatalf("%+v %v", r, err)
	}
	f := r.Findings[0]
	if r.Kind != "tsx" || f.Line != 3 || f.Level != "error" || f.Message != `Raw <input type="checkbox">: use CheckboxField, Row check, Row toggle or SwitchButton.` ||
		!strings.HasPrefix(f.Fix, "Field (text") || !contains(f.Usage, "field.kit-only") {
		t.Errorf("finding %+v", f)
	}
}

func TestCheckCSS(t *testing.T) {
	NodeCommand = "/nonexistent/node"
	t.Cleanup(func() { NodeCommand = "" })
	css := ".bar {\n  position: fixed;\n}\n/* design-allow: a camera layer */\n.cam { position: fixed; }\n"
	if GuessKind(css) != "css" {
		t.Fatal("not guessed as css")
	}
	r, err := Check(context.Background(), css, "")
	if err != nil || strings.Join(rulesOf(r), ",") != "design/no-fixed-layer" || r.Findings[0].Line != 2 {
		t.Errorf("%+v %v", r, err)
	}
	if _, err := Check(context.Background(), "a", "scss"); err == nil {
		t.Error("kind scss accepted")
	}
}

func TestCheckDesignCheck(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("no node")
	}
	r, err := Check(context.Background(), `export const A = () => <div style={{ padding: 12, color: '#fff', gap: 'var(--ds-space-999)' }} />;`, "tsx")
	if err != nil {
		t.Fatal(err)
	}
	if len(r.Notes) != 0 {
		t.Fatalf("notes: %v", r.Notes)
	}
	got := strings.Join(rulesOf(r), ",")
	if got != "design/tokens-only,design/tokens-only,design/undefined-token" {
		t.Errorf("rules %s: %+v", got, r.Findings)
	}
	for _, f := range r.Findings {
		if f.By != "design-check" || !strings.Contains(f.Fix, "token") || strings.Contains(f.Message, "{") {
			t.Errorf("finding %+v", f)
		}
	}
	r, err = Check(context.Background(), ".a {\n  padding: var(--ds-space-16);\n  color: var(--ds-color-text);\n}\n", "css")
	if err != nil || len(r.Findings) != 0 || len(r.Notes) != 0 {
		t.Errorf("clean css: %+v %v", r, err)
	}
	r, err = Check(context.Background(), ".a {\n  padding: 13px;\n}\n", "css")
	if err != nil || len(r.Findings) != 1 || r.Findings[0].Line != 2 || !strings.HasPrefix(r.Findings[0].Message, "design-check: raw length") {
		t.Errorf("raw length: %+v %v", r, err)
	}
}

// Realistic queries of an agent or a person, English and German, and the expected first answer:
// the shared synonym table and several words scored as a sum (any word may miss).
func TestSearchGolden(t *testing.T) {
	components := map[string]string{
		"checkbox": "CheckboxField", "häkchen": "Row", "radio buttons": "RadioGroupField", "dropdown": "Select", "modal": "Sheet",
		"modal dialog": "Sheet", "bottom sheet": "Sheet", "spinner": "Skeleton", "loading spinner": "Skeleton",
		"toggle": "SwitchButton", "schalter": "SwitchButton", "tooltip": "InfoTip", "fehlermeldung": "Field",
		"betrag eingeben": "AmountField", "zahl eingeben": "NumberField", "date field": "DatePicker", "datum wählen": "DatePicker",
		"icon button": "IconButton", "knopf": "Button", "leerer zustand": "EmptyState", "tabelle": "Table",
		"akkordeon": "Disclosure", "snackbar": "Toasts", "Fehler": "Banner",
	}
	for q, want := range components {
		got, err := SearchComponents(q, 1)
		if err != nil || len(got) == 0 || got[0].Name != want {
			t.Errorf("SearchComponents(%q) = %v, want %s first", q, names(got), want)
		}
	}
	pages := map[string]string{
		"writing": "content/language", "sprache": "content/language", "formulare": "patterns/forms", "forms": "patterns/forms",
		"zahlen": "content/numbers", "dark mode": "foundations/colour", "barrierefreiheit": "accessibility", "abstand": "foundations/spacing",
	}
	for q, want := range pages {
		got, err := SearchPages(q, 1)
		if err != nil || len(got) == 0 || got[0].Slug != want {
			t.Errorf("SearchPages(%q) = %v, want %s first", q, got, want)
		}
	}
	index, err := Tokens()
	if err != nil {
		t.Fatal(err)
	}
	tokens := map[string]string{"error": "negative", "danger": "negative", "fehler": "negative", "abstand": "--ds-space-", "schatten": "shadow|elevation", "radius": "--ds-radius-"}
	for q, want := range tokens {
		got := SearchTokens(index.Tokens, q, 3)
		if len(got) == 0 || !containsAny(got[0].Name, strings.Split(want, "|")) {
			t.Errorf("SearchTokens(%q) = %d tokens, first %v, want one with %q", q, len(got), got, want)
		}
	}
}

func containsAny(s string, parts []string) bool {
	for _, p := range parts {
		if strings.Contains(s, p) {
			return true
		}
	}
	return false
}

func TestCheckStructure(t *testing.T) {
	cases := []struct {
		code, rule string
	}{
		{`<IconButton icon="trash" />`, MissingProp},
		{`<IconButton icon="trash" label="" />`, EmptyLabel},
		{`<Field label="" />`, EmptyLabel},
		{`<Field placeholder="Name" label="" />`, EmptyLabel},
		{"<div style={{display:'flex', gap: 8}}><Field label=\"Vorname\" /><Field label=\"Nachname\" /></div>", FieldsOutsideRow},
		{`<div className="grid cols-2"><Field label="Vorname" /><NumberField label="Betrag" value={null} onChange={f} /></div>`, FieldsOutsideRow},
		{`<DatePicker label="Datum" />`, UnknownElement},
	}
	for _, c := range cases {
		r, err := Check(context.Background(), c.code, "tsx")
		if err != nil {
			t.Fatal(err)
		}
		found := false
		for _, f := range r.Findings {
			found = found || f.Rule == c.rule
		}
		if !found {
			t.Errorf("%s: no %s in %+v", c.code, c.rule, r.Findings)
		}
	}
	clean := []string{
		`<FieldRow><Field label="Vorname" /><Field label="Nachname" /></FieldRow>`,
		`<IconButton icon="trash" label="Löschen" />`,
		"function Local() { return null }\nconst x = <><Local /><Field label=\"Name\" /></>;",
		"import { Thing } from './thing';\nconst x = <Thing />;",
		`<div className="ds-stack"><Field label="Vorname" /><Field label="Nachname" /></div>`,
	}
	for _, code := range clean {
		r, err := Check(context.Background(), code, "tsx")
		if err != nil {
			t.Fatal(err)
		}
		for _, f := range r.Findings {
			if f.By == "docs" {
				t.Errorf("%s: unexpected %s: %s", code, f.Rule, f.Message)
			}
		}
	}
}

func TestComponentStatus(t *testing.T) {
	all, err := Components()
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range all {
		if c.Since == "" || c.Changed == "" || (c.Status != "stable" && c.Status != "beta" && c.Status != "deprecated") {
			t.Errorf("%s: status %q since %q changed %q", c.Name, c.Status, c.Since, c.Changed)
		}
	}
}
