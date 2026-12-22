package server

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"os"
	"runtime"
	"runtime/debug"
	"strings"
	"sync"
	"time"

	"github.com/platform-upstream/app-foundation/access"
)

// Environment variables that carry the release into the process. A platform's chart sets them
// (platform-charts' app-chart: the chart version and appVersion its CI bakes in); an unset or
// blank one falls back to the binary's build information.
const (
	VersionEnv = "APP_VERSION"
	CommitEnv  = "APP_COMMIT"
	// BuiltEnv is the build time (RFC 3339), for a binary built without VCS information (a
	// container build without .git); else the vcs.time build setting.
	BuiltEnv = "APP_BUILT"
	// PlatformEnv names the platform the app runs on ("Acme"); PlatformBrandEnv, the platform
	// console's brand, is read when it is unset.
	PlatformEnv      = "APP_PLATFORM"
	PlatformBrandEnv = "PLATFORM_BRAND"
	// RepoEnv is the app's source repository URL (https://…), for links to a commit; else it is
	// derived from a github.com main module path.
	RepoEnv = "APP_REPO"
	// WhatsNewEnv is the URL of the app's "what's new" document ("/whats-new.json"); see
	// VersionWhatsNew.
	WhatsNewEnv = "APP_WHATS_NEW"
)

// foundationModule is this module's path, looked up in the binary's dependencies.
const foundationModule = "github.com/platform-upstream/app-foundation"

// processStart is when this process started: the moment this release went live on this pod.
var processStart = time.Now().UTC()

// BuildInfo is what /version reports: the app's release, its source commit, the app-foundation
// version it was built with and the Go toolchain, and since v1.45 the build time, the process
// start, the platform and the source repository. An unknown field is empty; the newer ones are
// left out of the JSON when empty.
type BuildInfo struct {
	Version    string `json:"version"`
	Commit     string `json:"commit"`
	Foundation string `json:"foundation"`
	Go         string `json:"go"`
	// Built is the build time (RFC 3339, UTC): APP_BUILT, else the vcs.time build setting.
	Built string `json:"built,omitempty"`
	// Started is when this process started (RFC 3339, UTC): when this release went live here.
	Started string `json:"started,omitempty"`
	// Platform is the platform's name: APP_PLATFORM, else PLATFORM_BRAND.
	Platform string `json:"platform,omitempty"`
	// Repo is the source repository (https://github.com/owner/repo): APP_REPO, else derived
	// from the main module path when it is on github.com. A commit is Repo + "/commit/" + Commit.
	Repo string `json:"repo,omitempty"`
	// WhatsNew is the URL of the app's "what's new" document: VersionWhatsNew, else APP_WHATS_NEW.
	WhatsNew string `json:"whatsNew,omitempty"`
}

// ReadBuildInfo returns the running binary's BuildInfo: version and commit from APP_VERSION and
// APP_COMMIT, else from the build information (the main module's version unless it is a
// development build, the vcs.revision setting), the app-foundation module version from the
// dependency list (a replaced module reports its replacement's version), runtime.Version, the
// build time, the process start, the platform and the repository (see the fields).
func ReadBuildInfo() BuildInfo {
	info, _ := debug.ReadBuildInfo()
	out := buildInfo(os.Getenv, info)
	out.Started = processStart.Format(time.RFC3339)
	return out
}

