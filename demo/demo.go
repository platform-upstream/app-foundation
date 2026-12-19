// Package demo is the demo mode of an app: a public preview that runs without a sign-in, with
// made-up data only. It is switched on by APP_DEMO=1 and nothing else, and it refuses to run
// wherever production could be:
//
//   - CheckEnvironment fails when any Cloudflare Access setting is present, when a Kubernetes
//     service account token is mounted, or when an environment variable looks like a secret
//     (a name containing KEY, TOKEN, SECRET, PASSWORD, PASSWD, CREDENTIAL or PRIVATE, with a value).
//     access.New calls it before it hands out the fixed demo caller.
//   - CheckDatabase (called by sqlite.Open for every writable database) lets demo mode open only a
//     new, empty database, which it marks (table app_demo), or one it marked before; and it lets
//     normal mode open no marked database. Production data never opens in demo mode, and a demo
//     database never opens as production.
//
// In demo mode every request is the same made-up person (Subject, Email, Name): identity headers
// are ignored, not trusted. Middleware (server.New adds it) limits requests and writes per client
// address, caps request bodies and keeps search engines out. What the app does with outside
// services (mail, push, language models, other apps) is its own decision: in demo mode it should
// switch them off. The platform that runs a preview is expected to block egress as well.
package demo

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"strings"
)

// EnvDemo switches demo mode on with the value 1.
const EnvDemo = "APP_DEMO"

// The made-up person every demo request is.
const (
	Subject = "demo"
	Email   = "demo@example.org"
	Name    = "Demo"
)

// MarkerTable marks a database that demo mode created.
const MarkerTable = "app_demo"

// ErrUnsafe wraps every refusal of CheckEnvironment.
var ErrUnsafe = errors.New("demo mode refused")

// Active reports whether demo mode is on (APP_DEMO=1).
func Active() bool { return os.Getenv(EnvDemo) == "1" }

// environ lists the process environment; a variable for tests.
var environ = os.Environ

// tokenPath is where Kubernetes mounts a service account token; a variable for tests.
var tokenPath = "/var/run/secrets/kubernetes.io/serviceaccount/token"

// accessVariables are the Cloudflare Access settings (access.ConfigFromEnv).
var accessVariables = []string{"CF_TEAM_DOMAIN", "CF_ACCESS_AUD", "CF_ACCESS_SERVICE_TOKENS"}

// secretWords mark an environment variable whose value must not reach a demo.
var secretWords = []string{"KEY", "TOKEN", "SECRET", "PASSWORD", "PASSWD", "CREDENTIAL", "PRIVATE"}

// CheckEnvironment returns an error wrapping ErrUnsafe when demo mode is not on or the process
// could be production: Access settings, a service account token, or a secret-looking variable.
func CheckEnvironment() error {
	if !Active() {
		return fmt.Errorf("%w: %s is not 1", ErrUnsafe, EnvDemo)
	}
	var problems []string
	for _, name := range accessVariables {
		if os.Getenv(name) != "" {
			problems = append(problems, name+" is set")
		}
	}
	if _, err := os.Stat(tokenPath); err == nil {
		problems = append(problems, "a Kubernetes service account token is mounted")
	}
	for _, kv := range environ() {
		name, value, _ := strings.Cut(kv, "=")
		if value == "" {
			continue
		}
		upper := strings.ToUpper(name)
		for _, word := range secretWords {
			if strings.Contains(upper, word) {
				problems = append(problems, name+" looks like a secret")
				break
			}
		}
	}
	if len(problems) > 0 {
		return fmt.Errorf("%w: %s", ErrUnsafe, strings.Join(problems, "; "))
	}
	return nil
}

// CheckDatabase enforces that demo data and real data never meet. In demo mode it accepts a
// database that carries the marker, marks an empty one, and refuses anything else; in normal mode
// it refuses a marked database.
func CheckDatabase(ctx context.Context, db *sql.DB) error {
	var marked int
	if err := db.QueryRowContext(ctx,
		"SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name = ?", MarkerTable).Scan(&marked); err != nil {
		return fmt.Errorf("demo: read schema: %w", err)
	}
	if !Active() {
		if marked > 0 {
			return fmt.Errorf("demo: this database holds demo data (table %s); it opens only with %s=1", MarkerTable, EnvDemo)
		}
		return nil
	}
	if marked > 0 {
		return nil
	}
	var tables int
	if err := db.QueryRowContext(ctx,
		"SELECT count(*) FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").Scan(&tables); err != nil {
		return fmt.Errorf("demo: read schema: %w", err)
	}
	if tables > 0 {
		return fmt.Errorf("demo: %s=1 refuses a database that it did not create (it has %d schema objects and no %s table)", EnvDemo, tables, MarkerTable)
	}
	if _, err := db.ExecContext(ctx,
		"CREATE TABLE "+MarkerTable+" (created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')))"); err != nil {
		return fmt.Errorf("demo: mark database: %w", err)
	}
	if _, err := db.ExecContext(ctx, "INSERT INTO "+MarkerTable+" DEFAULT VALUES"); err != nil {
		return fmt.Errorf("demo: mark database: %w", err)
	}
	return nil
}
