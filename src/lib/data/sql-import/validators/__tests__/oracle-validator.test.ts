import { it, expect } from 'vitest';
import { validateOracleDialect } from '../oracle-validator';

it('should count tables defined with leading whitespace or indentation', () => {
    const sql = '    CREATE TABLE employees (id NUMBER PRIMARY KEY);';
    const result = validateOracleDialect(sql);

    expect(result.tableCount).toBe(1);
});

it('should warn when case-insensitive identity declaration syntax is used', () => {
    const sql = 'CREATE TABLE orders (id INT identity(1, 1));';
    const result = validateOracleDialect(sql);

    expect(
        result.warnings.some((w) =>
            w.message.includes('IDENTITY(seed, increment) is SQL Server syntax')
        )
    ).toBe(true);
});

it('should not produce a varchar warning for nvarchar max column types', () => {
    const sql = 'CREATE TABLE articles (content NVARCHAR(max));';
    const result = validateOracleDialect(sql);

    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0].message).toContain('NVARCHAR(max)');
    expect(
        result.warnings.some((w) =>
            w.message.includes(': VARCHAR(max) is SQL Server syntax')
        )
    ).toBe(false);
});
