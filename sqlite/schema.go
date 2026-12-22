package sqlite

import (
	"context"
	"database/sql"
	"errors"
	"strconv"

	"github.com/platform-upstream/app-foundation/server"
)

// SchemaVersion returns the highest migration version Migrate or ApplyMigrations applied to db;
// 0 when none was (no migration table yet).
func SchemaVersion(ctx context.Context, db *sql.DB) (int, error) {
	if db == nil {
		return 0, errors.New("SQLite database is nil")
	}
	var exists int
	if err := db.QueryRowContext(ctx, `SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name = ?`, migrationTable).Scan(&exists); err != nil {
		return 0, err
	}
	if exists == 0 {
		return 0, nil
	}
	var version sql.NullInt64
	if err := db.QueryRowContext(ctx, `SELECT max(version) FROM `+migrationTable).Scan(&version); err != nil {
		return 0, err
	}
	return int(version.Int64), nil
}

// SchemaFact reports the database's schema version (SchemaVersion) under the app's label
// ("Schema") on the signed-in route: server.AppVersion(sqlite.SchemaFact(db.DB, "Schema")). A
// failed read adds nothing.
func SchemaFact(db *sql.DB, label string) func(context.Context) []server.Fact {
	return func(ctx context.Context) []server.Fact {
		version, err := SchemaVersion(ctx, db)
		if err != nil {
			return nil
		}
		return []server.Fact{{Label: label, Value: strconv.Itoa(version), Kind: server.FactNumber}}
	}
}
