import { it, expect } from 'vitest';
import {
    findTableWithSchemaSupport,
    extractColumnName,
    type ColumnReference,
    getTypeArgs,
    parserOpts,
} from '../oracle-common';

it('finds table when schema name in lookup matches lowercase schema in tables list', () => {
    const tables = [{ id: '1', name: 'USERS', schema: 'hr' }];
    const result = findTableWithSchemaSupport(tables, 'USERS', 'HR');
    expect(result).toEqual({ id: '1', name: 'USERS', schema: 'hr' });
});

it('prioritizes table without schema over table with schema when no schema is provided', () => {
    const tables = [
        { id: 'table-scoped', name: 'ACCOUNTS', schema: 'FINANCE' },
        { id: 'table-unscoped', name: 'ACCOUNTS' },
    ];
    const result = findTableWithSchemaSupport(tables, 'ACCOUNTS');
    expect(result).toEqual({ id: 'table-unscoped', name: 'ACCOUNTS' });
});

it('extracts unquoted column name from an AST column reference with double quotes', () => {
    const columnRef: ColumnReference = {
        type: 'column_ref',
        column: '"ACCOUNT_ID"',
    };
    const result = extractColumnName(columnRef);
    expect(result).toBe('ACCOUNT_ID');
});

it('returns undefined when column definition does not specify length, precision, or scale', () => {
    const result = getTypeArgs({ dataType: 'DATE' });
    expect(result).toBeUndefined();
});

it('preserves distinct scale value when both precision and scale are specified', () => {
    const result = getTypeArgs({
        dataType: 'NUMBER',
        precision: 10,
        scale: 2,
    });
    expect(result).toEqual({ precision: 10, scale: 2 });
});

it('sets the parser database dialect option to plsql', () => {
    expect(parserOpts.database).toBe('plsql');
});
