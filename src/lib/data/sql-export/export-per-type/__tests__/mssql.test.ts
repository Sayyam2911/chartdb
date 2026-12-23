import { it, expect } from 'vitest';
import { exportMSSQL } from '../mssql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBRelationship } from '@/lib/domain/db-relationship';

let idCounter = 0;
const testId = () => `id-${++idCounter}`;
const testTime = Date.now();

const createField = (overrides: Partial<DBField>): DBField => ({
    id: testId(),
    name: 'field',
    type: { id: 'int', name: 'int' },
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
    ...overrides,
});

const createRelationship = (
    overrides: Partial<DBRelationship>
): DBRelationship => ({
    id: testId(),
    name: 'fk_relation',
    sourceTableId: '',
    targetTableId: '',
    sourceFieldId: '',
    targetFieldId: '',
    sourceCardinality: 'many',
    targetCardinality: 'one',
    createdAt: testTime,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: testId(),
    name: 'diagram',
    databaseType: DatabaseType.SQL_SERVER,
    tables: [],
    relationships: [],
    createdAt: new Date(testTime),
    updatedAt: new Date(testTime),
    ...overrides,
});

it('should format decimal column with precision first and scale second', () => {
    const decimalField = createField({
        id: testId(),
        name: 'price',
        type: { id: 'decimal', name: 'decimal' },
        precision: 10,
        scale: 2,
    });

    const productsTable = createTable({
        id: testId(),
        name: 'products',
        fields: [decimalField],
    });

    const diagram = createDiagram({
        tables: [productsTable],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain('[price] decimal(10, 2)');
});

it('should place foreign key on source table referencing target table in many-to-one relationship', () => {
    const userIdField = createField({
        id: testId(),
        name: 'id',
        type: { id: 'int', name: 'int' },
        primaryKey: true,
        nullable: false,
    });

    const usersTable = createTable({
        id: testId(),
        name: 'users',
        fields: [userIdField],
    });

    const orderUserIdField = createField({
        id: testId(),
        name: 'user_id',
        type: { id: 'int', name: 'int' },
        nullable: false,
    });

    const ordersTable = createTable({
        id: testId(),
        name: 'orders',
        fields: [orderUserIdField],
    });

    const relationship = createRelationship({
        id: testId(),
        name: 'fk_orders_users',
        sourceTableId: ordersTable.id,
        sourceFieldId: orderUserIdField.id,
        sourceCardinality: 'many',
        targetTableId: usersTable.id,
        targetFieldId: userIdField.id,
        targetCardinality: 'one',
    });

    const diagram = createDiagram({
        tables: [usersTable, ordersTable],
        relationships: [relationship],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain(
        'ALTER TABLE [orders] ADD CONSTRAINT [fk_orders_users] FOREIGN KEY([user_id]) REFERENCES [users]([id]);'
    );
});

it('should omit default constraint when column has auto-increment enabled', () => {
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
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain('[id] int NOT NULL IDENTITY(1,1)');
    expect(sql).not.toContain('DEFAULT');
});
