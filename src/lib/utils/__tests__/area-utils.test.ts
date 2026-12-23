import { expect, it } from 'vitest';
import type { Area } from '@/lib/domain/area';
import type { DBTable } from '@/lib/domain/db-table';
import {
    arrangeTablesForArea,
    findContainingArea,
    isTableInsideArea,
    updateTablesParentAreas,
} from '../area-utils';

const createTable = (overrides?: Partial<DBTable>): DBTable => ({
    id: 'table-1',
    name: 'users',
    schema: 'public',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#3b82f6',
    isView: false,
    createdAt: Date.now(),
    ...overrides,
});

const createArea = (overrides?: Partial<Area>): Area => ({
    id: 'area-1',
    name: 'Auth Area',
    x: 0,
    y: 0,
    width: 500,
    height: 500,
    color: '#ef4444',
    ...overrides,
});

it('prioritizes the area with the highest order when a table is inside multiple overlapping areas', () => {
    const lowerOrderArea = createArea({
        id: 'area-lower',
        order: 1,
        x: 0,
        y: 0,
        width: 400,
        height: 400,
    });
    const higherOrderArea = createArea({
        id: 'area-higher',
        order: 2,
        x: 0,
        y: 0,
        width: 400,
        height: 400,
    });
    const table = createTable({
        x: 50,
        y: 50,
        width: 100,
    });

    const containingArea = findContainingArea(table, [
        lowerOrderArea,
        higherOrderArea,
    ]);

    expect(containingArea?.id).toBe('area-higher');
});

it('resets parentAreaId to null when a table is no longer inside any area', () => {
    const table = createTable({
        id: 'table-1',
        parentAreaId: 'area-1',
        x: 1000,
        y: 1000,
    });
    const area = createArea({
        id: 'area-1',
        x: 0,
        y: 0,
        width: 300,
        height: 300,
    });

    const updatedTables = updateTablesParentAreas([table], [area]);

    expect(updatedTables[0].parentAreaId).toBeNull();
});

it('correctly determines a table is inside an area when the area is offset from canvas origin', () => {
    const area = createArea({
        x: 100,
        y: 100,
        width: 300,
        height: 300,
    });
    const table = createTable({
        x: 150,
        y: 120,
        width: 200,
    });

    expect(isTableInsideArea(table, area)).toBe(true);
});

it('returns false when a table bottom boundary extends beyond the bottom of the area', () => {
    const area = createArea({
        x: 0,
        y: 0,
        width: 300,
        height: 200,
    });
    const table = createTable({
        x: 50,
        y: 180,
        width: 100,
    });

    expect(isTableInsideArea(table, area)).toBe(false);
});

it('does not mutate original table objects when arranging tables for an area', () => {
    const table = createTable({
        id: 'table-1',
        x: 50,
        y: 50,
        width: 100,
    });
    const areaRect = { x: 0, y: 0, width: 500, height: 500 };

    arrangeTablesForArea([table], [], areaRect);

    expect(table.x).toBe(50);
    expect(table.y).toBe(50);
});

it('preserves the area dimensions when arranging an empty list of tables', () => {
    const areaRect = { x: 100, y: 100, width: 400, height: 300 };

    const result = arrangeTablesForArea([], [], areaRect);

    expect(result.requiredWidth).toBe(400);
    expect(result.requiredHeight).toBe(300);
});
