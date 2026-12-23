import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useBreakpoint } from '../use-breakpoint';

it('returns is2xl true when querying the 2xl breakpoint on a large screen', () => {
    window.innerWidth = 1500;
    const { result } = renderHook(() => useBreakpoint('2xl'));
    expect(result.current.is2xl).toBe(true);
});

it('evaluates screen width against the requested breakpoint instead of md', () => {
    window.innerWidth = 700;
    const { result } = renderHook(() => useBreakpoint('sm'));
    expect(result.current.isSm).toBe(true);
});
