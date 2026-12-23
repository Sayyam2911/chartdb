import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import {
    cn,
    debounce,
    decodeBase64ToUtf16LE,
    getWorkspaceId,
    mergeRefs,
    sha256,
} from '../utils';

it('formats sha256 hash bytes with leading zeros to produce a 64-character hex digest', async () => {
    const hash = await sha256('hello');
    expect(hash).toBe(
        '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'
    );
});

it('cancels earlier pending invocations when debounced function is called again within wait interval', () => {
    vi.useFakeTimers();
    try {
        const callback = vi.fn();
        const debounced = debounce(callback, 100);

        debounced('first');
        vi.advanceTimersByTime(50);
        debounced('second');
        vi.advanceTimersByTime(100);

        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith('second');
    } finally {
        vi.useRealTimers();
    }
});

it('persists newly generated workspace ID in localStorage and reuses it on subsequent calls', () => {
    localStorage.clear();

    const firstId = getWorkspaceId();
    const secondId = getWorkspaceId();

    expect(firstId).toHaveLength(8);
    expect(secondId).toBe(firstId);
    expect(localStorage.getItem('uuid')).toBe(firstId);
});

it('resets mutable ref objects to null when merged ref callback receives null', () => {
    const firstRef = createRef<HTMLDivElement>();
    const secondRef = createRef<HTMLDivElement>();
    const element = document.createElement('div');

    const merged = mergeRefs(firstRef, secondRef);
    expect(typeof merged).toBe('function');
    const refCallback = merged as (instance: HTMLDivElement | null) => void;

    refCallback(element);
    expect(firstRef.current).toBe(element);
    expect(secondRef.current).toBe(element);

    refCallback(null);
    expect(firstRef.current).toBeNull();
    expect(secondRef.current).toBeNull();
});

it('merges conflicting tailwind utility classes so the later class overrides the earlier one', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
});

it('decodes non-ascii characters correctly when decoding base64 to utf-16le', () => {
    expect(decodeBase64ToUtf16LE('NAQ=')).toBe('д');
});
