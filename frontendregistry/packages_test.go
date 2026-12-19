package frontendregistry

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDesignPinsPackages(t *testing.T) {
	registry, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	packages, err := registry.Packages("design")
	if err != nil {
		t.Fatal(err)
	}
	want := map[string]Package{
		"react-aria-components":               {Name: "react-aria-components", Version: "1.23.0"},
		"@internationalized/date":             {Name: "@internationalized/date", Version: "3.12.4"},
		"@react-aria/optimize-locales-plugin": {Name: "@react-aria/optimize-locales-plugin", Version: "2.1.1", Dev: true},
	}
	if len(packages) != len(want) {
		t.Fatalf("design packages = %#v", packages)
	}
	for _, pkg := range packages {
		if want[pkg.Name] != pkg {
			t.Errorf("package %#v, want %#v", pkg, want[pkg.Name])
		}
	}
	// A module without packages, and its requirements, brings none.
	if none, err := registry.Packages("api"); err != nil || len(none) != 0 {
		t.Fatalf("api packages = %#v, %v", none, err)
	}
}

const appPackageJSON = `{
  "name": "acme-web",
  "private": true,
  "type": "module",
  "scripts": { "build": "vite build" },
  "dependencies": {
    "react": "19.3.1",
    "zod": "4.6.7"
  },
  "devDependencies": {
    "vite": "8.4.4"
  }
}
`

func TestSyncAddsPackagesAndCheckReportsThem(t *testing.T) {
	registry, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	target := t.TempDir()
	path := filepath.Join(target, "package.json")
	if err := os.WriteFile(path, []byte(appPackageJSON), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := registry.Install(target, "design"); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	text := string(data)
	for _, line := range []string{
		`"@internationalized/date": "3.12.4",`,
		`"react-aria-components": "1.23.0",`,
		`"@react-aria/optimize-locales-plugin": "2.1.1",`,
		`"name": "acme-web",`,
		`"build": "vite build"`,
	} {
		if !strings.Contains(text, line) {
			t.Errorf("package.json lacks %s:\n%s", line, text)
		}
	}
	// The app's keys keep their order; dependencies are sorted as pnpm keeps them.
	if strings.Index(text, `"name"`) > strings.Index(text, `"scripts"`) || strings.Index(text, `"@internationalized/date"`) > strings.Index(text, `"react"`) || strings.Index(text, `"react-aria-components"`) > strings.Index(text, `"zod"`) {
		t.Errorf("order changed:\n%s", text)
	}
	if strings.Index(text, `"@react-aria/optimize-locales-plugin"`) > strings.Index(text, `"vite"`) {
		t.Errorf("dev package not in devDependencies before vite:\n%s", text)
	}
	if !strings.HasSuffix(text, "}\n") {
		t.Errorf("no final newline")
	}
	if differences, err := registry.Check(target, "design"); err != nil || len(differences) != 0 {
		t.Fatalf("check after install = %#v, %v", differences, err)
	}

	// Another version in the app: Check reports it, Install refuses, Sync puts the pin back.
	drifted := strings.Replace(text, `"react-aria-components": "1.23.0"`, `"react-aria-components": "^1.20.0"`, 1)
	drifted = strings.Replace(drifted, `    "@internationalized/date": "3.12.4",`+"\n", "", 1)
	if err := os.WriteFile(path, []byte(drifted), 0o644); err != nil {
		t.Fatal(err)
	}
	differences, err := registry.Check(target, "design")
	if err != nil {
		t.Fatal(err)
	}
	reasons := []string{}
	for _, d := range differences {
		if d.Target == "package.json" {
			reasons = append(reasons, d.Reason)
		}
	}
	joined := strings.Join(reasons, "; ")
	if len(reasons) != 2 || !strings.Contains(joined, "dependencies react-aria-components is ^1.20.0, the registry pins 1.23.0") || !strings.Contains(joined, "missing dependencies @internationalized/date 3.12.4") {
		t.Fatalf("package differences = %q", joined)
	}
	if err := registry.Install(target, "design"); err == nil || !strings.Contains(err.Error(), "use sync") {
		t.Fatalf("install over a drifted version: %v", err)
	}
	if err := registry.Sync(target, "design"); err != nil {
		t.Fatal(err)
	}
	if differences, err := registry.Check(target, "design"); err != nil || len(differences) != 0 {
		t.Fatalf("check after sync = %#v, %v", differences, err)
	}
	synced, _ := os.ReadFile(path)
	if string(synced) != text {
		t.Fatalf("sync did not restore the pinned file:\n%s\nwant\n%s", synced, text)
	}
	// Nothing to do: a second sync leaves the bytes alone.
	if err := registry.Sync(target, "design"); err != nil {
		t.Fatal(err)
	}
	if again, _ := os.ReadFile(path); string(again) != text {
		t.Fatal("second sync changed package.json")
	}
}

func TestPackageInTheOtherListKeepsItsPlace(t *testing.T) {
	// An app that lists react-aria-components under devDependencies keeps it there; only the
	// version is the registry's.
	in := []byte(`{"devDependencies":{"react-aria-components":"1.22.0"}}`)
	out, changed, err := applyPackages(in, true, []Package{{Name: "react-aria-components", Version: "1.23.0"}}, true)
	if err != nil || !changed {
		t.Fatalf("apply = %v, %v", changed, err)
	}
	want := "{\n  \"devDependencies\": {\n    \"react-aria-components\": \"1.23.0\"\n  }\n}\n"
	if string(out) != want {
		t.Fatalf("got\n%s\nwant\n%s", out, want)
	}
}

func TestInstallWithoutPackageJSONWritesOne(t *testing.T) {
	registry, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	target := t.TempDir()
	if differences, err := registry.Check(target, "design"); err != nil || len(differences) == 0 {
		t.Fatalf("check on an empty target = %#v, %v", differences, err)
	}
	if err := registry.Install(target, "design"); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(target, "package.json"))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), `"react-aria-components": "1.23.0"`) {
		t.Fatalf("package.json = %s", data)
	}
}

func TestManifestPackageValidation(t *testing.T) {
	base := func(pkgs, dev map[string]string) manifest {
		return manifest{Version: 1, Modules: map[string]Module{"a": {Description: "a", Packages: pkgs, DevPackages: dev}}, Files: []File{{Module: "a", Source: "sources/api/api.ts", Target: "src/api.ts"}}}
	}
	for name, value := range map[string]manifest{
		"range version": base(map[string]string{"react": "^19.0.0"}, nil),
		"tag version":   base(map[string]string{"react": "latest"}, nil),
		"bad name":      base(map[string]string{"React Aria": "1.0.0"}, nil),
		"in both lists": base(map[string]string{"vite": "8.4.4"}, map[string]string{"vite": "8.4.4"}),
		"two pins":      {Version: 1, Modules: map[string]Module{"a": {Description: "a", Packages: map[string]string{"x": "1.0.0"}}, "b": {Description: "b", Packages: map[string]string{"x": "2.0.0"}}}, Files: []File{{Module: "a", Source: "sources/api/api.ts", Target: "src/api.ts"}}},
	} {
		if err := validateManifest(value); err == nil {
			t.Errorf("%s accepted", name)
		}
	}
	if err := validateManifest(base(map[string]string{"@scope/pkg": "1.2.3-rc.1"}, nil)); err != nil {
		t.Errorf("valid pins rejected: %v", err)
	}
}
