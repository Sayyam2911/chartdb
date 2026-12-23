import { it, expect } from 'vitest';
import { Buffer } from 'node:buffer';
import { createDependenciesFromMetadata } from '../dependencies';
import { DatabaseType, type DBTable } from '@/lib/domain';
import type { ViewInfo } from '../../metadata-types/view-info';

const createMockTable = (
    id: string,
    name: string,
    schema: string,
    isView = false
): DBTable => ({
    id,
    name,
    schema,
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#000000',
    isView,
    createdAt: Date.now(),
});

it('binds view dependency to the referenced table in the matching schema when multiple schemas have tables with the same name', async () => {
    const ordersPublic = createMockTable(
        'table-public-orders',
        'orders',
        'public'
    );
    const ordersArchive = createMockTable(
        'table-archive-orders',
        'orders',
        'archive'
    );
    const archiveViewTable = createMockTable(
        'view-archive-summary',
        'archive_summary',
        'archive',
        true
    );

    const archiveView: ViewInfo = {
        schema: 'archive',
        view_name: 'archive_summary',
        view_definition: Buffer.from(
            'CREATE VIEW archive_summary AS SELECT * FROM archive.orders',
            'utf-8'
        ).toString('base64'),
    };

    const dependencies = await createDependenciesFromMetadata({
        views: [archiveView],
        tables: [ordersPublic, ordersArchive, archiveViewTable],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].tableId).toBe('table-archive-orders');
    expect(dependencies[0].dependentSchema).toBe('archive');
});

it('preserves explicit schema qualification when creating dependency for a table referenced across schemas', async () => {
    const hrEmployees = createMockTable(
        'table-hr-employees',
        'employees',
        'hr'
    );
    const publicReportView = createMockTable(
        'view-public-report',
        'report',
        'public',
        true
    );

    const reportView: ViewInfo = {
        schema: 'public',
        view_name: 'report',
        view_definition: Buffer.from(
            'CREATE VIEW report AS SELECT * FROM hr.employees',
            'utf-8'
        ).toString('base64'),
    };

    const dependencies = await createDependenciesFromMetadata({
        views: [reportView],
        tables: [hrEmployees, publicReportView],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].tableId).toBe('table-hr-employees');
    expect(dependencies[0].dependentSchema).toBe('hr');
    expect(dependencies[0].schema).toBe('public');
    expect(dependencies[0].dependentTableId).toBe('view-public-report');
});

it('extracts schema and table names from three-part identifiers in SQL Server view definitions', async () => {
    const dboOrders = createMockTable('table-dbo-orders', 'orders', 'dbo');
    const dboOrdersSummaryView = createMockTable(
        'view-dbo-orders-summary',
        'orders_summary',
        'dbo',
        true
    );

    const sqlServerView: ViewInfo = {
        schema: 'dbo',
        view_name: 'orders_summary',
        view_definition: Buffer.from(
            'CREATE VIEW [dbo].[orders_summary] AS SELECT * FROM [salesdb].[dbo].[orders]',
            'utf16le'
        ).toString('base64'),
    };

    const dependencies = await createDependenciesFromMetadata({
        views: [sqlServerView],
        tables: [dboOrders, dboOrdersSummaryView],
        databaseType: DatabaseType.SQL_SERVER,
    });

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].tableId).toBe('table-dbo-orders');
    expect(dependencies[0].dependentSchema).toBe('dbo');
    expect(dependencies[0].dependentTableId).toBe('view-dbo-orders-summary');
});

it('creates dependencies when view schema contains unnormalized whitespace matching normalized table schema', async () => {
    const publicProducts = createMockTable(
        'table-public-products',
        'products',
        'public'
    );
    const catalogViewTable = createMockTable(
        'view-public-catalog',
        'catalog',
        'public',
        true
    );

    const catalogView: ViewInfo = {
        schema: '  public  ',
        view_name: 'catalog',
        view_definition: Buffer.from(
            'CREATE VIEW catalog AS SELECT * FROM public.products',
            'utf-8'
        ).toString('base64'),
    };

    const dependencies = await createDependenciesFromMetadata({
        views: [catalogView],
        tables: [publicProducts, catalogViewTable],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].tableId).toBe('table-public-products');
    expect(dependencies[0].dependentTableId).toBe('view-public-catalog');
});

it('preserves schema qualification when a table is referenced both without and with schema qualification', async () => {
    const billingInvoices = createMockTable(
        'table-billing-invoices',
        'invoices',
        'billing'
    );
    const invoiceSummaryView = createMockTable(
        'view-public-invoice-summary',
        'invoice_summary',
        'public',
        true
    );

    const invoiceView: ViewInfo = {
        schema: 'public',
        view_name: 'invoice_summary',
        view_definition: Buffer.from(
            'CREATE VIEW invoice_summary AS SELECT * FROM invoices JOIN billing.invoices ON invoices.id = billing.invoices.id',
            'utf-8'
        ).toString('base64'),
    };

    const dependencies = await createDependenciesFromMetadata({
        views: [invoiceView],
        tables: [billingInvoices, invoiceSummaryView],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].tableId).toBe('table-billing-invoices');
    expect(dependencies[0].dependentSchema).toBe('billing');
    expect(dependencies[0].dependentTableId).toBe(
        'view-public-invoice-summary'
    );
});

it('creates dependency for table referenced without schema prefix using view schema', async () => {
    const publicUsers = createMockTable(
        'table-public-users',
        'users',
        'public'
    );
    const publicUserSummaryView = createMockTable(
        'view-public-user-summary',
        'user_summary',
        'public',
        true
    );

    const userSummaryView: ViewInfo = {
        schema: 'public',
        view_name: 'user_summary',
        view_definition: Buffer.from(
            'CREATE VIEW user_summary AS SELECT * FROM users',
            'utf-8'
        ).toString('base64'),
    };

    const dependencies = await createDependenciesFromMetadata({
        views: [userSummaryView],
        tables: [publicUsers, publicUserSummaryView],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].tableId).toBe('table-public-users');
    expect(dependencies[0].dependentTableId).toBe('view-public-user-summary');
    expect(dependencies[0].schema).toBe('public');
    expect(dependencies[0].dependentSchema).toBe('public');
});

it('creates dependency for tables referenced in a materialized view definition', async () => {
    const publicMembers = createMockTable(
        'table-public-members',
        'members',
        'public'
    );
    const activeMembersViewTable = createMockTable(
        'view-public-active-members',
        'active_members',
        'public',
        true
    );

    const activeMembersView: ViewInfo = {
        schema: 'public',
        view_name: 'active_members',
        view_definition: Buffer.from(
            'CREATE MATERIALIZED VIEW active_members AS SELECT * FROM public.members',
            'utf-8'
        ).toString('base64'),
    };

    const dependencies = await createDependenciesFromMetadata({
        views: [activeMembersView],
        tables: [publicMembers, activeMembersViewTable],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].tableId).toBe('table-public-members');
    expect(dependencies[0].dependentTableId).toBe('view-public-active-members');
    expect(dependencies[0].schema).toBe('public');
    expect(dependencies[0].dependentSchema).toBe('public');
});
