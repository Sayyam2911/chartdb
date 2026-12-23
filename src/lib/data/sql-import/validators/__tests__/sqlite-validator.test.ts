import { it, expect } from 'vitest';
import { validateSQLiteDialect } from '../sqlite-validator';

it('rejects whitespace-only SQL input as empty', () => {
    const result = validateSQLiteDialect('   \n\t  \n  ');

    expect(result.isValid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].message).toBe('SQL script is empty');
});

it('reports 1-based line number for unsupported CREATE SCHEMA statements', () => {
    const result = validateSQLiteDialect('CREATE SCHEMA test;');

    expect(result.isValid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].line).toBe(1);
});

it('counts indented CREATE TABLE statements towards tableCount', () => {
    const result = validateSQLiteDialect(
        '    CREATE TABLE users (id INTEGER);'
    );

    expect(result.tableCount).toBe(1);
});
