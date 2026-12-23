import { it, expect, vi } from 'vitest';
import { exportSQL } from '../export-sql-script';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type * as LLMClientModule from '@/lib/ai/llm-client';

vi.mock('@/lib/ai/llm-client', async (importOriginal) => {
    const actual = await importOriginal<typeof LLMClientModule>();
    return {
        ...actual,
        createLLMModel: vi.fn().mockResolvedValue({
            model: {},
            streamText: vi.fn(),
            generateText: vi.fn().mockRejectedValue({ statusCode: 401 }),
            generateObject: vi.fn(),
        }),
    };
});

it('should throw an error when AI SQL generation fails', async () => {
    const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

    const diagram: Diagram = {
        id: 'diag-1',
        name: 'Test Diagram',
        databaseType: DatabaseType.GENERIC,
        tables: [
            {
                id: 'table-1',
                name: 'users',
                fields: [
                    {
                        id: 'field-1',
                        name: 'id',
                        type: { id: 'integer', name: 'integer' },
                        primaryKey: true,
                        nullable: false,
                        unique: false,
                        createdAt: Date.now(),
                    },
                ],
                indexes: [],
                x: 0,
                y: 0,
                color: '#fff',
                isView: false,
                createdAt: Date.now(),
            },
        ],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    localStorage.clear();

    await expect(exportSQL(diagram, DatabaseType.POSTGRESQL)).rejects.toThrow(
        'The AI provider rejected your key (HTTP 401/403)'
    );

    consoleErrorSpy.mockRestore();
});
