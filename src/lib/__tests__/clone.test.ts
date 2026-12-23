import { it, expect } from 'vitest';
import { cloneDiagram } from '../clone';
import {
    DatabaseType,
    type Diagram,
    type DBTable,
    type DBDependency,
    type Note,
} from '../domain';

it('preserves dependency direction by correctly assigning tableId and dependentTableId', () => {
    const tableA: DBTable = {
        id: 'table-source',
        name: 'users',
        x: 0,
        y: 0,
        fields: [],
        indexes: [],
        color: '#000000',
        isView: false,
        createdAt: 1000,
    };

    const tableB: DBTable = {
        id: 'table-target',
        name: 'orders',
        x: 100,
        y: 100,
        fields: [],
        indexes: [],
        color: '#000000',
        isView: false,
        createdAt: 1000,
    };

    const dependency: DBDependency = {
        id: 'dep-1',
        tableId: 'table-target',
        dependentTableId: 'table-source',
        createdAt: 1000,
    };

    const diagram: Diagram = {
        id: 'diag-1',
        name: 'Test Diagram',
        databaseType: DatabaseType.POSTGRESQL,
        tables: [tableA, tableB],
        dependencies: [dependency],
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
    };

    const { diagram: cloned, idsMap } = cloneDiagram(diagram);

    expect(cloned.dependencies).toHaveLength(1);
    const clonedDep = cloned.dependencies?.[0];
    expect(clonedDep).toBeDefined();
    expect(clonedDep?.tableId).toBe(idsMap.get('table-target'));
    expect(clonedDep?.dependentTableId).toBe(idsMap.get('table-source'));
});

it('assigns a newly generated id to cloned diagram notes', () => {
    const note: Note = {
        id: 'note-original-id',
        content: 'Important diagram note',
        x: 50,
        y: 50,
        width: 200,
        height: 150,
        color: '#ffeb3b',
    };

    const diagram: Diagram = {
        id: 'diag-2',
        name: 'Note Diagram',
        databaseType: DatabaseType.POSTGRESQL,
        notes: [note],
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
    };

    const { diagram: cloned, idsMap } = cloneDiagram(diagram);

    expect(cloned.notes).toHaveLength(1);
    const clonedNote = cloned.notes?.[0];
    expect(clonedNote).toBeDefined();
    expect(clonedNote?.id).toBe(idsMap.get('note-original-id'));
    expect(clonedNote?.id).not.toBe('note-original-id');
});
