import { renderHook, act } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import type { TreeNode } from '../tree';
import { useTree } from '../use-tree';

type TestTypes = 'folder' | 'item';

interface TestContext {
    folder: { path: string };
    item: { path: string };
}

it('sets node expanded state to false when collapsing an expanded node', async () => {
    const { result } = renderHook(() => useTree<TestTypes, TestContext>({}));

    await act(async () => {
        await result.current.toggleNode('folder-1', 'folder', {
            path: '/folder-1',
        });
    });

    expect(result.current.expanded['folder-1']).toBe(true);

    await act(async () => {
        await result.current.toggleNode('folder-1', 'folder', {
            path: '/folder-1',
        });
    });

    expect(result.current.expanded['folder-1']).toBe(false);
});

it('uses the controlled expanded prop over internal expanded state when provided', () => {
    const controlledExpanded = { 'folder-1': true };
    const { result } = renderHook(() =>
        useTree<TestTypes, TestContext>({
            expanded: controlledExpanded,
        })
    );

    expect(result.current.expanded).toEqual(controlledExpanded);
});

it('retains previously fetched dynamic children when re-expanding a node with static children', async () => {
    const staticChild: TreeNode<TestTypes, TestContext> = {
        id: 'static-child',
        name: 'Static Child',
        type: 'item',
        context: { path: '/static' },
    };
    const dynamicChild: TreeNode<TestTypes, TestContext> = {
        id: 'dynamic-child',
        name: 'Dynamic Child',
        type: 'item',
        context: { path: '/dynamic' },
    };

    const fetchChildren = vi.fn().mockResolvedValue([dynamicChild]);

    const { result } = renderHook(() =>
        useTree<TestTypes, TestContext>({
            fetchChildren,
        })
    );

    await act(async () => {
        await result.current.toggleNode(
            'folder-1',
            'folder',
            { path: '/folder-1' },
            [staticChild]
        );
    });

    expect(result.current.loadedChildren['folder-1']).toEqual([
        staticChild,
        dynamicChild,
    ]);

    await act(async () => {
        await result.current.toggleNode(
            'folder-1',
            'folder',
            { path: '/folder-1' },
            [staticChild]
        );
    });

    await act(async () => {
        await result.current.toggleNode(
            'folder-1',
            'folder',
            { path: '/folder-1' },
            [staticChild]
        );
    });

    expect(result.current.loadedChildren['folder-1']).toEqual([
        staticChild,
        dynamicChild,
    ]);
});

it('sets loading state to true while fetching dynamic children', async () => {
    let resolveFetch!: (value: TreeNode<TestTypes, TestContext>[]) => void;
    const fetchChildren = vi.fn().mockImplementation(
        () =>
            new Promise<TreeNode<TestTypes, TestContext>[]>((resolve) => {
                resolveFetch = resolve;
            })
    );

    const { result } = renderHook(() =>
        useTree<TestTypes, TestContext>({
            fetchChildren,
        })
    );

    let togglePromise: Promise<void> | undefined;
    act(() => {
        togglePromise = result.current.toggleNode('folder-1', 'folder', {
            path: '/folder-1',
        });
    });

    expect(result.current.loading['folder-1']).toBe(true);

    await act(async () => {
        resolveFetch([]);
        await togglePromise;
    });

    expect(result.current.loading['folder-1']).toBe(false);
});

it('keeps previously expanded nodes expanded when expanding another node', async () => {
    const { result } = renderHook(() => useTree<TestTypes, TestContext>({}));

    await act(async () => {
        await result.current.toggleNode('folder-1', 'folder', {
            path: '/folder-1',
        });
    });

    expect(result.current.expanded['folder-1']).toBe(true);

    await act(async () => {
        await result.current.toggleNode('folder-2', 'folder', {
            path: '/folder-2',
        });
    });

    expect(result.current.expanded['folder-1']).toBe(true);
    expect(result.current.expanded['folder-2']).toBe(true);
});
