package designdocs

import (
	"regexp"
	"sort"
	"strings"
)

// A small JSX/TS scanner for Check: enough structure for the lint rules (elements with their
// attributes and parent element, `icon: '…'` properties, alert/confirm/prompt calls) without a
// TypeScript parser. It skips strings, comments and template literals in code and reads JSX text
// as text, so an apostrophe in a label does not open a string.

type attribute struct {
	name    string
	off     int
	literal *string // the value if it is a string literal ("a", {'a'}, {`a`})
	expr    string  // the source of a {…} value, without the braces
	spread  bool
	bare    bool // no value: <Button block>
}

type element struct {
	name   string
	off    int
	attrs  []attribute
	parent int // index of the enclosing element when this is its direct child, else -1
}

// base is the element's name as eslint-design's nameOf reads it: the last part of a member name.
func (e *element) base() string {
	if i := strings.LastIndexByte(e.name, '.'); i >= 0 {
		return e.name[i+1:]
	}
	return e.name
}

func (e *element) attr(name string) *attribute {
	for i := range e.attrs {
		if e.attrs[i].name == name && !e.attrs[i].spread {
			return &e.attrs[i]
		}
	}
	return nil
}

func (e *element) literal(name string) (string, bool) {
	if a := e.attr(name); a != nil && a.literal != nil {
		return *a.literal, true
	}
	return "", false
}

type iconProp struct {
	off   int
	value string
}

type call struct {
	off  int
	name string
}

type scanner struct {
	src       string
	pos       int
	lines     []int // offsets where lines start
	elements  []*element
	iconProps []iconProp
	calls     []call
	depth     int
	last      int // the last character of code before pos that is no space and no comment, or -1
}

const maxDepth = 400

func scan(src string) *scanner {
	s := &scanner{src: src, lines: []int{0}}
	for i := 0; i < len(src); i++ {
		if src[i] == '\n' {
			s.lines = append(s.lines, i+1)
		}
	}
	for s.pos < len(s.src) {
		s.code(false)
	}
	return s
}

func (s *scanner) line(off int) int {
	return sort.Search(len(s.lines), func(i int) bool { return s.lines[i] > off })
}

func (s *scanner) peek(n int) byte {
	if s.pos+n < len(s.src) {
		return s.src[s.pos+n]
	}
	return 0
}

func isIdent(c byte) bool {
	return c == '_' || c == '$' || c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9'
}

