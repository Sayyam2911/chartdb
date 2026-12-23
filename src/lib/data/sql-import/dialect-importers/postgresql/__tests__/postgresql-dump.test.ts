import { it, expect } from 'vitest';
import { fromPostgresDump } from '../postgresql-dump';

it('should not assign delete action to update action when on update is omitted', async () => {
    const dump = `
        CREATE TABLE users (
            id integer NOT NULL,
            name text
        );
        CREATE TABLE orders (
            id integer NOT NULL,
            user_id integer
        );
        ALTER TABLE ONLY orders
            ADD CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    `;

    const result = await fromPostgresDump(dump);

    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].deleteAction).toBe('CASCADE');
    expect(result.relationships[0].updateAction).toBeUndefined();
});

it('should mark all columns of a composite primary key as primary keys', async () => {
    const dump = `
        CREATE TABLE order_items (
            order_id integer NOT NULL,
            item_id integer NOT NULL,
            quantity integer
        );
        ALTER TABLE ONLY order_items
            ADD CONSTRAINT order_items_pkey PRIMARY KEY (order_id, item_id);
    `;

    const result = await fromPostgresDump(dump);

    expect(result.tables).toHaveLength(1);
    const table = result.tables[0];
    const orderIdCol = table.columns.find((c) => c.name === 'order_id');
    const itemIdCol = table.columns.find((c) => c.name === 'item_id');

    expect(orderIdCol?.primaryKey).toBe(true);
    expect(itemIdCol?.primaryKey).toBe(true);
});
