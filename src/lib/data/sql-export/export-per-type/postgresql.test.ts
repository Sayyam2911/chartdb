import { it, expect } from 'vitest';
import { exportPostgreSQL } from './postgresql';
import { DatabaseType } from '../../../domain/database-type';
import type { Diagram } from '../../../domain/diagram';
import type { DBTable } from '../../../domain/db-table';
import type { DBField } from '../../../domain/db-field';

let idCounter = 0;
const nextId = () => `test-id-${++idCounter}`;

const createField = (overrides: Partial<DBField>): DBField =>
    ({
        id: nextId(),
        name: 'field',
        type: { id: 'text', name: 'text' },
        primaryKey: false,
        nullable: true,
        unique: false,
        createdAt: Date.now(),
        ...overrides,
    }) as DBField;

const createTable = (overrides: Partial<DBTable>): DBTable =>
    ({
        id: nextId(),
        name: 'table',
        schema: 'public',
        fields: [],
        indexes: [],
        createdAt: Date.now(),
        x: 0,
        y: 0,
        width: 200,
        color: '#ffffff',
        isView: false,
        ...overrides,
    }) as DBTable;

const createDiagram = (tables: DBTable[]): Diagram =>
    ({
        id: nextId(),
        name: 'diagram',
        databaseType: DatabaseType.POSTGRESQL,
        tables,
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    }) as Diagram;

it('uses the index name for PostgreSQL index identifier when combined table and index name exceeds 60 characters', () => {
    const field = createField({ name: 'status' });
    const longTableName =
        'customer_billing_account_audit_log_entries_archive_records_tbl';
    const table = createTable({
        name: longTableName,
        fields: [field],
        indexes: [
            {
                id: nextId(),
                name: 'active_idx',
                unique: false,
                fieldIds: [field.id],
                createdAt: Date.now(),
            },
        ],
    });

    const sql = exportPostgreSQL({
        diagram: createDiagram([table]),
    });

    const indexNames = Array.from(
        sql.matchAll(/CREATE INDEX "([^"]+)"/g),
        (match) => match[1]
    );

    expect(indexNames).toEqual(['active_idx']);
    expect(sql).toContain(
        `CREATE INDEX "active_idx" ON "public"."${longTableName}" ("status");`
    );
});

it('generates incrementing unique suffix for a third colliding index name', () => {
    const emailField = createField({ name: 'email' });
    const usernameField = createField({ name: 'username' });
    const phoneField = createField({ name: 'phone' });

    const table = createTable({
        name: 'users',
        fields: [emailField, usernameField, phoneField],
        indexes: [
            {
                id: nextId(),
                name: 'custom_idx',
                unique: false,
                fieldIds: [emailField.id],
                createdAt: Date.now(),
            },
            {
                id: nextId(),
                name: 'custom_idx',
                unique: false,
                fieldIds: [usernameField.id],
                createdAt: Date.now(),
            },
            {
                id: nextId(),
                name: 'custom_idx',
                unique: false,
                fieldIds: [phoneField.id],
                createdAt: Date.now(),
            },
        ],
    });

    const sql = exportPostgreSQL({
        diagram: createDiagram([table]),
    });

    const indexNames = Array.from(
        sql.matchAll(/CREATE INDEX "([^"]+)"/g),
        (match) => match[1]
    );

    expect(indexNames).toContain('users_custom_idx');
    expect(indexNames).toContain('users_custom_idx_2');
    expect(indexNames).toContain('users_custom_idx_3');
    expect(new Set(indexNames).size).toBe(3);
    expect(sql).toContain(
        'CREATE INDEX "users_custom_idx_3" ON "public"."users" ("phone");'
    );
});
