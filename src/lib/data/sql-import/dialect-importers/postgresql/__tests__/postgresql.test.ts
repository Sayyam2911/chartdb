import { it, expect } from 'vitest';
import { fromPostgres } from '../postgresql';

it('should flag created views with isView set to true', async () => {
    const sql = `
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL
);

CREATE VIEW active_users AS
    SELECT id, username FROM users;
`;

    const result = await fromPostgres(sql);

    const view = result.tables.find((t) => t.name === 'active_users');
    expect(view).toBeDefined();
    expect(view?.isView).toBe(true);
});
