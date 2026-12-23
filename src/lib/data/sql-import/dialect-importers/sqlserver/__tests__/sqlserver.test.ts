import { expect, it } from 'vitest';
import { fromSQLServer } from '../sqlserver';

it('should link cross-schema foreign keys to the target schema table rather than same-named tables in the source schema', async () => {
    const sql = `
        CREATE TABLE [inventory].[items] (
            [item_id] INT PRIMARY KEY,
            [name] NVARCHAR(100) NOT NULL
        );

        CREATE TABLE [sales].[items] (
            [item_id] INT PRIMARY KEY,
            [sku] NVARCHAR(50) NOT NULL
        );

        CREATE TABLE [sales].[orders] (
            [order_id] INT PRIMARY KEY,
            [item_id] INT NOT NULL
        );

        ALTER TABLE [sales].[orders] ADD CONSTRAINT [FK_Orders_InventoryItems]
            FOREIGN KEY ([item_id]) REFERENCES [inventory].[items]([item_id]);
    `;

    const result = await fromSQLServer(sql);

    const inventoryItems = result.tables.find(
        (t) => t.schema === 'inventory' && t.name === 'items'
    );
    const salesItems = result.tables.find(
        (t) => t.schema === 'sales' && t.name === 'items'
    );
    const relationship = result.relationships.find(
        (r) => r.name === 'FK_Orders_InventoryItems'
    );

    expect(inventoryItems).toBeDefined();
    expect(salesItems).toBeDefined();
    expect(relationship).toBeDefined();
    expect(relationship?.targetSchema).toBe('inventory');
    expect(relationship?.targetTable).toBe('items');
    expect(relationship?.targetTableId).toBe(inventoryItems?.id);
    expect(relationship?.targetTableId).not.toBe(salesItems?.id);
});

it('should extract check constraint expressions from create table statements without retaining leading check keyword', async () => {
    const sql = `
        CREATE TABLE [dbo].[products] (
            [id] INT PRIMARY KEY,
            [price] DECIMAL(10, 2) NOT NULL,
            CHECK (price > 0)
        );
    `;

    const result = await fromSQLServer(sql);

    const productTable = result.tables.find((t) => t.name === 'products');
    expect(productTable).toBeDefined();
    expect(productTable?.checkConstraints).toEqual([
        {
            expression: 'price > 0',
        },
    ]);
});
