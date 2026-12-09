import type { Settings, Snapshot, TableName } from '@/db/types';

export interface Row {
  [key: string]: string | number | null;
}

export interface Changes {
  puts: { table: TableName; row: Row }[];
  deletes: { table: TableName; id: string }[];
  settings?: Settings;
}

export const emptyChanges = (): Changes => ({ puts: [], deletes: [] });

/**
 * Storage driver. `apply` must be atomic: either all puts/deletes land or none.
 */
export interface Driver {
  kind: 'sqlite' | 'local';
  init(): Promise<void>;
  load(): Promise<Snapshot>;
  apply(changes: Changes): Promise<void>;
  clear(): Promise<void>;
}
