// Package sqlite opens bounded pure-Go SQLite databases and applies embedded migrations.
package sqlite

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	modernsqlite "modernc.org/sqlite"

	"github.com/platform-upstream/app-foundation/demo"
)

const migrationTable = "app_schema_migrations"

var (
	migrationName  = regexp.MustCompile(`^([0-9]+)_([a-z0-9][a-z0-9_-]*)\.sql$`)
	migrationLabel = regexp.MustCompile(`^[a-z0-9][a-z0-9_-]*$`)
)

// Options bounds SQLite resources. Zero values select the platform defaults.
type Options struct {
	BusyTimeout  time.Duration
	CacheSizeKiB int
	MaxOpenConns int
	MaxIdleConns int
	// Readers is the size of the read-only pool OpenDB opens beside the writer (DB.Read); zero means
	// none, and DB.Read is the writer. Only OpenDB takes it.
	Readers int
	// Immutable is only valid with OpenReadOnly and only for isolated, self-contained snapshots
	// that cannot have a live WAL. It maps to SQLite's immutable URI option.
	Immutable bool
}

// Migration is one ordered forward-only schema change.
type Migration struct {
	Version int
	Name    string
	SQL     string
}

// Open creates the parent directory, opens SQLite with explicit pragmas, verifies connectivity,
// and bounds the connection pool. The caller owns Close. With APP_SNAPSHOT_DIR set it also starts
// periodic backup snapshots of the database (snapshots.go).
func Open(ctx context.Context, path string, options Options) (*sql.DB, error) {
	if options.Immutable {
		return nil, errors.New("immutable mode requires OpenReadOnly")
	}
	if options.Readers != 0 {
		return nil, errors.New("SQLite readers require OpenDB")
	}
	return open(ctx, path, options, false)
}

// OpenReadOnly opens an existing ordinary filesystem path with SQLite mode=ro and query_only=ON.
// Immutable may be selected only for an isolated snapshot that cannot have a live WAL.
func OpenReadOnly(ctx context.Context, path string, options Options) (*sql.DB, error) {
	if path == ":memory:" || strings.HasPrefix(path, "file:") {
		return nil, errors.New("read-only SQLite requires an ordinary filesystem path")
	}
	if strings.ContainsAny(path, "?#") {
		return nil, errors.New("read-only SQLite path may not contain '?' or '#'")
	}
	if options.Readers != 0 {
		return nil, errors.New("SQLite readers require OpenDB")
	}
	absolute, err := filepath.Abs(path)
	if err != nil {
		return nil, fmt.Errorf("resolve read-only SQLite path: %w", err)
	}
	dsn := "file:" + filepath.ToSlash(absolute) + "?mode=ro"
	if options.Immutable {
		dsn += "&immutable=1"
	}
	return open(ctx, dsn, options, true)
}

func open(ctx context.Context, path string, options Options, readOnly bool) (*sql.DB, error) {
	if path == "" {
		return nil, errors.New("SQLite path is empty")
	}
	if err := applyDefaults(&options); err != nil {
		return nil, err
	}
	if !readOnly && !strings.HasPrefix(path, "file:") && path != ":memory:" {
		if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
			return nil, fmt.Errorf("create SQLite directory: %w", err)
		}
	}
	dsn := pragmaDSN(path, options, readOnly)
	connector, err := modernsqlite.NewConnector(dsn)
	if err != nil {
		return nil, fmt.Errorf("open SQLite: %w", err)
	}
	db := sql.OpenDB(cachingConnector{connector})
	db.SetMaxOpenConns(options.MaxOpenConns)
	db.SetMaxIdleConns(options.MaxIdleConns)
	if err := db.PingContext(ctx); err != nil {
		db.Close()
		return nil, fmt.Errorf("ping SQLite: %w", err)
	}
	var foreignKeys int
	if err := db.QueryRowContext(ctx, "PRAGMA foreign_keys").Scan(&foreignKeys); err != nil || foreignKeys != 1 {
		db.Close()
		if err != nil {
			return nil, fmt.Errorf("verify SQLite foreign keys: %w", err)
		}
		return nil, errors.New("SQLite foreign keys are disabled")
	}
	if readOnly {
		var queryOnly int
		if err := db.QueryRowContext(ctx, "PRAGMA query_only").Scan(&queryOnly); err != nil || queryOnly != 1 {
			db.Close()
			if err != nil {
				return nil, fmt.Errorf("verify SQLite query-only mode: %w", err)
			}
			return nil, errors.New("SQLite query-only mode is disabled")
		}
	} else if err := demo.CheckDatabase(ctx, db); err != nil {
		// Demo data and real data never meet (package demo).
		db.Close()
		return nil, err
	} else if err := startSnapshotsFromEnv(db, path); err != nil {
		db.Close()
		return nil, fmt.Errorf("SQLite snapshots: %w", err)
	}
	return db, nil
}

