import { it, expect } from 'vitest';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBIndex } from '@/lib/domain/db-index';
import {
    detectUnsupportedFeatures,
    getFieldInlineComment,
} from '../unsupported-features';

let idCounter = 0;
const testId = () => `test-id-${++idCounter}`;
const testTime = Date.now();

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: testId(),
    name: 'field',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: testTime,
    ...overrides,
});

const createIndex = (overrides: Partial<DBIndex> = {}): DBIndex => ({
    id: testId(),
    name: 'index',
    unique: false,
    fieldIds: [],
    createdAt: testTime,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable> = {}): DBTable => ({
    id: testId(),
    name: 'table',
    x: 0,
    y: 0,
    color: '#000000',
    isView: false,
    fields: [],
    indexes: [],
    createdAt: testTime,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram> = {}): Diagram => ({
    id: testId(),
    name: 'diagram',
    databaseType: DatabaseType.POSTGRESQL,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

it('detects default value conversion warnings for array fields with default values', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'articles',
                fields: [
                    createField({
                        name: 'tags',
                        type: { id: 'text[]', name: 'text[]' },
                        isArray: true,
                        default: "ARRAY['general', 'tech']",
                    }),
                ],
            }),
        ],
    });

    const features = detectUnsupportedFeatures(diagram, DatabaseType.MYSQL);

    expect(features).toContainEqual(
        expect.objectContaining({
            type: 'default',
            objectName: 'tags',
            feature: 'Array default value',
            recommendation: 'Converted to JSON array literal.',
        })
    );
});

it('omits inline comments for types natively supported in SQL Server such as UUID', () => {
    const field = createField({
        name: 'user_id',
        type: { id: 'uuid', name: 'uuid' },
    });

    const comment = getFieldInlineComment(field, 'sqlserver');

    expect(comment).toBeNull();
});

it('detects index conversion warnings for unique indexes with PostgreSQL-specific types', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'users',
                indexes: [
                    createIndex({
                        name: 'idx_users_token_hash',
                        type: 'hash',
                        unique: true,
                        isPrimaryKey: false,
                        fieldIds: ['field_token'],
                    }),
                ],
            }),
        ],
    });

    const features = detectUnsupportedFeatures(
        diagram,
        DatabaseType.SQL_SERVER
    );

    expect(features).toContainEqual(
        expect.objectContaining({
            type: 'index',
            objectName: 'idx_users_token_hash',
            feature: 'HASH index',
            recommendation: 'Hash index converted to NONCLUSTERED',
        })
    );
});
