import React from 'react';
import { act, renderHook } from '@testing-library/react';
import {
    ReactFlowProvider,
    useReactFlow,
    useStoreApi,
    type Node,
} from '@xyflow/react';
import { expect, it } from 'vitest';
import { useFocusOn } from '../use-focus-on';

const initialNodes: Node[] = [
    {
        id: 'note-1',
        position: { x: 0, y: 0 },
        data: {},
        selected: true,
    },
    {
        id: 'note-2',
        position: { x: 100, y: 100 },
        data: {},
        selected: false,
    },
    {
        id: 'table-1',
        position: { x: 200, y: 200 },
        data: {},
        selected: false,
    },
    {
        id: 'area-1',
        position: { x: 300, y: 300 },
        data: {},
        selected: false,
    },
];

type ProviderProps = React.ComponentProps<typeof ReactFlowProvider>;

const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(
        ReactFlowProvider,
        {
            defaultNodes: initialNodes,
        } as unknown as ProviderProps,
        children
    );

const useTestHook = () => {
    const focusOn = useFocusOn();
    const flow = useReactFlow();
    const store = useStoreApi();
    return { focusOn, flow, store };
};

it('deselects previously selected nodes when focusing on a note', () => {
    const { result } = renderHook(() => useTestHook(), {
        wrapper,
    });

    act(() => {
        result.current.focusOn.focusOnNote('note-2');
    });

    const note1 = result.current.flow.getNodes().find((n) => n.id === 'note-1');
    const note2 = result.current.flow.getNodes().find((n) => n.id === 'note-2');

    expect(note1?.selected).toBe(false);
    expect(note2?.selected).toBe(true);
});

it('selects the table by default when options are omitted', () => {
    const { result } = renderHook(() => useTestHook(), {
        wrapper,
    });

    act(() => {
        result.current.focusOn.focusOnTable('table-1');
    });

    const table = result.current.flow
        .getNodes()
        .find((n) => n.id === 'table-1');
    expect(table?.selected).toBe(true);
});

it('fits the view targeting the specific area node when focusing on an area', () => {
    const { result } = renderHook(() => useTestHook(), {
        wrapper,
    });

    act(() => {
        result.current.focusOn.focusOnArea('area-1');
    });

    const fitViewOptions = result.current.store.getState().fitViewOptions;
    expect(fitViewOptions?.nodes).toEqual([{ id: 'area-1' }]);
});

it('fits the view targeting both source and target table nodes when focusing on a relationship', () => {
    const { result } = renderHook(() => useTestHook(), {
        wrapper,
    });

    act(() => {
        result.current.focusOn.focusOnRelationship(
            'rel-1',
            'table-1',
            'table-2'
        );
    });

    const fitViewOptions = result.current.store.getState().fitViewOptions;
    expect(fitViewOptions?.nodes).toEqual([
        { id: 'table-1' },
        { id: 'table-2' },
    ]);
});
