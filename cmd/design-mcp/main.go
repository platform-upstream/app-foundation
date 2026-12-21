// Command design-mcp is a stdio MCP server for the design system (registry module `design`): it
// lets a coding agent look up components, tokens, icons and guidelines and check a snippet with
// the module's lint rules and design-check before it writes UI. Data: package designdocs.
//
// Configure it as a stdio server, for example in .mcp.json:
//
//	{ "mcpServers": { "design": { "command": "go", "args": ["run", "github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"] } } }
package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"os"
	"os/signal"
	"regexp"
	"sort"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/platform-upstream/app-foundation/designdocs"
)

// Instructions tell the agent the workflow.
const Instructions = `Design system of the apps (React, import from './foundation/Design.js'). Before writing UI:
1. Look up: get_template for a whole screen to start from (list, form, settings …), search_components for what to use, get_component for its import, props and rules; get_tokens for look values (only var(--ds-*), never raw colours or lengths); find_icon for icon names (icon="name"); get_guideline for foundations, patterns, content (German UI text, de-CH numbers), accessibility.
2. Build with the components and tokens only: no raw <input>, <select>, <button>, <dialog>, <table>, no type="number", one filled (primary) button per region.
3. Check: run check_snippet on what you wrote and fix every finding before you finish. Findings carry the ESLint/Stylelint rule ids of the module.`

// maxText bounds a tool's text answer (characters).
const maxText = 24000

// version is the release tag; CI sets it with -ldflags "-X main.version=<tag>".
var version = "dev"

func main() {
	log.SetFlags(0)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	server, err := newServer()
	if err != nil {
		log.Fatal(err)
	}
	if err := server.Run(ctx, &mcp.StdioTransport{}); err != nil && !errors.Is(err, context.Canceled) {
		log.Fatal(err)
	}
}

func newServer() (*mcp.Server, error) {
	server := mcp.NewServer(&mcp.Implementation{Name: "design", Title: "Design system", Version: version}, &mcp.ServerOptions{Instructions: Instructions})
	readOnly := &mcp.ToolAnnotations{ReadOnlyHint: true, IdempotentHint: true, OpenWorldHint: new(bool)}
	mcp.AddTool(server, &mcp.Tool{Name: "search_components", Annotations: readOnly,
		Description: "Find the component for a need in English or German, everyday words too (\"checkbox\", \"dropdown\", \"modal\", \"date field\", \"betrag eingeben\", \"Fehlermeldung\"): name, group, summary and docs page, best first. Several words: any may miss, the best match of most words first."}, searchComponents)
	mcp.AddTool(server, &mcp.Tool{Name: "get_component", Annotations: readOnly,
		Description: "Everything to use one component: import line, props (type, default), its rules in full, and its docs page (when to use, do and don't, examples)."}, getComponent)
	mcp.AddTool(server, &mcp.Tool{Name: "get_tokens", Annotations: readOnly,
		Description: "Design tokens (CSS custom properties --ds-*) with the value resolved for a mode (light, dark) and brand, the description and, for colours, the contrast against page and surface. Filter by query (also everyday words: \"error\", \"Abstand\", \"Schatten\"), name prefix or type."}, getTokens)
	mcp.AddTool(server, &mcp.Tool{Name: "find_icon", Annotations: readOnly,
		Description: "Icon names for a meaning, in English or German (\"delete\", \"löschen\"); use them as icon=\"name\"."}, findIcon)
	mcp.AddTool(server, &mcp.Tool{Name: "get_guideline", Annotations: readOnly,
		Description: "A docs page as Markdown by slug (\"foundations/colour\") or title or topic in English or German (\"colour\", \"writing\", \"Formulare\", \"dark mode\"): foundations, patterns, content, accessibility, getting started, components. Without a match it lists the pages."}, getGuideline)
	mcp.AddTool(server, &mcp.Tool{Name: "get_template", Annotations: readOnly,
		Description: "A whole screen to start from (overview, list, list and detail, form, settings, first start): the app shell, the page head and the content as TSX built only from the kit, with what it shows and how to adapt it. Without a name it lists the templates."}, getTemplate)
	mcp.AddTool(server, &mcp.Tool{Name: "check_snippet", Annotations: readOnly,
		Description: "Check a TSX or CSS snippet against the design system: the module's ESLint/Stylelint rules (raw controls, type=\"number\", unknown icons, two primary buttons, alert), unknown components, props and prop values (variant=\"ghost\"), and design-check's raw look values. Returns findings with line, rule id, message and fix."}, checkSnippet)
	if err := addResources(server); err != nil {
		return nil, err
	}
	return server, nil
}

