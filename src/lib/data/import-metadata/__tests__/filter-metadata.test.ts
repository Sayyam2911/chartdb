import { it, expect } from 'vitest';
import {
    filterMetadataByTables,
    type SelectedTable,
} from '../filter-metadata';
import type { DatabaseMetadata } from '../metadata-types/database-metadata';

const createBaseMetadata = (): DatabaseMetadata => ({
    database_name: 'test_db',
    version: '1.0.0',
    tables: [],
    views: [],
    columns: [],
    pk_info: [],
    indexes: [],
    fk_info: [],
});

it('should preserve foreign keys referencing a selected target table in a different schema even if the source table is unselected', () => {
    const metadata: DatabaseMetadata = {
        ...createBaseMetadata(),
        tables: [
            { schema: 'auth', table: 'users' },
            { schema: 'sales', table: 'orders' },
        ],
        fk_info: [
            {
                schema: 'sales',
                table: 'orders',
                column: 'user_id',
                foreign_key_name: 'fk_orders_user',
                reference_schema: 'auth',
                reference_table: 'users',
                reference_column: 'id',
                fk_def: 'FOREIGN KEY (user_id) REFERENCES auth.users(id)',
            },
        ],
    };

    const selectedTables: SelectedTable[] = [
        { schema: 'auth', table: 'users', type: 'table' },
    ];

    const result = filterMetadataByTables({ metadata, selectedTables });

    expect(result.fk_info).toHaveLength(1);
    expect(result.fk_info[0]?.foreign_key_name).toBe('fk_orders_user');
});

it('should include views that are explicitly selected with type view', () => {
    const metadata: DatabaseMetadata = {
        ...createBaseMetadata(),
        views: [
            {
                schema: 'public',
                view_name: 'user_summary',
            },
        ],
    };

    const selectedTables: SelectedTable[] = [
        { schema: 'public', table: 'user_summary', type: 'view' },
    ];

    const result = filterMetadataByTables({ metadata, selectedTables });

    expect(result.views).toHaveLength(1);
    expect(result.views[0]?.view_name).toBe('user_summary');
});

it('should exclude columns from unselected tables that share the same table name with a selected table in a different schema', () => {
    const metadata: DatabaseMetadata = {
        ...createBaseMetadata(),
        tables: [
            { schema: 'public', table: 'users' },
            { schema: 'audit', table: 'users' },
        ],
        columns: [
            {
                schema: 'public',
                table: 'users',
                name: 'id',
                type: 'integer',
                ordinal_position: 1,
                nullable: false,
            },
            {
                schema: 'audit',
                table: 'users',
                name: 'audit_log',
                type: 'text',
                ordinal_position: 1,
                nullable: true,
            },
        ],
    };

    const selectedTables: SelectedTable[] = [
        { schema: 'public', table: 'users', type: 'table' },
    ];

    const result = filterMetadataByTables({ metadata, selectedTables });

    expect(result.columns).toHaveLength(1);
    expect(result.columns[0]?.schema).toBe('public');
    expect(result.columns[0]?.name).toBe('id');
});
