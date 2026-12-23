import { it, expect } from 'vitest';
import { fromSQLite } from '../sqlite';

it('should exclude foreign key relationships that contain invalid SQL keywords as target column', async () => {
    const sql = `
CREATE TABLE users (
    id INTEGER PRIMARY KEY
);
CREATE TABLE posts (
    id INTEGER PRIMARY KEY,
    author_id INTEGER,
    invalid_col INTEGER,
    FOREIGN KEY (author_id) REFERENCES users(id),
    FOREIGN KEY (invalid_col) REFERENCES users(REFERENCES)
);
    `;

    const result = await fromSQLite(sql);

    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0]).toMatchObject({
        sourceColumn: 'author_id',
        targetTable: 'users',
        targetColumn: 'id',
    });
});

it('should create placeholder table with referenced target column name for missing foreign key target', async () => {
    const sql = `
CREATE TABLE books (
    id INTEGER PRIMARY KEY,
    author_id INTEGER,
    FOREIGN KEY (author_id) REFERENCES authors(id)
);
    `;

    const result = await fromSQLite(sql);

    const authorsTable = result.tables.find((t) => t.name === 'authors');
    expect(authorsTable).toBeDefined();
    expect(authorsTable?.columns[0]).toMatchObject({
        name: 'id',
        primaryKey: true,
        unique: true,
    });
});

it('should preserve explicit unique constraint on column in composite inline primary key', async () => {
    const sql = `
CREATE TEMPORARY TABLE user_roles (
    org_id INTEGER PRIMARY KEY,
    email VARCHAR UNIQUE PRIMARY KEY
);
    `;

    const result = await fromSQLite(sql);

    expect(result.tables).toHaveLength(1);
    const table = result.tables[0];
    const emailCol = table.columns.find((c) => c.name === 'email');
    expect(emailCol).toBeDefined();
    expect(emailCol?.unique).toBe(true);
});