// bound cuts text at max characters on a line end and says so.
func bound(text string, max int) string {
	if len(text) <= max {
		return text
	}
	cut := text[:max]
	if i := strings.LastIndexByte(cut, '\n'); i > max/2 {
		cut = cut[:i]
	}
	return cut + "\n\n… (cut; ask for less: a narrower query or a lower limit)"
}

func answer[Out any](text string, out Out) (*mcp.CallToolResult, Out, error) {
	return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: bound(text, maxText)}}}, out, nil
}

func limitOf(limit, def, most int) int {
	if limit <= 0 {
		return def
	}
	return min(limit, most)
}

func cell(s string) string {
	return strings.NewReplacer("|", `\|`, "\n", " ").Replace(s)
}

// search_components

type SearchComponentsIn struct {
	Query string `json:"query" jsonschema:"what the UI needs, in English or German, e.g. button, text field, list row, betrag eingeben, Zeitraum, Schalter"`
	Limit int    `json:"limit,omitempty" jsonschema:"most results (default 10, at most 50)"`
}

type ComponentHit struct {
	Name    string `json:"name"`
	Group   string `json:"group"`
	Summary string `json:"summary"`
	Page    string `json:"page"`
	URL     string `json:"url"`
}

type SearchComponentsOut struct {
	// Notes say what the hits alone do not: a function that does it, or that the kit has none.
	Notes      []string       `json:"notes,omitempty"`
	Components []ComponentHit `json:"components"`
}

func searchComponents(_ context.Context, _ *mcp.CallToolRequest, in SearchComponentsIn) (*mcp.CallToolResult, SearchComponentsOut, error) {
	found, err := designdocs.SearchComponents(in.Query, limitOf(in.Limit, 10, 50))
	if err != nil {
		return nil, SearchComponentsOut{}, err
	}
	notes, err := designdocs.SynonymNotes(in.Query)
	if err != nil {
		return nil, SearchComponentsOut{}, err
	}
	out := SearchComponentsOut{Notes: notes, Components: []ComponentHit{}}
	var b strings.Builder
	for _, n := range notes {
		b.WriteString(n + "\n\n")
	}
	for _, c := range found {
		out.Components = append(out.Components, ComponentHit{Name: c.Name, Group: c.Group, Summary: c.Summary, Page: c.Page, URL: c.URL})
		fmt.Fprintf(&b, "- **%s** (%s): %s %s\n", c.Name, c.Group, c.Summary, c.URL)
	}
	if len(found) == 0 {
		all, err := designdocs.Components()
		if err != nil {
			return nil, out, err
		}
		names := make([]string, len(all))
		for i, c := range all {
			names[i] = c.Name
		}
		return answer(fmt.Sprintf("No component matches %q. The components: %s.", in.Query, strings.Join(names, ", ")), out)
	}
	return answer("Components for "+fmt.Sprintf("%q", in.Query)+" (get_component NAME for props and rules):\n\n"+b.String(), out)
}

// get_component

type GetComponentIn struct {
	Name string `json:"name" jsonschema:"the component's name, e.g. Button (case does not matter)"`
}

type GetComponentOut struct {
	Name    string `json:"name"`
	Group   string `json:"group"`
	Summary string `json:"summary"`
	Import  string `json:"import"`
	Native  string `json:"native,omitempty"`
	// Keywords are the German search terms of the component.
	Keywords []string `json:"keywords"`
	// Status is stable, beta or deprecated; Since and Changed are releases (vX.Y.Z).
	Status      string            `json:"status"`
	Replacement string            `json:"replacement,omitempty"`
	Since       string            `json:"since"`
	Changed     string            `json:"changed"`
	Props       []designdocs.Prop `json:"props"`
	Rules       []designdocs.Rule `json:"rules"`
	URL         string            `json:"url"`
	Page        string            `json:"page"`
}

// findComponent is the component named name, ignoring case; else an error naming the closest three.
func findComponent(name string) (designdocs.Component, error) {
	all, err := designdocs.Components()
	if err != nil {
		return designdocs.Component{}, err
	}
	names := make([]string, len(all))
	for i, c := range all {
		if strings.EqualFold(c.Name, strings.TrimSpace(name)) {
			return c, nil
		}
		names[i] = c.Name
	}
	for _, c := range all {
		if designdocs.Fold(c.Name) == designdocs.Fold(name) {
			return c, nil
		}
	}
	return designdocs.Component{}, fmt.Errorf("no component %q; did you mean %s? (search_components finds one by need)",
		name, strings.Join(designdocs.Closest(name, names, 3), ", "))
}

