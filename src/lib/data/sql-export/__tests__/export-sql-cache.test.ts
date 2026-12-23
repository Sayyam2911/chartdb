import { it, expect, vi } from 'vitest';
import { DatabaseType } from '@/lib/domain/database-type';
import {
    getFromCache,
    setInCache,
    generateCacheKey,
} from '../export-sql-cache';

it('retrieves a cached SQL export that was saved with setInCache', () => {
    localStorage.clear();
    setInCache('test-query-key', 'SELECT * FROM users;');

    const cached = getFromCache('test-query-key');

    expect(cached).toBe('SELECT * FROM users;');
});

it('generates distinct cache keys for different database types with the same SQL script', async () => {
    const script = 'CREATE TABLE items (id INT PRIMARY KEY);';
    const postgresKey = await generateCacheKey(DatabaseType.POSTGRESQL, script);
    const mysqlKey = await generateCacheKey(DatabaseType.MYSQL, script);

    expect(postgresKey).not.toBe(mysqlKey);
});

it('handles localStorage errors gracefully without throwing when saving to cache', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockReturnValue(undefined);
    const setItemSpy = vi
        .spyOn(localStorage, 'setItem')
        .mockImplementation(() => {
            throw new Error('QuotaExceededError');
        });

    try {
        expect(() => {
            setInCache('failing-key', 'SELECT 1;');
        }).not.toThrow();
        expect(warnSpy).toHaveBeenCalledWith(
            'Failed to write to localStorage:',
            expect.any(Error)
        );
    } finally {
        setItemSpy.mockRestore();
        warnSpy.mockRestore();
    }
});
