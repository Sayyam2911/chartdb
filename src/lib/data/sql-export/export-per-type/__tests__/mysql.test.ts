import { it, expect } from 'vitest';
import { exportMySQL } from '../mysql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBRelationship } from '@/lib/domain/db-relationship';
import type { DBIndex } from '@/lib/domain/db-index';

let idCounter = 0;
const testId = () => `test-id-${++idCounter}`;
const testTime = 1700000000000;

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: testId(),
    name: 'field',
    type: { id: 'varchar', name: 'varchar' },
    primaryKey: false,
    nullable: true,
    unique: false,
    createdAt: testTime,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable> = {}): DBTable => ({
    id: testId(),
    name: 'table',
    x: 0,
    y: 0,
    color: '#3b82f6',
    isView: false,
    fields: [],
    indexes: [],
    createdAt: testTime,
    ...overrides,
});

const createIndex = (overrides: Partial<DBIndex> = {}): DBIndex => ({
    id: testId(),
    name: 'idx',
    unique: false,
    fieldIds: [],
    createdAt: testTime,
    ...overrides,
});

const createRelationship = (
    overrides: Partial<DBRelationship> = {}
): DBRelationship => ({
    id: testId(),
    name: 'rel',
    sourceTableId: 'src',
    targetTableId: 'tgt',
    sourceFieldId: 'sf',
    targetFieldId: 'tf',
    sourceCardinality: 'one',
    targetCardinality: 'many',
    createdAt: testTime,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram> = {}): Diagram => ({
    id: testId(),
    name: 'diagram',
    databaseType: DatabaseType.MYSQL,
    tables: [],
    relationships: [],
    createdAt: new Date(testTime),
    updatedAt: new Date(testTime),
    ...overrides,
});

it('places foreign key constraints on the target table for one-to-many relationships', () => {
    const userIdField = createField({
        id: 'user-id',
        name: 'id',
        type: { id: 'bigint', name: 'bigint' },
        primaryKey: true,
        nullable: false,
    });
    const usersTable = createTable({
        id: 'table-users',
        name: 'users',
        fields: [userIdField],
    });

    const postAuthorIdField = createField({
        id: 'post-author-id',
        name: 'author_id',
        type: { id: 'bigint', name: 'bigint' },
        primaryKey: false,
        nullable: false,
    });
    const postsTable = createTable({
        id: 'table-posts',
        name: 'posts',
        fields: [postAuthorIdField],
    });

    const relationship = createRelationship({
        id: 'rel-users-posts',
        name: 'users_posts',
        sourceTableId: usersTable.id,
        targetTableId: postsTable.id,
        sourceFieldId: userIdField.id,
        targetFieldId: postAuthorIdField.id,
        sourceCardinality: 'one',
        targetCardinality: 'many',
    });

    const diagram = createDiagram({
        tables: [usersTable, postsTable],
        relationships: [relationship],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain(
        'ALTER TABLE `posts` ADD CONSTRAINT `fk_posts_author_id` FOREIGN KEY(`author_id`) REFERENCES `users`(`id`);'
    );
    expect(sql).not.toContain('ALTER TABLE `users`');
});

it('adds prefix length to text and blob columns in secondary indexes', () => {
    const bioField = createField({
        id: 'field-bio',
        name: 'bio',
        type: { id: 'text', name: 'text' },
    });
    const articlesTable = createTable({
        id: 'table-articles',
        name: 'articles',
        fields: [bioField],
        indexes: [
            createIndex({
                id: 'idx-articles-bio',
                fieldIds: [bioField.id],
                unique: false,
            }),
        ],
    });

    const diagram = createDiagram({
        tables: [articlesTable],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain(
        'CREATE INDEX `idx_articles_bio` ON `articles` (`bio`(255));'
    );
    expect(sql).not.toContain(
        'CREATE INDEX `idx_articles_bio` ON `articles` (`bio`);'
    );
});

it('creates schemas without switching the active database with USE statements', () => {
    const authTable = createTable({
        id: 'table-auth-users',
        name: 'users',
        schema: 'auth',
        fields: [
            createField({
                id: 'auth-user-id',
                name: 'id',
                type: { id: 'int', name: 'int' },
            }),
        ],
    });
    const publicTable = createTable({
        id: 'table-public-posts',
        name: 'posts',
        schema: 'public',
        fields: [
            createField({
                id: 'public-post-id',
                name: 'id',
                type: { id: 'int', name: 'int' },
            }),
        ],
    });

    const diagram = createDiagram({
        tables: [authTable, publicTable],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain('CREATE DATABASE IF NOT EXISTS `auth`;');
    expect(sql).toContain('CREATE DATABASE IF NOT EXISTS `public`;');
    expect(sql).toContain(
        'CREATE DATABASE IF NOT EXISTS `auth`;\nCREATE DATABASE IF NOT EXISTS `public`;\n\n'
    );
    expect(sql).not.toContain('USE `auth`;');
    expect(sql).not.toContain('USE `public`;');
});
