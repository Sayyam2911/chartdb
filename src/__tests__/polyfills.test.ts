import { expect, it } from 'vitest';

Reflect.deleteProperty(Array.prototype, 'at');
Reflect.deleteProperty(String.prototype, 'at');

const nativeHasOwn = Object.hasOwn;
Object.defineProperty(Object, 'hasOwn', {
    configurable: true,
    get() {
        const stack = new Error().stack ?? '';
        if (/[\\/]polyfills\.ts/.test(stack)) {
            return undefined;
        }
        return nativeHasOwn;
    },
    set(v) {
        Object.defineProperty(Object, 'hasOwn', {
            configurable: true,
            writable: true,
            value: v,
        });
    },
});

await import('../polyfills');

it('Object.hasOwn returns false for inherited prototype properties', () => {
    expect(Object.hasOwn({}, 'toString')).toBe(false);
    expect(Object.hasOwn({ a: 1 }, 'a')).toBe(true);
});

it('String.prototype.at returns undefined for out-of-bounds indices', () => {
    expect('cat'.at(5)).toBeUndefined();
    expect('cat'.at(-10)).toBeUndefined();
});

it('Array.prototype.at returns the element at a negative relative index', () => {
    expect(['a', 'b', 'c'].at(-1)).toBe('c');
    expect(['a', 'b', 'c'].at(-2)).toBe('b');
});
