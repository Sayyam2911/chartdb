import { it, expect } from 'vitest';
import {
    adjustTablePositions,
    adjustTablePositionsWithoutAreas,
    generateTableKey,
    positionTablesWithinArea,
    type DBTable,
} from '../db-table';
import type { DBRelationship } from '../db-relationship';
import type { Area } from '../area';

const createTable = (id: string, name: string): DBTable => ({
    id,
    name,
    x: 0,
    y: 0,
    fields: [
        {
            id: `${id}_id`,
            name: 'id',
            type: { id: 'integer', name: 'integer' },
            primaryKey: true,
            unique: true,
            nullable: false,
            createdAt: 1,
        },
    ],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: 1,
});

it('omits the schema prefix when generating a key for an undefined schema name', () => {
    const key = generateTableKey({
        schemaName: undefined,
        tableName: 'users',
    });

    expect(key).toBe('.users');
});

it('arranges connected tables around a referenced table that only has incoming relationships', () => {
    const users = createTable('users', 'users');
    const orders = createTable('orders', 'orders');
    const profiles = createTable('profiles', 'profiles');
    const reviews = createTable('reviews', 'reviews');

    const relationships: DBRelationship[] = [
        {
            id: 'rel_orders_users',
            name: 'fk_orders_users',
            sourceTableId: 'orders',
            targetTableId: 'users',
            sourceFieldId: 'orders_id',
            targetFieldId: 'users_id',
            sourceCardinality: 'many',
            targetCardinality: 'one',
            createdAt: 1,
        },
        {
            id: 'rel_profiles_users',
            name: 'fk_profiles_users',
            sourceTableId: 'profiles',
            targetTableId: 'users',
            sourceFieldId: 'profiles_id',
            targetFieldId: 'users_id',
            sourceCardinality: 'one',
            targetCardinality: 'one',
            createdAt: 1,
        },
        {
            id: 'rel_reviews_users',
            name: 'fk_reviews_users',
            sourceTableId: 'reviews',
            targetTableId: 'users',
            sourceFieldId: 'reviews_id',
            targetFieldId: 'users_id',
            sourceCardinality: 'many',
            targetCardinality: 'one',
            createdAt: 1,
        },
    ];

    const adjusted = adjustTablePositionsWithoutAreas(
        [orders, users, profiles, reviews],
        relationships,
        'all'
    );

    const adjustedUsers = adjusted.find((table) => table.id === 'users');
    const adjustedOrders = adjusted.find((table) => table.id === 'orders');

    expect(adjustedUsers?.x).toBe(100);
    expect(adjustedUsers?.y).toBe(100);
    expect(adjustedOrders?.x).toBe(524);
    expect(adjustedOrders?.y).toBe(100);
});

it('positions tables in the correct grid row within an area when column count differs from row count', () => {
    const tables = [
        createTable('t0', 't0'),
        createTable('t1', 't1'),
        createTable('t2', 't2'),
        createTable('t3', 't3'),
    ];
    const area: Area = {
        id: 'area_1',
        name: 'Area 1',
        x: 0,
        y: 0,
        width: 790,
        height: 1000,
        color: '#3b82f6',
    };

    positionTablesWithinArea(tables, [], area);

    expect(tables[2].y).toBe(45);
    expect(tables[2].y).toBe(tables[0].y);
    expect(tables[3].y).toBe(525);
});

it('preserves positions of tables already inside area bounds when repositioning an overflowing table', () => {
    const tableInside = createTable('t_inside', 'Inside');
    tableInside.x = 100;
    tableInside.y = 100;

    const tableOutsidePadding = createTable('t_overflow', 'Overflow');
    tableOutsidePadding.x = 0;
    tableOutsidePadding.y = 0;

    const area: Area = {
        id: 'area_1',
        name: 'Area 1',
        x: 0,
        y: 0,
        width: 800,
        height: 800,
        color: '#3b82f6',
    };

    const adjusted = adjustTablePositions({
        tables: [tableInside, tableOutsidePadding],
        relationships: [],
        areas: [area],
    });

    const resultInside = adjusted.find((t) => t.id === 't_inside');
    expect(resultInside?.x).toBe(100);
    expect(resultInside?.y).toBe(100);
});

it('repositions a table extending into bottom padding of an area whose width exceeds height', () => {
    const table = createTable('t1', 'Table 1');
    table.x = 50;
    table.y = 220;

    const area: Area = {
        id: 'area_1',
        name: 'Area 1',
        x: 0,
        y: 0,
        width: 800,
        height: 300,
        color: '#3b82f6',
    };

    const adjusted = adjustTablePositions({
        tables: [table],
        relationships: [],
        areas: [area],
    });

    const result = adjusted.find((t) => t.id === 't1');
    expect(result?.y).toBe(45);
});

it('clamps table vertical position so its bottom edge does not exceed area bottom padding', () => {
    const tables = [createTable('t0', 't0'), createTable('t1', 't1')];
    const area: Area = {
        id: 'area_1',
        name: 'Area 1',
        x: 0,
        y: 0,
        width: 250,
        height: 200,
        color: '#3b82f6',
    };

    positionTablesWithinArea(tables, [], area);

    expect(tables[1].y).toBe(106);
});
