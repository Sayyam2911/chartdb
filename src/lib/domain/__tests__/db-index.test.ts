import { it, expect } from 'vitest';
import {
    supportsGinIndex,
    canFieldsUseGinIndex,
    getTablePrimaryKeyIndex,
    type DBIndex,
} from '../db-index';
import type { DBField } from '../db-field';
import type { DBTable } from '../db-table';

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: 'field-1',
    name: 'column_1',
    type: { id: 'integer', name: 'integer' },
    primaryKey: false,
    unique: false,
    nullable: false,
    createdAt: 1000,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable> = {}): DBTable => ({
    id: 'table-1',
    name: 'test_table',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: 1000,
    ...overrides,
});

it('supports GIN index for array fields of types that do not natively support GIN', () => {
    const arrayField = createField({
        isArray: true,
        type: { id: 'integer', name: 'integer' },
    });

    expect(supportsGinIndex(arrayField)).toBe(true);
});

it('disallows GIN index when no fields are provided', () => {
    expect(canFieldsUseGinIndex([])).toBe(false);
});

it('updates existing primary key index field IDs when table primary key fields change', () => {
    const field1 = createField({ id: 'field-1', name: 'id', primaryKey: true });
    const field2 = createField({
        id: 'field-2',
        name: 'tenant_id',
        primaryKey: true,
    });

    const existingPKIndex: DBIndex = {
        id: 'pk-index-1',
        name: 'pk_test_table',
        unique: true,
        fieldIds: ['field-1'],
        createdAt: 1000,
        isPrimaryKey: true,
    };

    const table = createTable({
        fields: [field1, field2],
        indexes: [existingPKIndex],
    });

    const pkIndex = getTablePrimaryKeyIndex({ table });

    expect(pkIndex).not.toBeNull();
    expect(pkIndex?.fieldIds).toEqual(['field-1', 'field-2']);
});
