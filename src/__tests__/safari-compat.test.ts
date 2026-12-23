import { expect, it, vi } from 'vitest';
import { getIsOldSafari } from '../safari-compat';

it('returns false for modern Safari where regex lookbehind is supported', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
    );

    expect(getIsOldSafari()).toBe(false);
});
