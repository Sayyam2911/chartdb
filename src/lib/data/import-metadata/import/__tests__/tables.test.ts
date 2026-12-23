import { it, expect } from 'vitest';
import {
    decodeViewDefinition,
    createTablesFromMetadata,
} from '@/lib/data/import-metadata/import/tables';
import { DatabaseType } from '@/lib/domain';
import { materializedViewColor } from '@/lib/colors';
import type { DatabaseMetadata } from '@/lib/data/import-metadata/metadata-types/database-metadata';

const createDefaultMetadata = (
    overrides?: Partial<DatabaseMetadata>
): DatabaseMetadata => ({
    database_name: 'test_db',
    version: '1.0',
    fk_info: [],
    pk_info: [],
    columns: [],
    indexes: [],
    tables: [],
    views: [],
    ...overrides,
});

it('decodes SQL Server view definition from base64 UTF-16LE encoded string', () => {
    const originalText = 'CREATE VIEW test_view AS SELECT 1';
    const utf16leBase64 = Buffer.from(originalText, 'utf16le').toString(
        'base64'
    );

    const result = decodeViewDefinition(DatabaseType.SQL_SERVER, utf16leBase64);

    expect(result).toBe(originalText);
});

it('assigns materialized view color to materialized views', () => {
    const viewDefinition = Buffer.from(
        'CREATE MATERIALIZED VIEW sales_summary AS SELECT 1',
        'utf8'
    ).toString('base64');

    const metadata = createDefaultMetadata({
        tables: [
            {
                schema: 'public',
                table: 'sales_summary',
            },
        ],
        views: [
            {
                schema: 'public',
                view_name: 'sales_summary',
                view_definition: viewDefinition,
            },
        ],
    });

    const tables = createTablesFromMetadata({
        databaseMetadata: metadata,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(tables).toHaveLength(1);
    expect(tables[0].isMaterializedView).toBe(true);
    expect(tables[0].color).toBe(materializedViewColor);
});

it('matches composite primary key index when index column order is not alphabetical', () => {
    const metadata = createDefaultMetadata({
        tables: [
            {
                schema: 'public',
                table: 'user_roles',
            },
        ],
        columns: [
            {
                schema: 'public',
                table: 'user_roles',
                name: 'user_id',
                type: 'integer',
                ordinal_position: 1,
                nullable: false,
            },
            {
                schema: 'public',
                table: 'user_roles',
                name: 'account_id',
                type: 'integer',
                ordinal_position: 2,
                nullable: false,
            },
        ],
        pk_info: [
            {
                schema: 'public',
                table: 'user_roles',
                column: 'user_id',
                pk_def: 'PRIMARY KEY (user_id, account_id)',
            },
            {
                schema: 'public',
                table: 'user_roles',
                column: 'account_id',
                pk_def: 'PRIMARY KEY (user_id, account_id)',
            },
        ],
        indexes: [
            {
                schema: 'public',
                table: 'user_roles',
                name: 'pk_user_roles',
                column: 'user_id',
                index_type: 'btree',
                unique: true,
                direction: 'asc',
                column_position: 1,
            },
            {
                schema: 'public',
                table: 'user_roles',
                name: 'pk_user_roles',
                column: 'account_id',
                index_type: 'btree',
                unique: true,
                direction: 'asc',
                column_position: 2,
            },
        ],
    });

    const tables = createTablesFromMetadata({
        databaseMetadata: metadata,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(tables).toHaveLength(1);
    const pkIndex = tables[0].indexes.find((idx) => idx.isPrimaryKey);
    expect(pkIndex).toBeDefined();
    expect(pkIndex?.name).toBe('pk_user_roles');
});

it('attaches check constraints to tables matching composite table key', () => {
    const metadata = createDefaultMetadata({
        tables: [
            {
                schema: 'public',
                table: 'users',
            },
        ],
        check_constraints: [
            {
                schema: 'public',
                table: 'users',
                expression: 'age >= 18',
            },
        ],
    });

    const tables = createTablesFromMetadata({
        databaseMetadata: metadata,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(tables).toHaveLength(1);
    expect(tables[0].checkConstraints).toBeDefined();
    expect(tables[0].checkConstraints).toHaveLength(1);
    expect(tables[0].checkConstraints?.[0].expression).toBe('age >= 18');
});

it('normalizes table schema names to domain schema format', () => {
    const metadata = createDefaultMetadata({
        tables: [
            {
                schema: '  analytics  ',
                table: 'events',
            },
        ],
    });

    const tables = createTablesFromMetadata({
        databaseMetadata: metadata,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(tables).toHaveLength(1);
    expect(tables[0].schema).toBe('analytics');
});

it('stores field IDs in composite primary key index fieldIds', () => {
    const metadata = createDefaultMetadata({
        tables: [
            {
                schema: 'public',
                table: 'order_items',
            },
        ],
        columns: [
            {
                schema: 'public',
                table: 'order_items',
                name: 'order_id',
                type: 'integer',
                ordinal_position: 1,
                nullable: false,
            },
            {
                schema: 'public',
                table: 'order_items',
                name: 'product_id',
                type: 'integer',
                ordinal_position: 2,
                nullable: false,
            },
        ],
        pk_info: [
            {
                schema: 'public',
                table: 'order_items',
                column: 'order_id',
                pk_def: 'PRIMARY KEY (order_id, product_id)',
            },
            {
                schema: 'public',
                table: 'order_items',
                column: 'product_id',
                pk_def: 'PRIMARY KEY (order_id, product_id)',
            },
        ],
        indexes: [
            {
                schema: 'public',
                table: 'order_items',
                name: 'pk_order_items',
                column: 'order_id',
                index_type: 'btree',
                unique: true,
                direction: 'asc',
                column_position: 1,
            },
            {
                schema: 'public',
                table: 'order_items',
                name: 'pk_order_items',
                column: 'product_id',
                index_type: 'btree',
                unique: true,
                direction: 'asc',
                column_position: 2,
            },
        ],
    });

    const tables = createTablesFromMetadata({
        databaseMetadata: metadata,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(tables).toHaveLength(1);
    const pkIndex = tables[0].indexes.find((idx) => idx.isPrimaryKey);
    expect(pkIndex).toBeDefined();

    const orderIdField = tables[0].fields.find((f) => f.name === 'order_id');
    const productIdField = tables[0].fields.find(
        (f) => f.name === 'product_id'
    );

    expect(orderIdField).toBeDefined();
    expect(productIdField).toBeDefined();
    expect(pkIndex?.fieldIds).toEqual([orderIdField?.id, productIdField?.id]);
    expect(pkIndex?.fieldIds).not.toContain('order_id');
    expect(pkIndex?.fieldIds).not.toContain('product_id');
});

it('does not mark columns as primary keys when only another table defines that column as primary key', () => {
    const metadata = createDefaultMetadata({
        tables: [
            {
                schema: 'public',
                table: 'users',
            },
            {
                schema: 'public',
                table: 'events',
            },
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
                schema: 'public',
                table: 'events',
                name: 'id',
                type: 'integer',
                ordinal_position: 1,
                nullable: false,
            },
        ],
        pk_info: [
            {
                schema: 'public',
                table: 'users',
                column: 'id',
                pk_def: 'PRIMARY KEY (id)',
            },
        ],
    });

    const tables = createTablesFromMetadata({
        databaseMetadata: metadata,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(tables).toHaveLength(2);

    const usersTable = tables.find((t) => t.name === 'users');
    const eventsTable = tables.find((t) => t.name === 'events');

    expect(usersTable).toBeDefined();
    expect(eventsTable).toBeDefined();

    const usersIdField = usersTable?.fields.find((f) => f.name === 'id');
    const eventsIdField = eventsTable?.fields.find((f) => f.name === 'id');

    expect(usersIdField?.primaryKey).toBe(true);
    expect(eventsIdField?.primaryKey).toBe(false);
});
