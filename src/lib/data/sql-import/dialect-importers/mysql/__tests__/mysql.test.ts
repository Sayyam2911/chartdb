import { it, expect } from 'vitest';
import { fromMySQL } from '../mysql';

it('should extract simple table name without database prefix when creating qualified table', async () => {
    const sql = 'CREATE TABLE `mydb.users` (id INT PRIMARY KEY);';

    const result = await fromMySQL(sql);

    expect(result.tables).toHaveLength(1);
    expect(result.tables[0].name).toBe('users');
    expect(result.tables[0].schema).toBe('mydb');
});

it('should set updateAction and preserve deleteAction when parsing ALTER TABLE foreign key', async () => {
    const sql = `
CREATE TABLE users (
    id INT PRIMARY KEY
);

CREATE TABLE orders (
    id INT PRIMARY KEY,
    user_id INT
);

ALTER TABLE orders ADD CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE RESTRICT
    `;

    const result = await fromMySQL(sql);

    expect(result.relationships).toHaveLength(1);
    const fk = result.relationships[0];
    expect(fk.deleteAction).toBe('CASCADE');
    expect(fk.updateAction).toBe('RESTRICT');
});
