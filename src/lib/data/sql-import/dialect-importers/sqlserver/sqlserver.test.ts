import { it, expect } from 'vitest';
import { fromSQLServer } from './sqlserver';

it('should extract only explicit columns when a view defines an explicit column list', async () => {
    const sql = `
        CREATE VIEW v_user_summary (user_alias, total_score)
        AS SELECT username, score FROM users;
    `;
    const result = await fromSQLServer(sql);
    const view = result.tables.find(
        (t) => t.isView && t.name === 'v_user_summary'
    );

    expect(view).toBeDefined();
    expect(view?.columns).toHaveLength(2);
    expect(view?.columns.map((c) => c.name)).toEqual([
        'user_alias',
        'total_score',
    ]);
});
