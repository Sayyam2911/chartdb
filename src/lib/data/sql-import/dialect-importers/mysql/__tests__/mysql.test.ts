import { it, expect } from 'vitest';
import { fromMySQL } from '../mysql';

it('should set the referenced target column name for foreign keys added via alter table', async () => {
    const sql = `
CREATE TABLE users (
    id INT PRIMARY KEY,
    name VARCHAR(255)
);

CREATE TABLE orders (
    order_id INT PRIMARY KEY,
    customer_id INT
);

ALTER TABLE orders ADD CONSTRAINT fk_orders_users FOREIGN KEY (customer_id) REFERENCES users(id);
    `;

    const result = await fromMySQL(sql);
    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].sourceColumn).toBe('customer_id');
    expect(result.relationships[0].targetColumn).toBe('id');
});

it('should strip database prefix from table name when qualified with a dot', async () => {
    const sql = `
CREATE TABLE \`shop.users\` (
    id INT PRIMARY KEY
);
    `;

    const result = await fromMySQL(sql);
    expect(result.tables).toHaveLength(1);
    expect(result.tables[0].name).toBe('users');
    expect(result.tables[0].schema).toBe('shop');
});

it('should extract multiple check constraints from create table statement', async () => {
    const sql = `
CREATE TABLE products (
    id INT PRIMARY KEY,
    price DECIMAL(10, 2),
    discount DECIMAL(10, 2),
    CHECK (price > 0),
    CHECK (discount >= 0)
);
    `;

    const result = await fromMySQL(sql);
    expect(result.tables).toHaveLength(1);
    expect(result.tables[0].checkConstraints).toEqual([
        { expression: 'price > 0' },
        { expression: 'discount >= 0' },
    ]);
});

it('should report the correct 1-based line number for unsupported inline references', async () => {
    const sql = `CREATE TABLE users (
    id INT PRIMARY KEY
);

CREATE TABLE orders (
    order_id INT PRIMARY KEY,
    user_id INT REFERENCES users(id)
);`;

    await expect(fromMySQL(sql)).rejects.toThrow('(line 7)');
});

it('should import the final sql statement when it lacks a trailing semicolon', async () => {
    const sql = `
CREATE TABLE users (
    id INT PRIMARY KEY
);

CREATE VIEW user_view AS SELECT id FROM users
    `;

    const result = await fromMySQL(sql);
    expect(result.tables).toHaveLength(2);
    expect(result.tables[1].name).toBe('user_view');
});

it('should not duplicate foreign keys referencing tables defined later in the dump', async () => {
    const sql = `
CREATE TABLE orders (
    id INT PRIMARY KEY,
    customer_id INT,
    CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE customers (
    id INT PRIMARY KEY,
    name VARCHAR(255)
);
    `;

    const result = await fromMySQL(sql);
    expect(result.relationships).toHaveLength(1);
});

it('should import non-unique index as non-unique when its name contains unique', async () => {
    const sql = `
CREATE TABLE items (
    id INT PRIMARY KEY,
    tag VARCHAR(50)
);

CREATE INDEX idx_unique_tag ON items(tag);
    `;

    const result = await fromMySQL(sql);
    const itemTable = result.tables.find((t) => t.name === 'items');
    const index = itemTable?.indexes.find((i) => i.name === 'idx_unique_tag');
    expect(index).toBeDefined();
    expect(index?.unique).toBe(false);
});

it('should not add duplicate standalone index when columns are already indexed', async () => {
    const sql = `
CREATE TABLE users (
    id INT,
    email VARCHAR(255),
    PRIMARY KEY (id)
);

CREATE INDEX idx_users_id ON users(id);
    `;

    const result = await fromMySQL(sql);
    const usersTable = result.tables.find((t) => t.name === 'users');
    expect(usersTable?.indexes).toHaveLength(1);
    expect(usersTable?.indexes[0].name).toBe('pk_users');
});
