import { it, expect } from 'vitest';
import {
    getTableIdWithSchemaSupport,
    getTypeArgs,
    isValidForeignKeyRelationship,
} from '../sqlite-common';

it('formats table identifier with schema name followed by table name', () => {
    const tableId = getTableIdWithSchemaSupport('users', 'auth');
    expect(tableId).toBe('auth.users');
});

it('assigns precision from first length element and scale from second length element', () => {
    const result = getTypeArgs({
        dataType: 'DECIMAL',
        length: [10, 2],
    });
    expect(result).toEqual({
        size: 10,
        precision: 10,
        scale: 2,
    });
});

it('rejects foreign key relationships referencing SQL keywords in lowercase', () => {
    const relationship = {
        sourceTable: 'orders',
        sourceColumn: 'user_id',
        targetTable: 'users',
        targetColumn: 'references',
    };
    const tables = [
        { id: '1', name: 'orders' },
        { id: '2', name: 'users' },
    ];

    const isValid = isValidForeignKeyRelationship(relationship, tables);
    expect(isValid).toBe(false);
});