func applyDefaults(options *Options) error {
	if options.BusyTimeout == 0 {
		options.BusyTimeout = 5 * time.Second
	}
	if options.CacheSizeKiB == 0 {
		options.CacheSizeKiB = 4 * 1024
	}
	if options.MaxOpenConns == 0 {
		options.MaxOpenConns = 1
	}
	if options.MaxIdleConns == 0 {
		options.MaxIdleConns = options.MaxOpenConns
	}
	if options.BusyTimeout < time.Millisecond || options.CacheSizeKiB < 1 || options.MaxOpenConns < 1 || options.MaxIdleConns < 0 || options.MaxIdleConns > options.MaxOpenConns {
		return errors.New("invalid SQLite options")
	}
	return nil
}

func pragmaDSN(path string, options Options, readOnly bool) string {
	separator := "?"
	if strings.Contains(path, "?") {
		separator = "&"
	}
	busyMilliseconds := options.BusyTimeout.Milliseconds()
	pragmas := "_pragma=foreign_keys(1)" +
		"&_pragma=busy_timeout(" + strconv.FormatInt(busyMilliseconds, 10) + ")" +
		"&_pragma=cache_size(-" + strconv.Itoa(options.CacheSizeKiB) + ")"
	if readOnly {
		pragmas += "&_pragma=query_only(1)"
	} else {
		pragmas = "_pragma=journal_mode(WAL)&" + pragmas
		// BEGIN IMMEDIATE: a transaction takes the write lock when it starts, so a second process on
		// the same file (old and new pod during a rolling update) waits out busy_timeout instead of
		// failing with SQLITE_BUSY_SNAPSHOT when its read snapshot went stale before its first write.
		// sql.TxOptions{ReadOnly: true} still begins a deferred transaction.
		if !strings.Contains(path, "_txlock=") {
			pragmas += "&_txlock=immediate"
		}
	}
	return path + separator + pragmas
}

