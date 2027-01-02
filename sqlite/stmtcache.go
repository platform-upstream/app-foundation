package sqlite

import (
	"container/list"
	"context"
	"database/sql/driver"
	"fmt"
	"strings"

	modernsqlite "modernc.org/sqlite"
)

// Every connection keeps the statements of its latest queries prepared. database/sql prepares the
// SQL text of each db.Query anew, and for the short queries of an app SQLite's parser and planner
// then cost more than the query itself. A query's statement goes back to the connection when its
// rows close, and the next query with the same text takes it from there. SQLite prepares a kept
// statement again by itself when the schema changed, and one that is not running holds no lock.
const (
	// maxIdleStatements bounds the kept statements of one connection; the longest unused one goes.
	maxIdleStatements = 128
	// maxStatementBytes leaves out long generated texts, which hardly ever come twice.
	maxStatementBytes = 16 << 10
)

// reusable tells whether the query's statement may be kept. Only reads are: some PRAGMAs act while
// they are prepared, so they must be prepared each time.
func reusable(query string) bool {
	if len(query) > maxStatementBytes {
		return false
	}
	query = strings.TrimLeft(query, " \t\r\n")
	for _, verb := range []string{"SELECT", "WITH"} {
		if len(query) > len(verb) && strings.EqualFold(query[:len(verb)], verb) && strings.IndexByte(" \t\r\n(*'\"-/", query[len(verb)]) >= 0 {
			return true
		}
	}
	return false
}

// cachingConnector opens the driver's connections, each with its own kept statements.
type cachingConnector struct{ driver.Connector }

func (c cachingConnector) Connect(ctx context.Context) (driver.Conn, error) {
	conn, err := c.Connector.Connect(ctx)
	if err != nil {
		return nil, err
	}
	full, ok := conn.(driverConn)
	if !ok {
		conn.Close()
		return nil, fmt.Errorf("SQLite driver connection %T lacks a needed method", conn)
	}
	return &cachingConn{driverConn: full, idle: map[string]*list.Element{}}, nil
}

// driverConn is what database/sql, and callers of sql.Conn.Raw, use of the driver's connection.
type driverConn interface {
	driver.Conn
	driver.ConnBeginTx
	driver.ConnPrepareContext
	driver.ExecerContext
	driver.QueryerContext
	driver.Pinger
	driver.SessionResetter
	driver.Validator
	NewBackup(string) (*modernsqlite.Backup, error)
	NewRestore(string) (*modernsqlite.Backup, error)
	Serialize() ([]byte, error)
	Deserialize([]byte) error
}

// cachingConn needs no lock: database/sql uses a connection, its rows included, by one goroutine
// at a time.
type cachingConn struct {
	driverConn
	idle  map[string]*list.Element // of *idleStatement in order
	order list.List                // latest used first
}

type idleStatement struct {
	query string
	stmt  driver.Stmt
}

func (c *cachingConn) QueryContext(ctx context.Context, query string, args []driver.NamedValue) (driver.Rows, error) {
	if !reusable(query) {
		return c.driverConn.QueryContext(ctx, query, args)
	}
	stmt := c.take(query)
	if stmt == nil {
		var err error
		if stmt, err = c.driverConn.PrepareContext(ctx, query); err != nil {
			return nil, err
		}
	}
	rows, err := stmt.(driver.StmtQueryContext).QueryContext(ctx, args)
	if err != nil {
		stmt.Close()
		return nil, err
	}
	return &cachingRows{driverRows: rows.(driverRows), conn: c, query: query, stmt: stmt}, nil
}

// take hands out the kept statement of query, nil without one. It is not kept while it runs, so
// the same query inside its own rows gets a statement of its own.
func (c *cachingConn) take(query string) driver.Stmt {
	element := c.idle[query]
	if element == nil {
		return nil
	}
	delete(c.idle, query)
	return c.order.Remove(element).(*idleStatement).stmt
}

func (c *cachingConn) keep(query string, stmt driver.Stmt) error {
	if c.idle[query] != nil {
		return stmt.Close()
	}
	c.idle[query] = c.order.PushFront(&idleStatement{query, stmt})
	if c.order.Len() <= maxIdleStatements {
		return nil
	}
	oldest := c.order.Back().Value.(*idleStatement)
	return c.take(oldest.query).Close()
}

// Close closes the connection, and the driver with it every statement still prepared on it.
func (c *cachingConn) Close() error {
	for c.order.Len() > 0 {
		c.take(c.order.Front().Value.(*idleStatement).query).Close()
	}
	return c.driverConn.Close()
}

// cachingRows gives the statement back when the rows close.
type cachingRows struct {
	driverRows
	conn  *cachingConn
	query string
	stmt  driver.Stmt // nil once closed
}

func (r *cachingRows) Close() error {
	err := r.driverRows.Close()
	stmt := r.stmt
	if stmt == nil {
		return err
	}
	r.stmt = nil
	if err != nil {
		stmt.Close()
		return err
	}
	return r.conn.keep(r.query, stmt)
}
