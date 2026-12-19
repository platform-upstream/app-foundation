package sqlite

import (
	"context"
	"path/filepath"
	"testing"

	"github.com/platform-upstream/app-foundation/demo"
)

func TestOpenKeepsDemoAndRealApart(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	realPath, demoPath := filepath.Join(dir, "real.sqlite"), filepath.Join(dir, "demo.sqlite")

	t.Setenv(demo.EnvDemo, "")
	db, err := Open(ctx, realPath, Options{})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec("CREATE TABLE notes (id INTEGER)"); err != nil {
		t.Fatal(err)
	}
	db.Close()

	t.Setenv(demo.EnvDemo, "1")
	if db, err := Open(ctx, realPath, Options{}); err == nil {
		db.Close()
		t.Fatal("demo mode opened a real database")
	}
	db, err = Open(ctx, demoPath, Options{})
	if err != nil {
		t.Fatalf("demo mode refused a new database: %v", err)
	}
	db.Close()

	t.Setenv(demo.EnvDemo, "")
	if db, err := Open(ctx, demoPath, Options{}); err == nil {
		db.Close()
		t.Fatal("normal mode opened a demo database")
	}
}
