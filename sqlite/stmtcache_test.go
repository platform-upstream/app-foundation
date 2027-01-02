package sqlite

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"path/filepath"
	"testing"
	"time"
)

// kept lists how many statements db's one connection keeps, and whether query is among them.
func kept(t *testing.T, db *sql.DB, query string) (count int, has bool) {
	t.Helper()
	conn, err := db.Conn(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	if err := conn.Raw(func(raw any) error {
		c := raw.(*cachingConn)
		if len(c.idle) != c.order.Len() {
			return fmt.Errorf("%d kept by text, %d in order", len(c.idle), c.order.Len())
		}
		count, has = len(c.idle), c.idle[query] != nil
		return nil
	}); err != nil {
		t.Fatal(err)
	}
	return count, has
}

func mustExec(t *testing.T, db *sql.DB, query string, args ...any) {
	t.Helper()
	if _, err := db.Exec(query, args...); err != nil {
		t.Fatalf("%s: %v", query, err)
	}
}

func TestReusable(t *testing.T) {
	for query, want := range map[string]bool{
		"SELECT 1": true, "\n\tselect a FROM t": true, "WITH x AS (SELECT 1) SELECT * FROM x": true, "SELECT(1)": true,
		"PRAGMA data_version": false, "INSERT INTO t VALUES (1) RETURNING a": false, "SELECTED": false, "SELECT": false, "": false,
		"SELECT '" + string(make([]byte, maxStatementBytes)) + "'": false,
	} {
		if got := reusable(query); got != want {
			t.Errorf("reusable(%.40q) = %v, want %v", query, got, want)
		}
	}
}

func TestAKeptQueryAnswersWithItsNewArgumentsAndRows(t *testing.T) {
	db := openTestDB(t)
	mustExec(t, db, `CREATE TABLE t (a INTEGER, b TEXT)`)
	const query = `SELECT b FROM t WHERE a = ?`
	for i := range 5 {
		mustExec(t, db, `INSERT INTO t VALUES (?, ?)`, i, fmt.Sprint("row ", i))
		var b string
		if err := db.QueryRow(query, i).Scan(&b); err != nil || b != fmt.Sprint("row ", i) {
			t.Fatalf("query %d = %q, %v", i, b, err)
		}
		// An argument of the run before must not stay bound.
		if err := db.QueryRow(query, nil).Scan(&b); !errors.Is(err, sql.ErrNoRows) {
			t.Fatalf("NULL found %q, %v", b, err)
		}
		if _, has := kept(t, db, query); !has {
			t.Fatal("the query's statement was not kept")
		}
	}
	if err := db.QueryRow(query).Scan(new(string)); err == nil {
		t.Fatal("a missing argument was accepted, the one of an earlier run stayed bound")
	}
}

func TestAKeptQueryFollowsSchemaChanges(t *testing.T) {
	path := filepath.Join(t.TempDir(), "app.sqlite")
	db, err := Open(context.Background(), path, Options{})
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	other, err := Open(context.Background(), path, Options{})
	if err != nil {
		t.Fatal(err)
	}
	defer other.Close()
	columns := func() []string {
		rows, err := db.Query(`SELECT * FROM t`)
		if err != nil {
			t.Fatal(err)
		}
		defer rows.Close()
		names, err := rows.Columns()
		if err != nil {
			t.Fatal(err)
		}
		types, err := rows.ColumnTypes()
		if err != nil || len(types) != len(names) {
			t.Fatalf("%d types for %d columns, %v", len(types), len(names), err)
		}
		for rows.Next() {
			cells := make([]any, len(names))
			for i := range cells {
				cells[i] = new(any)
			}
			if err := rows.Scan(cells...); err != nil {
				t.Fatal(err)
			}
		}
		return names
	}
	mustExec(t, db, `CREATE TABLE t (a INTEGER)`)
	mustExec(t, db, `INSERT INTO t VALUES (1)`)
	if got := columns(); len(got) != 1 {
		t.Fatalf("columns = %v", got)
	}
	mustExec(t, db, `ALTER TABLE t ADD COLUMN b TEXT`)
	if got := columns(); len(got) != 2 {
		t.Fatalf("columns after this connection's ALTER = %v", got)
	}
	mustExec(t, other, `ALTER TABLE t ADD COLUMN c TEXT`)
	if got := columns(); len(got) != 3 {
		t.Fatalf("columns after another connection's ALTER = %v", got)
	}
	mustExec(t, db, `DROP TABLE t`)
	if _, err := db.Query(`SELECT * FROM t`); err == nil {
		t.Fatal("a dropped table still answers")
	}
	mustExec(t, db, `VACUUM`)
}

func TestTheSameQueryInsideItsOwnRows(t *testing.T) {
	db := openTestDB(t)
	mustExec(t, db, `CREATE TABLE t (a INTEGER)`)
	mustExec(t, db, `INSERT INTO t VALUES (1), (2), (3)`)
	before, _ := kept(t, db, "")
	tx, err := db.Begin()
	if err != nil {
		t.Fatal(err)
	}
	const query = `SELECT a FROM t ORDER BY a`
	pairs := 0
	outer, err := tx.Query(query)
	if err != nil {
		t.Fatal(err)
	}
	for outer.Next() {
		inner, err := tx.Query(query)
		if err != nil {
			t.Fatal(err)
		}
		for inner.Next() {
			pairs++
		}
		if err := inner.Close(); err != nil {
			t.Fatal(err)
		}
	}
	if err := errors.Join(outer.Err(), outer.Close(), outer.Close(), tx.Commit()); err != nil || pairs != 9 {
		t.Fatalf("%d pairs, %v; want 9", pairs, err)
	}
	if count, has := kept(t, db, query); count != before+1 || !has {
		t.Fatalf("%d statements kept, want one more than %d", count, before)
	}
}

// Rows closed early, as QueryRow does, must not hold a read transaction or keep a writer out.
func TestAKeptStatementHoldsNoLock(t *testing.T) {
	path := filepath.Join(t.TempDir(), "app.sqlite")
	db, err := OpenDB(context.Background(), path, Options{Readers: 1, BusyTimeout: 50 * time.Millisecond})
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	mustExec(t, db.DB, `CREATE TABLE t (a INTEGER)`)
	mustExec(t, db.DB, `INSERT INTO t VALUES (1), (2)`)
	const query = `SELECT (SELECT count(*) FROM t), a FROM t`
	for want := 2; want < 5; want++ {
		var count, a int
		if err := db.Read().QueryRow(query).Scan(&count, &a); err != nil || count != want {
			t.Fatalf("count = %d, %v; want %d", count, err, want)
		}
		mustExec(t, db.DB, `INSERT INTO t VALUES (0)`)
		var busy, log, checkpointed int
		if err := db.QueryRow(`PRAGMA wal_checkpoint(TRUNCATE)`).Scan(&busy, &log, &checkpointed); err != nil || busy != 0 {
			t.Fatalf("checkpoint busy = %d, %v: the kept statement holds its read transaction", busy, err)
		}
	}
}

func TestACanceledOrFailedQueryIsNotKept(t *testing.T) {
	db := openTestDB(t)
	const long = `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n) SELECT count(*) FROM n`
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Millisecond)
	defer cancel()
	if err := db.QueryRowContext(ctx, long).Scan(new(int)); !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("endless query = %v", err)
	}
	const failing = `SELECT abs(?)`
	if err := db.QueryRow(failing, int64(-1<<63)).Scan(new(int)); err == nil {
		t.Fatal("abs of the smallest integer must overflow")
	}
	for _, query := range []string{long, failing} {
		if _, has := kept(t, db, query); has {
			t.Errorf("%q was kept", query)
		}
	}
	var got int
	if err := db.QueryRow(failing, -3).Scan(&got); err != nil || got != 3 {
		t.Fatalf("the query after its failure = %d, %v", got, err)
	}
}

