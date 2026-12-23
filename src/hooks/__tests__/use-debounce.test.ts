import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useDebounce } from '../use-debounce';

it('cancels earlier pending executions when called repeatedly within the delay window', () => {
    vi.useFakeTimers();
    try {
        const callback = vi.fn();
        const { result } = renderHook(() => useDebounce(callback, 100));

        act(() => {
            result.current('first');
        });
        act(() => {
            vi.advanceTimersByTime(50);
        });
        act(() => {
            result.current('second');
        });
        act(() => {
            vi.advanceTimersByTime(100);
        });

        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith('second');
    } finally {
        vi.useRealTimers();
    }
});

it('invokes the updated callback after the callback function changes', () => {
    vi.useFakeTimers();
    try {
        const initialCallback = vi.fn();
        const updatedCallback = vi.fn();

        const { result, rerender } = renderHook(
            ({ cb }) => useDebounce(cb, 100),
            { initialProps: { cb: initialCallback } }
        );

        rerender({ cb: updatedCallback });

        act(() => {
            result.current('payload');
        });

        act(() => {
            vi.advanceTimersByTime(100);
        });

        expect(initialCallback).not.toHaveBeenCalled();
        expect(updatedCallback).toHaveBeenCalledTimes(1);
        expect(updatedCallback).toHaveBeenCalledWith('payload');
    } finally {
        vi.useRealTimers();
    }
});
