import { expect, it, vi } from 'vitest';
import { DatabaseType } from '@/lib/domain';
import { loadFromDatabaseMetadata } from '../index';
import type { DatabaseMetadata } from '../../metadata-types/database-metadata';

const createBaseMetadata = (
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

it('generates a primary key index for imported tables with a primary key', async () => {
    const metadata = createBaseMetadata({
        tables: [{ schema: 'public', table: 'users' }],
        columns: [
            {
                schema: 'public',
                table: 'users',
                name: 'id',
                ordinal_position: 1,
                type: 'integer',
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
        indexes: [],
    });

    const diagram = await loadFromDatabaseMetadata({
        databaseType: DatabaseType.POSTGRESQL,
        databaseMetadata: metadata,
    });

    const userTable = diagram.tables?.find((table) => table.name === 'users');
    expect(userTable).toBeDefined();
    expect(userTable?.indexes).toHaveLength(1);
    expect(userTable?.indexes[0].isPrimaryKey).toBe(true);
});

it('orders tables before views when sorting diagram tables', async () => {
    const metadata = createBaseMetadata({
        tables: [
            { schema: 'public', table: 'users' },
            { schema: 'public', table: 'accounts' },
        ],
        views: [{ schema: 'public', view_name: 'accounts' }],
    });

    const diagram = await loadFromDatabaseMetadata({
        databaseType: DatabaseType.POSTGRESQL,
        databaseMetadata: metadata,
    });

    const tableNames = diagram.tables?.map((table) => table.name);
    expect(tableNames).toEqual(['users', 'accounts']);
});

it('assigns auto-arranged positions to imported tables', async () => {
    const metadata = createBaseMetadata({
        tables: [
            { schema: 'public', table: 'users' },
            { schema: 'public', table: 'orders' },
        ],
        columns: [
            {
                schema: 'public',
                table: 'users',
                name: 'id',
                ordinal_position: 1,
                type: 'integer',
                nullable: false,
            },
            {
                schema: 'public',
                table: 'orders',
                name: 'id',
                ordinal_position: 1,
                type: 'integer',
                nullable: false,
            },
            {
                schema: 'public',
                table: 'orders',
                name: 'user_id',
                ordinal_position: 2,
                type: 'integer',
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
            {
                schema: 'public',
                table: 'orders',
                column: 'id',
                pk_def: 'PRIMARY KEY (id)',
            },
        ],
        fk_info: [
            {
                schema: 'public',
                table: 'orders',
                column: 'user_id',
                foreign_key_name: 'fk_orders_users',
                reference_schema: 'public',
                reference_table: 'users',
                reference_column: 'id',
                fk_def: 'FOREIGN KEY (user_id) REFERENCES users(id)',
            },
        ],
    });

    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
        const diagram = await loadFromDatabaseMetadata({
            databaseType: DatabaseType.POSTGRESQL,
            databaseMetadata: metadata,
        });

        const usersTable = diagram.tables?.find(
            (table) => table.name === 'users'
        );
        expect(usersTable).toBeDefined();
        expect(usersTable?.x).toBe(100);
        expect(usersTable?.y).toBe(100);
    } finally {
        randomSpy.mockRestore();
    }
});
