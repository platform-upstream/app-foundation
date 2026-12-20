package server

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"runtime"
	"runtime/debug"
	"testing"
	"time"
)

func env(m map[string]string) func(string) string { return func(k string) string { return m[k] } }

func TestBuildInfo(t *testing.T) {
	app := &debug.BuildInfo{
		Main:     debug.Module{Path: "example.org/acme/app", Version: "v1.2.3"},
		Deps:     []*debug.Module{{Path: foundationModule, Version: "v1.17.0"}, {Path: "example.org/other", Version: "v0.1.0"}},
		Settings: []debug.BuildSetting{{Key: "vcs", Value: "git"}, {Key: "vcs.revision", Value: "abc123"}},
	}
	devel := &debug.BuildInfo{
		Main: debug.Module{Path: "example.org/acme/app", Version: "(devel)"},
		Deps: []*debug.Module{{Path: foundationModule, Version: "v1.17.0", Replace: &debug.Module{Path: "../app-foundation", Version: "(devel)"}}},
	}
	self := &debug.BuildInfo{Main: debug.Module{Path: foundationModule, Version: "v1.17.0"}}
	for name, test := range map[string]struct {
		env  map[string]string
		info *debug.BuildInfo
		want BuildInfo
	}{
		"environment wins": {
			map[string]string{VersionEnv: " 1.15.10 ", CommitEnv: "0123abcd"}, app,
			BuildInfo{Version: "1.15.10", Commit: "0123abcd", Foundation: "v1.17.0", Go: runtime.Version()},
		},
		"build information": {
			map[string]string{VersionEnv: "  "}, app,
			BuildInfo{Version: "v1.2.3", Commit: "abc123", Foundation: "v1.17.0", Go: runtime.Version()},
		},
		"development build with a local replacement": {
			nil, devel, BuildInfo{Go: runtime.Version()},
		},
		"the module itself": {
			nil, self, BuildInfo{Version: "v1.17.0", Foundation: "v1.17.0", Go: runtime.Version(), Repo: "https://github.com/platform-upstream/app-foundation"},
		},
		"no build information": {
			map[string]string{CommitEnv: "0123abcd"}, nil, BuildInfo{Commit: "0123abcd", Go: runtime.Version()},
		},
	} {
		if got := buildInfo(env(test.env), test.info); got != test.want {
			t.Errorf("%s: %+v, want %+v", name, got, test.want)
		}
	}
}

func TestVersion(t *testing.T) {
	t.Setenv(VersionEnv, "1.15.10")
	t.Setenv(CommitEnv, "0123abcd")
	for _, name := range []string{BuiltEnv, PlatformEnv, PlatformBrandEnv, RepoEnv, WhatsNewEnv} {
		t.Setenv(name, "")
	}
	w := httptest.NewRecorder()
	Version().ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/version", nil))
	if w.Code != http.StatusOK || w.Header().Get("Cache-Control") != "no-store" || w.Header().Get("Content-Type") != "application/json; charset=utf-8" {
		t.Fatalf("version = %d %#v", w.Code, w.Header())
	}
	var got map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	delete(got, "repo") // the test binary's main module may be on github.com
	if len(got) != 5 || got["started"] == "" || got["version"] != "1.15.10" || got["commit"] != "0123abcd" || got["go"] != runtime.Version() {
		t.Fatalf("version body = %s", w.Body.String())
	}
	if _, ok := got["foundation"]; !ok {
		t.Fatalf("version body without foundation: %s", w.Body.String())
	}
}

func TestProbes(t *testing.T) {
	t.Setenv(VersionEnv, "2.0.0")
	mux := http.NewServeMux()
	Probes(mux, func(context.Context) error { return errors.New("down") })
	for path, want := range map[string]int{
		"/healthz": http.StatusOK,
		"/readyz":  http.StatusServiceUnavailable,
		"/version": http.StatusOK,
	} {
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
		if w.Code != want {
			t.Errorf("GET %s = %d, want %d", path, w.Code, want)
		}
		w = httptest.NewRecorder()
		mux.ServeHTTP(w, httptest.NewRequest(http.MethodPost, path, nil))
		if w.Code != http.StatusMethodNotAllowed {
			t.Errorf("POST %s = %d, want 405", path, w.Code)
		}
	}
}

