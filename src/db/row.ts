import { COLUMNS } from '@/db/schema';
import type { Row } from '@/db/driverTypes';
import type { TableName } from '@/db/types';

/** Keeps only the table columns, and turns undefined into null for SQLite. */
export function rowFromEntity(table: TableName, entity: object): Row {
  const columns = COLUMNS[table] ?? [];
  const source = entity as Record<string, unknown>;
  const row: Row = {};
  for (const column of columns) {
    const value = source[column];
    if (value === undefined || value === null) {
      row[column] = null;
    } else if (typeof value === 'number' || typeof value === 'string') {
      row[column] = value;
    } else if (typeof value === 'boolean') {
      row[column] = value ? 1 : 0;
    } else {
      row[column] = String(value);
    }
  }
  return row;
}
