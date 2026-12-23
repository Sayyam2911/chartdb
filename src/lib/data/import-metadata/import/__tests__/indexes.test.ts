import { expect, it } from 'vitest';
import { createIndexesFromMetadata } from '../indexes';
import type { DBField } from '@/lib/domain';
import type { AggregatedIndexInfo } from '../../metadata-types/index-info';

const createField = (id: string, name: string): DBField => ({
    id,
    name,
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: Date.now(),
});

const createAggregatedIndex = (
    overrides?: Partial<AggregatedIndexInfo>
): AggregatedIndexInfo => ({
    schema: 'public',
    table: 'users',
    name: 'idx_users',
    index_type: 'btree',
    unique: false,
    direction: 'asc',
    column_position: 1,
    columns: [{ name: 'col1', position: 1 }],
    ...overrides,
});

it('sorts composite index field IDs by defined column position', () => {
    const fields: DBField[] = [
        createField('field-id-1', 'col_first'),
        createField('field-id-2', 'col_second'),
    ];
    const aggregatedIndex = createAggregatedIndex({
        columns: [
            { name: 'col_second', position: 2 },
            { name: 'col_first', position: 1 },
        ],
    });

    const result = createIndexesFromMetadata({
        aggregatedIndexes: [aggregatedIndex],
        fields,
    });

    expect(result[0].fieldIds).toEqual(['field-id-1', 'field-id-2']);
});

it('interprets numeric uniqueness flag as boolean true for unique indexes', () => {
    const fields: DBField[] = [createField('field-id-1', 'col1')];
    const aggregatedIndex = createAggregatedIndex({
        unique: 1,
        columns: [{ name: 'col1', position: 1 }],
    });

    const result = createIndexesFromMetadata({
        aggregatedIndexes: [aggregatedIndex],
        fields,
    });

    expect(result[0].unique).toBe(true);
});

it('normalizes uppercase index type to lowercase', () => {
    const fields: DBField[] = [createField('field-id-1', 'col1')];
    const aggregatedIndex = createAggregatedIndex({
        index_type: 'BTREE',
        columns: [{ name: 'col1', position: 1 }],
    });

    const result = createIndexesFromMetadata({
        aggregatedIndexes: [aggregatedIndex],
        fields,
    });

    expect(result[0].type).toBe('btree');
});
