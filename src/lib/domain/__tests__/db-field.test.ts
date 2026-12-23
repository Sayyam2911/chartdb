import { it, expect } from 'vitest';
import { generateDBFieldSuffix, type DBField } from '../db-field';
import { DatabaseType } from '../database-type';

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: 'field-1',
    name: 'test_field',
    type: { id: 'varchar', name: 'varchar' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: 0,
    ...overrides,
});

it('should format both precision and scale in extended mode for decimal types', () => {
    const field = createField({
        type: { id: 'decimal', name: 'decimal' },
        precision: 10,
        scale: 2,
    });
    const suffix = generateDBFieldSuffix(field, {
        databaseType: DatabaseType.GENERIC,
        forceExtended: true,
        typeId: 'decimal',
    });
    expect(suffix).toBe('(10, 2)');
});

it('should use overridden typeId instead of field type when generating extended suffix', () => {
    const field = createField({
        type: { id: 'integer', name: 'integer' },
        characterMaximumLength: '255',
    });
    const suffix = generateDBFieldSuffix(field, {
        databaseType: DatabaseType.GENERIC,
        forceExtended: true,
        typeId: 'varchar',
    });
    expect(suffix).toBe('(255)');
});

it('should append array notation to existing length suffix for array fields', () => {
    const field = createField({
        type: { id: 'varchar', name: 'varchar' },
        characterMaximumLength: '255',
        isArray: true,
    });
    const suffix = generateDBFieldSuffix(field, {
        databaseType: DatabaseType.POSTGRESQL,
    });
    expect(suffix).toBe('(255)[]');
});
