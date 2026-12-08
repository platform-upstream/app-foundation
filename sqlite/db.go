package sqlite

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"path/filepath"
	"strings"
	"sync"
)

// DB is a database opened with OpenDB. The embedded *sql.DB is exactly what Open returns (the
// writer: BEGIN IMMEDIATE transactions, MaxOpenConns connections, snapshots from the environment), so
// code written for Open keeps working on it. Read adds a read-only pool beside it, Generation a
// change counter for caches.
type DB struct {
	*sql.DB
	reader *sql.DB // nil without Options.Readers
	watch  *sql.DB // one read-only connection that only asks PRAGMA data_version

	mu         sync.Mutex
	watchConn  *sql.Conn
	version    int64
	generation uint64
}

// OpenDB opens path like Open and, with Options.Readers above zero, a pool of that many read-only
// connections (mode=ro, query_only) on the same file. With WAL these read beside the writer and
// beside each other, so one page's parallel queries no longer queue on the single writer connection.
// path must be an ordinary filesystem path. The caller owns Close, which closes all pools.
func OpenDB(ctx context.Context, path string, options Options) (*DB, error) {
	if options.Immutable {
		return nil, errors.New("immutable mode requires OpenReadOnly")
	}
	if options.Readers < 0 {
		return nil, errors.New("invalid SQLite options")
	}
	if path == "" || path == ":memory:" || strings.HasPrefix(path, "file:") || strings.ContainsAny(path, "?#") {
		return nil, errors.New("OpenDB requires an ordinary filesystem path")
	}
	absolute, err := filepath.Abs(path)
	if err != nil {
		return nil, fmt.Errorf("resolve SQLite path: %w", err)
	}
	readers := options.Readers
	options.Readers = 0
	writer, err := open(ctx, absolute, options, false)
	if err != nil {
		return nil, err
	}
	db := &DB{DB: writer}
	fail := func(err error) (*DB, error) {
		return nil, errors.Join(err, db.Close())
	}
	readOptions := Options{BusyTimeout: options.BusyTimeout, CacheSizeKiB: options.CacheSizeKiB}
	if readers > 0 {
		readOptions.MaxOpenConns = readers
		if db.reader, err = open(ctx, readOnlyDSN(absolute), readOptions, true); err != nil {
			return fail(fmt.Errorf("open SQLite readers: %w", err))
		}
	}
	readOptions.MaxOpenConns = 1
	if db.watch, err = open(ctx, readOnlyDSN(absolute), readOptions, true); err != nil {
		return fail(fmt.Errorf("open SQLite change watch: %w", err))
	}
	if db.watchConn, err = db.watch.Conn(ctx); err != nil {
		return fail(fmt.Errorf("open SQLite change watch: %w", err))
	}
	return db, nil
}

// Read is the pool for queries: the read-only pool with Options.Readers, else the writer. A
// read-only pool rejects writes; sessions there see the latest commit when their statement or
// transaction starts. Read inside a write transaction on the writer, not here, when a decision
// depends on what that transaction sees.
func (db *DB) Read() *sql.DB {
	if db.reader != nil {
		return db.reader
	}
	return db.DB
}

// Generation counts the database's changes: it grows after every commit to the file, through the
// writer, any other connection or another process (old and new pod during a rollout), and stays the
// same while nothing is committed. A cache keyed by it is correct when the key is taken before the
// read it caches. It reads
// SQLite's PRAGMA data_version on a connection of its own, which sees every commit but its own and
// never writes; the count starts at 1 and lives in this process only.
func (db *DB) Generation(ctx context.Context) (uint64, error) {
	db.mu.Lock()
	defer db.mu.Unlock()
	if db.watchConn == nil {
		return 0, errors.New("SQLite database is closed")
	}
	var version int64
	if err := db.watchConn.QueryRowContext(ctx, "PRAGMA data_version").Scan(&version); err != nil {
		return 0, fmt.Errorf("read SQLite data version: %w", err)
	}
	if db.generation == 0 || version != db.version {
		db.version = version
		db.generation++
	}
	return db.generation, nil
}

// Close closes the read-only pool, the change watch and the writer.
func (db *DB) Close() error {
	var errs []error
	db.mu.Lock()
	if db.watchConn != nil {
		errs = append(errs, db.watchConn.Close())
		db.watchConn = nil
	}
	db.mu.Unlock()
	for _, pool := range []*sql.DB{db.reader, db.watch, db.DB} {
		if pool != nil {
			errs = append(errs, pool.Close())
		}
	}
	return errors.Join(errs...)
}
