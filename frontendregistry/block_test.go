package frontendregistry

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestManagedBlock(t *testing.T) {
	source := []byte("# Rules\n\n- one\n")
	want := blockText("design", source)
	// Absent: appended after the app's own text, which stays
	text, changed, err := placeBlock("# App\n\nOwn notes.\n", "design", source, false)
	if err != nil || !changed || text != "# App\n\nOwn notes.\n\n"+want+"\n" {
		t.Fatalf("append = %q, %v, %v", text, changed, err)
	}
	// Same block: nothing to do
	if again, changed, err := placeBlock(text, "design", source, false); err != nil || changed || again != text {
		t.Fatalf("idempotent = %q, %v, %v", again, changed, err)
	}
	// Changed block: install refuses, sync replaces only the block
	edited := strings.Replace(text, "- one", "- two", 1) + "Tail.\n"
	if _, _, err := placeBlock(edited, "design", source, false); err == nil {
		t.Fatal("install replaced a changed block")
	}
	synced, changed, err := placeBlock(edited, "design", source, true)
	if err != nil || !changed || synced != text+"Tail.\n" {
		t.Fatalf("sync = %q, %v, %v", synced, changed, err)
	}
	// A begin marker without its end is an error, not a second block
	begin, _ := blockMarkers("design")
	if _, _, err := placeBlock("x\n"+begin+"\n", "design", source, true); err == nil {
		t.Fatal("accepted a broken block")
	}
	if !validBlockName("design") || validBlockName("Design") || validBlockName("") || validBlockName("a b") {
		t.Fatal("block name validation")
	}
}

func TestDesignAgentsBlockInstallCheckSync(t *testing.T) {
	registry, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	target := t.TempDir()
	agents := filepath.Join(target, "AGENTS.md")
	if err := os.WriteFile(agents, []byte("# My app\n\nApp rules.\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := registry.Install(target, "design"); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(agents)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(string(data), "# My app\n\nApp rules.\n\n<!-- frontend-registry:begin design -->\n") || !strings.HasSuffix(string(data), "<!-- frontend-registry:end design -->\n") {
		t.Fatalf("AGENTS.md after install:\n%s", data)
	}
	source, err := content.ReadFile("sources/design/AGENTS.design.md")
	if err != nil {
		t.Fatal(err)
	}
	if len(source) >= 8192 {
		t.Fatalf("AGENTS.design.md is %d bytes; the always-loaded index must stay under 8 KB", len(source))
	}
	if differences, err := registry.Check(target, "design"); err != nil || len(differences) != 0 {
		t.Fatalf("check after install = %#v, %v", differences, err)
	}
	// The app edits its own part: still clean. It edits the block: changed, and sync restores it.
	own := strings.Replace(string(data), "App rules.", "App rules, more.", 1)
	if err := os.WriteFile(agents, []byte(own), 0o644); err != nil {
		t.Fatal(err)
	}
	if differences, err := registry.Check(target, "design"); err != nil || len(differences) != 0 {
		t.Fatalf("check after own edit = %#v, %v", differences, err)
	}
	if err := os.WriteFile(agents, []byte(strings.Replace(own, "begin design -->\n", "begin design -->\nlocal edit\n", 1)), 0o644); err != nil {
		t.Fatal(err)
	}
	differences, err := registry.Check(target, "design")
	if err != nil || len(differences) != 1 || differences[0] != (Difference{Target: "AGENTS.md", Reason: "changed block design"}) {
		t.Fatalf("check after block edit = %#v, %v", differences, err)
	}
	if err := registry.Install(target, "design"); err == nil {
		t.Fatal("install replaced a changed block")
	}
	if err := registry.Sync(target, "design"); err != nil {
		t.Fatal(err)
	}
	if after, _ := os.ReadFile(agents); string(after) != own {
		t.Fatalf("sync did not restore the block:\n%s", after)
	}
}
