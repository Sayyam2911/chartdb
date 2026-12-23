import { it, expect } from 'vitest';
import { View } from 'lucide-react';
import { DatabaseType } from '@/lib/domain';
import { generateTreeDataByAreas, generateTreeDataBySchemas } from '../utils';
import type { AreaContext } from '../types';

it('should mark table with non-default schema as visible when filter includes that schema', () => {
    const nodes = generateTreeDataBySchemas({
        relevantTableData: [
            {
                id: 'table-1',
                name: 'analytics_events',
                schema: 'analytics',
            },
        ],
        databaseWithSchemas: true,
        databaseType: DatabaseType.POSTGRESQL,
        filter: {
            schemaIds: ['analytics'],
        },
    });

    expect(nodes).toHaveLength(1);
    expect(nodes[0].context.visible).toBe(true);
    expect(nodes[0].children?.[0].context.visible).toBe(true);
});

it('should group tables without explicit schema under the database default schema', () => {
    const nodes = generateTreeDataBySchemas({
        relevantTableData: [
            {
                id: 'table-1',
                name: 'users',
                schema: null,
            },
        ],
        databaseWithSchemas: true,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(nodes).toHaveLength(1);
    expect(nodes[0].name).toBe('public');
    expect(nodes[0].id).toBe('schema-public');
});

it('should preserve raw area id in area node context', () => {
    const nodes = generateTreeDataByAreas({
        areas: [
            {
                id: 'area-1',
                name: 'User Management',
                x: 0,
                y: 0,
                width: 200,
                height: 150,
                color: '#3b82f6',
            },
        ],
        databaseType: DatabaseType.POSTGRESQL,
        relevantTableData: [
            {
                id: 'table-1',
                name: 'users',
                parentAreaId: 'area-1',
            },
        ],
    });

    expect(nodes).toHaveLength(1);
    expect(nodes[0].id).toBe('area-area-1');
    const areaContext = nodes[0].context as AreaContext;
    expect(areaContext.id).toBe('area-1');
});

it('should exclude areas that contain no tables from the generated area tree', () => {
    const nodes = generateTreeDataByAreas({
        areas: [
            {
                id: 'area-empty',
                name: 'Empty Area',
                x: 0,
                y: 0,
                width: 200,
                height: 150,
                color: '#3b82f6',
            },
        ],
        databaseType: DatabaseType.POSTGRESQL,
        relevantTableData: [],
    });

    expect(nodes).toHaveLength(0);
});

it('should mark a schema as visible when all of its own tables are visible even if tables in other schemas are hidden', () => {
    const nodes = generateTreeDataBySchemas({
        relevantTableData: [
            {
                id: 'table-1',
                name: 'users',
                schema: 'auth',
            },
            {
                id: 'table-2',
                name: 'logs',
                schema: 'system',
            },
        ],
        databaseWithSchemas: true,
        databaseType: DatabaseType.POSTGRESQL,
        filter: {
            tableIds: ['table-1'],
        },
    });

    const authSchemaNode = nodes.find((node) => node.name === 'auth');
    expect(authSchemaNode?.context.visible).toBe(true);
});

it('should use the view icon for database views in the tree', () => {
    const nodes = generateTreeDataBySchemas({
        relevantTableData: [
            {
                id: 'table-1',
                name: 'active_users',
                schema: 'public',
                isView: true,
            },
        ],
        databaseWithSchemas: true,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(nodes[0].children?.[0].icon).toBe(View);
});