func TestBuildInfoReleaseFacts(t *testing.T) {
	app := &debug.BuildInfo{
		Main:     debug.Module{Path: "github.com/acme/app/cmd/app", Version: "v1.2.3"},
		Settings: []debug.BuildSetting{{Key: "vcs.revision", Value: "abc123"}, {Key: "vcs.time", Value: "2026-12-01T10:20:30+01:00"}},
	}
	got := buildInfo(env(nil), app)
	if got.Built != "2026-12-01T09:20:30Z" || got.Repo != "https://github.com/acme/app" || got.Platform != "" || got.WhatsNew != "" {
		t.Fatalf("from the build information: %+v", got)
	}
	got = buildInfo(env(map[string]string{
		BuiltEnv: "2026-12-02T08:00:00Z", PlatformBrandEnv: "acme", RepoEnv: "https://example.org/git/app/",
		WhatsNewEnv: "/whats-new.json",
	}), app)
	if got.Built != "2026-12-02T08:00:00Z" || got.Repo != "https://example.org/git/app" || got.Platform != "acme" || got.WhatsNew != "/whats-new.json" {
		t.Fatalf("from the environment: %+v", got)
	}
	if got = buildInfo(env(map[string]string{PlatformEnv: "Acme", PlatformBrandEnv: "acme", BuiltEnv: "yesterday"}), nil); got.Platform != "Acme" || got.Built != "" {
		t.Fatalf("APP_PLATFORM wins, a bad time is dropped: %+v", got)
	}
	for path, want := range map[string]string{
		"example.org/acme/app": "", "github.com/acme": "", "github.com/acme/app": "https://github.com/acme/app",
	} {
		if got := githubRepo(path); got != want {
			t.Errorf("githubRepo(%q) = %q, want %q", path, got, want)
		}
	}
	if info := ReadBuildInfo(); info.Started == "" {
		t.Fatal("ReadBuildInfo without the process start")
	} else if _, err := time.Parse(time.RFC3339, info.Started); err != nil {
		t.Fatalf("started %q: %v", info.Started, err)
	}
}

func resetVersionExtras(t *testing.T) {
	t.Cleanup(func() {
		versionExtras.Lock()
		versionExtras.facts, versionExtras.whatsNew = nil, ""
		versionExtras.Unlock()
	})
}

func TestVersionFacts(t *testing.T) {
	resetVersionExtras(t)
	t.Setenv(WhatsNewEnv, "/from-env.json")
	handler := Version()
	VersionFacts(
		func(context.Context) []Fact { return []Fact{{Label: "Schema", Value: "12", Kind: FactNumber}} },
		nil,
		func(context.Context) []Fact { panic("broken") },
		func(ctx context.Context) []Fact {
			<-ctx.Done()
			time.Sleep(200 * time.Millisecond)
			return []Fact{{Label: "late", Value: "x"}}
		},
		func(context.Context) []Fact {
			return []Fact{{Label: "Letzter Abruf", Value: "2026-12-01T08:00:00Z", Kind: FactTime}, {Label: " ", Value: "unnamed"}}
		},
	)
	VersionWhatsNew(" /whats-new.json ")
	ctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
	defer cancel()
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/version", nil).WithContext(ctx))
	var got struct {
		Version  string `json:"version"`
		WhatsNew string `json:"whatsNew"`
		Facts    []Fact `json:"facts"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	want := []Fact{{Label: "Schema", Value: "12", Kind: FactNumber}, {Label: "Letzter Abruf", Value: "2026-12-01T08:00:00Z", Kind: FactTime}}
	if len(got.Facts) != len(want) || got.Facts[0] != want[0] || got.Facts[1] != want[1] {
		t.Fatalf("facts = %+v, want %+v", got.Facts, want)
	}
	if got.WhatsNew != "/whats-new.json" {
		t.Fatalf("whatsNew = %q", got.WhatsNew)
	}
}

func TestVersionWithoutExtras(t *testing.T) {
	resetVersionExtras(t)
	t.Setenv(WhatsNewEnv, "")
	w := httptest.NewRecorder()
	Version().ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/version", nil))
	var got map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	for _, key := range []string{"facts", "whatsNew"} {
		if _, ok := got[key]; ok {
			t.Errorf("%s in %s", key, w.Body.String())
		}
	}
}
