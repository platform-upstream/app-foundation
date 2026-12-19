package main

import (
	"context"
	"encoding/json"
	"os/exec"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/platform-upstream/app-foundation/designdocs"
)

func connect(t *testing.T) *mcp.ClientSession {
	t.Helper()
	ctx := context.Background()
	server, err := newServer()
	if err != nil {
		t.Fatal(err)
	}
	serverTransport, clientTransport := mcp.NewInMemoryTransports()
	serverSession, err := server.Connect(ctx, serverTransport, nil)
	if err != nil {
		t.Fatal(err)
	}
	client := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil)
	session, err := client.Connect(ctx, clientTransport, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { session.Close(); serverSession.Wait() })
	return session
}

// call calls a tool and returns its text and structured content decoded into out.
func call(t *testing.T, s *mcp.ClientSession, tool string, args map[string]any, out any) (string, bool) {
	t.Helper()
	result, err := s.CallTool(context.Background(), &mcp.CallToolParams{Name: tool, Arguments: args})
	if err != nil {
		t.Fatalf("%s: %v", tool, err)
	}
	text := result.Content[0].(*mcp.TextContent).Text
	if len(text) > maxText+200 {
		t.Errorf("%s: %d characters of text", tool, len(text))
	}
	if out != nil && !result.IsError {
		reflect.ValueOf(out).Elem().SetZero()
		raw, err := json.Marshal(result.StructuredContent)
		if err != nil {
			t.Fatal(err)
		}
		if err := json.Unmarshal(raw, out); err != nil {
			t.Fatalf("%s: structured content: %v", tool, err)
		}
	}
	return text, result.IsError
}

func TestToolsListed(t *testing.T) {
	s := connect(t)
	tools, err := s.ListTools(context.Background(), nil)
	if err != nil {
		t.Fatal(err)
	}
	var names []string
	for _, tool := range tools.Tools {
		names = append(names, tool.Name)
		if tool.Description == "" || tool.InputSchema == nil || tool.OutputSchema == nil || !tool.Annotations.ReadOnlyHint {
			t.Errorf("tool %s: description, schemas and read-only hint", tool.Name)
		}
	}
	if got := strings.Join(names, ","); got != "check_snippet,find_icon,get_component,get_guideline,get_template,get_tokens,search_components" {
		t.Errorf("tools %s", got)
	}
	if !strings.Contains(s.InitializeResult().Instructions, "check_snippet") || s.InitializeResult().ServerInfo.Name != "design" {
		t.Errorf("initialize: %+v", s.InitializeResult())
	}
}

func TestSearchComponents(t *testing.T) {
	s := connect(t)
	var out SearchComponentsOut
	text, isErr := call(t, s, "search_components", map[string]any{"query": "button", "limit": 3}, &out)
	if isErr || len(out.Components) == 0 || len(out.Components) > 3 || out.Components[0].Name != "Button" || out.Components[0].URL == "" {
		t.Fatalf("%v %+v\n%s", isErr, out, text)
	}
	if !strings.Contains(text, "**Button** (Actions)") {
		t.Errorf("text:\n%s", text)
	}
	text, _ = call(t, s, "search_components", map[string]any{"query": "qqqqqq"}, &out)
	if len(out.Components) != 0 || !strings.Contains(text, "No component matches") || !strings.Contains(text, "Button") {
		t.Errorf("no match:\n%s", text)
	}
}

func TestGetComponent(t *testing.T) {
	s := connect(t)
	var out GetComponentOut
	text, isErr := call(t, s, "get_component", map[string]any{"name": "button"}, &out)
	if isErr || out.Name != "Button" || out.Import == "" || len(out.Props) == 0 || len(out.Rules) == 0 || out.Rules[0].Text == "" {
		t.Fatalf("%v %+v", isErr, out)
	}
	for _, want := range []string{"import { Button } from", "| `variant` |", "MUST `button.one-primary`", "### When to use", "```tsx"} {
		if !strings.Contains(text, want) {
			t.Errorf("text lacks %q", want)
		}
	}
	if strings.Contains(out.Page, "\n## Props") {
		t.Error("page keeps its Props section")
	}
	text, isErr = call(t, s, "get_component", map[string]any{"name": "Buton"}, nil)
	if !isErr || !strings.Contains(text, "did you mean Button") {
		t.Errorf("unknown name: %v %s", isErr, text)
	}
}

