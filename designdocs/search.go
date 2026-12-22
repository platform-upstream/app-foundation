package designdocs

import (
	"slices"
	"sort"
	"strings"
	"unicode"
)

// accents maps accented letters to their base letter (after lower-casing).
var accents = map[rune]string{
	'ä': "a", 'à': "a", 'á': "a", 'â': "a", 'ã': "a", 'å': "a", 'ç': "c", 'è': "e", 'é': "e", 'ê': "e", 'ë': "e",
	'ì': "i", 'í': "i", 'î': "i", 'ï': "i", 'ñ': "n", 'ö': "o", 'ò': "o", 'ó': "o", 'ô': "o", 'õ': "o", 'ø': "o",
	'ü': "u", 'ù': "u", 'ú': "u", 'û': "u", 'ý': "y", 'ÿ': "y", 'ß': "ss", 'œ': "o", 'æ': "a",
}

// Fold lowers s and folds German spellings and accents so "Knöpfe", "Knoepfe" and "knopfe" match:
// ä/ae → a, ö/oe → o, ü/ue → u, ß → ss, other accents dropped. Runs of anything but letters and
// digits become one space.
func Fold(s string) string {
	var b strings.Builder
	space := false
	for _, r := range strings.ToLower(s) {
		switch {
		case unicode.Is(unicode.Mn, r):
			continue // a combining accent
		case unicode.IsLetter(r) || unicode.IsDigit(r):
			if space && b.Len() > 0 {
				b.WriteByte(' ')
			}
			if plain, ok := accents[r]; ok {
				b.WriteString(plain)
			} else {
				b.WriteRune(r)
			}
		default:
			space = true
			continue
		}
		space = false
	}
	return strings.NewReplacer("ae", "a", "oe", "o", "ue", "u").Replace(b.String())
}

// Candidate is one item to rank: its name, its other names (aliases, keywords) and a summary.
type Candidate struct {
	Name    string
	Aliases []string
	Summary string
}

// fuzzyScore is the best score of a fuzzy match (a name's).
const fuzzyScore = 20

// Match is a ranked candidate: its index in the list given to Rank and its score.
type Match struct {
	Index int
	Score int
}

// Synonym is one line of the shared synonym table (site/content/synonyms.yaml): everyday words,
// English and German, and the names they mean in the kit (components, page titles, token words),
// the first weighing most.
type Synonym struct {
	Words []string `json:"words"`
	Means []string `json:"means"`
	// Note says what the names alone do not: a function that does it (confirmSheet), or that the
	// kit has no such part and what to use.
	Note string `json:"note,omitempty"`
}

var (
	synonyms    loaded[map[string][]string]
	synonymList loaded[[]Synonym]
)

func synonymEntries() ([]Synonym, error) {
	return synonymList.get(func() ([]Synonym, error) {
		file, err := readJSON[struct {
			Synonyms []Synonym `json:"synonyms"`
		}]("synonyms.json")
		return file.Synonyms, err
	})
}

func synonymTable(list []Synonym) map[string][]string {
	table := map[string][]string{}
	for _, s := range list {
		for _, w := range s.Words {
			f := Fold(w)
			table[f] = append(table[f], s.Means...)
		}
	}
	return table
}

// Synonyms is the table as folded phrase → what it means.
func Synonyms() (map[string][]string, error) {
	return synonyms.get(func() (map[string][]string, error) {
		list, err := synonymEntries()
		return synonymTable(list), err
	})
}

// SynonymNotes are the notes of the synonym table for the words and phrases of query.
func SynonymNotes(query string) ([]string, error) {
	list, err := synonymEntries()
	return notesFor(query, list), err
}

func notesFor(query string, list []Synonym) []string {
	table := map[string][]string{} // phrase → notes; phrases without one still join their words
	for _, s := range list {
		for _, w := range s.Words {
			f := Fold(w)
			table[f] = append(table[f], s.Note)
		}
	}
	var out []string
	for _, u := range units(Fold(query), table) {
		for _, n := range u.means {
			if n != "" && !slices.Contains(out, n) {
				out = append(out, n)
			}
		}
	}
	return out
}

// unit is a part of a query: a word, or a phrase of the synonym table, with what it means.
type unit struct {
	text  string
	means []string
}

// maxPhrase is the most words of a phrase in the synonym table that a query is matched against.
const maxPhrase = 3

