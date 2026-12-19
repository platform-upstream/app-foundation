package access

import (
	"errors"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/platform-upstream/app-foundation/demo"
)

// demoEnv switches demo mode on and blanks every variable demo.CheckEnvironment would refuse.
func demoEnv(t *testing.T) {
	t.Helper()
	for _, kv := range os.Environ() {
		name, _, _ := strings.Cut(kv, "=")
		upper := strings.ToUpper(name)
		for _, word := range []string{"KEY", "TOKEN", "SECRET", "PASSWORD", "PASSWD", "CREDENTIAL", "PRIVATE", "CF_"} {
			if strings.Contains(upper, word) {
				t.Setenv(name, "")
			}
		}
	}
	t.Setenv(demo.EnvDemo, "1")
}

func TestDemoModeIgnoresHeaders(t *testing.T) {
	demoEnv(t)
	// APP_DEMO=1 wins over the mode an app passes.
	auth, err := New(Config{Mode: ModeCloudflare})
	if err != nil {
		t.Fatalf("demo mode refused: %v", err)
	}
	r := httptest.NewRequest("GET", "/api/x", nil)
	r.Header.Set(AssertionHeader, "forged")
	r.Header.Set("Cf-Access-Authenticated-User-Email", "owner@example.com")
	caller, err := auth.Identify(r)
	if err != nil || !caller.Demo || caller.Email != demo.Email || caller.Subject != demo.Subject || !caller.Person() {
		t.Fatalf("caller %+v, err %v", caller, err)
	}
	cfg, err := ConfigFromEnv(":8080")
	if err != nil || cfg.Mode != ModeDemo {
		t.Fatalf("ConfigFromEnv in demo mode: %+v %v", cfg, err)
	}
}

func TestDemoModeRefusesAccessConfiguration(t *testing.T) {
	demoEnv(t)
	for name, cfg := range map[string]Config{
		"audience":       {Mode: ModeCloudflare, TeamDomain: "team.cloudflareaccess.com", Audience: "aud"},
		"service tokens": {ServiceTokenClientIDs: []string{"x.access"}},
	} {
		if _, err := New(cfg); !errors.Is(err, demo.ErrUnsafe) {
			t.Errorf("%s: want ErrUnsafe, got %v", name, err)
		}
	}
	t.Setenv("CF_ACCESS_AUD", "aud")
	if _, err := New(Config{Mode: ModeDemo}); !errors.Is(err, demo.ErrUnsafe) {
		t.Errorf("CF_ACCESS_AUD in the environment: want ErrUnsafe, got %v", err)
	}
}

func TestDemoModeNeedsAppDemo(t *testing.T) {
	t.Setenv(demo.EnvDemo, "")
	if _, err := New(Config{Mode: ModeDemo}); err == nil {
		t.Fatal("demo mode without APP_DEMO=1")
	}
	t.Setenv(EnvMode, "demo")
	cfg, err := ConfigFromEnv(":8080")
	if err != nil {
		t.Fatalf("AUTH_MODE=demo: %v", err)
	}
	if _, err := New(cfg); err == nil {
		t.Fatal("AUTH_MODE=demo without APP_DEMO=1 started")
	}
}
