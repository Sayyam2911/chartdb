import { it, expect } from 'vitest';
import { exportSQLite } from '../sqlite';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';

let idCounter = 0;
const testId = (): string => `test-id-${++idCounter}`;
const testTime = 1700000000000;
const testDate = new Date(testTime);

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: testId(),
    name: 'field',
    type: { id: 'text', name: 'TEXT' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: testTime,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable> = {}): DBTable => ({
    id: testId(),
    name: 'table',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#3b82f6',
    isView: false,
    createdAt: testTime,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram> = {}): Diagram => ({
    id: testId(),
    name: 'diagram',
    databaseType: DatabaseType.SQLITE,
    tables: [],
    relationships: [],
    createdAt: testDate,
    updatedAt: testDate,
    ...overrides,
});

it('should escape single quotes in column default string values', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'authors',
                fields: [
                    createField({
                        name: 'name',
                        type: { id: 'text', name: 'TEXT' },
                        default: "O'Reilly",
                    }),
                ],
            }),
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain("DEFAULT 'O''Reilly'");
});

it('should generate CREATE UNIQUE INDEX statements for unique table indexes', () => {
    const emailFieldId = testId();
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'users',
                fields: [
                    createField({
                        id: emailFieldId,
                        name: 'email',
                        type: { id: 'text', name: 'TEXT' },
                    }),
                ],
                indexes: [
                    {
                        id: testId(),
                        name: 'idx_user_email',
                        unique: true,
                        fieldIds: [emailFieldId],
                        createdAt: testTime,
                    },
                ],
            }),
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain(
        'CREATE UNIQUE INDEX IF NOT EXISTS "users_idx_user_email"\nON "users" ("email");'
    );
});

it('should reference the target table column name in foreign key constraints', () => {
    const userIdFieldId = testId();
    const postAuthorIdFieldId = testId();
    const usersTableId = testId();
    const postsTableId = testId();

    const diagram = createDiagram({
        tables: [
            createTable({
                id: usersTableId,
                name: 'users',
                fields: [
                    createField({
                        id: userIdFieldId,
                        name: 'id',
                        type: { id: 'integer', name: 'INTEGER' },
                        primaryKey: true,
                        nullable: false,
                    }),
                ],
            }),
            createTable({
                id: postsTableId,
                name: 'posts',
                fields: [
                    createField({
                        id: postAuthorIdFieldId,
                        name: 'author_id',
                        type: { id: 'integer', name: 'INTEGER' },
                    }),
                ],
            }),
        ],
        relationships: [
            {
                id: testId(),
                name: 'fk_posts_author',
                sourceTableId: postsTableId,
                sourceFieldId: postAuthorIdFieldId,
                sourceCardinality: 'many',
                targetTableId: usersTableId,
                targetFieldId: userIdFieldId,
                targetCardinality: 'one',
                createdAt: testTime,
            },
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain('FOREIGN KEY("author_id") REFERENCES "users"("id")');
});

it('should turn on foreign key enforcement before starting the transaction', () => {
    const parentTableId = testId();
    const childTableId = testId();
    const parentIdFieldId = testId();
    const childParentIdFieldId = testId();

    const diagram = createDiagram({
        tables: [
            createTable({
                id: parentTableId,
                name: 'parents',
                fields: [
                    createField({
                        id: parentIdFieldId,
                        name: 'id',
                        type: { id: 'integer', name: 'INTEGER' },
                        primaryKey: true,
                        nullable: false,
                    }),
                ],
            }),
            createTable({
                id: childTableId,
                name: 'children',
                fields: [
                    createField({
                        id: childParentIdFieldId,
                        name: 'parent_id',
                        type: { id: 'integer', name: 'INTEGER' },
                    }),
                ],
            }),
        ],
        relationships: [
            {
                id: testId(),
                name: 'fk_children_parent',
                sourceTableId: childTableId,
                sourceFieldId: childParentIdFieldId,
                sourceCardinality: 'many',
                targetTableId: parentTableId,
                targetFieldId: parentIdFieldId,
                targetCardinality: 'one',
                createdAt: testTime,
            },
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain('PRAGMA foreign_keys = ON;\n\nBEGIN TRANSACTION;\n');
});

it('should map primary key columns with int type to INTEGER for autoincrement support', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'accounts',
                fields: [
                    createField({
                        name: 'id',
                        type: { id: 'int', name: 'int' },
                        primaryKey: true,
                        increment: true,
                        nullable: false,
                    }),
                ],
            }),
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain('"id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL');
});

it('should translate uuid function defaults to 16-byte random blob hex strings', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'events',
                fields: [
                    createField({
                        name: 'event_id',
                        type: { id: 'text', name: 'TEXT' },
                        default: 'uuid()',
                    }),
                ],
            }),
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain('DEFAULT lower(hex(randomblob(16)))');
});

it('should convert now() default value to CURRENT_TIMESTAMP', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'posts',
                fields: [
                    createField({
                        name: 'created_at',
                        type: { id: 'timestamp', name: 'TIMESTAMP' },
                        default: 'now()',
                    }),
                ],
            }),
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain('DEFAULT CURRENT_TIMESTAMP');
});

it('should place foreign key constraint on the many-side target table in a one-to-many relationship', () => {
    const authorIdFieldId = testId();
    const bookAuthorIdFieldId = testId();
    const authorsTableId = testId();
    const booksTableId = testId();

    const diagram = createDiagram({
        tables: [
            createTable({
                id: authorsTableId,
                name: 'authors',
                fields: [
                    createField({
                        id: authorIdFieldId,
                        name: 'id',
                        type: { id: 'integer', name: 'INTEGER' },
                        primaryKey: true,
                        nullable: false,
                    }),
                ],
            }),
            createTable({
                id: booksTableId,
                name: 'books',
                fields: [
                    createField({
                        id: bookAuthorIdFieldId,
                        name: 'author_id',
                        type: { id: 'integer', name: 'INTEGER' },
                    }),
                ],
            }),
        ],
        relationships: [
            {
                id: testId(),
                name: 'fk_authors_books',
                sourceTableId: authorsTableId,
                sourceFieldId: authorIdFieldId,
                sourceCardinality: 'one',
                targetTableId: booksTableId,
                targetFieldId: bookAuthorIdFieldId,
                targetCardinality: 'many',
                createdAt: testTime,
            },
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain(
        'FOREIGN KEY("author_id") REFERENCES "authors"("id")'
    );
});
