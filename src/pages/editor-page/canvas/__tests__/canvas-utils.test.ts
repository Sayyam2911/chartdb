import { it, expect } from 'vitest';
import {
    findTableOverlapping,
    findOverlappingTables,
    getCardinalityMarkerId,
} from '../canvas-utils';
import { addEdge, createGraph, getNeighbors } from '@/lib/graph';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { TableNodeType } from '../table-node/table-node';

const createMockField = (id: string): DBField => ({
    id,
    name: `field_${id}`,
    type: { id: 'integer', name: 'INTEGER' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: 0,
});

const createMockTable = (overrides: Partial<DBTable> = {}): DBTable => ({
    id: 'table_1',
    name: 'Table 1',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: 0,
    ...overrides,
});

const createMockTableNode = (
    table: DBTable,
    overrides: Partial<TableNodeType> = {}
): TableNodeType => ({
    id: table.id,
    type: 'table',
    position: { x: table.x, y: table.y },
    data: {
        table,
        isOverlapping: false,
    },
    ...overrides,
});

it('removes edge from overlap graph when tables no longer overlap', () => {
    const table1 = createMockTable({ id: 'table_1', x: 0, y: 0 });
    const table2 = createMockTable({ id: 'table_2', x: 1000, y: 1000 });

    let graph = createGraph<string>();
    graph = addEdge(graph, table1.id, table2.id);

    const updatedGraph = findTableOverlapping(
        { table: table1 },
        { tables: [table2] },
        graph
    );

    expect(getNeighbors(updatedGraph, table1.id)).toEqual([]);
});

it('detects table node overlap based on table field height when measured height is not available', () => {
    const table1 = createMockTable({
        id: 'table_1',
        x: 0,
        y: 0,
        expanded: true,
        fields: Array.from({ length: 20 }, (_, i) => createMockField(`f_${i}`)),
    });
    const table2 = createMockTable({
        id: 'table_2',
        x: 0,
        y: 400,
        fields: [createMockField('f_other')],
    });
    const node1 = createMockTableNode(table1);
    const node2 = createMockTableNode(table2);

    const graph = findOverlappingTables({ nodes: [node1, node2] });

    expect(getNeighbors(graph, 'table_1')).toContain('table_2');
});

it('formats cardinality marker id with cardinality before side', () => {
    const markerId = getCardinalityMarkerId({
        cardinality: 'one',
        selected: false,
        side: 'left',
    });

    expect(markerId).toBe('cardinality_not_selected_one_left');
});

it('detects table node overlap at dragged position rather than saved position', () => {
    const table1 = createMockTable({ id: 'table_1', x: 0, y: 0 });
    const table2 = createMockTable({ id: 'table_2', x: 500, y: 500 });
    const node1 = createMockTableNode(table1, {
        position: { x: 500, y: 500 },
    });
    const node2 = createMockTableNode(table2);

    const graph = findOverlappingTables({ nodes: [node1, node2] });

    expect(getNeighbors(graph, 'table_1')).toContain('table_2');
});

it('does not create self-referencing overlap edges for a table', () => {
    const table = createMockTable({ id: 'table_1', x: 0, y: 0 });

    const graph = findOverlappingTables({ tables: [table] });

    expect(getNeighbors(graph, table.id)).toBeUndefined();
});
