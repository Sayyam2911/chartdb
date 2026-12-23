import { it, expect } from 'vitest';
import { validateMySQLDialect } from '../mysql-validator';

it('prepends import summary warning at the beginning of warnings list', () => {
    const sql = `
CREATE TABLE users (
    id SERIAL PRIMARY KEY
);
`;
    const result = validateMySQLDialect(sql);

    expect(result.warnings[0]).toEqual({
        message: 'Found 1 table to import.',
        type: 'compatibility',
    });
    expect(result.warnings[1]).toEqual({
        message:
            'Line 3: SERIAL is PostgreSQL syntax. Use AUTO_INCREMENT in MySQL.',
        type: 'compatibility',
    });
});

it('counts views defined with CREATE OR REPLACE VIEW syntax', () => {
    const sql = 'CREATE OR REPLACE VIEW active_users AS SELECT id FROM users;';
    const result = validateMySQLDialect(sql);

    expect(result.viewCount).toBe(1);
    expect(result.warnings).toEqual([
        {
            message: 'Found 1 view to import.',
            type: 'compatibility',
        },
    ]);
});

it('pluralizes views correctly when importing one table and multiple views', () => {
    const sql = `
CREATE TABLE users (id INT PRIMARY KEY);
CREATE VIEW active_users AS SELECT id FROM users;
CREATE VIEW inactive_users AS SELECT id FROM users;
`;
    const result = validateMySQLDialect(sql);

    expect(result.tableCount).toBe(1);
    expect(result.viewCount).toBe(2);
    expect(result.warnings[0].message).toBe(
        'Found 1 table and 2 views to import.'
    );
});

it('counts tables defined with lowercase create table syntax', () => {
    const sql = 'create table users (id int);';
    const result = validateMySQLDialect(sql);

    expect(result.tableCount).toBe(1);
    expect(result.warnings).toEqual([
        {
            message: 'Found 1 table to import.',
            type: 'compatibility',
        },
    ]);
});
