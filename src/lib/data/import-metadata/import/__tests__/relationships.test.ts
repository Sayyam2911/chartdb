import { expect, it } from 'vitest';
import { createRelationshipsFromMetadata } from '../relationships';
import type { DBField, DBTable } from '@/lib/domain';
import type { ForeignKeyInfo } from '../../metadata-types/foreign-key-info';

const createTestField = (
    overrides: Partial<DBField> & { name: string }
): DBField => ({
    id: `field-${overrides.name}`,
    type: { id: 'integer', name: 'integer' },
    primaryKey: false,
    unique: false,
    nullable: false,
    createdAt: Date.now(),
    ...overrides,
});

const createTestTable = (
    overrides: Partial<DBTable> & { id: string; name: string }
): DBTable => ({
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: Date.now(),
    ...overrides,
});

it('resolves the source table matching both name and schema when multiple schemas contain tables with the same name', () => {
    const publicOrders = createTestTable({
        id: 'table-public-orders',
        name: 'orders',
        schema: 'public',
        fields: [
            createTestField({
                id: 'field-pub-customer-id',
                name: 'customer_id',
            }),
        ],
    });

    const archiveOrders = createTestTable({
        id: 'table-archive-orders',
        name: 'orders',
        schema: 'archive',
        fields: [
            createTestField({
                id: 'field-arc-customer-id',
                name: 'customer_id',
            }),
        ],
    });

    const publicCustomers = createTestTable({
        id: 'table-public-customers',
        name: 'customers',
        schema: 'public',
        fields: [
            createTestField({
                id: 'field-pub-id',
                name: 'id',
                primaryKey: true,
                unique: true,
            }),
        ],
    });

    const foreignKey: ForeignKeyInfo = {
        schema: 'archive',
        table: 'orders',
        column: 'customer_id',
        foreign_key_name: 'fk_archive_orders_customer',
        reference_schema: 'public',
        reference_table: 'customers',
        reference_column: 'id',
        fk_def: 'FOREIGN KEY (customer_id) REFERENCES public.customers(id)',
    };

    const relationships = createRelationshipsFromMetadata({
        foreignKeys: [foreignKey],
        tables: [publicOrders, archiveOrders, publicCustomers],
    });

    expect(relationships).toHaveLength(1);
    expect(relationships[0].targetTableId).toBe('table-archive-orders');
});

it('creates a relationship when the foreign key column name differs from the referenced column name', () => {
    const postsTable = createTestTable({
        id: 'table-posts',
        name: 'posts',
        schema: 'public',
        fields: [
            createTestField({ id: 'field-post-author-id', name: 'author_id' }),
        ],
    });

    const usersTable = createTestTable({
        id: 'table-users',
        name: 'users',
        schema: 'public',
        fields: [
            createTestField({
                id: 'field-user-id',
                name: 'id',
                primaryKey: true,
                unique: true,
            }),
        ],
    });

    const foreignKey: ForeignKeyInfo = {
        schema: 'public',
        table: 'posts',
        column: 'author_id',
        foreign_key_name: 'fk_posts_author',
        reference_schema: 'public',
        reference_table: 'users',
        reference_column: 'id',
        fk_def: 'FOREIGN KEY (author_id) REFERENCES users(id)',
    };

    const relationships = createRelationshipsFromMetadata({
        foreignKeys: [foreignKey],
        tables: [postsTable, usersTable],
    });

    expect(relationships).toHaveLength(1);
    expect(relationships[0].sourceFieldId).toBe('field-user-id');
    expect(relationships[0].targetFieldId).toBe('field-post-author-id');
});

it('assigns the referenced table schema to sourceSchema and the foreign key table schema to targetSchema', () => {
    const ordersTable = createTestTable({
        id: 'table-orders',
        name: 'orders',
        schema: 'sales',
        fields: [
            createTestField({
                id: 'field-order-customer-id',
                name: 'customer_id',
            }),
        ],
    });

    const customersTable = createTestTable({
        id: 'table-customers',
        name: 'customers',
        schema: 'core',
        fields: [
            createTestField({
                id: 'field-customer-id',
                name: 'id',
                primaryKey: true,
                unique: true,
            }),
        ],
    });

    const foreignKey: ForeignKeyInfo = {
        schema: 'sales',
        table: 'orders',
        column: 'customer_id',
        foreign_key_name: 'fk_sales_orders_core_customers',
        reference_schema: 'core',
        reference_table: 'customers',
        reference_column: 'id',
        fk_def: 'FOREIGN KEY (customer_id) REFERENCES core.customers(id)',
    };

    const relationships = createRelationshipsFromMetadata({
        foreignKeys: [foreignKey],
        tables: [ordersTable, customersTable],
    });

    expect(relationships).toHaveLength(1);
    expect(relationships[0].sourceSchema).toBe('core');
    expect(relationships[0].targetSchema).toBe('sales');
});