// Snapshot writes a consistent online-backup copy of the live database to a new path. It reads
// through its own connection on the database file, so db keeps serving reads and writes meanwhile;
// the copy holds the state at the snapshot's start. It never
// overwrites an existing destination. It publishes the finished copy with a hard link, or, where the
// filesystem has none, by reserving the destination exclusively and renaming the copy over it. The caller must provide a context with an appropriate
// deadline because snapshot duration depends on database size and concurrent transactions.
func Snapshot(ctx context.Context, db *sql.DB, destination string) error {
	if db == nil {
		return errors.New("SQLite database is nil")
	}
	if destination == "" || strings.HasPrefix(destination, "file:") || destination == ":memory:" || strings.ContainsAny(destination, "?#") {
		return errors.New("snapshot destination must be an ordinary filesystem path")
	}
	absolute, err := filepath.Abs(destination)
	if err != nil {
		return fmt.Errorf("resolve SQLite snapshot destination: %w", err)
	}
	if _, err := os.Lstat(absolute); err == nil {
		return errors.New("SQLite snapshot destination already exists")
	} else if !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("inspect SQLite snapshot destination: %w", err)
	}
	parent := filepath.Dir(absolute)
	if err := os.MkdirAll(parent, 0o700); err != nil {
		return fmt.Errorf("create SQLite snapshot directory: %w", err)
	}
	temporary, err := os.CreateTemp(parent, ".app-snapshot-*.sqlite")
	if err != nil {
		return fmt.Errorf("create SQLite snapshot temporary file: %w", err)
	}
	temporaryPath := temporary.Name()
	if err := temporary.Close(); err != nil {
		_ = os.Remove(temporaryPath)
		return fmt.Errorf("close SQLite snapshot temporary file: %w", err)
	}
	defer os.Remove(temporaryPath)

	if err := copySnapshot(ctx, db, temporaryPath); err != nil {
		return fmt.Errorf("create SQLite snapshot: %w", err)
	}
	if err := verifySnapshot(ctx, temporaryPath); err != nil {
		return err
	}
	file, err := os.Open(temporaryPath)
	if err != nil {
		return fmt.Errorf("open SQLite snapshot for sync: %w", err)
	}
	if err := file.Sync(); err != nil {
		file.Close()
		return fmt.Errorf("sync SQLite snapshot: %w", err)
	}
	if err := file.Close(); err != nil {
		return fmt.Errorf("close SQLite snapshot: %w", err)
	}
	if err := publish(temporaryPath, absolute); err != nil {
		return fmt.Errorf("publish SQLite snapshot: %w", err)
	}
	directory, err := os.Open(parent)
	if err != nil {
		return fmt.Errorf("open SQLite snapshot directory: %w", err)
	}
	if err := directory.Sync(); err != nil {
		directory.Close()
		return fmt.Errorf("sync SQLite snapshot directory: %w", err)
	}
	if err := directory.Close(); err != nil {
		return fmt.Errorf("close SQLite snapshot directory: %w", err)
	}
	return nil
}

// link is os.Link, replaceable in tests to simulate a filesystem without hard links.
var link = os.Link

// publish moves the finished snapshot at temporary to destination without replacing an existing
// file: a hard link where the filesystem supports it, else an exclusive placeholder that the
// snapshot is renamed over (readers may briefly see the empty placeholder, never a partial copy).
func publish(temporary, destination string) error {
	err := link(temporary, destination)
	if err == nil || errors.Is(err, fs.ErrExist) {
		return err
	}
	placeholder, createErr := os.OpenFile(destination, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o600)
	if createErr != nil {
		return errors.Join(err, createErr)
	}
	if closeErr := placeholder.Close(); closeErr != nil {
		_ = os.Remove(destination)
		return errors.Join(err, closeErr)
	}
	if renameErr := os.Rename(temporary, destination); renameErr != nil {
		_ = os.Remove(destination)
		return errors.Join(err, renameErr)
	}
	return nil
}

// snapshotStep, when set, runs between backup steps; tests use it to hold a snapshot open.
var snapshotStep atomic.Pointer[func()]

// copySnapshot copies db's main database into destination with SQLite's online backup. For a
// database file it reads through a connection of its own on that file, inside one read transaction:
// the copy is the state at its start, db's pool stays free for requests, and with WAL a writer keeps
// committing meanwhile (the backup does not restart, as it would when another connection changes the
// source between steps). Only a database without a file (":memory:") is copied over one of db's
// own connections.
func copySnapshot(ctx context.Context, db *sql.DB, destination string) error {
	file, err := databaseFile(ctx, db)
	if err != nil {
		return err
	}
	if file == "" {
		source, err := db.Conn(ctx)
		if err != nil {
			return err
		}
		defer source.Close()
		return backupInto(ctx, source, destination)
	}
	sourceDB, err := open(ctx, readOnlyDSN(file), Options{}, true)
	if err != nil {
		return fmt.Errorf("open snapshot source: %w", err)
	}
	defer sourceDB.Close()
	source, err := sourceDB.Conn(ctx)
	if err != nil {
		return err
	}
	defer source.Close()
	if _, err := source.ExecContext(ctx, "BEGIN"); err != nil {
		return err
	}
	defer source.ExecContext(context.Background(), "ROLLBACK")
	var objects int
	if err := source.QueryRowContext(ctx, "SELECT count(*) FROM sqlite_schema").Scan(&objects); err != nil {
		return err // the read transaction, and with it the copied state, starts here
	}
	return backupInto(ctx, source, destination)
}

