import React from 'react';
import type { ReactNode } from 'react';
import { renderHook, act } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import { useUpdateTable } from '../use-update-table';
import { chartDBContext } from '@/context/chartdb-context/chartdb-context';
import type { ChartDBContext } from '@/context/chartdb-context/chartdb-context';
import type { DBTable } from '@/lib/domain';

const createMockTable = (overrides?: Partial<DBTable>): DBTable => ({
    id: 'table-1',
    name: 'users',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: 0,
    ...overrides,
});

const createWrapper = (
    mockUpdateTable: (id: string, table: Partial<DBTable>) => Promise<void>
) => {
    return function Wrapper({ children }: { children: ReactNode }) {
        return React.createElement(
            chartDBContext.Provider,
            {
                value: {
                    updateTable: mockUpdateTable,
                } as unknown as ChartDBContext,
            },
            children
        );
    };
};

it('ignores table name changes consisting only of whitespace', () => {
    vi.useFakeTimers();
    try {
        const mockUpdateTable = vi.fn();
        const table = createMockTable({ id: 'table-1', name: 'users' });
        const { result } = renderHook(() => useUpdateTable(table), {
            wrapper: createWrapper(mockUpdateTable),
        });

        act(() => {
            result.current.handleTableNameChange('   ');
        });

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(mockUpdateTable).not.toHaveBeenCalled();
    } finally {
        vi.useRealTimers();
    }
});

it('trims leading and trailing whitespace from table name before updating', () => {
    vi.useFakeTimers();
    try {
        const mockUpdateTable = vi.fn();
        const table = createMockTable({ id: 'table-1', name: 'users' });
        const { result } = renderHook(() => useUpdateTable(table), {
            wrapper: createWrapper(mockUpdateTable),
        });

        act(() => {
            result.current.handleTableNameChange('  orders  ');
        });

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(mockUpdateTable).toHaveBeenCalledTimes(1);
        expect(mockUpdateTable).toHaveBeenCalledWith('table-1', {
            name: 'orders',
        });
    } finally {
        vi.useRealTimers();
    }
});

it('updates table name when reverted back to its initial name after an external update', () => {
    vi.useFakeTimers();
    try {
        const mockUpdateTable = vi.fn();
        const initialTable = createMockTable({ id: 'table-1', name: 'users' });
        const { result, rerender } = renderHook(
            ({ currentTable }: { currentTable: DBTable }) =>
                useUpdateTable(currentTable),
            {
                initialProps: { currentTable: initialTable },
                wrapper: createWrapper(mockUpdateTable),
            }
        );

        act(() => {
            result.current.handleTableNameChange('orders');
        });

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(mockUpdateTable).toHaveBeenCalledTimes(1);
        expect(mockUpdateTable).toHaveBeenLastCalledWith('table-1', {
            name: 'orders',
        });

        rerender({
            currentTable: createMockTable({ id: 'table-1', name: 'orders' }),
        });

        act(() => {
            result.current.handleTableNameChange('users');
        });

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(mockUpdateTable).toHaveBeenCalledTimes(2);
        expect(mockUpdateTable).toHaveBeenLastCalledWith('table-1', {
            name: 'users',
        });
    } finally {
        vi.useRealTimers();
    }
});
