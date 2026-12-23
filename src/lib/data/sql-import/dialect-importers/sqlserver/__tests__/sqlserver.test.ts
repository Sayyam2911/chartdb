import { it, expect } from 'vitest';
import { fromSQLServer } from '../sqlserver';

it('should not mark columns as unique when primary key is composite', async () => {
    const sql = `
        CREATE TABLE order_items (
            order_id INT NOT NULL,
            item_id INT NOT NULL,
            quantity INT NOT NULL,
            PRIMARY KEY (order_id, item_id)
        );
    `;

    const result = await fromSQLServer(sql);

    const table = result.tables[0];
    const orderIdCol = table.columns.find((c) => c.name === 'order_id');
    const itemIdCol = table.columns.find((c) => c.name === 'item_id');

    expect(orderIdCol?.primaryKey).toBe(true);
    expect(orderIdCol?.unique).toBe(false);
    expect(itemIdCol?.primaryKey).toBe(true);
    expect(itemIdCol?.unique).toBe(false);
});

it('should extract check constraint expressions without trailing closing parenthesis', async () => {
    const sql = `
        CREATE TABLE products (
            id INT PRIMARY KEY,
            price DECIMAL(10, 2),
            CHECK (price > 0)
        );
    `;

    const result = await fromSQLServer(sql);

    const table = result.tables[0];
    expect(table.checkConstraints).toBeDefined();
    expect(table.checkConstraints).toHaveLength(1);
    expect(table.checkConstraints?.[0].expression).toBe('price > 0');
});

it('should preserve table order in the imported result', async () => {
    const sql = `
        CREATE TABLE users (
            id INT PRIMARY KEY
        );
        CREATE TABLE posts (
            id INT PRIMARY KEY
        );
    `;

    const result = await fromSQLServer(sql);

    expect(result.tables[0].name).toBe('users');
    expect(result.tables[1].name).toBe('posts');
});

it('should strip square brackets from explicit view column names', async () => {
    const sql = `
        CREATE VIEW [user_view] ([user_id], [user_name]) AS
        SELECT id, name FROM users;
    `;

    const result = await fromSQLServer(sql);

    const view = result.tables.find((t) => t.name === 'user_view');
    expect(view?.columns.map((c) => c.name)).toEqual(['user_id', 'user_name']);
});

it('should attach index to table with matching schema when table names are identical across schemas', async () => {
    const sql = `
        CREATE TABLE [dbo].[users] (
            id INT PRIMARY KEY,
            email NVARCHAR(255)
        );
        CREATE TABLE [custom].[users] (
            id INT PRIMARY KEY,
            email NVARCHAR(255)
        );
        CREATE INDEX [IX_custom_users_email] ON [custom].[users] ([email]);
    `;

    const result = await fromSQLServer(sql);

    const dboUsers = result.tables.find(
        (t) => t.name === 'users' && t.schema === 'dbo'
    );
    const customUsers = result.tables.find(
        (t) => t.name === 'users' && t.schema === 'custom'
    );

    expect(dboUsers?.indexes).toHaveLength(0);
    expect(customUsers?.indexes).toHaveLength(1);
    expect(customUsers?.indexes[0].name).toBe('IX_custom_users_email');
});
