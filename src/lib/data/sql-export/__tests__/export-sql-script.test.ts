import { it, expect } from 'vitest';
import { exportBaseSQL } from '../export-sql-script';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';

let idCounter = 0;
const testId = () => `test-id-${++idCounter}`;
const testTime = Date.now();

const createField = (overrides: Partial<DBField>): DBField => ({
    id: testId(),
    name: 'field',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    nullable: true,
    unique: false,
    createdAt: testTime,
    ...overrides,
});

const createTable = (overrides: Partial<DBTable>): DBTable => ({
    id: testId(),
    name: 'table',
    fields: [],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: testTime,
    x: 0,
    y: 0,
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram>): Diagram => ({
    id: testId(),
    name: 'diagram',
    databaseType: DatabaseType.GENERIC,
    tables: [],
    relationships: [],
    createdAt: new Date(testTime),
    updatedAt: new Date(testTime),
    ...overrides,
});

it('does not apply MAX length to char columns when exporting SQL Server schema for DBML', () => {
    const diagram = createDiagram({
        databaseType: DatabaseType.SQL_SERVER,
        tables: [
            createTable({
                name: 'users',
                fields: [
                    createField({
                        name: 'fixed_code',
                        type: { id: 'char', name: 'char' },
                        characterMaximumLength: 'max',
                    }),
                ],
            }),
        ],
    });

    const result = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.SQL_SERVER,
        isDBMLFlow: true,
    });

    expect(result).not.toContain('char(MAX)');
    expect(result).toContain('  "fixed_code" char\n');
});

it('applies MAX length to uppercase VARCHAR columns when exporting SQL Server schema for DBML', () => {
    const diagram = createDiagram({
        databaseType: DatabaseType.SQL_SERVER,
        tables: [
            createTable({
                name: 'documents',
                fields: [
                    createField({
                        name: 'content',
                        type: { id: 'varchar', name: 'VARCHAR' },
                        characterMaximumLength: 'max',
                    }),
                ],
            }),
        ],
    });

    const result = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.SQL_SERVER,
        isDBMLFlow: true,
    });

    expect(result).toContain('  "content" VARCHAR(MAX)');
    expect(result).not.toContain('VARCHAR(500)');
});

it('does not format varchar as MAX when isDBMLFlow is false for SQL Server export', () => {
    const diagram = createDiagram({
        databaseType: DatabaseType.GENERIC,
        tables: [
            createTable({
                name: 'notes',
                fields: [
                    createField({
                        name: 'body',
                        type: { id: 'varchar', name: 'varchar' },
                        characterMaximumLength: 'max',
                    }),
                ],
            }),
        ],
    });

    const result = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.SQL_SERVER,
        isDBMLFlow: false,
    });

    expect(result).not.toContain('varchar(MAX)');
    expect(result).toContain('body varchar(500)');
});

it('formats maximum character length as uppercase MAX for SQL Server in DBML export', () => {
    const diagram = createDiagram({
        databaseType: DatabaseType.SQL_SERVER,
        tables: [
            createTable({
                name: 'articles',
                fields: [
                    createField({
                        name: 'content',
                        type: { id: 'varchar', name: 'varchar' },
                        characterMaximumLength: 'max',
                    }),
                ],
            }),
        ],
    });

    const result = exportBaseSQL({
        diagram,
        targetDatabaseType: DatabaseType.SQL_SERVER,
        isDBMLFlow: true,
    });

    expect(result).toContain('varchar(MAX)');
    expect(result).not.toContain('varchar(max)');
});
