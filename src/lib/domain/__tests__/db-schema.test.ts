import { it, expect } from 'vitest';
import {
    schemaNameToSchemaId,
    schemaNameToDomainSchemaName,
} from '../db-schema';

it('converts schema name with multiple spaces into schema ID with underscores for all spaces', () => {
    expect(schemaNameToSchemaId('my test schema')).toBe('my_test_schema');
});

it('normalizes whitespace-only schema name to undefined', () => {
    expect(schemaNameToDomainSchemaName('   ')).toBeUndefined();
});
