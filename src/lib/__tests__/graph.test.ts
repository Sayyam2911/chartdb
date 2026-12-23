import { expect, it } from 'vitest';
import {
    addEdge,
    addVertex,
    createGraph,
    getNeighbors,
    removeEdge,
    removeVertex,
} from '../graph';

it('preserves existing neighbors when adding an already existing vertex', () => {
    const graph = createGraph<string>();
    addEdge(graph, 'A', 'B');
    addVertex(graph, 'A');
    expect(getNeighbors(graph, 'A')).toEqual(['B']);
});

it('retains subsequent neighbors of adjacent vertices when a vertex is removed', () => {
    const graph = createGraph<string>();
    addEdge(graph, 'B', 'A');
    addEdge(graph, 'B', 'C');
    removeVertex(graph, 'A');
    expect(getNeighbors(graph, 'B')).toEqual(['C']);
});

it('removes the edge from destination and preserves remaining source neighbors when removing an edge', () => {
    const graph = createGraph<string>();
    addEdge(graph, 'A', 'B');
    addEdge(graph, 'A', 'C');
    removeEdge(graph, 'A', 'B');
    expect(getNeighbors(graph, 'B')).toEqual([]);
    expect(getNeighbors(graph, 'A')).toEqual(['C']);
});

it('removes the vertex from the graph such that its neighbors are undefined', () => {
    const graph = createGraph<string>();
    addVertex(graph, 'A');
    removeVertex(graph, 'A');
    expect(getNeighbors(graph, 'A')).toBeUndefined();
});

it('updates the lastUpdated timestamp when adding a vertex', () => {
    const graph = createGraph<string>();
    graph.lastUpdated = 100;
    const updated = addVertex(graph, 'A');
    expect(updated.lastUpdated).toBeGreaterThan(100);
});
