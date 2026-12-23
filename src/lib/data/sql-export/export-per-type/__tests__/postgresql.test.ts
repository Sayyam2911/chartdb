import { it, expect } from 'vitest';
import { exportPostgreSQL } from '../postgresql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBIndex } from '@/lib/domain/db-index';

it('exports index creation statements sorted in alphabetical order', () => {
    const timestamp = 1700000000000;

    const idField: DBField = {
        id: 'fld-id',
        name: 'id',
        type: { id: 'uuid', name: 'uuid' },
        primaryKey: true,
        unique: false,
        nullable: false,
        createdAt: timestamp,
    };

    const categoryField: DBField = {
        id: 'fld-cat',
        name: 'category_id',
        type: { id: 'integer', name: 'integer' },
        primaryKey: false,
        unique: false,
        nullable: true,
        createdAt: timestamp,
    };

    const skuField: DBField = {
        id: 'fld-sku',
        name: 'sku',
        type: { id: 'varchar', name: 'varchar' },
        primaryKey: false,
        unique: false,
        nullable: true,
        createdAt: timestamp,
    };

    const indexSku: DBIndex = {
        id: 'idx-sku',
        name: 'idx_sku',
        unique: false,
        fieldIds: [skuField.id],
        createdAt: timestamp,
    };

    const indexCategory: DBIndex = {
        id: 'idx-cat',
        name: 'idx_category',
        unique: false,
        fieldIds: [categoryField.id],
        createdAt: timestamp,
    };

    const table: DBTable = {
        id: 'tbl-products',
        name: 'products',
        x: 0,
        y: 0,
        color: '#3b82f6',
        isView: false,
        createdAt: timestamp,
        fields: [idField, categoryField, skuField],
        indexes: [indexSku, indexCategory],
    };

    const diagram: Diagram = {
        id: 'diag-1',
        name: 'test-diagram',
        databaseType: DatabaseType.POSTGRESQL,
        tables: [table],
        relationships: [],
        createdAt: new Date(timestamp),
        updatedAt: new Date(timestamp),
    };

    const sql = exportPostgreSQL({ diagram });

    const expectedIndexStatements = [
        '-- Indexes',
        'CREATE INDEX "products_idx_category" ON "products" ("category_id");',
        'CREATE INDEX "products_idx_sku" ON "products" ("sku");',
    ].join('\n');

    expect(sql).toContain(expectedIndexStatements);
});
