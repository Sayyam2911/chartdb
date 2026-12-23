import { it, expect } from 'vitest';
import { filterMetadataByTables } from '../filter-metadata';
import type { DatabaseMetadata } from '../metadata-types/database-metadata';

function createMetadata(
    overrides: Partial<DatabaseMetadata> = {}
): DatabaseMetadata {
    return {
        database_name: 'test_db',
        version: '1.0',
        tables: [],
        views: [],
        columns: [],
        pk_info: [],
        indexes: [],
        fk_info: [],
        ...overrides,
    };
}

it('should retain columns belonging to selected views when column names differ from the view name', () => {
    const metadata = createMetadata({
        views: [
            {
                schema: 'public',
                view_name: 'customer_summary',
            },
        ],
        columns: [
            {
                schema: 'public',
                table: 'customer_summary',
                name: 'id',
                type: 'integer',
                ordinal_position: 1,
                nullable: false,
            },
            {
                schema: 'public',
                table: 'customer_summary',
                name: 'total',
                type: 'numeric',
                ordinal_position: 2,
                nullable: true,
            },
        ],
    });

    const result = filterMetadataByTables({
        metadata,
        selectedTables: [
            {
                schema: 'public',
                table: 'customer_summary',
                type: 'view',
            },
        ],
    });

    expect(result.columns).toHaveLength(2);
    expect(result.columns.map((c) => c.name)).toEqual(['id', 'total']);
});

it('should match and retain tables with null schema when selected with null schema', () => {
    const metadata = createMetadata({
        tables: [
            {
                schema: null as unknown as string,
                table: 'users',
            },
        ],
    });

    const result = filterMetadataByTables({
        metadata,
        selectedTables: [
            {
                schema: null,
                table: 'users',
                type: 'table',
            },
        ],
    });

    expect(result.tables).toHaveLength(1);
    expect(result.tables[0]?.table).toBe('users');
});

it('should retain foreign keys referencing a selected table even when the source table is unselected', () => {
    const metadata = createMetadata({
        tables: [
            {
                schema: 'public',
                table: 'orders',
            },
            {
                schema: 'public',
                table: 'users',
            },
        ],
        fk_info: [
            {
                schema: 'public',
                table: 'orders',
                column: 'user_id',
                foreign_key_name: 'fk_orders_user_id',
                reference_schema: 'public',
                reference_table: 'users',
                reference_column: 'id',
                fk_def: 'FOREIGN KEY (user_id) REFERENCES users(id)',
            },
        ],
    });

    const result = filterMetadataByTables({
        metadata,
        selectedTables: [
            {
                schema: 'public',
                table: 'users',
                type: 'table',
            },
        ],
    });

    expect(result.fk_info).toHaveLength(1);
    expect(result.fk_info[0]?.foreign_key_name).toBe('fk_orders_user_id');
});

it('should retain foreign keys referencing a selected table when reference schema has leading or trailing spaces', () => {
    const metadata = createMetadata({
        tables: [
            {
                schema: ' auth ',
                table: 'roles',
            },
        ],
        fk_info: [
            {
                schema: 'public',
                table: 'users',
                column: 'role_id',
                foreign_key_name: 'fk_users_role_id',
                reference_schema: ' auth ',
                reference_table: 'roles',
                reference_column: 'id',
                fk_def: 'FOREIGN KEY (role_id) REFERENCES roles(id)',
            },
        ],
    });

    const result = filterMetadataByTables({
        metadata,
        selectedTables: [
            {
                schema: 'auth',
                table: 'roles',
                type: 'table',
            },
        ],
    });

    expect(result.fk_info).toHaveLength(1);
    expect(result.fk_info[0]?.foreign_key_name).toBe('fk_users_role_id');
});
