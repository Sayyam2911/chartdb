import { it, expect } from 'vitest';
import { fromMySQL } from '../mysql';

it('should resolve foreign key in ALTER TABLE when referencing table in another database', async () => {
    const sql = `
CREATE TABLE \`auth.users\` (
    id INT PRIMARY KEY
) PARTITION BY HASH(id);

CREATE TABLE \`shop.orders\` (
    id INT PRIMARY KEY,
    u_id INT
);

ALTER TABLE shop.orders ADD CONSTRAINT fk_user FOREIGN KEY (u_id) REFERENCES auth.users(id);
    `;
    const result = await fromMySQL(sql);
    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].sourceTable).toBe('orders');
    expect(result.relationships[0].targetTable).toBe('users');
});

it('should determine many-to-one cardinality for foreign key referencing column of composite primary key', async () => {
    const sql = `CREATE TABLE parent (id INT PRIMARY KEY); CREATE TABLE child (user_id INT, team_id INT, PRIMARY KEY (user_id, team_id), FOREIGN KEY (user_id) REFERENCES parent(id));`;
    const result = await fromMySQL(sql);
    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].sourceCardinality).toBe('many');
});
