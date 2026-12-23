import { it, expect } from 'vitest';
import { fromSQLServer } from '../sqlserver';

it('marks primary key columns defined without an explicit NOT NULL clause as not nullable', async () => {
    const sql = `
        CREATE TABLE accounts (
            id INT PRIMARY KEY,
            email NVARCHAR(100) NOT NULL
        );
    `;

    const result = await fromSQLServer(sql);

    expect(result.tables).toHaveLength(1);
    const idColumn = result.tables[0].columns.find((col) => col.name === 'id');
    expect(idColumn).toBeDefined();
    expect(idColumn?.primaryKey).toBe(true);
    expect(idColumn?.nullable).toBe(false);
});

it('does not mark individual columns in a composite primary key as unique', async () => {
    const sql = `
        CREATE TABLE order_items (
            order_id INT NOT NULL,
            item_id INT NOT NULL,
            quantity INT NOT NULL,
            PRIMARY KEY (order_id, item_id)
        );
    `;

    const result = await fromSQLServer(sql);

    expect(result.tables).toHaveLength(1);
    const orderIdColumn = result.tables[0].columns.find(
        (col) => col.name === 'order_id'
    );
    const itemIdColumn = result.tables[0].columns.find(
        (col) => col.name === 'item_id'
    );

    expect(orderIdColumn).toBeDefined();
    expect(orderIdColumn?.primaryKey).toBe(true);
    expect(orderIdColumn?.unique).toBe(false);

    expect(itemIdColumn).toBeDefined();
    expect(itemIdColumn?.primaryKey).toBe(true);
    expect(itemIdColumn?.unique).toBe(false);
});
