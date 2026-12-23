import { it, expect, vi } from 'vitest';
import { exportBaseSQL, exportSQL } from '../export-sql-script';
import { generateCacheKey, setInCache } from '../export-sql-cache';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';

const createDiagram = (overrides?: Partial<Diagram>): Diagram => ({
    id: 'test-diagram',
    name: 'test',
    databaseType: DatabaseType.SQLITE,
    tables: [
        {
            id: 'table-1',
            name: 'users',
            fields: [
                {
                    id: 'f-1',
                    name: 'id',
                    type: { id: 'integer', name: 'integer' },
                    primaryKey: true,
                    nullable: false,
                    unique: true,
                    createdAt: 1,
                },
            ],
            indexes: [],
            createdAt: 1,
            x: 0,
            y: 0,
            color: '#fff',
            isView: false,
        },
    ],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

it('throws an error when AI generation fails during cross-dialect SQL export', async () => {
    window.env = {
        OPENAI_API_KEY: 'test-api-key',
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
            JSON.stringify({
                error: {
                    message: 'Incorrect API key provided',
                    type: 'invalid_request_error',
                    code: 'invalid_api_key',
                },
            }),
            {
                status: 401,
                headers: { 'Content-Type': 'application/json' },
            }
        )
    );

    try {
        const diagram = createDiagram();
        await expect(exportSQL(diagram, DatabaseType.ORACLE)).rejects.toThrow(
            'The AI provider rejected your key (HTTP 401/403)'
        );
    } finally {
        fetchSpy.mockRestore();
        delete window.env;
    }
});

it('returns cached SQL export result without requiring AI configuration', async () => {
    delete window.env;

    const diagram = createDiagram({
        id: 'cached-diagram',
        name: 'cached_test',
    });
    const targetType = DatabaseType.ORACLE;
    const baseSql = exportBaseSQL({
        diagram,
        targetDatabaseType: targetType,
    });
    const cacheKey = await generateCacheKey(targetType, baseSql);
    setInCache(cacheKey, 'CACHED_ORACLE_SQL_OUTPUT');

    const result = await exportSQL(diagram, targetType);
    expect(result).toBe('CACHED_ORACLE_SQL_OUTPUT');
});
