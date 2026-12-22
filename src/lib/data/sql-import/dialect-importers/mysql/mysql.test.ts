import { it, expect } from 'vitest';
import { fromMySQL } from './mysql';

it('should assign many-to-one cardinality for standard foreign keys parsed via fallback', async () => {
    const sql = `
CREATE TABLE authors (id INT PRIMARY KEY);
CREATE TABLE books (
    id INT,
    author_id INT,
    FOREIGN KEY (author_id) REFERENCES authors(id)
) PARTITION BY HASH(id);
`;
    const result = await fromMySQL(sql);
    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].sourceCardinality).toBe('many');
    expect(result.relationships[0].targetCardinality).toBe('one');
});

it('should process the final view statement when the SQL dump has no trailing semicolon', async () => {
    const sql = `
CREATE TABLE users (id INT PRIMARY KEY);
CREATE VIEW user_view AS SELECT id FROM users
`;
    const result = await fromMySQL(sql);
    const view = result.tables.find((t) => t.name === 'user_view');
    expect(view).toBeDefined();
    expect(view?.isView).toBe(true);
});

