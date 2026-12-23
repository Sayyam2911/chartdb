import { expect, it } from 'vitest';
import { DatabaseType, type DBTable } from '@/lib/domain';
import type { ViewInfo } from '../../metadata-types/view-info';
import { createDependenciesFromMetadata } from '../dependencies';

const createMockTable = (
    id: string,
    name: string,
    schema: string | undefined,
    isView: boolean = false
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
    createdAt: 1000,
});

it('resolves unqualified table references within a view to the view schema', async () => {
    const viewSql = 'CREATE VIEW analytics.v_orders AS SELECT * FROM orders';
    const view: ViewInfo = {
        schema: 'analytics',
        view_name: 'v_orders',
        view_definition: Buffer.from(viewSql).toString('base64'),
    };
    const viewTable = createMockTable('view-1', 'v_orders', 'analytics', true);
    const ordersTable = createMockTable(
        'table-1',
        'orders',
        'analytics',
        false
    );

    const dependencies = await createDependenciesFromMetadata({
        views: [view],
        tables: [viewTable, ordersTable],
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].tableId).toBe('table-1');
    expect(dependencies[0].dependentTableId).toBe('view-1');
});

