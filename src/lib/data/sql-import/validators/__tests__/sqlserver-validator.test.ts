import { it, expect } from 'vitest';
import { validateSQLServerDialect } from '../sqlserver-validator';

it('includes viewCount in the validation result when views are present', () => {
    const sql = 'CREATE VIEW active_users AS SELECT 1;';
    const result = validateSQLServerDialect(sql);
    expect(result.viewCount).toBe(1);
});

it('counts views created using CREATE OR ALTER VIEW syntax', () => {
    const sql = 'CREATE OR ALTER VIEW active_users AS SELECT 1;';
    const result = validateSQLServerDialect(sql);
    expect(result.viewCount).toBe(1);
});

it('does not count comment lines mentioning CREATE TABLE as table definitions', () => {
    const sql = '-- Note: CREATE TABLE omitted\nSELECT 1;';
    const result = validateSQLServerDialect(sql);
    expect(result.tableCount).toBe(0);
});

it('rejects SQL scripts containing only whitespace as empty', () => {
    const sql = '   \n  \t  ';
    const result = validateSQLServerDialect(sql);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContainEqual(
        expect.objectContaining({
            message: 'SQL script is empty',
        })
    );
});

it('reports 1-based line number in AUTO_INCREMENT compatibility warning', () => {
    const sql = 'CREATE TABLE users (id INT AUTO_INCREMENT);';
    const result = validateSQLServerDialect(sql);
    expect(result.warnings).toContainEqual(
        expect.objectContaining({
            message:
                'Line 1: AUTO_INCREMENT is MySQL syntax. Use IDENTITY in SQL Server.',
            type: 'compatibility',
        })
    );
});

it('includes an import summary warning when only views are present', () => {
    const sql = 'CREATE VIEW active_users AS SELECT 1;';
    const result = validateSQLServerDialect(sql);
    expect(result.warnings).toContainEqual({
        message: 'Found 1 view to import.',
        type: 'compatibility',
    });
});