// readOnlyDSN is a mode=ro URI for an absolute database file.
func readOnlyDSN(file string) string {
	escaped := strings.NewReplacer("%", "%25", "?", "%3f", "#", "%23").Replace(filepath.ToSlash(file))
	return "file:" + escaped + "?mode=ro"
}

// databaseFile is the file of db's main database, "" for one in memory.
func databaseFile(ctx context.Context, db *sql.DB) (string, error) {
	rows, err := db.QueryContext(ctx, "PRAGMA database_list")
	if err != nil {
		return "", err
	}
	defer rows.Close()
	for rows.Next() {
		var seq int
		var name, file string
		if err := rows.Scan(&seq, &name, &file); err != nil {
			return "", err
		}
		if name == "main" {
			return file, rows.Close()
		}
	}
	if err := rows.Err(); err != nil {
		return "", err
	}
	return "", errors.New("SQLite main database not found")
}

func backupInto(ctx context.Context, source *sql.Conn, destination string) error {
	return source.Raw(func(driverConnection any) (finalErr error) {
		backuper, ok := driverConnection.(interface {
			NewBackup(string) (*modernsqlite.Backup, error)
		})
		if !ok {
			return errors.New("SQLite driver does not support online backup")
		}
		backup, err := backuper.NewBackup(destination)
		if err != nil {
			return err
		}
		defer func() { finalErr = errors.Join(finalErr, backup.Finish()) }()
		for {
			if err := ctx.Err(); err != nil {
				return err
			}
			more, err := backup.Step(128)
			if err != nil {
				return err
			}
			if !more {
				return nil
			}
			if step := snapshotStep.Load(); step != nil {
				(*step)()
			}
		}
	})
}

func verifySnapshot(ctx context.Context, path string) error {
	db, err := OpenReadOnly(ctx, path, Options{Immutable: true})
	if err != nil {
		return fmt.Errorf("open SQLite snapshot for verification: %w", err)
	}
	defer db.Close()
	var result string
	if err := db.QueryRowContext(ctx, "PRAGMA integrity_check").Scan(&result); err != nil {
		return fmt.Errorf("verify SQLite snapshot integrity: %w", err)
	}
	if result != "ok" {
		return fmt.Errorf("verify SQLite snapshot integrity: %s", result)
	}
	return nil
}

// LoadMigrations reads files named <version>_<name>.sql from an embedded or ordinary filesystem.
func LoadMigrations(fsys fs.FS, directory string) ([]Migration, error) {
	entries, err := fs.ReadDir(fsys, directory)
	if err != nil {
		return nil, fmt.Errorf("read migrations: %w", err)
	}
	migrations := make([]Migration, 0, len(entries))
	versions := map[int]bool{}
	for _, entry := range entries {
		if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".sql") {
			continue
		}
		matches := migrationName.FindStringSubmatch(entry.Name())
		if matches == nil {
			return nil, fmt.Errorf("invalid migration filename %q", entry.Name())
		}
		version, err := strconv.Atoi(matches[1])
		if err != nil || version < 1 || versions[version] {
			return nil, fmt.Errorf("invalid or duplicate migration version in %q", entry.Name())
		}
		body, err := fs.ReadFile(fsys, filepath.ToSlash(filepath.Join(directory, entry.Name())))
		if err != nil {
			return nil, fmt.Errorf("read migration %q: %w", entry.Name(), err)
		}
		if strings.TrimSpace(string(body)) == "" {
			return nil, fmt.Errorf("migration %q is empty", entry.Name())
		}
		versions[version] = true
		migrations = append(migrations, Migration{Version: version, Name: matches[2], SQL: string(body)})
	}
	sort.Slice(migrations, func(i, j int) bool { return migrations[i].Version < migrations[j].Version })
	return migrations, nil
}

