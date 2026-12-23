import { it, expect } from 'vitest';
import { validateOracleDialect } from '../oracle-validator';

it('should report isValid as true when SQL contains non-fatal compatibility warnings', () => {
    const sql = 'CREATE TABLE items (id INT AUTO_INCREMENT);';
    const result = validateOracleDialect(sql);

    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.errors).toHaveLength(0);
    expect(result.isValid).toBe(true);
});

it('should count tables defined with lowercase create table statements', () => {
    const sql = 'create table users (id number);';
    const result = validateOracleDialect(sql);

    expect(result.tableCount).toBe(1);
});

it('should return invalid status with an error for whitespace-only SQL input', () => {
    const sql = '   \n  \t  ';
    const result = validateOracleDialect(sql);

    expect(result.isValid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].message).toBe('SQL script is empty');
});

it('should warn when MySQL MEDIUMINT data type is used', () => {
    const sql = 'CREATE TABLE metrics (val MEDIUMINT);';
    const result = validateOracleDialect(sql);

    expect(result.warnings).toContainEqual({
        message:
            'Line 1: MEDIUMINT is not an Oracle type. Consider using NUMBER(7) instead.',
        type: 'compatibility',
    });
});

it('should warn when SQL Server IDENTITY syntax with multi-digit seed is used', () => {
    const sql = 'CREATE TABLE accounts (id INT IDENTITY(10, 1));';
    const result = validateOracleDialect(sql);

    expect(result.warnings).toContainEqual({
        message:
            'Line 1: IDENTITY(seed, increment) is SQL Server syntax. Use GENERATED AS IDENTITY in Oracle.',
        type: 'compatibility',
    });
});

it('should not report JSONB compatibility warning for valid Oracle JSON column', () => {
    const sql = 'CREATE TABLE documents (data JSON);';
    const result = validateOracleDialect(sql);

    expect(result.warnings).toHaveLength(0);
});
