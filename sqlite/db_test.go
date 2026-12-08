package sqlite

import (
	"context"
	"database/sql"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

// fillNotes creates a table with rows notes of 1 KiB each, enough pages for several backup steps.
func fillNotes(t *testing.T, db *sql.DB, rows int) {
	t.Helper()
	if _, err := db.Exec(`CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT NOT NULL)`); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i < ?)
		INSERT INTO notes (body) SELECT printf('%.1024c', 'x') FROM n`, rows); err != nil {
		t.Fatal(err)
	}
}

func setSnapshotStep(t *testing.T, step func()) {
	t.Helper()
	snapshotStep.Store(&step)
	t.Cleanup(func() { snapshotStep.Store(nil) })
}

func countNotes(t *testing.T, path string) int {
	t.Helper()
	snapshot, err := OpenReadOnly(context.Background(), path, Options{Immutable: true})
	if err != nil {
		t.Fatal(err)
	}
	defer snapshot.Close()
	var check string
	if err := snapshot.QueryRow(`PRAGMA integrity_check`).Scan(&check); err != nil || check != "ok" {
		t.Fatalf("integrity_check = %q, %v", check, err)
	}
	var count int
	if err := snapshot.QueryRow(`SELECT count(*) FROM notes`).Scan(&count); err != nil {
		t.Fatal(err)
	}
	return count
}

// A snapshot used to hold the database's only connection until it finished: every request waited.
func TestSnapshotLeavesTheDatabaseFreeForReadsAndWrites(t *testing.T) {
	db := openTestDB(t) // MaxOpenConns 1
	fillNotes(t, db, 2000)
	started, release := make(chan struct{}), make(chan struct{})
	releaseOnce := sync.OnceFunc(func() { close(release) })
	defer releaseOnce()
	var once sync.Once
	setSnapshotStep(t, func() {
		once.Do(func() { close(started) })
		<-release
	})
	destination := filepath.Join(t.TempDir(), "snapshot.sqlite")
	done := make(chan error, 1)
	go func() { done <- Snapshot(context.Background(), db, destination) }()
	select {
	case <-started:
	case err := <-done:
		t.Fatalf("snapshot finished in one step (%v): the test needs more pages", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	begin := time.Now()
	var count int
	if err := db.QueryRowContext(ctx, `SELECT count(*) FROM notes`).Scan(&count); err != nil {
		t.Fatalf("read during snapshot: %v", err)
	}
	if _, err := db.ExecContext(ctx, `INSERT INTO notes (body) VALUES ('during')`); err != nil {
		t.Fatalf("write during snapshot: %v", err)
	}
	if took := time.Since(begin); took > time.Second {
		t.Fatalf("read and write during snapshot took %s", took)
	}
	releaseOnce()
	if err := <-done; err != nil {
		t.Fatal(err)
	}
	if got := countNotes(t, destination); got != 2000 {
		t.Fatalf("snapshot holds %d notes, want the 2000 from its start", got)
	}
}

// Another connection changing the source between backup steps restarts an unpinned backup; with
// a write after every step it would never finish.
func TestSnapshotFinishesWhileWritesContinue(t *testing.T) {
	db := openTestDB(t)
	fillNotes(t, db, 2000)
	steps := 0
	setSnapshotStep(t, func() {
		steps++
		if _, err := db.Exec(`INSERT INTO notes (body) VALUES ('meanwhile')`); err != nil {
			t.Errorf("write between steps: %v", err)
		}
	})
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	destination := filepath.Join(t.TempDir(), "snapshot.sqlite")
	if err := Snapshot(ctx, db, destination); err != nil {
		t.Fatal(err)
	}
	if steps < 2 || steps > 100 {
		t.Fatalf("snapshot took %d steps", steps)
	}
	if got := countNotes(t, destination); got != 2000 {
		t.Fatalf("snapshot holds %d notes, want 2000", got)
	}
}

func TestSnapshotOfAnInMemoryDatabase(t *testing.T) {
	db, err := Open(context.Background(), ":memory:", Options{})
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	fillNotes(t, db, 10)
	destination := filepath.Join(t.TempDir(), "snapshot.sqlite")
	if err := Snapshot(context.Background(), db, destination); err != nil {
		t.Fatal(err)
	}
	if got := countNotes(t, destination); got != 10 {
		t.Fatalf("snapshot holds %d notes", got)
	}
}

func openTestPool(t *testing.T, readers int) *DB {
	t.Helper()
	db, err := OpenDB(context.Background(), filepath.Join(t.TempDir(), "app.sqlite"), Options{Readers: readers})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	return db
}

func TestReadersQueryBesideEachOtherAndTheWriter(t *testing.T) {
	db := openTestPool(t, 3)
	fillNotes(t, db.DB, 10)
	if got := db.Stats().MaxOpenConnections; got != 1 {
		t.Fatalf("writer MaxOpenConnections = %d", got)
	}
	if got := db.Read().Stats().MaxOpenConnections; got != 3 {
		t.Fatalf("reader MaxOpenConnections = %d", got)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	// Hold one reader and the writer busy; another read still answers.
	held, err := db.Read().BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		t.Fatal(err)
	}
	defer held.Rollback()
	var count int
	if err := held.QueryRowContext(ctx, `SELECT count(*) FROM notes`).Scan(&count); err != nil || count != 10 {
		t.Fatalf("held read: %d, %v", count, err)
	}
	write, err := db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := write.ExecContext(ctx, `INSERT INTO notes (body) VALUES ('new')`); err != nil {
		t.Fatal(err)
	}
	if err := db.Read().QueryRowContext(ctx, `SELECT count(*) FROM notes`).Scan(&count); err != nil || count != 10 {
		t.Fatalf("read beside an open write: %d, %v", count, err)
	}
	if err := write.Commit(); err != nil {
		t.Fatal(err)
	}
	if err := db.Read().QueryRowContext(ctx, `SELECT count(*) FROM notes`).Scan(&count); err != nil || count != 11 {
		t.Fatalf("read after commit: %d, %v", count, err)
	}
	if _, err := db.Read().ExecContext(ctx, `INSERT INTO notes (body) VALUES ('no')`); err == nil {
		t.Fatal("reader accepted a write")
	}
}

func TestWithoutReadersReadIsTheWriter(t *testing.T) {
	db := openTestPool(t, 0)
	if db.Read() != db.DB {
		t.Fatal("Read is not the writer")
	}
}

func TestGenerationGrowsWithEveryCommitOnly(t *testing.T) {
	db := openTestPool(t, 2)
	ctx := context.Background()
	generation := func() uint64 {
		t.Helper()
		value, err := db.Generation(ctx)
		if err != nil {
			t.Fatal(err)
		}
		return value
	}
	first := generation()
	if first != 1 || generation() != first {
		t.Fatalf("generation without changes = %d, then %d", first, generation())
	}
	fillNotes(t, db.DB, 1)
	afterWrite := generation()
	if afterWrite <= first {
		t.Fatalf("generation after a commit = %d, was %d", afterWrite, first)
	}
	var count int
	if err := db.Read().QueryRow(`SELECT count(*) FROM notes`).Scan(&count); err != nil {
		t.Fatal(err)
	}
	if err := db.QueryRow(`SELECT count(*) FROM notes`).Scan(&count); err != nil {
		t.Fatal(err)
	}
	tx, err := db.Begin()
	if err != nil {
		t.Fatal(err)
	}
	if _, err := tx.Exec(`INSERT INTO notes (body) VALUES ('rolled back')`); err != nil {
		t.Fatal(err)
	}
	_ = tx.Rollback()
	if got := generation(); got != afterWrite {
		t.Fatalf("generation after reads and a rollback = %d, want %d", got, afterWrite)
	}
	// A commit past the package's API (another process, a raw connection) counts too.
	other, err := sql.Open("sqlite", dbFile(t, db.DB))
	if err != nil {
		t.Fatal(err)
	}
	defer other.Close()
	if _, err := other.Exec(`INSERT INTO notes (body) VALUES ('elsewhere')`); err != nil {
		t.Fatal(err)
	}
	if got := generation(); got <= afterWrite {
		t.Fatalf("generation after a foreign commit = %d, was %d", got, afterWrite)
	}
}

func dbFile(t *testing.T, db *sql.DB) string {
	t.Helper()
	file, err := databaseFile(context.Background(), db)
	if err != nil || file == "" {
		t.Fatalf("database file %q, %v", file, err)
	}
	return file
}

func TestReadersRequireOpenDB(t *testing.T) {
	dir := t.TempDir()
	if _, err := Open(context.Background(), filepath.Join(dir, "a.sqlite"), Options{Readers: 2}); err == nil || !strings.Contains(err.Error(), "OpenDB") {
		t.Fatalf("Open with Readers: %v", err)
	}
	if _, err := OpenReadOnly(context.Background(), filepath.Join(dir, "a.sqlite"), Options{Readers: 2}); err == nil {
		t.Fatal("OpenReadOnly accepted Readers")
	}
	for _, path := range []string{":memory:", "file:" + filepath.Join(dir, "b.sqlite"), filepath.Join(dir, "c.sqlite?mode=ro")} {
		if _, err := OpenDB(context.Background(), path, Options{}); err == nil {
			t.Fatalf("OpenDB accepted %q", path)
		}
	}
	if _, err := OpenDB(context.Background(), filepath.Join(dir, "d.sqlite"), Options{Readers: -1}); err == nil {
		t.Fatal("OpenDB accepted negative Readers")
	}
}

func TestDBCloseClosesEverything(t *testing.T) {
	db, err := OpenDB(context.Background(), filepath.Join(t.TempDir(), "app.sqlite"), Options{Readers: 2})
	if err != nil {
		t.Fatal(err)
	}
	if err := db.Close(); err != nil {
		t.Fatal(err)
	}
	if err := db.Read().Ping(); err == nil {
		t.Fatal("readers still open")
	}
	if err := db.Ping(); err == nil {
		t.Fatal("writer still open")
	}
	if _, err := db.Generation(context.Background()); err == nil {
		t.Fatal("generation after Close")
	}
}
