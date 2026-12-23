import { it, expect } from 'vitest';
import { sqlImportToDiagram } from '../index';
import { DatabaseType } from '@/lib/domain/database-type';

it('should sort tables before database views in the diagram tables list', async () => {
    const sql = `
        CREATE TABLE users (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL
        );

        CREATE VIEW active_users AS
        SELECT id, name FROM users;
    `;

    const diagram = await sqlImportToDiagram({
        sqlContent: sql,
        sourceDatabaseType: DatabaseType.POSTGRESQL,
        targetDatabaseType: DatabaseType.POSTGRESQL,
    });

    expect(diagram.tables).toBeDefined();
    expect(diagram.tables).toHaveLength(2);
    expect(diagram.tables?.[0].name).toBe('users');
    expect(diagram.tables?.[0].isView).toBe(false);
    expect(diagram.tables?.[1].name).toBe('active_users');
    expect(diagram.tables?.[1].isView).toBe(true);
});
