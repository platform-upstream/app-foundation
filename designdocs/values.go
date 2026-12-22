package designdocs

import (
	"fmt"
	"regexp"
	"slices"
	"strings"

	"github.com/platform-upstream/app-foundation/frontendregistry"
)

// The values a prop takes, read from its type as written ('primary' | 'ink' …), with the type names
// it uses looked up in the module's sources. A type that is not fully a list of literals, numbers
// and booleans is left alone: Check reports only what cannot be right.

// valueSet is a closed type: string literals (in source order), other literals and whole kinds.
type valueSet struct {
	strings  []string
	literals []string // 2, 3, true
	number   bool
	boolean  bool
}

var (
	aliasRe    = regexp.MustCompile(`(?m)^(?:export\s+)?type\s+(\w+)\s*=\s*([^;{}()]+);`)
	numberRe   = regexp.MustCompile(`^-?\d+(?:\.\d+)?$`)
	indexedRe  = regexp.MustCompile(`^(\w+)Props\['(\w+)'\]$`)
	choiceRe   = regexp.MustCompile(`\?\s*('[^'\n]*'|"[^"\n]*"|[\w.-]+)\s*:\s*('[^'\n]*'|"[^"\n]*"|[\w.-]+)\s*$`)
	declRe     = regexp.MustCompile(`(?m)^(?:export\s+)?(?:interface|type)\s+(\w+)Props\b`)
	propLineRe = regexp.MustCompile(`(?m)^\s*(\w+)(\??):\s*([^\n]+?);?\s*$`)
	aliases    loaded[map[string]string]
	declared   loaded[map[string]map[string][]declaration]
)

// declaration is one line of a props type: a prop's type as written.
type declaration struct {
	typ      string
	optional bool
}

// typeAliases are the module's `type X = …` without braces, by name.
func typeAliases() (map[string]string, error) {
	return aliases.get(func() (map[string]string, error) {
		files, err := frontendregistry.DesignComponentFiles()
		if err != nil {
			return nil, err
		}
		out := map[string]string{}
		for _, file := range append([]string{"design-core.ts"}, files...) {
			src, err := frontendregistry.DesignSource(file)
			if err != nil {
				return nil, err
			}
			for _, m := range aliasRe.FindAllStringSubmatch(string(src), -1) {
				out[m[1]] = m[2]
			}
		}
		return out, nil
	})
}

// declaredTypes are the types each `<Component>Props` declaration gives a prop. A union of props
// ({ kind: 'switch' … } | { kind: 'link' … }) declares one several times; the docs data names one.
func declaredTypes() (map[string]map[string][]declaration, error) {
	return declared.get(func() (map[string]map[string][]declaration, error) {
		files, err := frontendregistry.DesignComponentFiles()
		if err != nil {
			return nil, err
		}
		out := map[string]map[string][]declaration{}
		for _, file := range files {
			raw, err := frontendregistry.DesignSource(file)
			if err != nil {
				return nil, err
			}
			src := string(raw)
			for _, m := range declRe.FindAllStringSubmatchIndex(src, -1) {
				block := src[m[0]:]
				if end := regexp.MustCompile(`(?m)^[})]+(?: & \w[^\n]*)?;?$`).FindStringIndex(block); end != nil {
					block = block[:end[0]]
				}
				props := map[string][]declaration{}
				for _, p := range propLineRe.FindAllStringSubmatch(block, -1) {
					props[p[1]] = append(props[p[1]], declaration{p[3], p[2] == "?"})
				}
				out[src[m[2]:m[3]]] = props
			}
		}
		return out, nil
	})
}

// optional reports whether one member of c's props leaves p out or marks it "?" (ChoiceCards allowEmpty).
func optional(c Component, p Prop) bool {
	decl, err := declaredTypes()
	if err != nil {
		return false
	}
	return slices.ContainsFunc(decl[c.Name][p.Name], func(d declaration) bool { return d.optional })
}

