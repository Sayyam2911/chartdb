import { it, expect } from 'vitest';
import { fromPostgresDump } from '../postgresql-dump';

it('resolves schema-qualified foreign keys when tables share the same name across different schemas', async () => {
    const sql = `
        CREATE TABLE auth.users (
            id integer NOT NULL,
            email text
        );

        CREATE TABLE public.users (
            id integer NOT NULL,
            username text
        );

        CREATE TABLE public.profiles (
            id integer NOT NULL,
            user_id integer NOT NULL
        );

        ALTER TABLE ONLY public.profiles
            ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);
    `;

    const result = await fromPostgresDump(sql);
    const authUsers = result.tables.find(
        (t) => t.schema === 'auth' && t.name === 'users'
    );
    const publicUsers = result.tables.find(
        (t) => t.schema === 'public' && t.name === 'users'
    );

    expect(authUsers).toBeDefined();
    expect(publicUsers).toBeDefined();
    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].targetTableId).toBe(authUsers?.id);
    expect(result.relationships[0].targetTableId).not.toBe(publicUsers?.id);
});

it('does not mark individual columns as unique for multi-column unique constraints', async () => {
    const sql = `
        CREATE TABLE users (
            id integer NOT NULL,
            first_name text NOT NULL,
            last_name text NOT NULL
        );

        ALTER TABLE ONLY users
            ADD CONSTRAINT users_full_name_unique UNIQUE (first_name, last_name);
    `;

    const result = await fromPostgresDump(sql);
    const userTable = result.tables.find((t) => t.name === 'users');
    const firstNameCol = userTable?.columns.find(
        (c) => c.name === 'first_name'
    );
    const lastNameCol = userTable?.columns.find((c) => c.name === 'last_name');

    expect(firstNameCol?.unique).toBe(false);
    expect(lastNameCol?.unique).toBe(false);
    expect(userTable?.indexes).toEqual(
        expect.arrayContaining([
            expect.objectContaining({
                name: 'users_full_name_unique',
                columns: ['first_name', 'last_name'],
                unique: true,
            }),
        ])
    );
});

it('sets the targetColumn of a foreign key to the referenced table column name rather than the source column name', async () => {
    const sql = `
        CREATE TABLE users (
            id integer NOT NULL,
            username text NOT NULL
        );

        CREATE TABLE posts (
            id integer NOT NULL,
            author_id integer NOT NULL
        );

        ALTER TABLE ONLY posts
            ADD CONSTRAINT posts_author_id_fkey FOREIGN KEY (author_id) REFERENCES users (id);
    `;

    const result = await fromPostgresDump(sql);

    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].sourceColumn).toBe('author_id');
    expect(result.relationships[0].targetColumn).toBe('id');
});

it('preserves self-referencing foreign key relationships where source and target tables are the same', async () => {
    const sql = `
        CREATE TABLE employees (
            id integer NOT NULL,
            manager_id integer
        );

        ALTER TABLE ONLY employees
            ADD CONSTRAINT employees_manager_id_fkey FOREIGN KEY (manager_id) REFERENCES employees(id);
    `;

    const result = await fromPostgresDump(sql);
    const employeesTable = result.tables.find((t) => t.name === 'employees');

    expect(employeesTable).toBeDefined();
    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].sourceTableId).toBe(employeesTable?.id);
    expect(result.relationships[0].targetTableId).toBe(employeesTable?.id);
    expect(result.relationships[0].sourceColumn).toBe('manager_id');
    expect(result.relationships[0].targetColumn).toBe('id');
});

it('extracts distinct ON UPDATE action when foreign key also defines an ON DELETE action', async () => {
    const sql = `
        CREATE TABLE users (
            id integer NOT NULL
        );

        CREATE TABLE orders (
            id integer NOT NULL,
            user_id integer NOT NULL
        );

        ALTER TABLE ONLY orders
            ADD CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE RESTRICT;
    `;

    const result = await fromPostgresDump(sql);

    expect(result.relationships).toHaveLength(1);
    expect(result.relationships[0].deleteAction).toBe('CASCADE');
    expect(result.relationships[0].updateAction).toBe('RESTRICT');
});

it('marks all columns as primary keys when a composite primary key constraint is added', async () => {
    const sql = `
        CREATE TABLE order_items (
            order_id integer NOT NULL,
            item_id integer NOT NULL,
            quantity integer NOT NULL
        );

        ALTER TABLE ONLY order_items
            ADD CONSTRAINT order_items_pkey PRIMARY KEY (order_id, item_id);
    `;

    const result = await fromPostgresDump(sql);
    const table = result.tables.find((t) => t.name === 'order_items');
    const orderIdCol = table?.columns.find((c) => c.name === 'order_id');
    const itemIdCol = table?.columns.find((c) => c.name === 'item_id');
    const quantityCol = table?.columns.find((c) => c.name === 'quantity');

    expect(orderIdCol?.primaryKey).toBe(true);
    expect(itemIdCol?.primaryKey).toBe(true);
    expect(quantityCol?.primaryKey).toBe(false);
});

it('preserves both indexes when multiple indexes cover the same columns in different order', async () => {
    const sql = `
        CREATE TABLE users (
            id integer NOT NULL,
            first_name text NOT NULL,
            last_name text NOT NULL
        );

        CREATE INDEX idx_users_first_last ON users (first_name, last_name);
        CREATE INDEX idx_users_last_first ON users (last_name, first_name);
    `;

    const result = await fromPostgresDump(sql);
    const userTable = result.tables.find((t) => t.name === 'users');

    expect(userTable?.indexes).toHaveLength(2);
    expect(userTable?.indexes).toEqual([
        expect.objectContaining({
            name: 'idx_users_first_last',
            columns: ['first_name', 'last_name'],
            unique: false,
        }),
        expect.objectContaining({
            name: 'idx_users_last_first',
            columns: ['last_name', 'first_name'],
            unique: false,
        }),
    ]);
});

it('creates a unique index when a single-column unique constraint is added', async () => {
    const sql = `
        CREATE TABLE users (
            id integer NOT NULL,
            email text NOT NULL
        );

        ALTER TABLE ONLY users
            ADD CONSTRAINT users_email_key UNIQUE (email);
    `;

    const result = await fromPostgresDump(sql);
    const userTable = result.tables.find((t) => t.name === 'users');

    expect(userTable?.indexes).toEqual([
        expect.objectContaining({
            name: 'users_email_key',
            columns: ['email'],
            unique: true,
        }),
    ]);
});