func buildInfo(getenv func(string) string, info *debug.BuildInfo) BuildInfo {
	env := func(name string) string { return strings.TrimSpace(getenv(name)) }
	out := BuildInfo{
		Version:  env(VersionEnv),
		Commit:   env(CommitEnv),
		Go:       runtime.Version(),
		Built:    utcTime(env(BuiltEnv)),
		Platform: env(PlatformEnv),
		Repo:     strings.TrimSuffix(env(RepoEnv), "/"),
		WhatsNew: env(WhatsNewEnv),
	}
	if out.Platform == "" {
		out.Platform = env(PlatformBrandEnv)
	}
	if info == nil {
		return out
	}
	if out.Version == "" && info.Main.Version != "(devel)" {
		out.Version = info.Main.Version
	}
	for _, s := range info.Settings {
		switch {
		case s.Key == "vcs.revision" && out.Commit == "":
			out.Commit = s.Value
		case s.Key == "vcs.time" && out.Built == "":
			out.Built = utcTime(s.Value)
		}
	}
	if out.Repo == "" {
		out.Repo = githubRepo(info.Main.Path)
	}
	if info.Main.Path == foundationModule {
		out.Foundation = moduleVersion(&info.Main)
	}
	for _, dep := range info.Deps {
		if dep.Path == foundationModule {
			out.Foundation = moduleVersion(dep)
		}
	}
	return out
}

// utcTime normalises an RFC 3339 time to UTC seconds; anything else is dropped.
func utcTime(value string) string {
	t, err := time.Parse(time.RFC3339, value)
	if err != nil {
		return ""
	}
	return t.UTC().Format(time.RFC3339)
}

// githubRepo is https://github.com/owner/repo for a module path below github.com/owner/repo.
func githubRepo(path string) string {
	parts := strings.Split(path, "/")
	if len(parts) < 3 || parts[0] != "github.com" || parts[1] == "" || parts[2] == "" {
		return ""
	}
	return "https://" + strings.Join(parts[:3], "/")
}

func moduleVersion(m *debug.Module) string {
	if m.Replace != nil {
		m = m.Replace
	}
	if m.Version == "(devel)" {
		return ""
	}
	return m.Version
}

// Kinds of a Fact's value; the client formats each (a time in the reader's locale, bytes in
// KB/MB/GB). An empty kind is plain text.
const (
	FactText   = ""
	FactTime   = "time"   // RFC 3339
	FactBytes  = "bytes"  // a whole number of bytes
	FactNumber = "number" // a number, written with the locale's grouping
)

// Fact is one fact an app reports to its signed-in people (AppVersion): its schema version, its
// last successful fetch, the database's size. Label is the app's words in its language ("Schema",
// "Letzter Abruf"); Value is a string in the format of Kind.
type Fact struct {
	Label string `json:"label"`
	Value string `json:"value"`
	Kind  string `json:"kind,omitempty"`
}

// FactsTimeout bounds one AppVersion request's fact functions together; a function still running
// then is left out of that answer.
const FactsTimeout = 2 * time.Second

var versionExtras struct {
	sync.Mutex
	whatsNew string
}

var versionFactsWarning sync.Once

// VersionFacts used to add facts to the public /version. It publishes nothing any more: facts
// are only served by AppVersion, behind the sign-in. It stays so that an app that calls it still
// builds, drops the functions without calling them and logs one warning.
//
// Deprecated: pass the functions to AppVersion, mounted at GET /api/version behind the app's
// access check.
func VersionFacts(facts ...func(ctx context.Context) []Fact) {
	if len(facts) == 0 {
		return
	}
	versionFactsWarning.Do(func() {
		slog.Warn("server.VersionFacts serves nothing: /version is public; mount server.AppVersion(facts...) at GET /api/version behind the sign-in")
	})
}

// VersionWhatsNew sets the URL of the app's "what's new" document that the build reports as
// "whatsNew" (over APP_WHATS_NEW); "" falls back to the environment again.
func VersionWhatsNew(url string) {
	versionExtras.Lock()
	defer versionExtras.Unlock()
	versionExtras.whatsNew = strings.TrimSpace(url)
}

// appVersionBody is AppVersion's JSON: the BuildInfo fields with the app's facts after them. The
// public Version writes a BuildInfo, which has no field for facts.
type appVersionBody struct {
	BuildInfo
	Facts []Fact `json:"facts,omitempty"`
}

