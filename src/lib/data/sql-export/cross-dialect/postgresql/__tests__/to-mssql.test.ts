import { it, expect } from 'vitest';
import { exportPostgreSQLToMSSQL } from '../to-mssql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import {
    type DBCustomType,
    DBCustomTypeKind,
} from '@/lib/domain/db-custom-type';

let idCounter = 0;
const testId = () => `test-id-${++idCounter}`;
const testTime = Date.now();

const createField = (overrides: Partial<DBField>): DBField => ({
    id: testId(),
    name: 'field',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    nullable: true,
    unique: false,
    createdAt: testTime,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable>): DBTable => ({
    id: testId(),
    name: 'table',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#ffffff',
    isView: false,
    createdAt: testTime,
    width: 200,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: testId(),
    name: 'diagram',
    databaseType: DatabaseType.POSTGRESQL,
    tables: [],
    relationships: [],
    createdAt: new Date(testTime),
    updatedAt: new Date(testTime),
    ...overrides,
});

it('should map schema-qualified custom enum to NVARCHAR(255) when referenced by unqualified name', () => {
    const statusEnum: DBCustomType = {
        id: testId(),
        schema: 'public',
        name: 'status',
        kind: DBCustomTypeKind.enum,
        values: ['active', 'inactive'],
    };

    const diagram = createDiagram({
        customTypes: [statusEnum],
        tables: [
            createTable({
                name: 'users',
                fields: [
                    createField({
                        name: 'user_status',
                        type: { id: 'status', name: 'status' },
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain('[user_status] NVARCHAR(255)');
    expect(result).not.toContain('[user_status] NVARCHAR(MAX)');
});

it('should bound MAX type columns to 450 characters when used in an index', () => {
    const contentField = createField({
        id: testId(),
        name: 'content',
        type: { id: 'text', name: 'text' },
    });

    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'articles',
                fields: [contentField],
                indexes: [
                    {
                        id: testId(),
                        name: 'idx_articles_content',
                        unique: false,
                        fieldIds: [contentField.id],
                        createdAt: testTime,
                        type: 'btree',
                    },
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain('[content] NVARCHAR(450)');
    expect(result).toContain('-- Was: text (size limited for index)');
    expect(result).not.toContain('[content] NVARCHAR(MAX)');
});

it('should mark bigserial columns as IDENTITY in generated SQL Server table', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'events',
                fields: [
                    createField({
                        name: 'id',
                        type: { id: 'bigserial', name: 'bigserial' },
                        primaryKey: true,
                        nullable: false,
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain('[id] BIGINT NOT NULL IDENTITY(1,1)');
});
