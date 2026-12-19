package demo

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	_ "modernc.org/sqlite"
)

func clean(t *testing.T, env ...string) {
	t.Helper()
	environ = func() []string { return env }
	tokenPath = filepath.Join(t.TempDir(), "no-token")
	for _, name := range accessVariables {
		t.Setenv(name, "")
	}
	t.Cleanup(func() { environ = os.Environ })
}

func TestCheckEnvironment(t *testing.T) {
	t.Setenv(EnvDemo, "1")
	clean(t, "APP_DEMO=1", "PIZZERIA_DB=/data/p.sqlite", "EMPTY_TOKEN=")
	if err := CheckEnvironment(); err != nil {
		t.Fatalf("clean environment refused: %v", err)
	}
	cases := map[string]func(t *testing.T){
		"not active":    func(t *testing.T) { t.Setenv(EnvDemo, "") },
		"access aud":    func(t *testing.T) { t.Setenv("CF_ACCESS_AUD", "abc") },
		"service token": func(t *testing.T) { t.Setenv("CF_ACCESS_SERVICE_TOKENS", "x.access") },
		"secret env":    func(t *testing.T) { environ = func() []string { return []string{"DIRECTORY_KEY=k"} } },
		"password env":  func(t *testing.T) { environ = func() []string { return []string{"db_password=p"} } },
		"sa token": func(t *testing.T) {
			if err := os.WriteFile(tokenPath, []byte("t"), 0o600); err != nil {
				t.Fatal(err)
			}
		},
	}
	for name, setup := range cases {
		t.Run(name, func(t *testing.T) {
			t.Setenv(EnvDemo, "1")
			clean(t, "APP_DEMO=1")
			setup(t)
			if err := CheckEnvironment(); !errors.Is(err, ErrUnsafe) {
				t.Fatalf("want ErrUnsafe, got %v", err)
			}
		})
	}
}

func open(t *testing.T, path string) *sql.DB {
	t.Helper()
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	return db
}

func TestCheckDatabase(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()

	// Demo mode marks an empty database and opens it again.
	t.Setenv(EnvDemo, "1")
	demoDB := open(t, filepath.Join(dir, "demo.sqlite"))
	if err := CheckDatabase(ctx, demoDB); err != nil {
		t.Fatalf("empty database refused in demo mode: %v", err)
	}
	if _, err := demoDB.Exec("CREATE TABLE things (id INTEGER)"); err != nil {
		t.Fatal(err)
	}
	if err := CheckDatabase(ctx, demoDB); err != nil {
		t.Fatalf("marked database refused in demo mode: %v", err)
	}

	// Demo mode refuses a database with data it did not create.
	real := open(t, filepath.Join(dir, "real.sqlite"))
	if _, err := real.Exec("CREATE TABLE things (id INTEGER)"); err != nil {
		t.Fatal(err)
	}
	if err := CheckDatabase(ctx, real); err == nil {
		t.Fatal("demo mode opened a real database")
	}

	// Normal mode refuses the demo database and opens the real one.
	t.Setenv(EnvDemo, "")
	if err := CheckDatabase(ctx, demoDB); err == nil || !strings.Contains(err.Error(), MarkerTable) {
		t.Fatalf("normal mode opened a demo database: %v", err)
	}
	if err := CheckDatabase(ctx, real); err != nil {
		t.Fatalf("normal mode refused a real database: %v", err)
	}
	var marked int
	_ = real.QueryRow("SELECT count(*) FROM sqlite_master WHERE name = ?", MarkerTable).Scan(&marked)
	if marked != 0 {
		t.Fatal("normal mode marked a database")
	}
}

func TestMiddleware(t *testing.T) {
	var seen http.Header
	h := Middleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		seen = r.Header.Clone()
		w.WriteHeader(http.StatusNoContent)
	}))

	r := httptest.NewRequest(http.MethodGet, "/robots.txt", nil)
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if !strings.Contains(w.Body.String(), "Disallow: /") || w.Header().Get("X-Robots-Tag") == "" {
		t.Fatalf("robots: %q %v", w.Body.String(), w.Header())
	}

	r = httptest.NewRequest(http.MethodGet, "/api/x", nil)
	r.Header.Set("Cf-Access-Jwt-Assertion", "forged")
	r.Header.Set("Cf-Access-Authenticated-User-Email", "owner@example.com")
	w = httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if seen.Get("Cf-Access-Jwt-Assertion") != "" || seen.Get("Cf-Access-Authenticated-User-Email") != "" {
		t.Fatal("identity headers reached the app")
	}

	r = httptest.NewRequest(http.MethodPost, "/api/x", strings.NewReader("x"))
	r.ContentLength = MaxBody + 1
	w = httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("large body: %d", w.Code)
	}

	// Writes of one client stop after the burst; another client still writes.
	var last int
	for i := 0; i < WriteBurst+5; i++ {
		r = httptest.NewRequest(http.MethodPost, "/api/x", strings.NewReader("{}"))
		r.Header.Set(ClientHeader, "203.0.113.7")
		w = httptest.NewRecorder()
		h.ServeHTTP(w, r)
		last = w.Code
	}
	if last != http.StatusTooManyRequests || w.Header().Get("Retry-After") == "" {
		t.Fatalf("write limit: %d", last)
	}
	r = httptest.NewRequest(http.MethodPost, "/api/x", strings.NewReader("{}"))
	r.Header.Set(ClientHeader, "203.0.113.8")
	w = httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != http.StatusNoContent {
		t.Fatalf("second client: %d", w.Code)
	}
}

func TestLimiterRefills(t *testing.T) {
	now := time.Unix(0, 0)
	l := newLimiter(func() time.Time { return now })
	for i := 0; i < WriteBurst; i++ {
		if _, ok := l.allow("a", true); !ok {
			t.Fatalf("write %d refused within the burst", i)
		}
	}
	if _, ok := l.allow("a", true); ok {
		t.Fatal("write past the burst allowed")
	}
	now = now.Add(time.Minute)
	if _, ok := l.allow("a", true); !ok {
		t.Fatal("no refill after a minute")
	}
}
