import { it, expect } from 'vitest';
import { fromPostgres } from './postgresql';

it('preserves precision and scale in order for numeric columns', async () => {
    const sql = `
        CREATE TABLE items (
            price NUMERIC(10, 2) NOT NULL
        );
    `;

    const result = await fromPostgres(sql);

    expect(result.tables).toHaveLength(1);
    expect(result.tables[0].columns).toHaveLength(1);
    expect(result.tables[0].columns[0].name).toBe('price');
    expect(result.tables[0].columns[0].type).toBe('numeric(10,2)');
});
