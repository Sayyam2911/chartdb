import { it, expect } from 'vitest';
import { exportMSSQL } from '../mssql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBRelationship } from '@/lib/domain/db-relationship';
import type { DBIndex } from '@/lib/domain/db-index';

const createField = (overrides: Partial<DBField>): DBField => ({
    id: 'field-id',
    name: 'field',
    type: { id: 'varchar', name: 'varchar' },
    primaryKey: false,
    nullable: true,
    unique: false,
    createdAt: Date.now(),
    ...overrides,
});

const createTable = (overrides: Partial<DBTable>): DBTable => ({
    id: 'table-id',
    name: 'table',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: Date.now(),
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: 'diagram-id',
    name: 'diagram',
    databaseType: DatabaseType.SQL_SERVER,
    tables: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

const createIndex = (overrides: Partial<DBIndex>): DBIndex => ({
    id: 'index-id',
    name: 'index',
    unique: false,
    fieldIds: [],
    createdAt: Date.now(),
    ...overrides,
});

it('exports character maximum length of -1 as MAX for varchar columns', () => {
    const bioField = createField({
        id: 'bio-field',
        name: 'bio',
        type: { id: 'varchar', name: 'varchar' },
        characterMaximumLength: '-1',
    });

    const usersTable = createTable({
        id: 'users-table',
        name: 'users',
        fields: [bioField],
    });

    const diagram = createDiagram({
        tables: [usersTable],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain('[bio] varchar(MAX)');
    expect(sql).not.toContain('varchar(-1)');
});

it('formats decimal columns with precision and scale in the correct order', () => {
    const priceField = createField({
        id: 'price-field',
        name: 'price',
        type: { id: 'decimal', name: 'decimal' },
        precision: 10,
        scale: 2,
    });

    const productsTable = createTable({
        id: 'products-table',
        name: 'products',
        fields: [priceField],
    });

    const diagram = createDiagram({
        tables: [productsTable],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain('[price] decimal(10, 2)');
    expect(sql).not.toContain('decimal(2, 10)');
});

it('assigns foreign key column and referenced column to their respective tables in foreign key constraints', () => {
    const customerIdField = createField({
        id: 'order-customer-id',
        name: 'customer_id',
        type: { id: 'int', name: 'int' },
    });

    const ordersTable = createTable({
        id: 'orders-table',
        name: 'orders',
        fields: [customerIdField],
    });

    const customerPkField = createField({
        id: 'customer-id',
        name: 'id',
        type: { id: 'int', name: 'int' },
        primaryKey: true,
    });

    const customersTable = createTable({
        id: 'customers-table',
        name: 'customers',
        fields: [customerPkField],
    });

    const relationship: DBRelationship = {
        id: 'rel-orders-customers',
        name: 'FK_orders_customers',
        sourceTableId: ordersTable.id,
        targetTableId: customersTable.id,
        sourceFieldId: customerIdField.id,
        targetFieldId: customerPkField.id,
        sourceCardinality: 'many',
        targetCardinality: 'one',
        createdAt: Date.now(),
    };

    const diagram = createDiagram({
        tables: [ordersTable, customersTable],
        relationships: [relationship],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain(
        'ALTER TABLE [orders] ADD CONSTRAINT [FK_orders_customers] FOREIGN KEY([customer_id]) REFERENCES [customers]([id]);'
    );
});

it('omits default clause for auto-incrementing columns', () => {
    const idField = createField({
        id: 'id-field',
        name: 'id',
        type: { id: 'int', name: 'int' },
        nullable: false,
        increment: true,
        default: '0',
    });

    const itemsTable = createTable({
        id: 'items-table',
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

it('exports unique indexes with the UNIQUE keyword', () => {
    const emailField = createField({
        id: 'email-field',
        name: 'email',
        type: { id: 'varchar', name: 'varchar' },
    });

    const emailIndex = createIndex({
        id: 'email-index',
        name: 'users_email',
        unique: true,
        fieldIds: [emailField.id],
    });

    const usersTable = createTable({
        id: 'users-table',
        name: 'users',
        fields: [emailField],
        indexes: [emailIndex],
    });

    const diagram = createDiagram({
        tables: [usersTable],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain(
        'CREATE UNIQUE INDEX [users_email] ON [users] ([email]);'
    );
});

it('qualifies table names with their schema in table creation statements', () => {
    const idField = createField({
        id: 'id-field',
        name: 'id',
        type: { id: 'int', name: 'int' },
    });

    const ordersTable = createTable({
        id: 'orders-table',
        name: 'orders',
        schema: 'sales',
        fields: [idField],
    });

    const diagram = createDiagram({
        tables: [ordersTable],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain('CREATE TABLE [sales].[orders] (');
});

it('exports primary key columns as NOT NULL when not nullable', () => {
    const idField = createField({
        id: 'id-field',
        name: 'id',
        type: { id: 'int', name: 'int' },
        primaryKey: true,
        nullable: false,
    });

    const usersTable = createTable({
        id: 'users-table',
        name: 'users',
        fields: [idField],
    });

    const diagram = createDiagram({
        tables: [usersTable],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain('[id] int NOT NULL');
});

it('prefixes index names with the schema name using an underscore for tables in a schema', () => {
    const emailField = createField({
        id: 'email-field',
        name: 'email',
        type: { id: 'varchar', name: 'varchar' },
    });

    const emailIndex = createIndex({
        id: 'email-index',
        name: 'idx_email',
        fieldIds: [emailField.id],
    });

    const usersTable = createTable({
        id: 'users-table',
        name: 'users',
        schema: 'app',
        fields: [emailField],
        indexes: [emailIndex],
    });

    const diagram = createDiagram({
        tables: [usersTable],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain(
        'CREATE INDEX [app_idx_email] ON [app].[users] ([email]);'
    );
});

it('groups foreign key constraints under the foreign key table schema comment', () => {
    const customerIdField = createField({
        id: 'order-customer-id',
        name: 'customer_id',
        type: { id: 'int', name: 'int' },
    });

    const ordersTable = createTable({
        id: 'orders-table',
        name: 'orders',
        schema: 'sales',
        fields: [customerIdField],
    });

    const customerPkField = createField({
        id: 'customer-id',
        name: 'id',
        type: { id: 'int', name: 'int' },
        primaryKey: true,
    });

    const customersTable = createTable({
        id: 'customers-table',
        name: 'customers',
        schema: 'core',
        fields: [customerPkField],
    });

    const relationship: DBRelationship = {
        id: 'rel-orders-customers',
        name: 'FK_orders_customers',
        sourceTableId: ordersTable.id,
        targetTableId: customersTable.id,
        sourceFieldId: customerIdField.id,
        targetFieldId: customerPkField.id,
        sourceCardinality: 'many',
        targetCardinality: 'one',
        createdAt: Date.now(),
    };

    const diagram = createDiagram({
        tables: [ordersTable, customersTable],
        relationships: [relationship],
    });

    const sql = exportMSSQL({ diagram });

    expect(sql).toContain(
        '-- Schema: sales\nALTER TABLE [sales].[orders] ADD CONSTRAINT [FK_orders_customers] FOREIGN KEY([customer_id]) REFERENCES [core].[customers]([id]);'
    );
});
