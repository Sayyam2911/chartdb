import { it, expect } from 'vitest';
import { fromPostgres } from '../postgresql';

it('should normalize double precision column types to double precision', async () => {
    const sql = `
        CREATE TABLE sensor_readings (
            id INTEGER PRIMARY KEY,
            reading DOUBLE PRECISION NOT NULL
        );
    `;

    const result = await fromPostgres(sql);

    expect(result.tables).toHaveLength(1);
    const columns = result.tables[0].columns;
    const readingCol = columns.find((col) => col.name === 'reading');

    expect(readingCol).toBeDefined();
    expect(readingCol?.type).toBe('double precision');
});

it('should correctly parse enum values containing escaped single quotes', async () => {
    const sql = `
        CREATE TYPE mood AS ENUM ('rock''n''roll', 'pop');
    `;

    const result = await fromPostgres(sql);

    expect(result.enums).toBeDefined();
    expect(result.enums).toHaveLength(1);
    expect(result.enums?.[0].values).toEqual(["rock'n'roll", 'pop']);
});

it('should set many-to-one cardinality for inline foreign key references in create table', async () => {
    const sql = `
        CREATE TABLE departments (
            id INTEGER PRIMARY KEY,
            name VARCHAR(100) NOT NULL
        );
        CREATE TABLE employees (
            id INTEGER PRIMARY KEY,
            department_id INTEGER REFERENCES departments(id)
        );
    `;

    const result = await fromPostgres(sql);

    expect(result.relationships).toHaveLength(1);
    const relationship = result.relationships[0];
    expect(relationship.sourceTable).toBe('employees');
    expect(relationship.targetTable).toBe('departments');
    expect(relationship.sourceCardinality).toBe('many');
    expect(relationship.targetCardinality).toBe('one');
});

it('should mark imported views with the isView flag', async () => {
    const sql = `
        CREATE TABLE products (
            id INTEGER PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            discontinued BOOLEAN NOT NULL
        );
        CREATE VIEW active_products AS
        SELECT id, name FROM products WHERE NOT discontinued;
    `;

    const result = await fromPostgres(sql);

    const view = result.tables.find(
        (table) => table.name === 'active_products'
    );
    expect(view).toBeDefined();
    expect(view?.isView).toBe(true);
});

it('should parse create unique index statements and attach indexes to tables', async () => {
    const sql = `
        CREATE TABLE accounts (
            id INTEGER PRIMARY KEY,
            username VARCHAR(50) NOT NULL
        );
        CREATE UNIQUE INDEX idx_accounts_username ON accounts (username);
    `;

    const result = await fromPostgres(sql);

    expect(result.tables).toHaveLength(1);
    const table = result.tables[0];
    expect(table.indexes).toHaveLength(1);
    expect(table.indexes[0].name).toBe('idx_accounts_username');
    expect(table.indexes[0].unique).toBe(true);
    expect(table.indexes[0].columns).toEqual(['username']);
});
