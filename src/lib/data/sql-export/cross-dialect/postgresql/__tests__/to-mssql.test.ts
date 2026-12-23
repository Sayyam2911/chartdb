import { it, expect } from 'vitest';
import { exportPostgreSQLToMSSQL } from '../to-mssql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBIndex } from '@/lib/domain/db-index';
import type { DBRelationship } from '@/lib/domain/db-relationship';
import {
    DBCustomTypeKind,
    type DBCustomType,
} from '@/lib/domain/db-custom-type';

let idCounter = 0;
const nextId = () => `test-id-${++idCounter}`;
const nowTimestamp = Date.now();

const createField = (overrides: Partial<DBField>): DBField => ({
    id: nextId(),
    name: 'field',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: nowTimestamp,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable>): DBTable => ({
    id: nextId(),
    name: 'test_table',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#3b82f6',
    isView: false,
    createdAt: nowTimestamp,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: nextId(),
    name: 'test_diagram',
    databaseType: DatabaseType.POSTGRESQL,
    tables: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

it('should strip PostgreSQL type casts from string default values when exporting to SQL Server', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'users',
                fields: [
                    createField({
                        name: 'status',
                        type: { id: 'varchar', name: 'varchar' },
                        default: "'active'::character varying",
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain("DEFAULT N'active'");
    expect(result).not.toContain('::character varying');
});

it('should limit indexed array column size to NVARCHAR(450) for SQL Server index safety', () => {
    const tagsField = createField({
        name: 'tags',
        type: { id: 'text_array', name: 'text[]' },
        isArray: true,
    });

    const tagsIndex: DBIndex = {
        id: nextId(),
        name: 'idx_articles_tags',
        unique: false,
        fieldIds: [tagsField.id],
        createdAt: nowTimestamp,
        type: 'btree',
    };

    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'articles',
                fields: [tagsField],
                indexes: [tagsIndex],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain('[tags] NVARCHAR(450)');
    expect(result).not.toContain('NVARCHAR(900)');
});

it('should export bigserial columns with SQL Server IDENTITY specification', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'orders',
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

it('should export unique index with UNIQUE keyword in SQL Server index definition', () => {
    const emailField = createField({
        name: 'email',
        type: { id: 'varchar', name: 'varchar' },
    });

    const emailIndex: DBIndex = {
        id: nextId(),
        name: 'idx_users_email',
        unique: true,
        fieldIds: [emailField.id],
        createdAt: nowTimestamp,
        type: 'btree',
    };

    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'users',
                fields: [emailField],
                indexes: [emailIndex],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain(
        'CREATE UNIQUE NONCLUSTERED INDEX [idx_users_email] ON [users] ([email]);'
    );
});

it('should export unconstrained decimal columns with default precision and scale', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'products',
                fields: [
                    createField({
                        name: 'price',
                        type: { id: 'decimal', name: 'decimal' },
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain('[price] DECIMAL(18, 2)');
});

it('should map column to custom enum type when referenced by unqualified name', () => {
    const roleType: DBCustomType = {
        id: nextId(),
        schema: 'public',
        name: 'user_role',
        kind: DBCustomTypeKind.enum,
        values: ['admin', 'user', 'guest'],
    };

    const roleField = createField({
        name: 'role',
        type: { id: 'user_role', name: 'user_role' },
    });

    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'users',
                fields: [roleField],
            }),
        ],
        customTypes: [roleType],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain('[role] NVARCHAR(255)');
});

it('should export decimal columns with explicit precision and scale', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'transactions',
                fields: [
                    createField({
                        name: 'amount',
                        type: { id: 'decimal', name: 'decimal' },
                        precision: 12,
                        scale: 4,
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain('[amount] DECIMAL(12, 4)');
});

it('should reference target column name in foreign key constraint when column names differ', () => {
    const userIdField = createField({
        name: 'id',
        type: { id: 'integer', name: 'integer' },
        primaryKey: true,
        nullable: false,
    });

    const authorIdField = createField({
        name: 'author_id',
        type: { id: 'integer', name: 'integer' },
        nullable: false,
    });

    const usersTable = createTable({
        name: 'users',
        fields: [userIdField],
    });

    const postsTable = createTable({
        name: 'posts',
        fields: [authorIdField],
    });

    const relationship: DBRelationship = {
        id: nextId(),
        name: 'fk_posts_author_id',
        sourceTableId: postsTable.id,
        targetTableId: usersTable.id,
        sourceFieldId: authorIdField.id,
        targetFieldId: userIdField.id,
        sourceCardinality: 'many',
        targetCardinality: 'one',
        createdAt: nowTimestamp,
    };

    const diagram = createDiagram({
        tables: [usersTable, postsTable],
        relationships: [relationship],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain(
        'ALTER TABLE [posts] ADD CONSTRAINT [fk_posts_author_id] FOREIGN KEY([author_id]) REFERENCES [users]([id]);'
    );
});

it('should export composite index that includes primary key columns', () => {
    const idField = createField({
        name: 'id',
        type: { id: 'integer', name: 'integer' },
        primaryKey: true,
        nullable: false,
    });

    const createdAtField = createField({
        name: 'created_at',
        type: { id: 'timestamp', name: 'timestamp' },
    });

    const compositeIndex: DBIndex = {
        id: nextId(),
        name: 'idx_orders_id_created_at',
        unique: false,
        fieldIds: [idField.id, createdAtField.id],
        createdAt: nowTimestamp,
        type: 'btree',
    };

    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'orders',
                fields: [idField, createdAtField],
                indexes: [compositeIndex],
            }),
        ],
    });

    const result = exportPostgreSQLToMSSQL({ diagram });

    expect(result).toContain(
        'CREATE NONCLUSTERED INDEX [idx_orders_id_created_at] ON [orders] ([id], [created_at]);'
    );
});
