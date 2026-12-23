import { it, expect } from 'vitest';
import {
    escapeSQLComment,
    exportFieldComment,
    formatMSSQLTableComment,
    getInlineFK,
    isFunction,
} from '../common';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBRelationship } from '@/lib/domain/db-relationship';

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: 'field-default-id',
    name: 'field_name',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: 0,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable> = {}): DBTable => ({
    id: 'table-default-id',
    name: 'table_name',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#ffffff',
    isView: false,
    createdAt: 0,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram> = {}): Diagram => ({
    id: 'diagram-default-id',
    name: 'test_diagram',
    databaseType: DatabaseType.GENERIC,
    tables: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

it('escapes all single quotes in SQL comments by replacing each with two single quotes', () => {
    const comment = "user's account's status";
    expect(escapeSQLComment(comment)).toBe("user''s account''s status");
});

it('appends a trailing newline to exported field comment lines', () => {
    const comment = 'User identifier';
    expect(exportFieldComment(comment)).toBe('    -- User identifier\n');
});

it('references the target table schema rather than the source table schema in inline foreign keys', () => {
    const sourceTable = createTable({
        id: 'table-source',
        name: 'users',
        schema: 'core',
        fields: [
            createField({
                id: 'field-role-id',
                name: 'role_id',
            }),
        ],
    });

    const targetTable = createTable({
        id: 'table-target',
        name: 'roles',
        schema: 'auth',
        fields: [
            createField({
                id: 'field-id',
                name: 'id',
            }),
        ],
    });

    const relationship: DBRelationship = {
        id: 'rel-users-roles',
        name: 'fk_users_roles',
        sourceTableId: sourceTable.id,
        targetTableId: targetTable.id,
        sourceFieldId: 'field-role-id',
        targetFieldId: 'field-id',
        sourceCardinality: 'many',
        targetCardinality: 'one',
        createdAt: 0,
    };

    const diagram = createDiagram({
        tables: [sourceTable, targetTable],
        relationships: [relationship],
    });

    expect(getInlineFK(sourceTable, diagram)).toBe(
        '    FOREIGN KEY ("role_id") REFERENCES "auth"."roles"("id")'
    );
});

it('identifies SQL function calls even when surrounded by leading or trailing whitespace', () => {
    expect(isFunction('  NOW()  ')).toBe(true);
});

it('escapes closing block comment delimiters within MSSQL table comments', () => {
    const comment = 'Review notes: see */ below';
    expect(formatMSSQLTableComment(comment)).toBe(
        '/**\nReview notes: see * / below\n*/\n'
    );
});
