package server

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"runtime"
	"runtime/debug"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/platform-upstream/app-foundation/access"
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
		versionExtras.whatsNew = ""
		versionExtras.Unlock()
	})
}

// signedIn is a request as access.Middleware hands it on.
func signedIn(ctx context.Context, path string) *http.Request {
	return httptest.NewRequest(http.MethodGet, path, nil).WithContext(access.NewContext(ctx, access.Caller{Subject: "person"}))
}

func TestAppVersion(t *testing.T) {
	resetVersionExtras(t)
	t.Setenv(WhatsNewEnv, "/from-env.json")
	t.Setenv(VersionEnv, "1.15.10")
	handler := AppVersion(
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
	handler.ServeHTTP(w, signedIn(ctx, "/api/version"))
	var got struct {
		BuildInfo
		Facts []Fact `json:"facts"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if w.Code != http.StatusOK || w.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("app version = %d %#v", w.Code, w.Header())
	}
	want := []Fact{{Label: "Schema", Value: "12", Kind: FactNumber}, {Label: "Letzter Abruf", Value: "2026-12-01T08:00:00Z", Kind: FactTime}}
	if !slices.Equal(got.Facts, want) {
		t.Fatalf("facts = %+v, want %+v", got.Facts, want)
	}
	if got.WhatsNew != "/whats-new.json" || got.Version != "1.15.10" || got.Go != runtime.Version() {
		t.Fatalf("build = %+v", got.BuildInfo)
	}
}

// A handler mounted in front of the sign-in by mistake answers 401 and reads no fact; behind
// access.Middleware it answers.
func TestAppVersionNeedsAVerifiedCaller(t *testing.T) {
	ran := false
	handler := AppVersion(func(context.Context) []Fact {
		ran = true
		return []Fact{{Label: "Schema", Value: "12"}}
	})
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/api/version", nil))
	if w.Code != http.StatusUnauthorized || w.Header().Get("Cache-Control") != "no-store" || ran || strings.Contains(w.Body.String(), "facts") || strings.Contains(w.Body.String(), "version") {
		t.Fatalf("without a caller: %d %s (function ran: %v)", w.Code, w.Body, ran)
	}
	auth, err := access.New(access.Config{Mode: access.ModeLocal, Listener: "127.0.0.1:0"})
	if err != nil {
		t.Fatal(err)
	}
	r := httptest.NewRequest(http.MethodGet, "/api/version", nil)
	r.RemoteAddr = "127.0.0.1:40000"
	w = httptest.NewRecorder()
	auth.Middleware(nil)(handler).ServeHTTP(w, r)
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), `"facts":[{"label":"Schema","value":"12"}]`) {
		t.Fatalf("behind the middleware: %d %s", w.Code, w.Body)
	}
}

// Each handler serves the facts it was given and no other's: a demo's handler never shows those
// of the real data.
func TestAppVersionServesOnlyItsOwnFacts(t *testing.T) {
	fact := func(v string) func(context.Context) []Fact {
		return func(context.Context) []Fact { return []Fact{{Label: "Data", Value: v}} }
	}
	real, demo, none := AppVersion(fact("real")), AppVersion(fact("demo")), AppVersion()
	for want, h := range map[string]http.Handler{"real": real, "demo": demo, "": none} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, signedIn(context.Background(), "/api/version"))
		var got struct{ Facts []Fact }
		if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
			t.Fatal(err)
		}
		if want == "" && got.Facts != nil || want != "" && (len(got.Facts) != 1 || got.Facts[0].Value != want) {
			t.Errorf("%q: %+v", want, got.Facts)
		}
	}
}

// The public answer carries the build alone, for anyone and whatever the app did: an app that
// still calls VersionFacts builds and publishes nothing.
func TestVersionNeverPublishesFacts(t *testing.T) {
	resetVersionExtras(t)
	VersionFacts()
	VersionFacts(func(context.Context) []Fact {
		t.Error("a VersionFacts function ran")
		return []Fact{{Label: "Schema", Value: "12"}}
	})
	VersionWhatsNew("/whats-new.json")
	mux := http.NewServeMux()
	Probes(mux)
	for name, r := range map[string]*http.Request{
		"anonymous": httptest.NewRequest(http.MethodGet, "/version", nil),
		"signed in": signedIn(context.Background(), "/version"),
	} {
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, r)
		var got map[string]any
		if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil || w.Code != http.StatusOK {
			t.Fatalf("%s: %d %v", name, w.Code, err)
		}
		for key := range got {
			if !slices.Contains([]string{"version", "commit", "foundation", "go", "built", "started", "platform", "repo", "whatsNew"}, key) {
				t.Errorf("%s: /version answers %q", name, key)
			}
		}
		if got["whatsNew"] != "/whats-new.json" {
			t.Errorf("%s: whatsNew = %v", name, got["whatsNew"])
		}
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