// units splits a folded query into words, joining the longest phrases the synonym table knows.
func units(q string, table map[string][]string) []unit {
	words := strings.Fields(q)
	var out []unit
	for i := 0; i < len(words); {
		n := 1
		var means []string
		for k := min(maxPhrase, len(words)-i); k >= 1; k-- {
			if m, ok := table[strings.Join(words[i:i+k], " ")]; ok {
				n, means = k, m
				break
			}
		}
		out = append(out, unit{text: strings.Join(words[i:i+n], " "), means: means})
		i += n
	}
	return out
}

// Rank orders candidates by how well they match query, best first, and drops those that do not
// match. Per field the order is exact > prefix > word start > substring > fuzzy (a small edit
// distance, kept only when nothing matches better); the name weighs more than an alias, an alias more
// than the summary, which is never matched fuzzily. A word or phrase of the shared synonym table
// also matches what it means ("checkbox" finds Row, "Fehler" the negative tokens), a little lower
// than a direct hit. A query of several words scores the sum of its words (any word may miss), or
// the whole query's score when that is higher. limit <= 0 means all.
func Rank(query string, candidates []Candidate, limit int) []Match {
	q := Fold(query)
	if q == "" {
		return nil
	}
	table, _ := Synonyms() // without the table: plain matching
	return rank(q, candidates, limit, table)
}

func rank(q string, candidates []Candidate, limit int, table map[string][]string) []Match {
	parts := units(q, table)
	var matches []Match
	for i, c := range candidates {
		score := scoreCandidate(q, c)
		if len(parts) > 1 || len(parts[0].means) > 0 {
			total := 0
			for _, u := range parts {
				total += scoreUnit(u, c)
			}
			score = max(score, total)
		}
		if score > 0 {
			matches = append(matches, Match{Index: i, Score: score})
		}
	}
	sort.SliceStable(matches, func(a, b int) bool { return matches[a].Score > matches[b].Score })
	// Fuzzy hits only when nothing matches better: a typo finds its item, a real word no noise.
	if len(matches) > 0 && matches[0].Score > fuzzyScore {
		kept := matches[:0]
		for _, m := range matches {
			if m.Score > fuzzyScore {
				kept = append(kept, m)
			}
		}
		matches = kept
	}
	if limit > 0 && len(matches) > limit {
		matches = matches[:limit]
	}
	return matches
}

// meaningWeight is the share of a direct hit that the i-th meaning of a synonym scores: 90 % for
// the first (the answer), 70 %, 65 % … for the others (also worth a look).
func meaningWeight(i int) int {
	if i == 0 {
		return 90
	}
	return max(50, 75-5*i)
}

// scoreUnit is a query part's score for c: its own, or the best of what it means (meaningWeight).
func scoreUnit(u unit, c Candidate) int {
	best := scoreCandidate(u.text, c)
	for i, m := range u.means {
		weight := meaningWeight(i)
		best = max(best, scoreCandidate(Fold(m), c)*weight/100)
	}
	return best
}

// Closest are the n names nearest to query, also when none matches well: for "did you mean".
func Closest(query string, names []string, n int) []string {
	q := Fold(query)
	type scored struct {
		name     string
		distance int
	}
	list := make([]scored, 0, len(names))
	for _, name := range names {
		f := Fold(name)
		d := distance(q, f)
		if len(f) > len(q)+1 {
			d = min(d, distance(q, f[:len(q)+1])+1) // a typo in a longer name's start
		}
		if strings.HasPrefix(f, q) || strings.Contains(f, q) {
			d = min(d, 1+len(f)-len(q)) / 2
		}
		list = append(list, scored{name, d})
	}
	sort.SliceStable(list, func(a, b int) bool { return list[a].distance < list[b].distance })
	out := make([]string, 0, n)
	for i := 0; i < len(list) && i < n; i++ {
		out = append(out, list[i].name)
	}
	return out
}

func scoreCandidate(q string, c Candidate) int {
	best := scoreField(q, c.Name, 100, true)
	for _, alias := range c.Aliases {
		best = max(best, scoreField(q, alias, 90, true))
	}
	if c.Summary != "" {
		// Only word starts and substrings in a summary: a fuzzy hit in prose is noise.
		s := scoreField(q, c.Summary, 50, false)
		best = max(best, s)
	}
	return best
}