func getComponent(_ context.Context, _ *mcp.CallToolRequest, in GetComponentIn) (*mcp.CallToolResult, GetComponentOut, error) {
	c, err := findComponent(in.Name)
	if err != nil {
		return nil, GetComponentOut{}, err
	}
	set, err := designdocs.Rules()
	if err != nil {
		return nil, GetComponentOut{}, err
	}
	out := GetComponentOut{Name: c.Name, Group: c.Group, Summary: c.Summary, Import: c.Import, Native: c.Native, Keywords: c.Keywords, Status: c.Status, Replacement: c.Replacement, Since: c.Since, Changed: c.Changed, Props: c.Props, URL: c.URL, Rules: []designdocs.Rule{}}
	var b strings.Builder
	fmt.Fprintf(&b, "# %s\n\n%s\n\n```tsx\n%s\n```\n\nGroup: %s. Docs: %s\n", c.Name, c.Summary, c.Import, c.Group, c.URL)
	if len(c.Keywords) > 0 {
		fmt.Fprintf(&b, "German search terms: %s.\n", strings.Join(c.Keywords, ", "))
	}
	fmt.Fprintf(&b, "Status: %s, since %s, last changed %s.", c.Status, c.Since, c.Changed)
	switch {
	case c.Status == "deprecated" && c.Replacement != "":
		fmt.Fprintf(&b, " Deprecated: use %s instead.", c.Replacement)
	case c.Status == "beta":
		b.WriteString(" Beta: its props may still change in a minor release.")
	}
	b.WriteString("\n\n## Props\n\n")
	if len(c.Props) == 0 {
		b.WriteString("No props of its own.\n")
	} else {
		b.WriteString("| Prop | Type | Required | Default | Description |\n|---|---|---|---|---|\n")
		for _, p := range c.Props {
			required := ""
			if p.Required {
				required = "yes"
			}
			fmt.Fprintf(&b, "| `%s` | `%s` | %s | %s | %s |\n", p.Name, cell(p.Type), required, cell(p.Default), cell(p.Description))
		}
	}
	if c.Native != "" {
		fmt.Fprintf(&b, "\nAlso takes %s (aria-*, data-*, on*, className …).\n", c.Native)
	}
	if len(c.Rules) > 0 {
		b.WriteString("\n## Rules\n\n")
		for _, id := range c.Rules {
			if r, ok := set.Rule(id); ok {
				out.Rules = append(out.Rules, r)
				fmt.Fprintf(&b, "- %s `%s` %s\n", r.Level, r.ID, r.Text)
			}
		}
	}
	if page, err := designdocs.Page(c.Page); err == nil {
		out.Page = withoutSections(page, "Props", "Rules")
		fmt.Fprintf(&b, "\n## Docs page (%s)\n\n%s", c.Page, demote(out.Page))
	}
	out.Page = bound(out.Page, maxText)
	return answer(b.String(), out)
}

// withoutSections drops the level-2 sections with these headings from a page.
func withoutSections(page string, headings ...string) string {
	drop := map[string]bool{}
	for _, h := range headings {
		drop[h] = true
	}
	var b strings.Builder
	skipping, fence := false, false
	for _, line := range strings.SplitAfter(page, "\n") {
		if strings.HasPrefix(line, "```") {
			fence = !fence
		}
		if !fence && strings.HasPrefix(line, "## ") {
			skipping = drop[strings.TrimSpace(line[3:])]
		}
		if !skipping {
			b.WriteString(line)
		}
	}
	return b.String()
}

var headingRe = regexp.MustCompile(`(?m)^(#{1,5}) `)

// demote moves a page's headings one level down so it nests under the answer's own.
func demote(page string) string {
	var b strings.Builder
	fence := false
	for _, line := range strings.SplitAfter(page, "\n") {
		if strings.HasPrefix(line, "```") {
			fence = !fence
		}
		if !fence {
			line = headingRe.ReplaceAllString(line, "#$1 ")
		}
		b.WriteString(line)
	}
	return b.String()
}

// get_tokens

