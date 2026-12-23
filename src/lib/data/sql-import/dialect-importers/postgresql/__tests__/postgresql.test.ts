import { it, expect } from 'vitest';
import { fromPostgres } from '../postgresql';

it('should mark imported views with isView true', async () => {
    const sql = `
CREATE TABLE employees (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(50) NOT NULL
);

CREATE VIEW active_employees AS
SELECT id, name FROM employees;
    `;

    const result = await fromPostgres(sql);

    const view = result.tables.find((t) => t.name === 'active_employees');
    expect(view).toBeDefined();
    expect(view?.isView).toBe(true);
});
