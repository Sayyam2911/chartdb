import { expect, it } from 'vitest';
import {
    DBCustomTypeKind,
    type DBCustomType,
    type DBField,
    type DBTable,
} from '@/lib/domain';
import { checkIfCustomTypeUsed } from '../utils';

const createCustomType = (overrides?: Partial<DBCustomType>): DBCustomType => ({
    id: 'type-1',
    name: 'status_type',
    kind: DBCustomTypeKind.enum,
    values: ['active', 'inactive'],
    ...overrides,
});

const createField = (overrides?: Partial<DBField>): DBField => ({
    id: 'field-1',
    name: 'status',
    type: { id: 'dt-1', name: 'STATUS_TYPE' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: 0,
    ...overrides,
});

const createTable = (overrides?: Partial<DBTable>): DBTable => ({
    id: 'table-1',
    name: 'users',
    x: 0,
    y: 0,
    fields: [createField()],
    indexes: [],
    color: '#ffffff',
    isView: false,
    createdAt: 0,
    ...overrides,
});

it('returns false when a field type name matches the custom type name with different casing', () => {
    const customType = createCustomType({ name: 'status_type' });
    const tables = [
        createTable({
            fields: [
                createField({
                    type: { id: 'dt-1', name: 'STATUS_TYPE' },
                }),
            ],
        }),
    ];

    expect(checkIfCustomTypeUsed({ customType, tables })).toBe(false);
});