type GetTokensIn struct {
	Query  string `json:"query,omitempty" jsonschema:"words to rank tokens by name and description, e.g. text muted, radius card, space"`
	Prefix string `json:"prefix,omitempty" jsonschema:"name prefix, e.g. --ds-color- or ds-space"`
	Type   string `json:"type,omitempty" jsonschema:"token type: color, dimension, number, duration, shadow, fontWeight, fontFamily, cubicBezier"`
	Brand  string `json:"brand,omitempty" jsonschema:"a brand's values instead of the default (see the error for the brands)"`
	Mode   string `json:"mode,omitempty" jsonschema:"light (default) or dark"`
	Limit  int    `json:"limit,omitempty" jsonschema:"most tokens (default 30, at most 200)"`
}

type TokenHit struct {
	Name        string               `json:"name"`
	Type        string               `json:"type,omitempty"`
	Level       int                  `json:"level"`
	Value       string               `json:"value"`
	Raw         string               `json:"raw"`
	Description string               `json:"description,omitempty"`
	Contrast    *designdocs.Contrast `json:"contrast,omitempty"`
}

type GetTokensOut struct {
	Mode    string     `json:"mode"`
	Brand   string     `json:"brand,omitempty"`
	Matched int        `json:"matched"`
	Tokens  []TokenHit `json:"tokens"`
}

func getTokens(_ context.Context, _ *mcp.CallToolRequest, in GetTokensIn) (*mcp.CallToolResult, GetTokensOut, error) {
	index, err := designdocs.Tokens()
	if err != nil {
		return nil, GetTokensOut{}, err
	}
	mode := strings.ToLower(strings.TrimSpace(in.Mode))
	if mode == "" {
		mode = "light"
	}
	if mode != "light" && mode != "dark" {
		return nil, GetTokensOut{}, fmt.Errorf("mode %q: light or dark", in.Mode)
	}
	brands := index.Brands()
	brand := strings.ToLower(strings.TrimSpace(in.Brand))
	if brand != "" && !contains(brands, brand) {
		return nil, GetTokensOut{}, fmt.Errorf("brand %q: one of %s, or none for the default", in.Brand, strings.Join(brands, ", "))
	}
	prefix := strings.TrimSpace(in.Prefix)
	if prefix != "" && !strings.HasPrefix(prefix, "--") {
		prefix = "--" + prefix
	}
	var list []designdocs.Token
	types := map[string]bool{}
	for _, t := range index.Tokens {
		types[t.Type] = true
		if (prefix == "" || strings.HasPrefix(t.Name, prefix)) && (in.Type == "" || strings.EqualFold(t.Type, in.Type)) {
			list = append(list, t)
		}
	}
	if in.Type != "" && len(list) == 0 && !types[in.Type] {
		delete(types, "")
		return nil, GetTokensOut{}, fmt.Errorf("type %q: one of %s", in.Type, strings.Join(keys(types), ", "))
	}
	if strings.TrimSpace(in.Query) != "" {
		list = designdocs.SearchTokens(list, in.Query, 0)
	}
	limit := limitOf(in.Limit, 30, 200)
	out := GetTokensOut{Mode: mode, Brand: brand, Matched: len(list), Tokens: []TokenHit{}}
	var b strings.Builder
	label := mode
	if brand != "" {
		label = brand + ", " + mode
	}
	fmt.Fprintf(&b, "%d token(s) match; values for %s.\n\n| Token | Value | Type | Description |\n|---|---|---|---|\n", len(list), label)
	for i, t := range list {
		if i == limit {
			fmt.Fprintf(&b, "\n%d more: narrow the query or raise limit.\n", len(list)-limit)
			break
		}
		hit := TokenHit{Name: t.Name, Type: t.Type, Level: t.Level, Value: t.Value(brand, mode), Raw: t.Raw, Description: t.Description}
		description := t.Description
		if c, ok := t.ContrastIn(brand, mode); ok && t.Type == "color" {
			hit.Contrast = &c
			description = strings.TrimSpace(fmt.Sprintf("%s (%s)", description, c.Describe()))
		}
		out.Tokens = append(out.Tokens, hit)
		fmt.Fprintf(&b, "| `%s` | `%s` | %s | %s |\n", t.Name, cell(hit.Value), t.Type, cell(description))
	}
	if len(list) == 0 {
		return answer("No token matches. Try a shorter query, a prefix such as --ds-color- or --ds-space-, or no type.", out)
	}
	b.WriteString("\nUse them as var(--ds-…); never the raw value.\n")
	return answer(b.String(), out)
}

func contains(list []string, s string) bool {
	for _, x := range list {
		if x == s {
			return true
		}
	}
	return false
}

func keys(m map[string]bool) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

// find_icon

