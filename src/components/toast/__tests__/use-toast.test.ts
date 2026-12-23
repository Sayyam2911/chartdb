import { it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useToast, toast } from '../use-toast';

it('displaces the visible toast with the new toast when reaching the toast limit', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
        toast({ title: 'First Toast' });
    });
    act(() => {
        toast({ title: 'Second Toast' });
    });

    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].title).toBe('Second Toast');
});

it('dismisses only the specified toast instance rather than all active toasts', () => {
    const { result } = renderHook(() => useToast());
    let firstToast: ReturnType<typeof toast> | undefined;
    let secondToast: ReturnType<typeof toast> | undefined;

    act(() => {
        firstToast = toast({ title: 'First' });
    });
    act(() => {
        secondToast = toast({ title: 'Second' });
    });
    act(() => {
        firstToast?.dismiss();
    });

    expect(result.current.toasts[0].id).toBe(secondToast?.id);
    expect(result.current.toasts[0].open).toBe(true);
});

it('updates an existing toast with new property values', () => {
    const { result } = renderHook(() => useToast());
    let toastInstance: ReturnType<typeof toast> | undefined;

    act(() => {
        toastInstance = toast({ title: 'Loading' });
    });
    act(() => {
        if (toastInstance) {
            toastInstance.update({ id: toastInstance.id, title: 'Done' });
        }
    });

    expect(result.current.toasts[0].title).toBe('Done');
});

it('dismisses all toasts when dismiss is called without a toast ID', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
        toast({ title: 'Active Toast' });
    });

    expect(result.current.toasts[0].open).toBe(true);

    act(() => {
        result.current.dismiss();
    });

    expect(result.current.toasts[0].open).toBe(false);
});

it('dismisses the toast when its onOpenChange callback is called with false', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
        toast({ title: 'Dismissable Toast' });
    });

    expect(result.current.toasts[0].open).toBe(true);

    act(() => {
        result.current.toasts[0].onOpenChange?.(false);
    });

    expect(result.current.toasts[0].open).toBe(false);
});

it('keeps other subscribers active when one subscriber unmounts', () => {
    const firstSubscriber = renderHook(() => useToast());
    const secondSubscriber = renderHook(() => useToast());

    firstSubscriber.unmount();

    act(() => {
        toast({ title: 'Notification for second subscriber' });
    });

    expect(secondSubscriber.result.current.toasts[0]?.title).toBe(
        'Notification for second subscriber'
    );
});