// Migrate loads ordered migrations and applies each pending change transactionally.
func Migrate(ctx context.Context, db *sql.DB, fsys fs.FS, directory string) error {
	migrations, err := LoadMigrations(fsys, directory)
	if err != nil {
		return err
	}
	return ApplyMigrations(ctx, db, migrations)
}

// ApplyMigrations applies an already-loaded ordered migration set. Applied versions are
// idempotent; changing the name attached to an applied version is rejected.
func ApplyMigrations(ctx context.Context, db *sql.DB, migrations []Migration) error {
	if db == nil {
		return errors.New("SQLite database is nil")
	}
	if err := validateMigrations(migrations); err != nil {
		return err
	}
	if _, err := db.ExecContext(ctx, `CREATE TABLE IF NOT EXISTS `+migrationTable+` (
		version INTEGER PRIMARY KEY,
		name TEXT NOT NULL,
		applied_at TEXT NOT NULL
	)`); err != nil {
		return fmt.Errorf("create migration table: %w", err)
	}
	applied := map[int]string{}
	rows, err := db.QueryContext(ctx, `SELECT version, name FROM `+migrationTable)
	if err != nil {
		return fmt.Errorf("read migration state: %w", err)
	}
	for rows.Next() {
		var version int
		var name string
		if err := rows.Scan(&version, &name); err != nil {
			rows.Close()
			return fmt.Errorf("scan migration state: %w", err)
		}
		applied[version] = name
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return fmt.Errorf("iterate migration state: %w", err)
	}
	if err := rows.Close(); err != nil {
		return fmt.Errorf("close migration state: %w", err)
	}
	expected := make(map[int]string, len(migrations))
	for _, migration := range migrations {
		expected[migration.Version] = migration.Name
	}
	for version, name := range applied {
		expectedName, ok := expected[version]
		if !ok {
			return fmt.Errorf("applied migration %d_%s is missing from the migration set", version, name)
		}
		if expectedName != name {
			return fmt.Errorf("migration %d was applied as %q, not %q", version, name, expectedName)
		}
	}

	for _, migration := range migrations {
		if _, ok := applied[migration.Version]; ok {
			continue
		}
		tx, err := db.BeginTx(ctx, nil)
		if err != nil {
			return fmt.Errorf("begin migration %d_%s: %w", migration.Version, migration.Name, err)
		}
		if _, err := tx.ExecContext(ctx, migration.SQL); err != nil {
			_ = tx.Rollback()
			return fmt.Errorf("apply migration %d_%s: %w", migration.Version, migration.Name, err)
		}
		if _, err := tx.ExecContext(ctx, `INSERT INTO `+migrationTable+` (version, name, applied_at) VALUES (?, ?, ?)`, migration.Version, migration.Name, time.Now().UTC().Format(time.RFC3339Nano)); err != nil {
			_ = tx.Rollback()
			return fmt.Errorf("record migration %d_%s: %w", migration.Version, migration.Name, err)
		}
		if err := tx.Commit(); err != nil {
			return fmt.Errorf("commit migration %d_%s: %w", migration.Version, migration.Name, err)
		}
	}
	return nil
}

func validateMigrations(migrations []Migration) error {
	lastVersion := 0
	seen := map[int]bool{}
	for _, migration := range migrations {
		if migration.Version < 1 || !migrationLabel.MatchString(migration.Name) || strings.TrimSpace(migration.SQL) == "" || seen[migration.Version] || migration.Version < lastVersion {
			return fmt.Errorf("invalid or unordered migration %d_%s", migration.Version, migration.Name)
		}
		seen[migration.Version] = true
		lastVersion = migration.Version
	}
	return nil
}
