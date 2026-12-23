import { it, expect } from 'vitest';
import {
    IndexInfoSchema,
    createAggregatedIndexes,
    type IndexInfo,
} from '../index-info';
import type { TableInfo } from '../table-info';

it('validates index metadata with numeric uniqueness flags', () => {
    const rawIndex = {
        schema: 'public',
        table: 'users',
        name: 'idx_users_email',
        column: 'email',
        index_type: 'BTREE',
        cardinality: null,
        size: null,
        unique: 1,
        direction: 'ASC',
        column_position: 1,
    };

    const parsed = IndexInfoSchema.parse(rawIndex);

    expect(parsed.unique).toBe(1);
});

it('creates separate aggregated indexes when identical index names exist across different schemas', () => {
    const tableInfo: TableInfo = {
        schema: 'public',
        table: 'records',
    };
    const tableIndexes: IndexInfo[] = [
        {
            schema: 'tenant_a',
            table: 'records',
            name: 'idx_status',
            column: 'status',
            index_type: 'BTREE',
            unique: false,
            direction: 'ASC',
            column_position: 1,
        },
        {
            schema: 'tenant_b',
            table: 'records',
            name: 'idx_status',
            column: 'status',
            index_type: 'BTREE',
            unique: false,
            direction: 'ASC',
            column_position: 1,
        },
    ];

    const aggregated = createAggregatedIndexes({ tableInfo, tableIndexes });

    expect(aggregated).toHaveLength(2);
    expect(aggregated.map((idx) => idx.schema)).toEqual([
        'tenant_a',
        'tenant_b',
    ]);
    expect(aggregated[0].columns).toEqual([{ name: 'status', position: 1 }]);
    expect(aggregated[1].columns).toEqual([{ name: 'status', position: 1 }]);
});
