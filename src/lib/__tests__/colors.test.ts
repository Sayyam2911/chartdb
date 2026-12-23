import { expect, it, vi } from 'vitest';
import { materializedViewColor, randomColor } from '../colors';

it('selects the last color in colorOptions when Math.random is close to 1', () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
        expect(randomColor()).toBe('#ff9f74');
    } finally {
        randomSpy.mockRestore();
    }
});

it('provides the expected hex code for materialized view color', () => {
    expect(materializedViewColor).toBe('#7d7d7d');
});
