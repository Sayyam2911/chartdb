import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportSQL, exportBaseSQL } from '../export-sql-script';
import { generateCacheKey, setInCache } from '../export-sql-cache';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';

let idCounter = 0;
const testId = () => `test-id-${++idCounter}`;
const testTime = Date.now();

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: testId(),
    name: 'id',
    type: { id: 'integer', name: 'integer' },
    primaryKey: true,
    nullable: false,
    unique: true,
    createdAt: testTime,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable> = {}): DBTable => ({
    id: testId(),
    name: 'users',
    fields: [createField()],
    indexes: [],
    color: '#3b82f6',
    isView: false,
    x: 0,
    y: 0,
    width: 200,
    createdAt: testTime,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram> = {}): Diagram => ({
    id: testId(),
    name: 'Test Diagram',
    databaseType: DatabaseType.POSTGRESQL,
    tables: [createTable()],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

beforeEach(() => {
    localStorage.clear();
    delete (window as unknown as { env?: Record<string, string> }).env;
});

afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    delete (window as unknown as { env?: Record<string, string> }).env;
});

it('should throw an error describing the failure when dialect conversion fails', async () => {
    (window as unknown as { env: Record<string, string> }).env = {
        OPENAI_API_KEY: 'test-api-key',
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
            JSON.stringify({
                error: {
                    message: 'Incorrect API key provided',
                    type: 'invalid_request_error',
                },
            }),
            {
                status: 401,
                headers: { 'Content-Type': 'application/json' },
            }
        )
    );

    const diagram = createDiagram({
        databaseType: DatabaseType.POSTGRESQL,
    });

    await expect(exportSQL(diagram, DatabaseType.SQLITE)).rejects.toThrow(
        'The AI provider rejected your key (HTTP 401/403)'
    );
});

it('should return cached SQL export without validating AI configuration', async () => {
    const diagram = createDiagram({
        databaseType: DatabaseType.POSTGRESQL,
    });

    const baseSql = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.MYSQL,
    });

    const cacheKey = await generateCacheKey(DatabaseType.MYSQL, baseSql);
    const cachedSql = 'CREATE TABLE `cached_users` (`id` INT PRIMARY KEY);';
    setInCache(cacheKey, cachedSql);

    const result = await exportSQL(diagram, DatabaseType.MYSQL);

    expect(result).toBe(cachedSql);
});