func TestGetTokens(t *testing.T) {
	s := connect(t)
	var out GetTokensOut
	text, isErr := call(t, s, "get_tokens", map[string]any{"prefix": "--ds-color-text", "mode": "dark", "limit": 5}, &out)
	if isErr || out.Mode != "dark" || len(out.Tokens) == 0 || len(out.Tokens) > 5 || out.Tokens[0].Contrast == nil {
		t.Fatalf("%v %+v\n%s", isErr, out, text)
	}
	index, _ := designdocs.Tokens()
	for _, tok := range index.Tokens {
		if tok.Name == out.Tokens[0].Name && tok.Dark != out.Tokens[0].Value {
			t.Errorf("%s: dark %s, got %s", tok.Name, tok.Dark, out.Tokens[0].Value)
		}
	}
	if !strings.Contains(text, "| `--ds-color-text") || !strings.Contains(text, "contrast") {
		t.Errorf("text:\n%s", text)
	}
	brand := index.Brands()[0]
	call(t, s, "get_tokens", map[string]any{"query": "brand core", "brand": brand, "type": "color"}, &out)
	if out.Brand != brand || len(out.Tokens) == 0 {
		t.Fatalf("brand: %+v", out)
	}
	for _, tok := range index.Tokens {
		if tok.Name == out.Tokens[0].Name && tok.Brands[brand].Light != out.Tokens[0].Value {
			t.Errorf("%s in %s: %s, got %s", tok.Name, brand, tok.Brands[brand].Light, out.Tokens[0].Value)
		}
	}
	call(t, s, "get_tokens", map[string]any{"type": "duration"}, &out)
	for _, tok := range out.Tokens {
		if tok.Type != "duration" {
			t.Errorf("type filter let %s through", tok.Name)
		}
	}
	for _, args := range []map[string]any{{"mode": "dim"}, {"brand": "nosuchbrand"}, {"type": "nosuchtype"}} {
		if text, isErr := call(t, s, "get_tokens", args, nil); !isErr {
			t.Errorf("%v accepted: %s", args, text)
		}
	}
}

func TestFindIcon(t *testing.T) {
	s := connect(t)
	var out FindIconOut
	text, isErr := call(t, s, "find_icon", map[string]any{"query": "plus", "limit": 3}, &out)
	if isErr || len(out.Icons) == 0 || out.Icons[0].Name != "plus" || out.Icons[0].Usage != `icon="plus"` {
		t.Fatalf("%v %+v", isErr, out)
	}
	if !strings.Contains(text, "`icon=\"plus\"`") {
		t.Errorf("text:\n%s", text)
	}
	text, _ = call(t, s, "find_icon", map[string]any{"query": "qqqqqq"}, &out)
	if len(out.Icons) != 0 || !strings.Contains(text, "Only these names exist") {
		t.Errorf("no match:\n%s", text)
	}
}

func TestGetGuideline(t *testing.T) {
	s := connect(t)
	pages, err := designdocs.Pages()
	if err != nil || len(pages) == 0 {
		t.Fatal(err)
	}
	p := pages[0]
	var out GetGuidelineOut
	text, isErr := call(t, s, "get_guideline", map[string]any{"topic": p.Slug}, &out)
	if isErr || out.Slug != p.Slug || !strings.HasPrefix(text, "# ") {
		t.Fatalf("slug %s: %v %+v", p.Slug, isErr, out.Slug)
	}
	call(t, s, "get_guideline", map[string]any{"topic": strings.ToLower(p.Title)}, &out)
	if out.Slug != p.Slug {
		t.Errorf("title %q found %s", p.Title, out.Slug)
	}
	call(t, s, "get_guideline", map[string]any{"topic": "button"}, &out)
	if out.Slug != "components/button" {
		t.Errorf("button found %s", out.Slug)
	}
	text, _ = call(t, s, "get_guideline", map[string]any{"topic": "qqqqqq"}, &out)
	if out.Slug != "" || len(out.Pages) != len(pages) || !strings.Contains(text, "`"+p.Slug+"`") {
		t.Errorf("no match: %+v\n%s", out, text)
	}
}

