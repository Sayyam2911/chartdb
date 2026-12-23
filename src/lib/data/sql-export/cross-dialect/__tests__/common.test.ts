import { it, expect } from 'vitest';
import {
    escapeSQLComment,
    exportFieldComment,
    formatMSSQLTableComment,
    getInlineFK,
} from '../common';
import { DatabaseType } from '@/lib/domain/database-type';
import type { DBField } from '@/lib/domain/db-field';
import type { DBRelationship } from '@/lib/domain/db-relationship';
import type { DBTable } from '@/lib/domain/db-table';
import type { Diagram } from '@/lib/domain/diagram';

const createField = (overrides: Partial<DBField>): DBField => ({
    id: 'field-1',
    name: 'field',
    type: { id: 'integer', name: 'INTEGER' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: 0,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable>): DBTable => ({
    id: 'table-1',
    name: 'table',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#ffffff',
    isView: false,
    createdAt: 0,
    ...overrides,
});

const createRelationship = (
    overrides: Partial<DBRelationship>
): DBRelationship => ({
    id: 'rel-1',
    name: 'rel_orders_customers',
    sourceTableId: 'orders',
    targetTableId: 'customers',
    sourceFieldId: 'f_customer_id',
    targetFieldId: 'f_id',
    sourceCardinality: 'many',
    targetCardinality: 'one',
    createdAt: 0,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: 'diagram-1',
    name: 'Test Diagram',
    databaseType: DatabaseType.POSTGRESQL,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

it('escapes all single quotes in a comment string by doubling them', () => {
    const comment = "user's customer's order";
    const result = escapeSQLComment(comment);

    expect(result).toBe("user''s customer''s order");
});

it('exports field comments with indentation and a trailing newline on each line', () => {
    const comment = 'User id';
    const result = exportFieldComment(comment);

    expect(result).toBe('    -- User id\n');
});

it('references the target column name rather than the source column name in inline foreign keys', () => {
    const ordersTable = createTable({
        id: 'table-orders',
        name: 'orders',
        fields: [
            createField({
                id: 'field-customer-id',
                name: 'customer_id',
            }),
        ],
    });

    const customersTable = createTable({
        id: 'table-customers',
        name: 'customers',
        fields: [
            createField({
                id: 'field-id',
                name: 'id',
            }),
        ],
    });

    const relationship = createRelationship({
        id: 'rel-orders-customers',
        sourceTableId: ordersTable.id,
        targetTableId: customersTable.id,
        sourceFieldId: 'field-customer-id',
        targetFieldId: 'field-id',
    });

    const diagram = createDiagram({
        tables: [ordersTable, customersTable],
        relationships: [relationship],
    });

    const result = getInlineFK(ordersTable, diagram);

    expect(result).toBe(
        '    FOREIGN KEY ("customer_id") REFERENCES "customers"("id")'
    );
});

it('escapes closing block comment delimiters when formatting MSSQL table comments', () => {
    const comment = 'Review notes: check */ edge cases';
    const result = formatMSSQLTableComment(comment);

    expect(result).toBe('/**\nReview notes: check * / edge cases\n*/\n');
});

it('replaces newline characters with spaces when escaping SQL comments', () => {
    const comment = 'First line\nSecond line';
    const result = escapeSQLComment(comment);

    expect(result).toBe('First line Second line');
});

it('qualifies foreign key target tables with the target schema instead of the source schema', () => {
    const invoicesTable = createTable({
        id: 'table-invoices',
        name: 'invoices',
        schema: 'billing',
        fields: [
            createField({
                id: 'field-account-id',
                name: 'account_id',
            }),
        ],
    });

    const accountsTable = createTable({
        id: 'table-accounts',
        name: 'accounts',
        schema: 'identity',
        fields: [
            createField({
                id: 'field-account-pk',
                name: 'id',
            }),
        ],
    });

    const relationship = createRelationship({
        id: 'rel-invoices-accounts',
        name: 'fk_invoices_accounts',
        sourceTableId: invoicesTable.id,
        targetTableId: accountsTable.id,
        sourceFieldId: 'field-account-id',
        targetFieldId: 'field-account-pk',
    });

    const diagram = createDiagram({
        tables: [invoicesTable, accountsTable],
        relationships: [relationship],
    });

    const result = getInlineFK(invoicesTable, diagram);

    expect(result).toBe(
        '    FOREIGN KEY ("account_id") REFERENCES "identity"."accounts"("id")'
    );
});
