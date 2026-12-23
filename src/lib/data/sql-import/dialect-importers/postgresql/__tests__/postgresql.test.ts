import { it, expect } from 'vitest';
import { fromPostgres } from '../postgresql';

it('preserves precision and scale in numeric column types', async () => {
    const sql = `
        CREATE TABLE products (
            id INTEGER PRIMARY KEY,
            price NUMERIC(10, 2)
        );
    `;

    const result = await fromPostgres(sql);

    expect(result.tables).toHaveLength(1);
    const priceColumn = result.tables[0].columns.find(
        (col) => col.name === 'price'
    );
    expect(priceColumn).toBeDefined();
    expect(priceColumn?.type).toBe('numeric(10,2)');
});

it('parses separate CREATE UNIQUE INDEX statements and attaches them to the table', async () => {
    const sql = `
        CREATE TABLE users (
            id INTEGER PRIMARY KEY,
            email VARCHAR(255) NOT NULL
        );
        CREATE UNIQUE INDEX users_email_idx ON users (email);
    `;

    const result = await fromPostgres(sql);

    expect(result.tables).toHaveLength(1);
    expect(result.tables[0].indexes).toHaveLength(1);
    expect(result.tables[0].indexes[0]).toEqual({
        name: 'users_email_idx',
        columns: ['email'],
        unique: true,
        type: undefined,
    });
});

it('marks imported views with isView flag set to true', async () => {
    const sql = `
        CREATE TABLE users (
            id INTEGER PRIMARY KEY,
            name VARCHAR(100) NOT NULL
        );
        CREATE VIEW active_users AS SELECT id, name FROM users;
    `;

    const result = await fromPostgres(sql);

    const view = result.tables.find((t) => t.name === 'active_users');
    expect(view).toBeDefined();
    expect(view?.isView).toBe(true);
});
