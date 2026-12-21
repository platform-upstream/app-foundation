package designdocs

import (
	"context"
	"fmt"
	"strings"
	"testing"

	"github.com/platform-upstream/app-foundation/frontendregistry"
)

// docsFindings are Check's findings about components, props and values (no Node needed).
func docsFindings(t *testing.T, code string) []Finding {
	t.Helper()
	NodeCommand = "/nonexistent/node"
	defer func() { NodeCommand = "" }()
	r, err := Check(context.Background(), code, "tsx")
	if err != nil {
		t.Fatal(err)
	}
	var out []Finding
	for _, f := range r.Findings {
		if f.By == "docs" {
			out = append(out, f)
		}
	}
	return out
}

// Every component file of the module is known by being there, DesignForm.tsx as well as one that
// comes later; every component passes with its own import.
func TestModuleExportsFromSources(t *testing.T) {
	files, err := frontendregistry.DesignComponentFiles()
	if err != nil {
		t.Fatal(err)
	}
	exports, err := moduleExports()
	if err != nil {
		t.Fatal(err)
	}
	for _, file := range files {
		if exports[strings.TrimSuffix(file, ".tsx")] == nil {
			t.Errorf("%s: no exports read", file)
		}
	}
	for file, name := range map[string]string{"Design": "confirmSheet", "DesignForm": "DatePicker", "DesignShell": "TopBar", "DesignAppInfo": "AppInfo", "DesignKit": "DesignKit"} {
		if !exports[file][name] {
			t.Errorf("%s is not known in %s", name, file)
		}
	}
	components, err := Components()
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range components {
		for _, code := range []string{c.Import + "\nconst a = <" + c.Name + " {...props} />;", "<" + c.Name + " {...props} />"} {
			if found := docsFindings(t, code); len(found) != 0 {
				t.Errorf("%s: %+v", code, found)
			}
		}
	}
	got := exportedNames("export { a, b as c, type D };\nexport type { E } from './e.js';\nexport default function F() {}\nexport const G = 1;")
	if want := "D,E,G,a,c"; strings.Join(sortedKeys(got), ",") != want {
		t.Errorf("exportedNames = %v, want %s", sortedKeys(got), want)
	}
}

func TestCheckImports(t *testing.T) {
	for code, want := range map[string]string{
		`import { DatPicker } from './foundation/DesignForm.js';`:  "did you mean DatePicker",
		`import { DatePicker } from './foundation/Design.js';`:     "import { DatePicker } from './foundation/DesignForm.js';",
		`import { Button } from '../foundation/DesignForm';`:       "import { Button } from './foundation/Design.js';",
		`import { DatePicker } from './foundation/DesignForms.js'`: "import { DatePicker } from './foundation/DesignForm.js';",
	} {
		found := docsFindings(t, code)
		if len(found) != 1 || found[0].Rule != UnknownImport || !strings.Contains(found[0].Fix, want) {
			t.Errorf("%s: %+v, want %s with %q", code, found, UnknownImport, want)
		}
	}
	if found := docsFindings(t, `import { formatAmount } from './foundation/design-core.js';`); len(found) != 0 {
		t.Errorf("design-core import: %+v", found)
	}
	if found := docsFindings(t, "import { DatePicker } from './foundation/DesignForm.js';\nconst a = <DatePicker label=\"Datum\" value={d} onChange={setD} quatsch=\"1\" />;"); len(found) != 1 || found[0].Rule != UnknownProp {
		t.Errorf("a wrong prop of a DesignForm component: %+v", found)
	}
}

