import { it, expect } from 'vitest';
import { fromSQLite } from '../sqlite';

it('should retain foreign key relationship and create placeholder table when referencing a missing table', async () => {
    const sql = `
CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  content TEXT,
  FOREIGN KEY (post_id) REFERENCES posts(id)
);
    `;

    const result = await fromSQLite(sql);

    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0]).toMatchObject({
        sourceTable: 'comments',
        sourceColumn: 'post_id',
        targetTable: 'posts',
        targetColumn: 'id',
    });

    const postsTable = result.tables.find((table) => table.name === 'posts');
    expect(postsTable).toBeDefined();
});

it('should create placeholder table with referenced target column name rather than referencing source column name', async () => {
    const sql = `
CREATE TABLE articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id INTEGER NOT NULL,
  FOREIGN KEY (author_id) REFERENCES users(user_id)
);
    `;

    const result = await fromSQLite(sql);

    const usersTable = result.tables.find((table) => table.name === 'users');
    expect(usersTable).toBeDefined();
    expect(usersTable?.columns).toHaveLength(1);
    expect(usersTable?.columns[0]).toMatchObject({
        name: 'user_id',
        primaryKey: true,
    });
    expect(usersTable?.columns.some((col) => col.name === 'author_id')).toBe(
        false
    );
});

it('should filter out foreign key relationships that reference invalid column keywords', async () => {
    const sql = `
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT
);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(PRIMARY)
);
    `;

    const result = await fromSQLite(sql);

    expect(result.tables).toHaveLength(2);
    expect(result.relationships).toHaveLength(0);
});

it('should successfully parse table and columns when column types are enclosed in quotes', async () => {
    const sql = `
CREATE TABLE products (
  "id" "INTEGER" PRIMARY KEY,
  "name" "TEXT"
);
    `;

    const result = await fromSQLite(sql);

    expect(result.tables).toHaveLength(1);
    const table = result.tables[0];
    expect(table.name).toBe('products');
    expect(table.columns).toHaveLength(2);
    expect(table.columns[0].name).toBe('id');
    expect(table.columns[1].name).toBe('name');
});

it('should map columns declared with INT type to INTEGER', async () => {
    const sql = `
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  age INT
);
    `;

    const result = await fromSQLite(sql);
    expect(result.tables).toHaveLength(1);
    const usersTable = result.tables[0];
    const ageColumn = usersTable.columns.find((col) => col.name === 'age');
    expect(ageColumn).toBeDefined();
    expect(ageColumn?.type).toBe('INTEGER');
});

it('should retain all check constraints when a table has multiple check constraints', async () => {
    const sql = `
CREATE TABLE "user-profile" (
  age INTEGER,
  status TEXT,
  CHECK (age >= 18),
  CHECK (status != '')
);
    `;

    const result = await fromSQLite(sql);
    expect(result.tables).toHaveLength(1);
    const table = result.tables[0];
    expect(table.checkConstraints).toHaveLength(2);
    expect(table.checkConstraints?.[0].expression).toBe('age >= 18');
    expect(table.checkConstraints?.[1].expression).toBe("status != ''");
});
