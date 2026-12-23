import { it, expect, vi } from 'vitest';
import {
    cloneDiagramWithRunningIds,
    diagramFromJSONInput,
    runningIdGenerator,
} from '../export-import-utils';
import { DatabaseType } from '../domain/database-type';
import type { Diagram } from '../domain/diagram';
import type { DBTable } from '../domain/db-table';

it('runningIdGenerator produces sequential IDs starting from zero for each independent generator', () => {
    const firstGenerator = runningIdGenerator();
    expect(firstGenerator()).toBe('0');
    expect(firstGenerator()).toBe('1');

    const secondGenerator = runningIdGenerator();
    expect(secondGenerator()).toBe('0');
    expect(secondGenerator()).toBe('1');
});

it('cloneDiagramWithRunningIds replaces entity identifiers with sequential numeric IDs starting from zero', () => {
    const table: DBTable = {
        id: 'orig-table-id',
        name: 'users',
        x: 0,
        y: 0,
        fields: [],
        indexes: [],
        color: '#123456',
        isView: false,
        createdAt: 1000,
    };

    const diagram: Diagram = {
        id: 'orig-diag',
        name: 'Test Diagram',
        databaseType: DatabaseType.POSTGRESQL,
        tables: [table],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const { diagram: clonedDiagram, idsMap } =
        cloneDiagramWithRunningIds(diagram);

    expect(clonedDiagram.id).toBe('0');
    expect(clonedDiagram.tables?.[0].id).toBe('1');
    expect(idsMap.get('orig-table-id')).toBe('1');
});

it('diagramFromJSONInput records current import time as createdAt instead of preserving historical creation date', () => {
    vi.useFakeTimers();
    try {
        const importTime = new Date('2025-06-15T12:00:00.000Z');
        vi.setSystemTime(importTime);

        const historicalDate = '2020-01-01T00:00:00.000Z';
        const json = JSON.stringify({
            id: 'imported-diagram',
            name: 'Historical Diagram',
            databaseType: DatabaseType.POSTGRESQL,
            createdAt: historicalDate,
        });

        const diagram = diagramFromJSONInput(json);

        expect(diagram.createdAt).toEqual(importTime);
    } finally {
        vi.useRealTimers();
    }
});