// valuesOf is the closed set of values of c's prop p; nil when its type is open or unknown.
func valuesOf(c Component, p Prop) *valueSet {
	var types []string
	if p.Type != "" {
		types = append(types, p.Type)
	}
	if decl, err := declaredTypes(); err == nil {
		for _, d := range decl[c.Name][p.Name] {
			types = append(types, d.typ)
		}
	}
	if len(types) == 0 {
		return nil
	}
	set := &valueSet{}
	for _, t := range types {
		if !set.add(t, 0) {
			return nil
		}
	}
	return set
}

// add takes the members of type t into the set and reports whether all of them are closed.
func (v *valueSet) add(t string, depth int) bool {
	if depth > 5 || strings.ContainsAny(t, "{}()<>&`") {
		return false
	}
	for _, member := range strings.Split(t, "|") {
		member = strings.TrimSpace(member)
		switch {
		case member == "", member == "undefined", member == "null", member == "never":
		case len(member) >= 2 && member[0] == '\'' && member[len(member)-1] == '\'':
			if s := member[1 : len(member)-1]; !slices.Contains(v.strings, s) {
				v.strings = append(v.strings, s)
			}
		case member == "number":
			v.number = true
		case member == "boolean":
			v.boolean = true
		case member == "true", member == "false", numberRe.MatchString(member):
			if !slices.Contains(v.literals, member) {
				v.literals = append(v.literals, member)
			}
		default:
			next, ok := "", false
			if m := indexedRe.FindStringSubmatch(member); m != nil {
				next, ok = propType(m[1], m[2])
			} else if table, err := typeAliases(); err == nil {
				next, ok = table[member]
			}
			if !ok || !v.add(next, depth+1) {
				return false // string, ReactNode, IconLike, a type parameter …
			}
		}
	}
	return true
}

func propType(component, prop string) (string, bool) {
	list, _ := Components()
	for _, c := range list {
		for _, p := range c.Props {
			if c.Name == component && p.Name == prop {
				return p.Type, true
			}
		}
	}
	return "", false
}

// takes reports whether value, a literal as written in code ('a', 3, true), is in the set; anything
// that is no literal is.
func (v *valueSet) takes(value string) bool {
	switch {
	case value == "":
		return true
	case value[0] == '\'' || value[0] == '"':
		return slices.Contains(v.strings, value[1:len(value)-1])
	case value == "true" || value == "false":
		return v.boolean || slices.Contains(v.literals, value)
	case numberRe.MatchString(value):
		return v.number || slices.Contains(v.literals, value)
	}
	return true
}

func (v *valueSet) String() string {
	list := append(slices.Clone(v.strings), v.literals...)
	if v.number {
		list = append(list, "a number ({3})")
	}
	if v.boolean {
		list = append(list, "true or false (no quotes)")
	}
	return strings.Join(list, ", ")
}

// literalsOf are the literal values an attribute can have: its literal, a bare attribute's true, both
// ends of `cond ? 'a' : 'b'`.
func literalsOf(a *attribute) []string {
	expr := strings.TrimSpace(a.expr)
	switch {
	case a.literal != nil:
		return []string{"'" + *a.literal + "'"}
	case a.bare:
		return []string{"true"}
	case expr == "true", expr == "false", numberRe.MatchString(expr):
		return []string{expr}
	}
	if m := choiceRe.FindStringSubmatch(expr); m != nil {
		return m[1:]
	}
	return nil
}

// checkValue reports a value of prop p that c does not take: variant="ghost", size="md".
func checkValue(c Component, p Prop, a *attribute) (rawFinding, bool) {
	values := literalsOf(a)
	if len(values) == 0 {
		return rawFinding{}, false
	}
	set := valuesOf(c, p)
	if set == nil {
		return rawFinding{}, false
	}
	for _, value := range values {
		if set.takes(value) {
			continue
		}
		shown := strings.Trim(value, `'"`)
		fix := "one of " + set.String()
		if near := Closest(shown, set.strings, 1); len(near) > 0 && len(set.strings) > 3 {
			fix = "did you mean " + near[0] + "? " + fix
		}
		return rawFinding{rule: UnknownValue, by: "docs",
			message: fmt.Sprintf("%s has no %s %q: it takes %s.", c.Name, p.Name, shown, set),
			fix:     fix}, true
	}
	return rawFinding{}, false
}
