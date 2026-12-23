import { it, expect } from 'vitest';
import { exportBaseSQL, exportSQL } from '../export-sql-script';
import { generateCacheKey, setInCache } from '../export-sql-cache';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';

it('preserves closing parenthesis when stripping PostgreSQL type cast from default value', () => {
    const diagram: Diagram = {
        id: 'diag-1',
        name: 'Type Cast Default Test',
        databaseType: DatabaseType.POSTGRESQL,
        tables: [
            {
                id: 'table-1',
                name: 'articles',
                schema: '',
                fields: [
                    {
                        id: 'field-1',
                        name: 'id',
                        type: { id: 'uuid', name: 'uuid' },
                        primaryKey: true,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                    {
                        id: 'field-2',
                        name: 'status',
                        type: { id: 'varchar', name: 'varchar' },
                        primaryKey: false,
                        unique: false,
                        nullable: false,
                        default: "('draft'::text)",
                        createdAt: 1000,
                    },
                ],
                indexes: [],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
                order: 0,
            },
        ],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const sql = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.POSTGRESQL,
        isDBMLFlow: true,
    });

    expect(sql).toContain("DEFAULT ('draft')");
});

it('expands smaller target foreign key field to match larger source field data type', () => {
    const diagram: Diagram = {
        id: 'diag-fk',
        name: 'FK Alignment Test',
        databaseType: DatabaseType.GENERIC,
        tables: [
            {
                id: 'table-users',
                name: 'users',
                schema: '',
                fields: [
                    {
                        id: 'field-user-id',
                        name: 'id',
                        type: { id: 'bigint', name: 'bigint' },
                        primaryKey: true,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                ],
                indexes: [],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
            },
            {
                id: 'table-orders',
                name: 'orders',
                schema: '',
                fields: [
                    {
                        id: 'field-order-user-id',
                        name: 'user_id',
                        type: { id: 'integer', name: 'integer' },
                        primaryKey: false,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                ],
                indexes: [],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
            },
        ],
        relationships: [
            {
                id: 'rel-orders-users',
                name: 'fk_orders_users',
                sourceTableId: 'table-users',
                sourceFieldId: 'field-user-id',
                targetTableId: 'table-orders',
                targetFieldId: 'field-order-user-id',
                sourceCardinality: 'one',
                targetCardinality: 'many',
                createdAt: 1000,
            },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const sql = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.POSTGRESQL,
        isDBMLFlow: true,
    });

    expect(sql).toContain('"user_id" bigint');
    expect(sql).not.toContain('"user_id" integer');
});

it('formats lowercase SQL keyword default values without quotes', () => {
    const diagram: Diagram = {
        id: 'diag-default-keyword',
        name: 'Default Keyword Test',
        databaseType: DatabaseType.POSTGRESQL,
        tables: [
            {
                id: 'table-events',
                name: 'events',
                schema: '',
                fields: [
                    {
                        id: 'field-created-at',
                        name: 'created_at',
                        type: { id: 'timestamp', name: 'timestamp' },
                        primaryKey: false,
                        unique: false,
                        nullable: false,
                        default: 'current_timestamp',
                        createdAt: 1000,
                    },
                ],
                indexes: [],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
            },
        ],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const sql = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.POSTGRESQL,
        isDBMLFlow: true,
    });

    expect(sql).toContain('DEFAULT current_timestamp');
    expect(sql).not.toContain("DEFAULT 'current_timestamp'");
});

it('exports check constraints when target database supports them even if diagram dialect does not', () => {
    const diagram: Diagram = {
        id: 'diag-check-constraint',
        name: 'Check Constraint Test',
        databaseType: DatabaseType.GENERIC,
        tables: [
            {
                id: 'table-products',
                name: 'products',
                schema: '',
                fields: [
                    {
                        id: 'field-price',
                        name: 'price',
                        type: { id: 'numeric', name: 'numeric' },
                        primaryKey: false,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                ],
                indexes: [],
                checkConstraints: [
                    {
                        id: 'chk-positive-price',
                        expression: 'price > 0',
                        createdAt: 1000,
                    },
                ],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
            },
        ],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const sql = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.POSTGRESQL,
    });

    expect(sql).toContain('CHECK (price > 0)');
});

it('uses target database type to look up cached SQL export across dialects', async () => {
    localStorage.clear();
    const diagram: Diagram = {
        id: 'diag-cache-key',
        name: 'Cache Key Dialect Test',
        databaseType: DatabaseType.GENERIC,
        tables: [
            {
                id: 'table-cache',
                name: 'items',
                schema: '',
                fields: [
                    {
                        id: 'field-item-id',
                        name: 'id',
                        type: { id: 'integer', name: 'integer' },
                        primaryKey: true,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                ],
                indexes: [],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
            },
        ],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const sqlScript = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.MYSQL,
    });

    const targetKey = await generateCacheKey(DatabaseType.MYSQL, sqlScript);
    const sourceKey = await generateCacheKey(DatabaseType.GENERIC, sqlScript);

    setInCache(targetKey, '-- cached mysql script');
    setInCache(sourceKey, '-- cached generic script');

    const result = await exportSQL(diagram, DatabaseType.MYSQL);

    expect(result).toBe('-- cached mysql script');
});

it('excludes table definitions when exporting only relationships for MySQL', () => {
    const diagram: Diagram = {
        id: 'diag-mysql-only-rels',
        name: 'MySQL Only Relationships Test',
        databaseType: DatabaseType.MYSQL,
        tables: [
            {
                id: 'table-users',
                name: 'users',
                schema: '',
                fields: [
                    {
                        id: 'field-user-id',
                        name: 'id',
                        type: { id: 'bigint', name: 'bigint' },
                        primaryKey: true,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                ],
                indexes: [],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
            },
            {
                id: 'table-orders',
                name: 'orders',
                schema: '',
                fields: [
                    {
                        id: 'field-order-id',
                        name: 'id',
                        type: { id: 'bigint', name: 'bigint' },
                        primaryKey: true,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                    {
                        id: 'field-order-user-id',
                        name: 'user_id',
                        type: { id: 'bigint', name: 'bigint' },
                        primaryKey: false,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                ],
                indexes: [],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
            },
        ],
        relationships: [
            {
                id: 'rel-orders-users',
                name: 'fk_orders_users',
                sourceTableId: 'table-users',
                sourceFieldId: 'field-user-id',
                targetTableId: 'table-orders',
                targetFieldId: 'field-order-user-id',
                sourceCardinality: 'one',
                targetCardinality: 'many',
                createdAt: 1000,
            },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const sql = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.MYSQL,
        onlyRelationships: true,
    });

    expect(sql).toContain('FOREIGN KEY');
    expect(sql).not.toContain('CREATE TABLE');
});

it('preserves composite indexes containing primary key columns alongside additional fields', () => {
    const diagram: Diagram = {
        id: 'diag-composite-idx',
        name: 'Composite Index Test',
        databaseType: DatabaseType.GENERIC,
        tables: [
            {
                id: 'table-logs',
                name: 'logs',
                schema: '',
                fields: [
                    {
                        id: 'field-log-id',
                        name: 'id',
                        type: { id: 'bigint', name: 'bigint' },
                        primaryKey: true,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                    {
                        id: 'field-created-at',
                        name: 'created_at',
                        type: { id: 'timestamp', name: 'timestamp' },
                        primaryKey: false,
                        unique: false,
                        nullable: false,
                        createdAt: 1000,
                    },
                ],
                indexes: [
                    {
                        id: 'idx-id-created',
                        name: 'idx_logs_id_created',
                        unique: false,
                        fieldIds: ['field-log-id', 'field-created-at'],
                        createdAt: 1000,
                        isPrimaryKey: false,
                    },
                ],
                x: 0,
                y: 0,
                color: '#3b82f6',
                isView: false,
                createdAt: 1000,
            },
        ],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const sql = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.POSTGRESQL,
    });

    expect(sql).toContain(
        'CREATE INDEX idx_logs_id_created ON logs (id, created_at);'
    );
});