func TestKeptStatementsAreBounded(t *testing.T) {
	db := openTestDB(t)
	text := func(i int) string { return fmt.Sprintf(`SELECT %d`, i) }
	for i := range maxIdleStatements + 20 {
		if err := db.QueryRow(text(i)).Scan(new(int)); err != nil {
			t.Fatal(err)
		}
		if err := db.QueryRow(text(0)).Scan(new(int)); err != nil { // stays, for it is used
			t.Fatal(err)
		}
	}
	count, first := kept(t, db, text(0))
	_, second := kept(t, db, text(1))
	if count != maxIdleStatements || !first || second {
		t.Fatalf("%d kept (want %d), the used one %v, the oldest %v", count, maxIdleStatements, first, second)
	}
}

func BenchmarkQuery(b *testing.B) {
	db, err := Open(context.Background(), filepath.Join(b.TempDir(), "app.sqlite"), Options{})
	if err != nil {
		b.Fatal(err)
	}
	defer db.Close()
	if _, err := db.Exec(`CREATE TABLE t (id INTEGER PRIMARY KEY, a TEXT, b TEXT); INSERT INTO t VALUES (1, 'x', 'y')`); err != nil {
		b.Fatal(err)
	}
	for _, c := range []struct{ name, query string }{
		{"kept", `SELECT t.a, u.b FROM t JOIN t u ON u.id = t.id WHERE t.id = ? ORDER BY t.a`},
		{"prepared each time", `/**/ SELECT t.a, u.b FROM t JOIN t u ON u.id = t.id WHERE t.id = ? ORDER BY t.a`},
	} {
		b.Run(c.name, func(b *testing.B) {
			b.ReportAllocs()
			for b.Loop() {
				var x, y string
				if err := db.QueryRow(c.query, 1).Scan(&x, &y); err != nil {
					b.Fatal(err)
				}
			}
		})
	}
}