// scoreField scores q (folded) against field with weight as the score of an exact match.
func scoreField(q, field string, weight int, fuzzy bool) int {
	f := Fold(field)
	if f == "" {
		return 0
	}
	// Names like "IconButton" or "--ds-color-text" also match at their inner words.
	switch {
	case f == q:
		return weight
	case strings.HasPrefix(f, q):
		return weight * 8 / 10
	case wordStart(f, q) || wordStart(Fold(splitCamel(field)), q):
		return weight * 6 / 10
	case strings.Contains(f, q):
		return weight * 4 / 10
	}
	if !fuzzy || len(q) < 3 {
		return 0
	}
	limit := 1
	if len(q) >= 7 {
		limit = 2
	}
	for _, w := range append(strings.Fields(f), strings.ReplaceAll(f, " ", "")) {
		if distance(q, w) <= limit {
			return weight * 2 / 10
		}
	}
	return 0
}

func wordStart(f, q string) bool { return strings.Contains(f, " "+q) }

// splitCamel puts a space before each upper-case letter that follows a lower-case one.
func splitCamel(s string) string {
	var b strings.Builder
	var prev rune
	for _, r := range s {
		if unicode.IsUpper(r) && unicode.IsLower(prev) {
			b.WriteByte(' ')
		}
		b.WriteRune(r)
		prev = r
	}
	return b.String()
}

// distance is the Levenshtein distance of a and b (bytes; both are folded to ASCII mostly).
func distance(a, b string) int {
	prev := make([]int, len(b)+1)
	cur := make([]int, len(b)+1)
	for j := range prev {
		prev[j] = j
	}
	for i := 1; i <= len(a); i++ {
		cur[0] = i
		for j := 1; j <= len(b); j++ {
			cost := 1
			if a[i-1] == b[j-1] {
				cost = 0
			}
			cur[j] = min(prev[j]+1, cur[j-1]+1, prev[j-1]+cost)
		}
		prev, cur = cur, prev
	}
	return prev[len(b)]
}

// SearchComponents ranks the components by query over name, group and summary.
func SearchComponents(query string, limit int) ([]Component, error) {
	list, err := Components()
	if err != nil {
		return nil, err
	}
	return pick(list, Rank(query, componentCandidates(list), limit)), nil
}

func componentCandidates(list []Component) []Candidate {
	candidates := make([]Candidate, len(list))
	for i, c := range list {
		candidates[i] = Candidate{Name: c.Name, Aliases: append([]string{c.Group, pageName(c.Page)}, c.Keywords...), Summary: c.Summary}
	}
	return candidates
}

// SearchIcons ranks the icons by query over name and the English and German keywords.
func SearchIcons(query string, limit int) ([]Icon, error) {
	list, err := Icons()
	if err != nil {
		return nil, err
	}
	candidates := make([]Candidate, len(list))
	for i, icon := range list {
		candidates[i] = Candidate{Name: icon.Name, Aliases: icon.Keywords}
	}
	return pick(list, Rank(query, candidates, limit)), nil
}

// SearchPages ranks the docs pages by query over slug, title and lead.
func SearchPages(query string, limit int) ([]PageInfo, error) {
	list, err := Pages()
	if err != nil {
		return nil, err
	}
	candidates := make([]Candidate, len(list))
	for i, p := range list {
		candidates[i] = Candidate{Name: p.Title, Aliases: []string{p.Slug, pageName(p.Slug)}, Summary: p.Lead}
	}
	return pick(list, Rank(query, candidates, limit)), nil
}

// SearchTokens ranks the tokens by query over name (with and without --ds-), path and description.
func SearchTokens(tokens []Token, query string, limit int) []Token {
	candidates := make([]Candidate, len(tokens))
	for i, t := range tokens {
		short := strings.TrimPrefix(strings.TrimPrefix(t.Name, "--"), "ds-")
		candidates[i] = Candidate{Name: t.Name, Aliases: []string{short, strings.Join(t.Path, " ")}, Summary: t.Description}
	}
	return pick(tokens, Rank(query, candidates, limit))
}

func pageName(slug string) string {
	if i := strings.LastIndex(slug, "/"); i >= 0 {
		return slug[i+1:]
	}
	return slug
}

func pick[T any](list []T, matches []Match) []T {
	out := make([]T, len(matches))
	for i, m := range matches {
		out[i] = list[m.Index]
	}
	return out
}
