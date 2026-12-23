import { it, expect } from 'vitest';
import { fromSQLServer } from '../sqlserver';

it('should extract check constraint expression without leading CHECK keyword', async () => {
    const sql = `
        CREATE TABLE [dbo].[products] (
            [id] INT PRIMARY KEY,
            [price] DECIMAL(10, 2),
            CHECK (price > 0)
        );
    `;

    const result = await fromSQLServer(sql);
    expect(result.tables).toHaveLength(1);
    expect(result.tables[0].checkConstraints).toEqual([
        { expression: 'price > 0' },
    ]);
});

it('should not mark composite primary key columns as individually unique', async () => {
    const sql = `
        CREATE TABLE [dbo].[order_items] (
            [order_id] INT NOT NULL,
            [item_id] INT NOT NULL,
            [quantity] INT NOT NULL,
            PRIMARY KEY ([order_id], [item_id])
        );
    `;

    const result = await fromSQLServer(sql);
    expect(result.tables).toHaveLength(1);
    const orderIdCol = result.tables[0].columns.find(
        (c) => c.name === 'order_id'
    );
    const itemIdCol = result.tables[0].columns.find(
        (c) => c.name === 'item_id'
    );

    expect(orderIdCol).toBeDefined();
    expect(orderIdCol?.primaryKey).toBe(true);
    expect(orderIdCol?.unique).toBe(false);

    expect(itemIdCol).toBeDefined();
    expect(itemIdCol?.primaryKey).toBe(true);
    expect(itemIdCol?.unique).toBe(false);
});
