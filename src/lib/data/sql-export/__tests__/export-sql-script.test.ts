import { it, expect } from 'vitest';
import { exportBaseSQL } from '../export-sql-script';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBRelationship } from '@/lib/domain/db-relationship';
import type { DBCheckConstraint } from '@/lib/domain/db-check-constraint';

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
    fields: [],
    indexes: [],
    color: '#ffffff',
    isView: false,
    createdAt: testTime,
    x: 0,
    y: 0,
    width: 200,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: testId(),
    name: 'diagram',
    databaseType: DatabaseType.GENERIC,
    tables: [],
    relationships: [],
    createdAt: new Date(testTime),
    updatedAt: new Date(testTime),
    ...overrides,
});

it('should export only relationships when onlyRelationships is true for PostgreSQL to SQL Server', () => {
    const userTableId = 'users-table';
    const userIdField = createField({
        id: 'user-id-field',
        name: 'id',
        type: { id: 'bigint', name: 'bigint' },
        primaryKey: true,
        nullable: false,
    });
    const usersTable = createTable({
        id: userTableId,
        name: 'users',
        fields: [userIdField],
    });

    const orderTableId = 'orders-table';
    const orderIdField = createField({
        id: 'order-id-field',
        name: 'id',
        type: { id: 'bigint', name: 'bigint' },
        primaryKey: true,
        nullable: false,
    });
    const orderUserIdField = createField({
        id: 'order-user-id-field',
        name: 'user_id',
        type: { id: 'bigint', name: 'bigint' },
        nullable: false,
    });
    const ordersTable = createTable({
        id: orderTableId,
        name: 'orders',
        fields: [orderIdField, orderUserIdField],
    });

    const relationship: DBRelationship = {
        id: 'rel-orders-users',
        name: 'fk_orders_users',
        sourceTableId: orderTableId,
        sourceFieldId: orderUserIdField.id,
        targetTableId: userTableId,
        targetFieldId: userIdField.id,
        sourceCardinality: 'many',
        targetCardinality: 'one',
        createdAt: testTime,
    };

    const diagram = createDiagram({
        databaseType: DatabaseType.POSTGRESQL,
        tables: [usersTable, ordersTable],
        relationships: [relationship],
    });

    const result = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.SQL_SERVER,
        onlyRelationships: true,
    });

    expect(result).not.toContain('CREATE TABLE');
    expect(result).toContain(
        'ALTER TABLE [orders] ADD CONSTRAINT [fk_orders_users] FOREIGN KEY([user_id]) REFERENCES [users]([id]);'
    );
});

it('should format lowercase current_timestamp default without quotes', () => {
    const createdAtField = createField({
        id: 'field-created-at',
        name: 'created_at',
        type: { id: 'timestamp', name: 'timestamp' },
        default: 'current_timestamp',
    });
    const table = createTable({
        id: 'table-events',
        name: 'events',
        fields: [createdAtField],
    });
    const diagram = createDiagram({
        databaseType: DatabaseType.GENERIC,
        tables: [table],
    });

    const result = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.POSTGRESQL,
    });

    expect(result).toContain('DEFAULT current_timestamp');
    expect(result).not.toContain("DEFAULT 'current_timestamp'");
});

it('should include check constraints when target database supports them even if diagram is generic', () => {
    const ageField = createField({
        id: 'field-age',
        name: 'age',
        type: { id: 'integer', name: 'integer' },
    });
    const checkConstraint: DBCheckConstraint = {
        id: 'chk-age-positive',
        expression: 'age >= 0',
        createdAt: testTime,
    };
    const table = createTable({
        id: 'table-users',
        name: 'users',
        fields: [ageField],
        checkConstraints: [checkConstraint],
    });
    const diagram = createDiagram({
        databaseType: DatabaseType.GENERIC,
        tables: [table],
    });

    const result = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.POSTGRESQL,
    });

    expect(result).toContain('CHECK (age >= 0)');
});