func TestGetTemplate(t *testing.T) {
	s := connect(t)
	var out GetTemplateOut
	text, isErr := call(t, s, "get_template", map[string]any{}, &out)
	if isErr || len(out.Templates) < 6 || !strings.Contains(text, "`list-detail`") || !strings.Contains(text, "`overview`") {
		t.Fatalf("list: %v %+v\n%s", isErr, out, text)
	}
	for _, name := range []string{"form", "overview", "List and detail"} {
		text, isErr = call(t, s, "get_template", map[string]any{"name": name}, &out)
		if isErr || out.Slug == "" || !strings.Contains(text, "```tsx") || !strings.Contains(text, "AppShell") {
			t.Errorf("%s: %v %s\n%.400s", name, isErr, out.Slug, text)
		}
	}
	if out.Slug != "templates/list-detail" {
		t.Errorf("title match: %s", out.Slug)
	}
}

func TestCheckSnippet(t *testing.T) {
	s := connect(t)
	var out designdocs.Report
	text, isErr := call(t, s, "check_snippet", map[string]any{"code": `<input type="number" />`}, &out)
	if isErr || out.Kind != "tsx" || len(out.Findings) != 1 || out.Findings[0].Rule != "design/no-number-input" || out.Findings[0].Line != 1 {
		t.Fatalf("%v %+v", isErr, out)
	}
	if !strings.Contains(text, "line 1 `design/no-number-input` (error): type=\"number\" loses the decimal comma") || !strings.Contains(text, "Fix: AmountField or NumberField") {
		t.Errorf("text:\n%s", text)
	}
	text, _ = call(t, s, "check_snippet", map[string]any{"code": `<Button variant="primary" icon="plus">Neu</Button>`}, &out)
	if len(out.Findings) != 0 || !strings.HasPrefix(text, "No findings (tsx).") {
		t.Errorf("clean:\n%s", text)
	}
	if _, err := exec.LookPath("node"); err == nil {
		call(t, s, "check_snippet", map[string]any{"code": ".a { color: #fff; }", "kind": "css"}, &out)
		if out.Kind != "css" || len(out.Findings) != 1 || out.Findings[0].Rule != "design/tokens-only" {
			t.Errorf("css: %+v", out)
		}
	}
	if text, isErr := call(t, s, "check_snippet", map[string]any{"code": "a", "kind": "vue"}, nil); !isErr {
		t.Errorf("kind vue accepted: %s", text)
	}
}

func TestResources(t *testing.T) {
	s := connect(t)
	ctx := context.Background()
	list, err := s.ListResources(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	pages, _ := designdocs.Pages()
	if len(list.Resources) != len(pages)+1 {
		t.Errorf("%d resources for %d pages and llms.txt", len(list.Resources), len(pages))
	}
	read, err := s.ReadResource(ctx, &mcp.ReadResourceParams{URI: "design://pages/components/button"})
	if err != nil || !strings.HasPrefix(read.Contents[0].Text, "# Button") {
		t.Fatalf("button page: %v", err)
	}
	read, err = s.ReadResource(ctx, &mcp.ReadResourceParams{URI: "design://llms.txt"})
	if err != nil || !strings.Contains(read.Contents[0].Text, "check_snippet") {
		t.Fatalf("llms.txt: %v", err)
	}
}

// The built binary speaks MCP over stdio.
func TestStdioBinary(t *testing.T) {
	if testing.Short() {
		t.Skip("builds the binary")
	}
	goTool, err := exec.LookPath("go")
	if err != nil {
		t.Skip("no go tool")
	}
	binary := filepath.Join(t.TempDir(), "design-mcp")
	if out, err := exec.Command(goTool, "build", "-o", binary, ".").CombinedOutput(); err != nil {
		t.Skipf("go build: %v\n%s", err, out)
	}
	ctx, cancel := context.WithTimeout(context.Background(), time.Minute)
	defer cancel()
	client := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil)
	session, err := client.Connect(ctx, &mcp.CommandTransport{Command: exec.Command(binary)}, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer session.Close()
	tools, err := session.ListTools(ctx, nil)
	if err != nil || len(tools.Tools) != 7 {
		t.Fatalf("tools/list: %v", err)
	}
	result, err := session.CallTool(ctx, &mcp.CallToolParams{Name: "get_component", Arguments: map[string]any{"name": "Button"}})
	if err != nil || result.IsError || !strings.Contains(result.Content[0].(*mcp.TextContent).Text, "import { Button }") {
		t.Fatalf("get_component: %v %+v", err, result)
	}
}

func TestServerVersion(t *testing.T) {
	info := connect(t).InitializeResult().ServerInfo
	if info.Name != "design" || info.Version != "dev" {
		t.Errorf("server info %s %s, want design dev (CI overrides it with -ldflags -X main.version)", info.Name, info.Version)
	}
}