type FindIconIn struct {
	Query string `json:"query" jsonschema:"a meaning in English or German, e.g. delete, löschen, calendar, add"`
	Limit int    `json:"limit,omitempty" jsonschema:"most icons (default 10, at most 50)"`
}

type IconHit struct {
	Name  string   `json:"name"`
	En    []string `json:"en"`
	De    []string `json:"de"`
	Usage string   `json:"usage"`
}

type FindIconOut struct {
	Icons []IconHit `json:"icons"`
}

func findIcon(_ context.Context, _ *mcp.CallToolRequest, in FindIconIn) (*mcp.CallToolResult, FindIconOut, error) {
	found, err := designdocs.SearchIcons(in.Query, limitOf(in.Limit, 10, 50))
	if err != nil {
		return nil, FindIconOut{}, err
	}
	out := FindIconOut{Icons: []IconHit{}}
	var b strings.Builder
	for _, icon := range found {
		hit := IconHit{Name: icon.Name, En: icon.En, De: icon.De, Usage: fmt.Sprintf("icon=%q", icon.Name)}
		out.Icons = append(out.Icons, hit)
		fmt.Fprintf(&b, "- `%s`: %s / %s\n", hit.Usage, strings.Join(icon.En, ", "), strings.Join(icon.De, ", "))
	}
	if len(found) == 0 {
		all, err := designdocs.Icons()
		if err != nil {
			return nil, out, err
		}
		names := make([]string, len(all))
		for i, icon := range all {
			names[i] = icon.Name
		}
		return answer(fmt.Sprintf("No icon for %q. Only these names exist (an own glyph needs registerIcons): %s.", in.Query, strings.Join(names, ", ")), out)
	}
	return answer(fmt.Sprintf("Icons for %q (only these names exist; unknown names fail design/icon-name):\n\n%s", in.Query, b.String()), out)
}

// get_guideline

type GetGuidelineIn struct {
	Topic string `json:"topic" jsonschema:"a page slug (foundations/colour, content/language) or words of its title (colour, writing, forms)"`
}

type GetGuidelineOut struct {
	Slug     string                `json:"slug,omitempty"`
	Title    string                `json:"title,omitempty"`
	Markdown string                `json:"markdown,omitempty"`
	Related  []string              `json:"related,omitempty"`
	Pages    []designdocs.PageInfo `json:"pages,omitempty"`
}

func getGuideline(_ context.Context, _ *mcp.CallToolRequest, in GetGuidelineIn) (*mcp.CallToolResult, GetGuidelineOut, error) {
	pages, err := designdocs.Pages()
	if err != nil {
		return nil, GetGuidelineOut{}, err
	}
	topic := strings.Trim(strings.ToLower(strings.TrimSpace(in.Topic)), "/")
	var hit *designdocs.PageInfo
	for i, p := range pages {
		if p.Slug == topic || strings.HasSuffix(p.Slug, "/"+topic) {
			hit = &pages[i]
			break
		}
	}
	var related []string
	if hit == nil {
		ranked, err := designdocs.SearchPages(in.Topic, 4)
		if err != nil {
			return nil, GetGuidelineOut{}, err
		}
		if len(ranked) > 0 {
			hit = &ranked[0]
			for _, p := range ranked[1:] {
				related = append(related, p.Slug)
			}
		}
	}
	if hit == nil {
		var b strings.Builder
		fmt.Fprintf(&b, "No page matches %q. The pages (get_guideline with a slug):\n\n", in.Topic)
		for _, p := range pages {
			fmt.Fprintf(&b, "- `%s`: %s\n", p.Slug, p.Title)
		}
		return answer(b.String(), GetGuidelineOut{Pages: pages})
	}
	page, err := designdocs.Page(hit.Slug)
	if err != nil {
		return nil, GetGuidelineOut{}, err
	}
	out := GetGuidelineOut{Slug: hit.Slug, Title: hit.Title, Markdown: bound(page, maxText), Related: related}
	text := page
	if len(related) > 0 {
		text = bound(page, maxText-400) + "\n\nOther matches: " + strings.Join(related, ", ")
	}
	return answer(text, out)
}

// get_template

type GetTemplateIn struct {
	Name string `json:"name,omitempty" jsonschema:"the template: overview, list, list-detail, form, settings, first-start (or words of its title); empty lists them"`
}

type GetTemplateOut struct {
	Slug      string                `json:"slug,omitempty"`
	Title     string                `json:"title,omitempty"`
	Markdown  string                `json:"markdown,omitempty"`
	Templates []designdocs.PageInfo `json:"templates,omitempty"`
}

