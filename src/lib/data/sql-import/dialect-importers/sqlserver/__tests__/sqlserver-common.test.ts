import { expect, it } from 'vitest';
import {
    findTableWithSchemaSupport,
    getTableIdWithSchemaSupport,
    getTypeArgs,
} from '../sqlserver-common';

it('should prioritize dbo schema when finding an unqualified table reference', () => {
    const tables = [
        { id: 'table-audit', name: 'orders', schema: 'audit' },
        { id: 'table-dbo', name: 'orders', schema: 'dbo' },
    ];

    const result = findTableWithSchemaSupport(tables, 'orders');

    expect(result).toBeDefined();
    expect(result?.id).toBe('table-dbo');
    expect(result?.schema).toBe('dbo');
});

it('should extract both precision and scale when parsing column type arguments', () => {
    const definition = {
        dataType: 'decimal',
        precision: 18,
        scale: 4,
    };

    const result = getTypeArgs(definition);

    expect(result).toEqual({ precision: 18, scale: 4 });
});

it('should reuse the generated ID for repeated references to an uncreated table', () => {
    const tables: Array<{ id: string; name: string; schema?: string }> = [];
    const tableMap: Record<string, string> = {};

    const firstId = getTableIdWithSchemaSupport(tables, tableMap, 'customers');
    const secondId = getTableIdWithSchemaSupport(tables, tableMap, 'customers');

    expect(firstId).toBeTruthy();
    expect(secondId).toBe(firstId);
    expect(tableMap['customers']).toBe(firstId);
});

it('should resolve table ID for a specific non-default schema when a dbo table with the same name exists', () => {
    const tables = [
        { id: 'table-dbo', name: 'users', schema: 'dbo' },
        { id: 'table-auth', name: 'users', schema: 'auth' },
    ];
    const tableMap: Record<string, string> = {};

    const resultId = getTableIdWithSchemaSupport(
        tables,
        tableMap,
        'users',
        'auth'
    );

    expect(resultId).toBe('table-auth');
});

it('should generate distinct IDs for uncreated tables with the same name in different schemas', () => {
    const tables: Array<{ id: string; name: string; schema?: string }> = [];
    const tableMap: Record<string, string> = {};

    const salesOrdersId = getTableIdWithSchemaSupport(
        tables,
        tableMap,
        'orders',
        'sales'
    );
    const archiveOrdersId = getTableIdWithSchemaSupport(
        tables,
        tableMap,
        'orders',
        'archive'
    );

    expect(salesOrdersId).not.toBe(archiveOrdersId);
    expect(tableMap['sales.orders']).toBe(salesOrdersId);
    expect(tableMap['archive.orders']).toBe(archiveOrdersId);
});

it('should return undefined when column definition has no length, precision, or scale', () => {
    const definition = {
        dataType: 'datetime',
    };

    const result = getTypeArgs(definition);

    expect(result).toBeUndefined();
});
