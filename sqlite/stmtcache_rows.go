//go:build !go1.27

package sqlite

import "database/sql/driver"

// driverRows is every interface of the driver's rows that database/sql looks for.
type driverRows interface {
	driver.Rows
	driver.RowsColumnTypeDatabaseTypeName
	driver.RowsColumnTypeLength
	driver.RowsColumnTypeNullable
	driver.RowsColumnTypePrecisionScale
	driver.RowsColumnTypeScanType
}