func isLetter(c byte) bool { return c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' }

// code reads TS until the end, or with untilBrace until the brace that closes the current one.
func (s *scanner) code(untilBrace bool) {
	s.depth++
	defer func() { s.depth-- }()
	braces := 0
	s.last = s.pos - 1
	for s.pos < len(s.src) {
		if s.skipSpace(); s.pos >= len(s.src) {
			return
		}
		c := s.src[s.pos]
		switch {
		case c == '\'' || c == '"':
			start := s.pos
			value := s.str(c)
			if s.iconKeyBefore(start) {
				s.iconProps = append(s.iconProps, iconProp{start, value})
			}
		case c == '`':
			s.template()
		case c == '/' && s.regexp():
		case c == '{':
			braces++
			s.pos++
		case c == '}':
			s.pos++
			if braces == 0 && untilBrace {
				return
			}
			braces--
		case c == '<' && s.jsxStart():
			if s.depth > maxDepth {
				s.pos++
				continue
			}
			s.element(-1)
		case isIdent(c) && !(c >= '0' && c <= '9'):
			start := s.pos
			for s.pos < len(s.src) && isIdent(s.src[s.pos]) {
				s.pos++
			}
			s.maybeCall(start, s.src[start:s.pos])
		default:
			s.pos++
		}
		s.last = s.pos - 1
	}
}

// str reads a quoted string at s.pos and returns its value.
func (s *scanner) str(quote byte) string {
	s.pos++
	var b strings.Builder
	for s.pos < len(s.src) {
		c := s.src[s.pos]
		if c == '\\' && s.pos+1 < len(s.src) {
			b.WriteByte(s.src[s.pos+1])
			s.pos += 2
			continue
		}
		s.pos++
		if c == quote || c == '\n' {
			break
		}
		b.WriteByte(c)
	}
	return b.String()
}

var regexpRe = regexp.MustCompile(`^/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+/[a-z]*`)

// regexp skips a regular expression at s.pos and reports whether one stands there: after an
// operator, a bracket or a keyword (after a value the / divides). Its quotes open no string.
func (s *scanner) regexp() bool {
	if i := s.last; i >= 0 && strings.IndexByte("(,=:[!&|?{};+>", s.src[i]) < 0 {
		j := i
		for j >= 0 && isIdent(s.src[j]) {
			j--
		}
		if !jsxKeywords[s.src[j+1:i+1]] {
			return false
		}
	}
	m := regexpRe.FindString(s.src[s.pos:])
	s.pos += len(m)
	return m != ""
}

func (s *scanner) template() {
	s.pos++
	for s.pos < len(s.src) {
		c := s.src[s.pos]
		switch {
		case c == '\\':
			s.pos += 2
		case c == '`':
			s.pos++
			return
		case c == '$' && s.peek(1) == '{':
			s.pos += 2
			s.code(true)
		default:
			s.pos++
		}
	}
}

var iconKeyRe = regexp.MustCompile(`(?:^|[^\w$.])(?:icon|'icon'|"icon")\s*:\s*$`)

// iconKeyBefore reports whether the string at off is the value of an `icon:` property.
func (s *scanner) iconKeyBefore(off int) bool {
	return iconKeyRe.MatchString(s.src[max(0, off-40):off])
}

var callRe = regexp.MustCompile(`(?:^|[^\w$.])(?:(window|globalThis)\s*\.\s*)?$`)

// maybeCall records alert(), confirm() and prompt() (also on window or globalThis).
func (s *scanner) maybeCall(start int, name string) {
	if name != "alert" && name != "confirm" && name != "prompt" {
		return
	}
	rest := strings.TrimLeft(s.src[s.pos:], " \t\r\n")
	if !strings.HasPrefix(rest, "(") {
		return
	}
	before := s.src[max(0, start-40):start]
	if !callRe.MatchString(before) || regexp.MustCompile(`\bfunction\s*$`).MatchString(before) {
		return
	}
	s.calls = append(s.calls, call{start, name})
}

var jsxKeywords = map[string]bool{"return": true, "case": true, "default": true, "yield": true, "await": true, "else": true, "do": true, "in": true, "of": true, "typeof": true, "void": true}

// typeParamRe matches the type parameters of an arrow function: <T,>(x: T) => …, <T extends X>(….
var typeParamRe = regexp.MustCompile(`^<[A-Za-z]\w*(?:\s*,|\s+extends\b)`)

// jsxStart reports whether the < at s.pos opens a JSX element rather than a comparison or a type
// argument: a letter or > follows, and before it stands an operator, a bracket or a keyword.
func (s *scanner) jsxStart() bool {
	next := s.peek(1)
	if !isLetter(next) && next != '>' {
		return false
	}
	if typeParamRe.MatchString(s.src[s.pos:min(len(s.src), s.pos+80)]) {
		return false
	}
	i := s.last // not the end of a comment between return and the element
	if i < 0 {
		return true
	}
	p := s.src[i]
	if p == ')' || p == ']' {
		return false
	}
	if isIdent(p) {
		j := i
		for j >= 0 && isIdent(s.src[j]) {
			j--
		}
		return jsxKeywords[s.src[j+1:i+1]]
	}
	return true
}

func (s *scanner) skipSpace() {
	for s.pos < len(s.src) {
		switch {
		case strings.IndexByte(" \t\r\n", s.src[s.pos]) >= 0:
			s.pos++
		case s.src[s.pos] == '/' && s.peek(1) == '*':
			end := strings.Index(s.src[s.pos+2:], "*/")
			if end < 0 {
				s.pos = len(s.src)
			} else {
				s.pos += end + 4
			}
		case s.src[s.pos] == '/' && s.peek(1) == '/':
			for s.pos < len(s.src) && s.src[s.pos] != '\n' {
				s.pos++
			}
		default:
			return
		}
	}
}

// element reads a JSX element at s.pos (its <) with its children.
func (s *scanner) element(parent int) {
	s.depth++
	defer func() { s.depth-- }()
	el := &element{off: s.pos, parent: parent}
	s.pos++
	start := s.pos
	for s.pos < len(s.src) && (isIdent(s.src[s.pos]) || strings.IndexByte(".:-", s.src[s.pos]) >= 0) {
		s.pos++
	}
	el.name = s.src[start:s.pos]
	s.typeArguments()
	index := len(s.elements)
	s.elements = append(s.elements, el)
	// attributes
	for s.pos < len(s.src) {
		s.skipSpace()
		if s.pos >= len(s.src) {
			return
		}
		c := s.src[s.pos]
		switch {
		case c == '/' && s.peek(1) == '>':
			s.pos += 2
			return
		case c == '>':
			s.pos++
			s.children(index)
			return
		case c == '{':
			off := s.pos
			s.pos++
			s.skipSpace()
			spread := strings.HasPrefix(s.src[s.pos:], "...")
			s.code(true)
			if spread {
				el.attrs = append(el.attrs, attribute{off: off, spread: true})
			}
		case isLetter(c) || c == '_' || c == '$':
			a := attribute{off: s.pos}
			nameStart := s.pos
			for s.pos < len(s.src) && (isIdent(s.src[s.pos]) || strings.IndexByte(":-", s.src[s.pos]) >= 0) {
				s.pos++
			}
			a.name = s.src[nameStart:s.pos]
			s.skipSpace()
			a.bare = s.peek(0) != '='
			if !a.bare {
				s.pos++
				s.skipSpace()
				switch s.peek(0) {
				case '"', '\'':
					v := s.jsxString(s.src[s.pos])
					a.literal = &v
				case '{':
					s.pos++
					exprStart := s.pos
					s.code(true)
					a.expr = s.src[exprStart : s.pos-1]
					a.literal = stringLiteral(a.expr)
				case '<':
					s.element(-1)
				}
			}
			el.attrs = append(el.attrs, a)
		default:
			s.pos++
		}
	}
}

// typeArguments skips the type arguments after an element's name: <Table<Booking> label=…>.
func (s *scanner) typeArguments() {
	if s.peek(0) != '<' {
		return
	}
	open := 0
	for i := s.pos; i < len(s.src); i++ {
		switch s.src[i] {
		case '<':
			open++
		case '>':
			if s.src[i-1] == '=' {
				continue // the arrow of a function type
			}
			if open--; open == 0 {
				s.pos = i + 1
				return
			}
		}
	}
}

// jsxString reads an attribute string: no escapes in JSX.
func (s *scanner) jsxString(quote byte) string {
	s.pos++
	end := strings.IndexByte(s.src[s.pos:], quote)
	if end < 0 {
		v := s.src[s.pos:]
		s.pos = len(s.src)
		return v
	}
	v := s.src[s.pos : s.pos+end]
	s.pos += end + 1
	return v
}

var (
	quotedRe   = regexp.MustCompile(`^\s*(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)")\s*$`)
	templateRe = regexp.MustCompile("^\\s*`([^`$]*)`\\s*$")
)

// stringLiteral is the value of an expression that is only a string literal.
func stringLiteral(expr string) *string {
	if m := quotedRe.FindStringSubmatch(expr); m != nil {
		v := m[1] + m[2]
		v = strings.NewReplacer(`\'`, `'`, `\"`, `"`, `\\`, `\`).Replace(v)
		return &v
	}
	if m := templateRe.FindStringSubmatch(expr); m != nil {
		return &m[1]
	}
	return nil
}

// children reads an element's children up to and including its closing tag.
func (s *scanner) children(index int) {
	for s.pos < len(s.src) {
		c := s.src[s.pos]
		switch {
		case c == '<' && s.peek(1) == '/':
			end := strings.IndexByte(s.src[s.pos:], '>')
			if end < 0 {
				s.pos = len(s.src)
			} else {
				s.pos += end + 1
			}
			return
		case c == '<' && (isLetter(s.peek(1)) || s.peek(1) == '>'):
			if s.depth > maxDepth {
				s.pos++
				continue
			}
			s.element(index)
		case c == '{':
			s.pos++
			s.code(true)
		default:
			s.pos++
		}
	}
}
