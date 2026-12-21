package designdocs

import (
	"os"
	"regexp"
	"slices"
	"strings"
	"testing"
)

// readSynonymSource reads site/content/synonyms.yaml, the table people edit; synonyms.json is
// generated from it. Its lines have one shape: `- words: [a, b]`, `means: [C]`, `note: "…"`.
func readSynonymSource(t *testing.T) []Synonym {
	t.Helper()
	raw, err := os.ReadFile("../site/content/synonyms.yaml")
	if err != nil {
		t.Skip(err) // the module without its repository
	}
	list := func(s string) []string {
		var out []string
		for _, w := range strings.Split(s, ",") {
			out = append(out, strings.TrimSpace(w))
		}
		return out
	}
	wordsRe, meansRe := regexp.MustCompile(`^- words: \[(.+)\]$`), regexp.MustCompile(`^  means: \[(.+)\]$`)
	noteRe := regexp.MustCompile(`^  note: "((?:[^"\\]|\\.)+)"$`)
	var out []Synonym
	for i, line := range strings.Split(string(raw), "\n") {
		if line == "" || line[0] == '#' {
			continue
		}
		if m := wordsRe.FindStringSubmatch(line); m != nil {
			out = append(out, Synonym{Words: list(m[1])})
		} else if m := meansRe.FindStringSubmatch(line); m != nil {
			out[len(out)-1].Means = list(m[1])
		} else if m := noteRe.FindStringSubmatch(line); m != nil {
			out[len(out)-1].Note = strings.ReplaceAll(m[1], `\"`, `"`)
		} else {
			t.Fatalf("synonyms.yaml:%d: %q is none of words, means, note", i+1, line)
		}
	}
	return out
}

// Everyday words in German and English find the right component first, straight from the source
// table (so it holds before the data is generated again).
func TestSynonymSource(t *testing.T) {
	source := readSynonymSource(t)
	components, err := Components()
	if err != nil {
		t.Fatal(err)
	}
	pages, err := Pages()
	if err != nil {
		t.Fatal(err)
	}
	index, err := Tokens()
	if err != nil {
		t.Fatal(err)
	}
	exports, err := moduleExports()
	if err != nil {
		t.Fatal(err)
	}
	means := map[string]bool{}
	for _, names := range exports {
		for n := range names {
			means[n] = true
		}
	}
	for _, p := range pages {
		means[p.Title] = true
	}
	for _, tok := range index.Tokens {
		for _, w := range strings.Split(tok.Name, "-") {
			means[w] = true
		}
	}
	for _, s := range source {
		for _, m := range s.Means {
			if !means[m] {
				t.Errorf("synonyms.yaml %v: %q is no component, page title or token word", s.Words, m)
			}
		}
		for _, w := range s.Words {
			if len(strings.Fields(Fold(w))) > maxPhrase {
				t.Errorf("synonyms.yaml: %q has more than %d words, a query never matches it", w, maxPhrase)
			}
		}
	}

	// The small charts, and every component of DesignChart.tsx once the module has it
	charts := []string{"Spark", "Ticks", "Figure"}
	for name := range exports["DesignChart"] {
		charts = append(charts, name)
	}
	table := synonymTable(source)
	candidates := componentCandidates(components)
	for query, want := range map[string][]string{
		"Dialog": {"Sheet"}, "Modal": {"Sheet"}, "modal dialog": {"Sheet"}, "Dropdown": {"Select"}, "Auswahlliste": {"Select"},
		"Bestätigen": {"Sheet"}, "Bestaetigung": {"Sheet"}, "confirm delete": {"Sheet"}, "Löschen bestätigen": {"Sheet"}, "wirklich löschen?": {"Sheet"},
		"Diagramm": charts, "Balkendiagramm": charts, "bar chart": charts, "Liniendiagramm": charts,
		"swipe to delete": {"Row"}, "wischen": {"Row"}, "file upload": {"Button"}, "Datei hochladen": {"Button"}, "Seitenzahlen": {"Button"},
		"Reiter": {"Tabs"}, "Schieberegler": {"Slider"}, "Menge": {"Stepper", "NumberField"}, "Fortschrittsbalken": {"Progress"}, "Kontextmenü": {"ContextMenu"},
		"drei Punkte": {"ContextMenu"}, "Mehrfachauswahl": {"CheckboxGroupField"}, "autocomplete": {"ComboField"}, "Rückgängig": {"Toasts"},
		"Karussell": {"Shelf"}, "Checkbox": {"CheckboxField"}, "Schalter": {"SwitchButton"}, "Tooltip": {"InfoTip"}, "Datum wählen": {"DatePicker"},
		"Betrag eingeben": {"AmountField"}, "Akkordeon": {"Disclosure"}, "Knopf": {"Button"}, "Breadcrumb": {"PageTopBar"}, "Notizfeld": {"TextArea"},
	} {
		found := rank(Fold(query), candidates, 1, table)
		if len(found) == 0 || !slices.Contains(want, components[found[0].Index].Name) {
			got := "nothing"
			if len(found) > 0 {
				got = components[found[0].Index].Name
			}
			t.Errorf("%q finds %s first, want %v", query, got, want)
		}
	}
	for query, want := range map[string]string{"Projekt löschen bestätigen": "confirmSheet(", "confirm": "confirmSheet(", "Datei hochladen": "no upload component", "rating": "no star rating", "button": "", "Dialog": ""} {
		notes := strings.Join(notesFor(query, source), "\n")
		if (want == "") != (notes == "") || !strings.Contains(notes, want) {
			t.Errorf("notes for %q: %q, want %q", query, notes, want)
		}
	}
}
