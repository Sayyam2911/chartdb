import { expect, it } from 'vitest';
import {
    extractColumnName,
    findTableWithSchemaSupport,
    getTableIdWithSchemaSupport,
    getTypeArgs,
    type ColumnReference,
    type TableLike,
} from '../postgresql-common';

it('extracts column name from a column reference containing a nested column object with value', () => {
    const colRef: ColumnReference = { column: { value: 'user_id' } };
    expect(extractColumnName(colRef)).toBe('user_id');
});

it('resolves table ID when the table map only contains the unqualified table name', () => {
    const tableMap: Record<string, string> = { users: 'table-id-1' };
    expect(getTableIdWithSchemaSupport(tableMap, 'users')).toBe('table-id-1');
});

it('defaults unqualified table lookups to the public schema when another schema table exists first', () => {
    const customTable: TableLike = {
        id: 'table-custom',
        name: 'orders',
        schema: 'custom',
        columns: [],
        indexes: [],
    };
    const publicTable: TableLike = {
        id: 'table-public',
        name: 'orders',
        schema: 'public',
        columns: [],
        indexes: [],
    };

    const result = findTableWithSchemaSupport(
        [customTable, publicTable],
        'orders'
    );
    expect(result).toBe(publicTable);
});

it('resolves table ID with public schema prefix when looking up an unqualified table name', () => {
    const tableMap: Record<string, string> = {
        'public.users': 'table-id-users',
    };
    expect(getTableIdWithSchemaSupport(tableMap, 'users')).toBe(
        'table-id-users'
    );
});

it('extracts precision for column definitions with precision but without scale', () => {
    expect(getTypeArgs({ precision: 6 })).toEqual({ precision: 6 });
});

it('extracts column name from an expression object with a column reference type', () => {
    const colRef: ColumnReference = {
        expr: { type: 'column_ref', value: 'email' },
    };
    expect(extractColumnName(colRef)).toBe('email');
});
