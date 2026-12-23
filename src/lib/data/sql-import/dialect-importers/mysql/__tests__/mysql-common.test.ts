import { it, expect } from 'vitest';
import {
    extractColumnName,
    findTableWithSchemaSupport,
    getTableIdWithSchemaSupport,
    getTypeArgs,
    type TableLike,
} from '../mysql-common';

it('resolves table ID using schema and table name prefix', () => {
    const tableMap = {
        'analytics.events': 'tbl_events_123',
    };

    const result = getTableIdWithSchemaSupport(tableMap, 'events', 'analytics');

    expect(result).toBe('tbl_events_123');
});

it('extracts precision and scale type arguments from column definition', () => {
    const definition = {
        precision: 10,
        scale: 2,
    };

    const result = getTypeArgs(definition);

    expect(result).toEqual({ precision: 10, scale: 2 });
});

it('finds a table by name when schema is not specified on the table', () => {
    const table: TableLike = {
        id: 'tbl_users_1',
        name: 'users',
        columns: [],
        indexes: [],
    };

    const result = findTableWithSchemaSupport([table], 'users');

    expect(result).toBe(table);
});

it('resolves table ID for a custom schema when both public and custom schemas contain the table', () => {
    const tableMap = {
        'public.users': 'tbl_public_users',
        'custom.users': 'tbl_custom_users',
    };

    const result = getTableIdWithSchemaSupport(tableMap, 'users', 'custom');

    expect(result).toBe('tbl_custom_users');
});

it('prioritizes public schema table when schema is not specified in lookup', () => {
    const otherTable: TableLike = {
        id: 'tbl_other',
        name: 'items',
        schema: 'other',
        columns: [],
        indexes: [],
    };
    const publicTable: TableLike = {
        id: 'tbl_public',
        name: 'items',
        schema: 'public',
        columns: [],
        indexes: [],
    };

    const result = findTableWithSchemaSupport(
        [otherTable, publicTable],
        'items'
    );

    expect(result).toBe(publicTable);
});

it('extracts column name from an object with a direct value property', () => {
    const columnRef = {
        value: 'status',
    };

    const result = extractColumnName(columnRef);

    expect(result).toBe('status');
});