// templatePrefix is the docs section of the templates; templates/overview is its index page.
const templatePrefix = "templates/"

func getTemplate(_ context.Context, _ *mcp.CallToolRequest, in GetTemplateIn) (*mcp.CallToolResult, GetTemplateOut, error) {
	pages, err := designdocs.Pages()
	if err != nil {
		return nil, GetTemplateOut{}, err
	}
	var list []designdocs.PageInfo
	for _, p := range pages {
		if strings.HasPrefix(p.Slug, templatePrefix) && p.Slug != templatePrefix+"overview" {
			list = append(list, p)
		}
	}
	name := designdocs.Fold(strings.TrimSpace(in.Name))
	var hit *designdocs.PageInfo
	for i, p := range list {
		short := strings.TrimPrefix(p.Slug, templatePrefix)
		// The overview template's page is templates/overview-page (templates/overview is the index)
		if name != "" && (designdocs.Fold(short) == name || designdocs.Fold(strings.TrimSuffix(short, "-page")) == name || designdocs.Fold(p.Title) == name || designdocs.Fold(p.Slug) == name) {
			hit = &list[i]
			break
		}
	}
	if hit == nil {
		var b strings.Builder
		if name != "" {
			fmt.Fprintf(&b, "No template %q. ", in.Name)
		}
		b.WriteString("The templates (get_template with a name):\n\n")
		for _, p := range list {
			fmt.Fprintf(&b, "- `%s`: %s\n", strings.TrimSuffix(strings.TrimPrefix(p.Slug, templatePrefix), "-page"), p.Lead)
		}
		return answer(b.String(), GetTemplateOut{Templates: list})
	}
	page, err := designdocs.Page(hit.Slug)
	if err != nil {
		return nil, GetTemplateOut{}, err
	}
	return answer(bound(page, maxText), GetTemplateOut{Slug: hit.Slug, Title: hit.Title, Markdown: bound(page, maxText)})
}

// check_snippet

type CheckSnippetIn struct {
	Code string `json:"code" jsonschema:"the TSX or CSS to check (a component, a few lines of JSX, a style sheet)"`
	Kind string `json:"kind,omitempty" jsonschema:"tsx or css; guessed when empty"`
}

func checkSnippet(ctx context.Context, _ *mcp.CallToolRequest, in CheckSnippetIn) (*mcp.CallToolResult, designdocs.Report, error) {
	report, err := designdocs.Check(ctx, in.Code, strings.ToLower(strings.TrimSpace(in.Kind)))
	if err != nil {
		return nil, designdocs.Report{}, err
	}
	var b strings.Builder
	if len(report.Findings) == 0 {
		fmt.Fprintf(&b, "No findings (%s).\n", report.Kind)
	} else {
		fmt.Fprintf(&b, "%d finding(s) (%s):\n\n", len(report.Findings), report.Kind)
		for _, f := range report.Findings {
			fmt.Fprintf(&b, "- line %d `%s` (%s): %s", f.Line, f.Rule, f.Level, f.Message)
			if f.Fix != "" {
				fmt.Fprintf(&b, " Fix: %s.", strings.TrimSuffix(f.Fix, "."))
			}
			b.WriteString("\n")
		}
	}
	for _, note := range report.Notes {
		fmt.Fprintf(&b, "\nNote: %s\n", note)
	}
	return answer(b.String(), report)
}

// resources

func addResources(server *mcp.Server) error {
	text := func(uri, mime string, read func() (string, error)) mcp.ResourceHandler {
		return func(context.Context, *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error) {
			body, err := read()
			if err != nil {
				return nil, mcp.ResourceNotFoundError(uri)
			}
			return &mcp.ReadResourceResult{Contents: []*mcp.ResourceContents{{URI: uri, MIMEType: mime, Text: body}}}, nil
		}
	}
	server.AddResource(&mcp.Resource{URI: "design://llms.txt", Name: "llms.txt", Title: "Design system: index for agents", MIMEType: "text/markdown"},
		text("design://llms.txt", "text/markdown", designdocs.LLMsText))
	pages, err := designdocs.Pages()
	if err != nil {
		return err
	}
	for _, p := range pages {
		slug := p.Slug
		uri := "design://pages/" + slug
		server.AddResource(&mcp.Resource{URI: uri, Name: slug, Title: p.Title, Description: p.Lead, MIMEType: "text/markdown"},
			text(uri, "text/markdown", func() (string, error) { return designdocs.Page(slug) }))
	}
	return nil
}
