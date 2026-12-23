import { it, expect } from 'vitest';
import { createFieldsFromMetadata } from '../fields';
import { DatabaseType } from '@/lib/domain';
import type { ColumnInfo } from '../../metadata-types/column-info';
import type { TableInfo } from '../../metadata-types/table-info';
import type { AggregatedIndexInfo } from '../../metadata-types/index-info';

const defaultTableInfo: TableInfo = {
    schema: 'public',
    table: 'users',
};

const createColumn = (overrides: Partial<ColumnInfo> = {}): ColumnInfo => ({
    schema: 'public',
    table: 'users',
    name: 'col',
    type: 'integer',
    ordinal_position: 1,
    nullable: true,
    character_maximum_length: null,
    precision: null,
    default: null,
    collation: null,
    comment: null,
    is_identity: null,
    is_array: null,
    ...overrides,
});

it('sets field scale to fractional scale rather than precision', () => {
    const fields = createFieldsFromMetadata({
        tableColumns: [
            createColumn({
                name: 'balance',
                type: 'decimal',
                ordinal_position: 1,
                precision: {
                    precision: 12,
                    scale: 4,
                },
            }),
        ],
        tableInfo: defaultTableInfo,
        tablePrimaryKeys: [],
        aggregatedIndexes: [],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(fields).toHaveLength(1);
    expect(fields[0].precision).toBe(12);
    expect(fields[0].scale).toBe(4);
});

it('does not mark columns as unique when they belong to a composite unique index', () => {
    const compositeIndex: AggregatedIndexInfo = {
        schema: 'public',
        table: 'users',
        name: 'idx_users_tenant_email_unique',
        index_type: 'btree',
        unique: true,
        direction: 'asc',
        column_position: 1,
        columns: [
            { name: 'tenant_id', position: 1 },
            { name: 'email', position: 2 },
        ],
    };

    const fields = createFieldsFromMetadata({
        tableColumns: [
            createColumn({
                name: 'tenant_id',
                type: 'uuid',
                ordinal_position: 1,
            }),
            createColumn({
                name: 'email',
                type: 'varchar',
                ordinal_position: 2,
            }),
        ],
        tableInfo: defaultTableInfo,
        tablePrimaryKeys: [],
        aggregatedIndexes: [compositeIndex],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(fields).toHaveLength(2);
    expect(fields[0].unique).toBe(false);
    expect(fields[1].unique).toBe(false);
});

it('orders fields by column ordinal position regardless of input order', () => {
    const fields = createFieldsFromMetadata({
        tableColumns: [
            createColumn({
                name: 'third_column',
                type: 'varchar',
                ordinal_position: 3,
            }),
            createColumn({
                name: 'first_column',
                type: 'integer',
                ordinal_position: 1,
            }),
            createColumn({
                name: 'second_column',
                type: 'boolean',
                ordinal_position: 2,
            }),
        ],
        tableInfo: defaultTableInfo,
        tablePrimaryKeys: [],
        aggregatedIndexes: [],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(fields.map((f) => f.name)).toEqual([
        'first_column',
        'second_column',
        'third_column',
    ]);
});

it('marks columns with numeric nullability flag 1 as nullable', () => {
    const fields = createFieldsFromMetadata({
        tableColumns: [
            createColumn({
                name: 'description',
                type: 'text',
                nullable: 1,
            }),
        ],
        tableInfo: defaultTableInfo,
        tablePrimaryKeys: [],
        aggregatedIndexes: [],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(fields).toHaveLength(1);
    expect(fields[0].nullable).toBe(true);
});

it('preserves the first definition when duplicate column names appear in metadata', () => {
    const fields = createFieldsFromMetadata({
        tableColumns: [
            createColumn({
                name: 'status',
                type: 'varchar',
                ordinal_position: 1,
            }),
            createColumn({
                name: 'status',
                type: 'integer',
                ordinal_position: 2,
            }),
        ],
        tableInfo: defaultTableInfo,
        tablePrimaryKeys: [],
        aggregatedIndexes: [],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(fields).toHaveLength(1);
    expect(fields[0].type.name).toBe('varchar');
});

it('recognizes primary key columns when metadata column names contain surrounding whitespace', () => {
    const fields = createFieldsFromMetadata({
        tableColumns: [
            createColumn({
                name: 'id',
                type: 'integer',
                ordinal_position: 1,
            }),
        ],
        tableInfo: defaultTableInfo,
        tablePrimaryKeys: [
            {
                schema: 'public',
                table: 'users',
                column: '  id  ',
                pk_def: 'PRIMARY KEY (id)',
            },
        ],
        aggregatedIndexes: [],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(fields).toHaveLength(1);
    expect(fields[0].primaryKey).toBe(true);
});