// collectFacts runs every fact function concurrently and returns their facts in the
// order the functions were added; a function that panics or is still running at the deadline
// contributes nothing.
func collectFacts(ctx context.Context, fns []func(context.Context) []Fact) []Fact {
	if len(fns) == 0 {
		return nil
	}
	ctx, cancel := context.WithTimeout(ctx, FactsTimeout)
	defer cancel()
	results := make([]chan []Fact, len(fns))
	for i, fn := range fns {
		if fn == nil {
			continue
		}
		results[i] = make(chan []Fact, 1)
		go func(out chan<- []Fact) {
			defer func() {
				if recover() != nil {
					out <- nil
				}
			}()
			out <- fn(ctx)
		}(results[i])
	}
	var facts []Fact
	for _, result := range results {
		if result == nil {
			continue
		}
		var got []Fact
		select {
		case got = <-result:
		case <-ctx.Done():
			// Past the deadline a function that has already answered still counts
			select {
			case got = <-result:
			default:
			}
		}
		for _, f := range got {
			if strings.TrimSpace(f.Label) != "" {
				facts = append(facts, f)
			}
		}
	}
	return facts
}

// currentBuild is the process's build with the "what's new" URL set by now.
func currentBuild(info BuildInfo) BuildInfo {
	versionExtras.Lock()
	defer versionExtras.Unlock()
	if versionExtras.whatsNew != "" {
		info.WhatsNew = versionExtras.whatsNew
	}
	return info
}

// Version returns the public /version endpoint: 200 with the process's BuildInfo as JSON (read
// once when the handler is built) and nothing else. It answers without a sign-in, so it carries
// the build only: no fact of the app, host, path, person or setting. What an app tells its
// signed-in people goes on AppVersion. A platform's CI, the AppInfo sheet of the frontend module
// design and anyone checking a release read it.
func Version() http.Handler {
	info := ReadBuildInfo()
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		writeVersion(w, http.StatusOK, currentBuild(info))
	})
}

// AppVersion returns the signed-in counterpart of Version: the BuildInfo and, in the field
// "facts", what the given functions report, in their order. Mount it on the API behind the app's
// access check; AppInfo reads it there:
//
//	api.Handle("GET /api/version", server.AppVersion(sqlite.SchemaFact(db.DB, "Schema")))
//
// It fails closed: a request without a verified caller in its context (access.CallerFrom, put
// there by access.Authenticator.Middleware) gets 401 and no function runs, so mounting it in front
// of the sign-in by mistake publishes nothing.
//
// Each function gets the request's context, bounded by FactsTimeout; one that panics, overruns or
// is nil adds nothing. The handler serves exactly the functions it was given: an app with a demo
// mode beside its real data mounts one per data set, each with that data's facts. Facts are for
// everyone who may open the app: no secret, and no person's data the others may not see.
func AppVersion(facts ...func(ctx context.Context) []Fact) http.Handler {
	info := ReadBuildInfo()
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if _, ok := access.CallerFrom(r.Context()); !ok {
			writeVersion(w, http.StatusUnauthorized, map[string]string{"error": "Sign-in required."})
			return
		}
		writeVersion(w, http.StatusOK, appVersionBody{BuildInfo: currentBuild(info), Facts: collectFacts(r.Context(), facts)})
	})
}

func writeVersion(w http.ResponseWriter, status int, body any) {
	data, _ := json.Marshal(body)
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_, _ = w.Write(append(data, '\n'))
}

// Probes registers the three public probe routes on mux: GET /healthz (Health), GET /readyz
// (Ready with readyChecks) and GET /version (Version). Register them before the routes behind
// authentication (README, "Composition"); AppVersion is not among them, it belongs behind it.
func Probes(mux *http.ServeMux, readyChecks ...func(context.Context) error) {
	mux.Handle("GET /healthz", Health())
	mux.Handle("GET /readyz", Ready(readyChecks...))
	mux.Handle("GET /version", Version())
}
