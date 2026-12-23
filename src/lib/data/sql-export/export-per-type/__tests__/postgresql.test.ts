import { it, expect } from 'vitest';
import { exportPostgreSQL } from '../postgresql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBIndex } from '@/lib/domain/db-index';
import { DBCustomTypeKind } from '@/lib/domain/db-custom-type';

const createField = (overrides: Partial<DBField>): DBField => ({
    id: 'field-1',
    name: 'field',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: Date.now(),
    ...overrides,
});

const createTable = (overrides: Partial<DBTable>): DBTable => ({
    id: 'table-1',
    name: 'table',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: Date.now(),
    ...overrides,
});

const createIndex = (overrides: Partial<DBIndex>): DBIndex => ({
    id: 'index-1',
    name: 'idx_test',
    unique: false,
    fieldIds: [],
    createdAt: Date.now(),
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: 'diagram-1',
    name: 'diagram',
    databaseType: DatabaseType.POSTGRESQL,
    tables: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

it('exports auto-incrementing bigint columns as bigserial in PostgreSQL', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'users',
                fields: [
                    createField({
                        name: 'id',
                        type: { id: 'bigint', name: 'bigint' },
                        increment: true,
                        nullable: false,
                    }),
                ],
            }),
        ],
    });

    const sql = exportPostgreSQL({ diagram });
    expect(sql).toContain('"id" bigserial NOT NULL');
});

it('exports numeric columns with precision and scale in correct order in PostgreSQL', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'products',
                fields: [
                    createField({
                        name: 'price',
                        type: { id: 'numeric', name: 'numeric' },
                        precision: 10,
                        scale: 2,
                    }),
                ],
            }),
        ],
    });

    const sql = exportPostgreSQL({ diagram });
    expect(sql).toContain('"price" numeric(10, 2)');
});

it('exports custom types with schema qualification in PostgreSQL', () => {
    const diagram = createDiagram({
        customTypes: [
            {
                id: 'custom-type-1',
                schema: 'billing',
                name: 'invoice_status',
                kind: DBCustomTypeKind.enum,
                values: ['pending', 'paid', 'cancelled'],
            },
        ],
    });

    const sql = exportPostgreSQL({ diagram });
    expect(sql).toContain(
        "CREATE TYPE \"billing\".\"invoice_status\" AS ENUM ('pending', 'paid', 'cancelled');"
    );
});

it('preserves composite index field order when it differs from table column order in PostgreSQL', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'events',
                fields: [
                    createField({
                        id: 'field-created-at',
                        name: 'created_at',
                        type: { id: 'timestamp', name: 'timestamp' },
                    }),
                    createField({
                        id: 'field-status',
                        name: 'status',
                        type: { id: 'text', name: 'text' },
                    }),
                ],
                indexes: [
                    createIndex({
                        name: 'status_created_at_idx',
                        fieldIds: ['field-status', 'field-created-at'],
                    }),
                ],
            }),
        ],
    });

    const sql = exportPostgreSQL({ diagram });
    expect(sql).toContain(
        'CREATE INDEX "events_status_created_at_idx" ON "events" ("status", "created_at");'
    );
});

it('exports array columns with character maximum length modifier in PostgreSQL', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'posts',
                fields: [
                    createField({
                        name: 'tags',
                        type: { id: 'varchar', name: 'varchar' },
                        characterMaximumLength: '255',
                        isArray: true,
                    }),
                ],
            }),
        ],
    });

    const sql = exportPostgreSQL({ diagram });
    expect(sql).toContain('"tags" varchar(255)[]');
});

it('uses index name when combined table and index identifier exceeds limit in PostgreSQL', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'orders',
                fields: [
                    createField({
                        id: 'field-status',
                        name: 'status',
                        type: { id: 'text', name: 'text' },
                    }),
                ],
                indexes: [
                    createIndex({
                        name: 'idx_orders_status_created_at_fulfillment_date_customer_id',
                        fieldIds: ['field-status'],
                    }),
                ],
            }),
        ],
    });

    const sql = exportPostgreSQL({ diagram });
    expect(sql).toContain(
        'CREATE INDEX "idx_orders_status_created_at_fulfillment_date_customer_id" ON "orders"'
    );
});

it('exports enum custom types before composite custom types in PostgreSQL', () => {
    const diagram = createDiagram({
        customTypes: [
            {
                id: 'type-composite',
                name: 'order_item',
                kind: DBCustomTypeKind.composite,
                fields: [{ field: 'item_id', type: 'integer' }],
            },
            {
                id: 'type-enum',
                name: 'order_status',
                kind: DBCustomTypeKind.enum,
                values: ['pending', 'shipped'],
            },
        ],
    });

    const sql = exportPostgreSQL({ diagram });
    const enumIndex = sql.indexOf('CREATE TYPE "order_status" AS ENUM');
    const compositeIndex = sql.indexOf('CREATE TYPE "order_item" AS');
    expect(enumIndex).toBeGreaterThanOrEqual(0);
    expect(compositeIndex).toBeGreaterThanOrEqual(0);
    expect(enumIndex).toBeLessThan(compositeIndex);
});

it('creates schema for schemas referenced only by custom types in PostgreSQL', () => {
    const diagram = createDiagram({
        customTypes: [
            {
                id: 'custom-type-geo',
                schema: 'geo',
                name: 'coordinates',
                kind: DBCustomTypeKind.composite,
                fields: [
                    { field: 'latitude', type: 'float' },
                    { field: 'longitude', type: 'float' },
                ],
            },
        ],
    });

    const sql = exportPostgreSQL({ diagram });
    expect(sql).toContain('CREATE SCHEMA IF NOT EXISTS "geo";');
});
