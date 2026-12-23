import { it, expect } from 'vitest';
import { exportSQLite } from '../sqlite';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';

const now = Date.now();
const nowDate = new Date();

function createField(
    overrides: Partial<DBField> & { id: string; name: string }
): DBField {
    return {
        type: { id: 'text', name: 'text' },
        primaryKey: false,
        unique: false,
        nullable: true,
        createdAt: now,
        ...overrides,
    };
}

function createTable(
    overrides: Partial<DBTable> & { id: string; name: string }
): DBTable {
    return {
        x: 0,
        y: 0,
        fields: [],
        indexes: [],
        color: '#000000',
        isView: false,
        createdAt: now,
        ...overrides,
    };
}

function createDiagram(overrides: Partial<Diagram>): Diagram {
    return {
        id: 'diag-1',
        name: 'test-diagram',
        databaseType: DatabaseType.SQLITE,
        tables: [],
        relationships: [],
        createdAt: nowDate,
        updatedAt: nowDate,
        ...overrides,
    };
}

it('places PRAGMA foreign_keys = ON before BEGIN TRANSACTION when relationships exist', () => {
    const tableUsers = createTable({
        id: 'table-users',
        name: 'users',
        fields: [
            createField({
                id: 'field-user-id',
                name: 'id',
                primaryKey: true,
                nullable: false,
            }),
        ],
    });
    const tablePosts = createTable({
        id: 'table-posts',
        name: 'posts',
        fields: [
            createField({
                id: 'field-post-id',
                name: 'id',
                primaryKey: true,
                nullable: false,
            }),
            createField({
                id: 'field-post-author-id',
                name: 'author_id',
            }),
        ],
    });

    const diagram = createDiagram({
        tables: [tableUsers, tablePosts],
        relationships: [
            {
                id: 'rel-1',
                name: 'fk_posts_author',
                sourceTableId: 'table-users',
                targetTableId: 'table-posts',
                sourceFieldId: 'field-user-id',
                targetFieldId: 'field-post-author-id',
                sourceCardinality: 'one',
                targetCardinality: 'many',
                createdAt: now,
            },
        ],
    });

    const sql = exportSQLite({ diagram });
    const pragmaIndex = sql.indexOf('PRAGMA foreign_keys = ON;');
    const beginIndex = sql.indexOf('BEGIN TRANSACTION;');

    expect(pragmaIndex).toBeGreaterThan(-1);
    expect(beginIndex).toBeGreaterThan(-1);
    expect(pragmaIndex).toBeLessThan(beginIndex);
});

it('references source field instead of target field in foreign keys on target tables', () => {
    const tableUsers = createTable({
        id: 'table-users',
        name: 'users',
        fields: [
            createField({
                id: 'field-user-id',
                name: 'id',
                primaryKey: true,
                nullable: false,
            }),
        ],
    });
    const tablePosts = createTable({
        id: 'table-posts',
        name: 'posts',
        fields: [
            createField({
                id: 'field-post-id',
                name: 'id',
                primaryKey: true,
                nullable: false,
            }),
            createField({
                id: 'field-post-author-id',
                name: 'author_id',
            }),
        ],
    });

    const diagram = createDiagram({
        tables: [tableUsers, tablePosts],
        relationships: [
            {
                id: 'rel-posts-users',
                name: 'posts_author_fk',
                sourceTableId: 'table-users',
                targetTableId: 'table-posts',
                sourceFieldId: 'field-user-id',
                targetFieldId: 'field-post-author-id',
                sourceCardinality: 'one',
                targetCardinality: 'many',
                createdAt: now,
            },
        ],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain('FOREIGN KEY("author_id") REFERENCES "users"("id")');
});

it('creates unique indexes with CREATE UNIQUE INDEX statement', () => {
    const tableUsers = createTable({
        id: 'table-users',
        name: 'users',
        fields: [
            createField({
                id: 'field-user-id',
                name: 'id',
                primaryKey: true,
                nullable: false,
            }),
            createField({
                id: 'field-user-email',
                name: 'email',
                primaryKey: false,
                nullable: false,
            }),
        ],
        indexes: [
            {
                id: 'index-users-email',
                name: 'email_idx',
                unique: true,
                fieldIds: ['field-user-email'],
                createdAt: now,
            },
        ],
    });

    const diagram = createDiagram({
        tables: [tableUsers],
        relationships: [],
    });

    const sql = exportSQLite({ diagram });
    expect(sql).toContain(
        'CREATE UNIQUE INDEX IF NOT EXISTS "users_email_idx"\nON "users" ("email");'
    );
});
