import { it, expect } from 'vitest';
import { shouldRenderLocalSchemaPackages } from '../open-diagram-dialog-utils';

it('does not render local schema packages outside development even while loading', () => {
    const result = shouldRenderLocalSchemaPackages({
        isDev: false,
        isUnavailable: false,
        isLoading: true,
        packagesCount: 0,
    });

    expect(result).toBe(false);
});
