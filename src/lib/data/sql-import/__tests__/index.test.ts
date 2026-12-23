import { it, expect } from 'vitest';
import { sqlImportToDiagram, detectDatabaseType } from '../index';
import { DatabaseType } from '@/lib/domain/database-type';

it('adds primary key indexes to tables when importing SQL with primary key columns', async () => {
    const sql = `
        CREATE TABLE users (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL
        );
    `;

    const diagram = await sqlImportToDiagram({
        sqlContent: sql,
        sourceDatabaseType: DatabaseType.POSTGRESQL,
        targetDatabaseType: DatabaseType.POSTGRESQL,
    });

    const userTable = diagram.tables?.find((t) => t.name === 'users');
    expect(userTable).toBeDefined();
    expect(userTable?.indexes.length).toBeGreaterThan(0);
    const pkIndex = userTable?.indexes.find((idx) => idx.isPrimaryKey);
    expect(pkIndex).toBeDefined();
    expect(pkIndex?.unique).toBe(true);
});

it('sets the diagram databaseType to targetDatabaseType when target differs from source', async () => {
    const sql = `
        CREATE TABLE products (
            id SERIAL PRIMARY KEY,
            title VARCHAR(100) NOT NULL
        );
    `;

    const diagram = await sqlImportToDiagram({
        sqlContent: sql,
        sourceDatabaseType: DatabaseType.POSTGRESQL,
        targetDatabaseType: DatabaseType.MYSQL,
    });

    expect(diagram.databaseType).toBe(DatabaseType.MYSQL);
});

it('parses primary key constraints from PostgreSQL dump format containing ALTER TABLE ONLY', async () => {
    const sql = `
SET statement_timeout = 0;

CREATE TABLE public.authors (
    id integer NOT NULL,
    name text NOT NULL
);

ALTER TABLE ONLY public.authors
    ADD CONSTRAINT authors_pkey PRIMARY KEY (id);
    `;

    const diagram = await sqlImportToDiagram({
        sqlContent: sql,
        sourceDatabaseType: DatabaseType.POSTGRESQL,
        targetDatabaseType: DatabaseType.POSTGRESQL,
    });

    const authorTable = diagram.tables?.find((t) => t.name === 'authors');
    expect(authorTable).toBeDefined();
    const idField = authorTable?.fields.find((f) => f.name === 'id');
    expect(idField?.primaryKey).toBe(true);
});

it('imports CockroachDB SQL using PostgreSQL compatibility parser', async () => {
    const sql = `
        CREATE TABLE accounts (
            id INT PRIMARY KEY,
            balance DECIMAL NOT NULL
        );
    `;

    const diagram = await sqlImportToDiagram({
        sqlContent: sql,
        sourceDatabaseType: DatabaseType.COCKROACHDB,
        targetDatabaseType: DatabaseType.COCKROACHDB,
    });

    const accountTable = diagram.tables?.find((t) => t.name === 'accounts');
    expect(accountTable).toBeDefined();
    expect(accountTable?.fields.some((f) => f.name === 'balance')).toBe(true);
});

it('detects SQL Server dialect when custom schema brackets are used', () => {
    const detected = detectDatabaseType(
        'CREATE TABLE [sales].[orders] (id INT);'
    );
    expect(detected).toBe(DatabaseType.SQL_SERVER);
});

it('defaults to PostgreSQL parser when importing generic SQL without auto-detected dialect', async () => {
    const sql = `
        CREATE TABLE items (
            id INT PRIMARY KEY,
            title VARCHAR(100)
        );
    `;

    const diagram = await sqlImportToDiagram({
        sqlContent: sql,
        sourceDatabaseType: DatabaseType.GENERIC,
        targetDatabaseType: DatabaseType.GENERIC,
    });

    const itemTable = diagram.tables?.find((t) => t.name === 'items');
    expect(itemTable).toBeDefined();
    expect(itemTable?.fields.some((f) => f.name === 'title')).toBe(true);
});

it('detects PostgreSQL format when COPY statement specifies column names before FROM stdin', () => {
    const detected = detectDatabaseType('COPY users (id, name) FROM stdin;');
    expect(detected).toBe(DatabaseType.POSTGRESQL);
});

it('detects SQL Server format when table definition uses UNIQUEIDENTIFIER data type', () => {
    const detected = detectDatabaseType(
        'CREATE TABLE tokens (id UNIQUEIDENTIFIER PRIMARY KEY);'
    );
    expect(detected).toBe(DatabaseType.SQL_SERVER);
});

it('detects MySQL format when table column uses AUTO_INCREMENT attribute', () => {
    const detected = detectDatabaseType(
        'CREATE TABLE users (id INT AUTO_INCREMENT PRIMARY KEY);'
    );
    expect(detected).toBe(DatabaseType.MYSQL);
});
