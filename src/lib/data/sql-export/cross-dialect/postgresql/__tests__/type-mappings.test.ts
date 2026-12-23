import { it, expect } from 'vitest';
import { getTypeMapping } from '../type-mappings';

it('maps PostgreSQL array types to SQL Server NVARCHAR(MAX)', () => {
    const mapping = getTypeMapping('text[]', 'sqlserver');
    expect(mapping).toBeDefined();
    expect(mapping?.targetType).toBe('NVARCHAR(MAX)');
});

it('maps PostgreSQL float type to MySQL DOUBLE', () => {
    const mapping = getTypeMapping('float', 'mysql');
    expect(mapping).toBeDefined();
    expect(mapping?.targetType).toBe('DOUBLE');
});

it('maps PostgreSQL timestamp with time zone type to SQL Server DATETIMEOFFSET', () => {
    const mapping = getTypeMapping('timestamp with time zone', 'sqlserver');
    expect(mapping).toBeDefined();
    expect(mapping?.targetType).toBe('DATETIMEOFFSET');
});
