import { it, expect } from 'vitest';
import { exportMySQL } from '../mysql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBRelationship } from '@/lib/domain/db-relationship';

let idCounter = 0;
const testId = () => `test-id-${++idCounter}`;
const testTime = Date.now();

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: testId(),
    name: 'field',
    type: { id: 'int', name: 'int' },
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
    color: '#000000',
    isView: false,
    fields: [],
    indexes: [],
    createdAt: testTime,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram> = {}): Diagram => ({
    id: testId(),
    name: 'test_diagram',
    databaseType: DatabaseType.MYSQL,
    tables: [],
    relationships: [],
    createdAt: new Date(testTime),
    updatedAt: new Date(testTime),
    ...overrides,
});

it('exports foreign key constraints with the target table schema in cross-schema references', () => {
    const userIdField = createField({
        id: testId(),
        name: 'user_id',
        type: { id: 'int', name: 'int' },
    });
    const ordersTable = createTable({
        id: testId(),
        name: 'orders',
        schema: 'billing',
        fields: [userIdField],
    });

    const idField = createField({
        id: testId(),
        name: 'id',
        type: { id: 'int', name: 'int' },
        primaryKey: true,
    });
    const usersTable = createTable({
        id: testId(),
        name: 'users',
        schema: 'core',
        fields: [idField],
    });

    const relationship: DBRelationship = {
        id: testId(),
        name: 'fk_orders_user',
        sourceTableId: ordersTable.id,
        sourceFieldId: userIdField.id,
        targetTableId: usersTable.id,
        targetFieldId: idField.id,
        sourceCardinality: 'many',
        targetCardinality: 'one',
        createdAt: testTime,
    };

    const diagram = createDiagram({
        tables: [ordersTable, usersTable],
        relationships: [relationship],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain(
        'ALTER TABLE `billing`.`orders` ADD CONSTRAINT `fk_orders_user_id` FOREIGN KEY(`user_id`) REFERENCES `core`.`users`(`id`);'
    );
});

it('exports indexes on text columns with the required prefix length', () => {
    const bioField = createField({
        id: testId(),
        name: 'bio',
        type: { id: 'text', name: 'text' },
        primaryKey: false,
    });

    const profilesTable = createTable({
        id: testId(),
        name: 'profiles',
        fields: [bioField],
        indexes: [
            {
                id: testId(),
                name: 'idx_profiles_bio',
                unique: false,
                fieldIds: [bioField.id],
                createdAt: testTime,
            },
        ],
    });

    const diagram = createDiagram({
        tables: [profilesTable],
        relationships: [],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain(
        'CREATE INDEX `idx_profiles_bio` ON `profiles` (`bio`(255));'
    );
});

it('exports decimal column definitions with precision followed by scale', () => {
    const priceField = createField({
        id: testId(),
        name: 'price',
        type: { id: 'decimal', name: 'decimal' },
        precision: 10,
        scale: 2,
    });

    const productsTable = createTable({
        id: testId(),
        name: 'products',
        fields: [priceField],
    });

    const diagram = createDiagram({
        tables: [productsTable],
        relationships: [],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain('`price` DECIMAL(10, 2)');
});

it('exports uuid columns with CHAR(36) data type', () => {
    const uuidField = createField({
        id: testId(),
        name: 'guid',
        type: { id: 'uuid', name: 'uuid' },
    });

    const itemsTable = createTable({
        id: testId(),
        name: 'items',
        fields: [uuidField],
    });

    const diagram = createDiagram({
        tables: [itemsTable],
        relationships: [],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain('`guid` CHAR(36)');
});

it('omits DEFAULT clause for auto-increment columns with a default value', () => {
    const idField = createField({
        id: testId(),
        name: 'id',
        type: { id: 'int', name: 'int' },
        primaryKey: true,
        nullable: false,
        increment: true,
        default: '1',
    });

    const itemsTable = createTable({
        id: testId(),
        name: 'items',
        fields: [idField],
    });

    const diagram = createDiagram({
        tables: [itemsTable],
        relationships: [],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain('`id` INT NOT NULL AUTO_INCREMENT,');
    expect(sql).not.toContain('DEFAULT');
});

it('exports secondary composite indexes that include primary key columns', () => {
    const tenantIdField = createField({
        id: testId(),
        name: 'tenant_id',
        type: { id: 'int', name: 'int' },
        primaryKey: true,
    });
    const createdAtField = createField({
        id: testId(),
        name: 'created_at',
        type: { id: 'datetime', name: 'datetime' },
        primaryKey: false,
    });

    const eventsTable = createTable({
        id: testId(),
        name: 'events',
        fields: [tenantIdField, createdAtField],
        indexes: [
            {
                id: testId(),
                name: 'idx_events_tenant_created',
                unique: false,
                fieldIds: [tenantIdField.id, createdAtField.id],
                createdAt: testTime,
            },
        ],
    });

    const diagram = createDiagram({
        tables: [eventsTable],
        relationships: [],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain(
        'CREATE INDEX `idx_events_tenant_id_created_at` ON `events` (`tenant_id`, `created_at`);'
    );
});

it('escapes single quotes in table comments', () => {
    const idField = createField({
        id: testId(),
        name: 'id',
        type: { id: 'int', name: 'int' },
        primaryKey: true,
    });

    const sessionsTable = createTable({
        id: testId(),
        name: 'sessions',
        comments: "User's session data",
        fields: [idField],
    });

    const diagram = createDiagram({
        tables: [sessionsTable],
        relationships: [],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain("COMMENT='User''s session data'");
});

it('maps array column types to JSON in MySQL export', () => {
    const tagsField = createField({
        id: testId(),
        name: 'tags',
        type: { id: 'text[]', name: 'text[]' },
    });

    const articlesTable = createTable({
        id: testId(),
        name: 'articles',
        fields: [tagsField],
    });

    const diagram = createDiagram({
        tables: [articlesTable],
        relationships: [],
    });

    const sql = exportMySQL({ diagram });

    expect(sql).toContain('`tags` JSON');
});
