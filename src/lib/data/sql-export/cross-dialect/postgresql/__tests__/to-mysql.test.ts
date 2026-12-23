import { it, expect } from 'vitest';
import { exportPostgreSQLToMySQL } from '../to-mysql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import { DBCustomTypeKind } from '@/lib/domain/db-custom-type';

let idCounter = 0;
const nextId = () => `saboteur-id-${++idCounter}`;
const testTime = Date.now();

const createField = (overrides: Partial<DBField>): DBField => ({
    id: nextId(),
    name: 'field',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    nullable: true,
    unique: false,
    createdAt: testTime,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable>): DBTable => ({
    id: nextId(),
    name: 'table',
    fields: [],
    indexes: [],
    createdAt: testTime,
    x: 0,
    y: 0,
    color: '#000000',
    isView: false,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: nextId(),
    name: 'diagram',
    databaseType: DatabaseType.POSTGRESQL,
    tables: [],
    relationships: [],
    createdAt: new Date(testTime),
    updatedAt: new Date(testTime),
    ...overrides,
});

it('should mark bigserial and smallserial columns as AUTO_INCREMENT in MySQL', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'items',
                fields: [
                    createField({
                        name: 'id',
                        type: { id: 'bigserial', name: 'bigserial' },
                        primaryKey: true,
                        nullable: false,
                    }),
                    createField({
                        name: 'sub_id',
                        type: { id: 'smallserial', name: 'smallserial' },
                        primaryKey: false,
                        nullable: false,
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain('`id` BIGINT NOT NULL AUTO_INCREMENT');
    expect(result).toContain('`sub_id` SMALLINT NOT NULL AUTO_INCREMENT');
});

it('should reference target primary key column rather than foreign key column in foreign key constraints', () => {
    const usersTableId = nextId();
    const userIdFieldId = nextId();
    const postsTableId = nextId();
    const authorIdFieldId = nextId();

    const diagram = createDiagram({
        tables: [
            createTable({
                id: postsTableId,
                name: 'posts',
                fields: [
                    createField({
                        id: authorIdFieldId,
                        name: 'author_id',
                        type: { id: 'int', name: 'int' },
                    }),
                ],
            }),
            createTable({
                id: usersTableId,
                name: 'users',
                fields: [
                    createField({
                        id: userIdFieldId,
                        name: 'id',
                        type: { id: 'int', name: 'int' },
                        primaryKey: true,
                    }),
                ],
            }),
        ],
        relationships: [
            {
                id: nextId(),
                name: 'fk_posts_users',
                sourceTableId: postsTableId,
                targetTableId: usersTableId,
                sourceFieldId: authorIdFieldId,
                targetFieldId: userIdFieldId,
                sourceCardinality: 'many',
                targetCardinality: 'one',
                createdAt: testTime,
            },
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain(
        'ALTER TABLE `posts` ADD CONSTRAINT `fk_posts_author_id` FOREIGN KEY(`author_id`) REFERENCES `users`(`id`);'
    );
});

it('should include trailing comma after last column when table has no primary key but has check constraints', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'products',
                fields: [
                    createField({
                        name: 'price',
                        type: { id: 'int', name: 'int' },
                        primaryKey: false,
                        nullable: true,
                    }),
                ],
                checkConstraints: [
                    {
                        id: nextId(),
                        expression: 'price > 0',
                        createdAt: testTime,
                    },
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain('`price` INT,\n    CHECK (price > 0)');
});

it('should export decimal columns specifying only precision without adding scale 0', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'accounts',
                fields: [
                    createField({
                        name: 'balance',
                        type: { id: 'decimal', name: 'decimal' },
                        precision: 10,
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain('`balance` DECIMAL(10)');
});

it('should resolve custom enum types without schema prefix when defined with a schema', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'users',
                fields: [
                    createField({
                        name: 'status',
                        type: { id: 'status', name: 'status' },
                    }),
                ],
            }),
        ],
        customTypes: [
            {
                id: nextId(),
                schema: 'public',
                name: 'status',
                kind: DBCustomTypeKind.enum,
                values: ['active', 'inactive'],
            },
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain('`status` VARCHAR(255)');
});

it('should convert postgresql current_timestamp default to uppercase MySQL CURRENT_TIMESTAMP', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'events',
                fields: [
                    createField({
                        name: 'created_at',
                        type: { id: 'timestamp', name: 'timestamp' },
                        default: 'current_timestamp',
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain('`created_at` DATETIME DEFAULT CURRENT_TIMESTAMP');
});

it('should format custom enum values with individual quotes in column inline comment', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'tasks',
                fields: [
                    createField({
                        name: 'priority',
                        type: { id: 'task_priority', name: 'task_priority' },
                    }),
                ],
            }),
        ],
        customTypes: [
            {
                id: nextId(),
                name: 'task_priority',
                kind: DBCustomTypeKind.enum,
                values: ['low', 'medium', 'high'],
            },
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain("-- PostgreSQL ENUM: 'low', 'medium', 'high'");
});

it('should escape single quotes and normalize whitespace in table comments', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'customer_profiles',
                comments: "Customer's profile\nand preferences",
                fields: [
                    createField({
                        name: 'id',
                        type: { id: 'int', name: 'int' },
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain(
        ") COMMENT='Customer''s profile and preferences';"
    );
});

it('should convert field with array type notation ending in square brackets to JSON with array note when isArray flag is omitted', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'documents',
                fields: [
                    createField({
                        name: 'tags',
                        type: { id: 'text_array', name: 'text[]' },
                        isArray: false,
                    }),
                ],
            }),
        ],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain('`tags` JSON -- Was: text[] (PostgreSQL array)');
});
