import { renderHook, act } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import { useDebounce } from '../use-debounce-v2';

it('calls the updated callback after the hook rerenders with a new callback function', () => {
    vi.useFakeTimers();
    try {
        const initialCallback = vi.fn(() => 'initial');
        const updatedCallback = vi.fn(() => 'updated');
        const { result, rerender } = renderHook(
            ({ cb }) => useDebounce(cb, 100),
            { initialProps: { cb: initialCallback } }
        );

        rerender({ cb: updatedCallback });

        act(() => {
            result.current();
        });

        act(() => {
            vi.advanceTimersByTime(100);
        });

        expect(updatedCallback).toHaveBeenCalledTimes(1);
        expect(initialCallback).not.toHaveBeenCalled();
    } finally {
        vi.useRealTimers();
    }
});

it('forwards multiple individual arguments to the callback function', () => {
    vi.useFakeTimers();
    try {
        const callback = vi.fn(
            (name: string, count: number) => `${name}:${count}`
        );
        const { result } = renderHook(() => useDebounce(callback, 100));

        act(() => {
            result.current('Alice', 25);
        });

        act(() => {
            vi.advanceTimersByTime(100);
        });

        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith('Alice', 25);
    } finally {
        vi.useRealTimers();
    }
});

it('maintains a stable debounced function reference across rerenders when the callback changes', () => {
    const initialCallback = vi.fn(() => 'initial');
    const updatedCallback = vi.fn(() => 'updated');
    const { result, rerender } = renderHook(({ cb }) => useDebounce(cb, 100), {
        initialProps: { cb: initialCallback },
    });

    const initialDebouncedFn = result.current;
    rerender({ cb: updatedCallback });

    expect(result.current).toBe(initialDebouncedFn);
});
