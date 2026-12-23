import { it, expect } from 'vitest';
import { exportPostgreSQL } from '../postgresql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import {
    DBCustomTypeKind,
    type DBCustomType,
} from '@/lib/domain/db-custom-type';

let idCounter = 0;
const testId = () => `test-id-${++idCounter}`;

const createField = (overrides: Partial<DBField>): DBField => ({
    id: testId(),
    name: 'field',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    nullable: true,
    unique: false,
    createdAt: Date.now(),
    ...overrides,
});

const createTable = (overrides: Partial<DBTable>): DBTable => ({
    id: testId(),
    name: 'table',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#10b981',
    isView: false,
    createdAt: Date.now(),
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: testId(),
    name: 'diagram',
    databaseType: DatabaseType.POSTGRESQL,
    tables: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

it('exports decimal and numeric fields with both precision and scale', () => {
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

it('qualifies custom type definitions with their schema', () => {
    const customType: DBCustomType = {
        id: testId(),
        schema: 'auth',
        name: 'user_role',
        kind: DBCustomTypeKind.enum,
        values: ['admin', 'member'],
    };

    const diagram = createDiagram({
        customTypes: [customType],
    });

    const sql = exportPostgreSQL({ diagram });

    expect(sql).toContain(
        'CREATE TYPE "auth"."user_role" AS ENUM (\'admin\', \'member\');'
    );
});

it('quotes string default values in column definitions', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'articles',
                fields: [
                    createField({
                        name: 'status',
                        type: { id: 'varchar', name: 'varchar' },
                        default: 'draft',
                    }),
                ],
            }),
        ],
    });

    const sql = exportPostgreSQL({ diagram });

    expect(sql).toContain("DEFAULT 'draft'");
});
