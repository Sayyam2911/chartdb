import { it, expect } from 'vitest';
import {
    reduceFilter,
    spreadFilterTables,
    type DiagramFilter,
    type FilterTableInfo,
} from '../diagram-filter';

it('preserves existing schema IDs when consolidating tables of another complete schema into schema filter', () => {
    const tables: FilterTableInfo[] = [
        { id: 't1', schemaId: 's1' },
        { id: 't2', schemaId: 's2' },
        { id: 't3', schemaId: 's3' },
    ];
    const filter: DiagramFilter = {
        schemaIds: ['s1'],
        tableIds: ['t2'],
    };

    const result = reduceFilter(filter, tables, {
        databaseWithSchemas: true,
    });

    expect(result).toEqual({
        schemaIds: ['s1', 's2'],
        tableIds: undefined,
    });
});

it('preserves an empty tableIds filter when expanding filter tables instead of showing all tables', () => {
    const tables: FilterTableInfo[] = [
        { id: 't1', schemaId: 's1' },
        { id: 't2', schemaId: 's1' },
    ];
    const filter: DiagramFilter = {
        tableIds: [],
    };

    const result = spreadFilterTables(filter, tables);

    expect(result).toEqual({
        tableIds: [],
    });
});

it('includes tables matching schemaIds by schemaId when expanding filter tables', () => {
    const tables: FilterTableInfo[] = [
        { id: 't1', schemaId: 'schema-uuid-1', schema: 'public' },
        { id: 't2', schemaId: 'schema-uuid-2', schema: 'auth' },
    ];
    const filter: DiagramFilter = {
        schemaIds: ['schema-uuid-1'],
    };

    const result = spreadFilterTables(filter, tables);

    expect(result).toEqual({
        tableIds: ['t1'],
    });
});

it('sets tableIds to undefined when all specified tables belong to schemas in schemaIds', () => {
    const tables: FilterTableInfo[] = [
        { id: 't1', schemaId: 's1' },
        { id: 't2', schemaId: 's1' },
        { id: 't3', schemaId: 's2' },
    ];
    const filter: DiagramFilter = {
        schemaIds: ['s1'],
        tableIds: ['t1'],
    };

    const result = reduceFilter(filter, tables, {
        databaseWithSchemas: true,
    });

    expect(result).toEqual({
        schemaIds: ['s1'],
        tableIds: undefined,
    });
});

it('does not clear table filter when duplicate table IDs match total table count in database without schemas', () => {
    const tables: FilterTableInfo[] = [{ id: 't1' }, { id: 't2' }];
    const filter: DiagramFilter = {
        tableIds: ['t1', 't1'],
    };

    const result = reduceFilter(filter, tables, {
        databaseWithSchemas: false,
    });

    expect(result).toEqual({
        schemaIds: undefined,
        tableIds: ['t1'],
    });
});

it('retains remaining individual tables when one complete schema is consolidated into schemaIds', () => {
    const tables: FilterTableInfo[] = [
        { id: 't1', schemaId: 's1' },
        { id: 't2', schemaId: 's2' },
        { id: 't3', schemaId: 's2' },
    ];
    const filter: DiagramFilter = {
        tableIds: ['t1', 't2'],
    };

    const result = reduceFilter(filter, tables, {
        databaseWithSchemas: true,
    });

    expect(result).toEqual({
        schemaIds: ['s1'],
        tableIds: ['t2'],
    });
});