func TestCheckValues(t *testing.T) {
	wrong := map[string]string{
		`<Button variant="ghost">A</Button>`:                                       `Button has no variant "ghost": it takes primary, ink, secondary`,
		`<Button variant={'ghost'}>A</Button>`:                                     `"ghost"`,
		`<Button variant={on ? 'primary' : 'ghost'}>A</Button>`:                    `"ghost"`,
		`<Button size="large">A</Button>`:                                          `Button has no size "large"`,
		`<Button busy="true">A</Button>`:                                           `true or false`,
		`<Banner tone="error">A</Banner>`:                                          `Banner has no tone "error"`,
		`<Row title="A" size="large" />`:                                           `Row has no size "large": it takes double, media, tall`,
		`<IconButton icon="trash" label="Löschen" size="lg" />`:                    `IconButton has no size "lg"`,
		`<SettingRow label="A" kind="slider" />`:                                   `it takes switch, segment, choice, link`,
		`<ChoiceCards label="A" options={o} value={v} onChange={f} columns={5} />`: `ChoiceCards has no columns "5": it takes 2, 3, 4`,
		`<DesignKit theme="blue" />`:                                               `DesignKit has no theme "blue": it takes light, dark, system`, // not in components.json
		`<Stepper label="A" value="3" onChange={f} />`:                             `a number`,
	}
	for code, want := range wrong {
		var hit bool
		found := docsFindings(t, code)
		for _, f := range found {
			hit = hit || f.Rule == UnknownValue && f.Level == "error" && strings.Contains(f.Message, want)
		}
		if !hit {
			t.Errorf("%s: %+v, want %s with %q", code, found, UnknownValue, want)
		}
	}
	for _, code := range []string{
		`<Button variant="danger" size="small" busy>A</Button>`,
		`<Button variant={kind} size={small ? 'small' : undefined} block={wide}>A</Button>`,
		`<SettingRow label="A" kind="link" href="/a" />`,
		`<ChoiceCards label="A" options={o} value={v} onChange={f} columns={2} allowEmpty={false} dense />`,
		`<IconChip icon="plus" color={3} size="sm" /> `,
		`<IconChip icon="plus" color="neutral" />`,
		`<ChoiceCards label="A" options={o} value={v} onChange={f} />`,
		"function Row({ k }) { return <i>{k}</i>; }\nconst a = <Row k=\"x\" />;",
		`<Status tone="accent">A</Status>`,
		`<Icon name="plus" className="x" />`,
		"import { Button } from './own.js';\nconst a = <Button variant=\"ghost\" />;",
	} {
		if found := docsFindings(t, code); len(found) != 0 {
			t.Errorf("%s: %+v", code, found)
		}
	}
	// Every value a closed prop lists passes, any other string fails
	components, err := Components()
	if err != nil {
		t.Fatal(err)
	}
	closed := 0
	for _, c := range components {
		for _, p := range c.Props {
			set := valuesOf(c, p)
			if set == nil || len(set.strings) == 0 {
				continue
			}
			closed++
			for _, value := range append([]string{"no-such-value"}, set.strings...) {
				var bad bool
				for _, f := range docsFindings(t, fmt.Sprintf("<%s {...props} %s=%q />", c.Name, p.Name, value)) {
					bad = bad || f.Rule == UnknownValue
				}
				if bad != (value == "no-such-value") {
					t.Errorf("%s %s=%q: reported %v", c.Name, p.Name, value, bad)
				}
			}
		}
	}
	if closed < 25 {
		t.Errorf("only %d props with a closed list of values", closed)
	}
}

// The docs' own examples are right: no unknown component, import, prop or value in a TSX block (the
// don'ts are about use, they compile too).
func TestDocsExamplesPassCheck(t *testing.T) {
	pages, err := Pages()
	if err != nil {
		t.Fatal(err)
	}
	placeholder := map[string]bool{"<Routes>": true, "<MyIcon>": true} // the reader's own
	blocks := 0
	for _, p := range pages {
		text, err := Page(p.Slug)
		if err != nil {
			t.Fatal(err)
		}
		for i, part := range strings.Split(text, "```tsx\n") {
			if i == 0 {
				continue
			}
			code, _, _ := strings.Cut(part, "\n```")
			blocks++
			for _, f := range docsFindings(t, code) {
				if f.Rule == UnknownElement && !placeholder[strings.Fields(f.Message)[0]] || f.Rule == UnknownImport || f.Rule == UnknownProp || f.Rule == UnknownValue {
					t.Errorf("%s: %s: %s\n%s", p.Slug, f.Rule, f.Message, code)
				}
			}
		}
	}
	if blocks < 100 {
		t.Errorf("%d TSX blocks", blocks)
	}
}

func TestCheckScannerApps(t *testing.T) {
	for code, want := range map[string]int{
		"function A() {\n  return ( // a note\n    <Button variant=\"ghost\">A</Button>\n  );\n}":                                                                  1,
		"const f = <T,>(x: T) => x;\nconst a = <Button variant=\"ghost\">A</Button>;":                                                                              1,
		"const a = <Table<Row> label=\"A\" rows={r} rowKey={k} columns={[]} />;\nconst b = <Segment<'a' | 'b'> label=\"A\" options={o} value={v} onChange={f} />;": 0,
		"import Panel, { Side } from './panel';\nimport * as Lib from 'lib';\nconst a = <><Panel /><Side /><Lib.Box /></>;":                                        0,
		"const s = v.replace(/['`<]/g, '’');\nconst a = <Button variant=\"ghost\">A</Button>;":                                                                     1,
		"function A({ icon: Icon }) { return <Icon size={16} aria-hidden />; }":                                                                                    0,
		"const f = <T extends object>(x: T) => x;\nconst a = <Button>A</Button>;":                                                                                  0,
	} {
		if found := docsFindings(t, code); len(found) != want {
			t.Errorf("%s: %+v, want %d", code, found, want)
		}
	}
}
