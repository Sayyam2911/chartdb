import { it, expect } from 'vitest';
import { DatabaseType } from '@/lib/domain/database-type';
import {
    convertToChartDBDiagram,
    quoteIdentifier,
    type SQLParserResult,
} from '../common';

it('sets the diagram database type to the target database type when converting parser result', () => {
    const parserResult: SQLParserResult = {
        tables: [],
        relationships: [],
    };

    const diagram = convertToChartDBDiagram(
        parserResult,
        DatabaseType.MYSQL,
        DatabaseType.POSTGRESQL
    );

    expect(diagram.databaseType).toBe(DatabaseType.POSTGRESQL);
});

it('positions tables horizontally in row-first order across the grid layout', () => {
    const parserResult: SQLParserResult = {
        tables: [
            {
                id: 'table-1',
                name: 'users',
                columns: [],
                indexes: [],
                order: 0,
            },
            {
                id: 'table-2',
                name: 'posts',
                columns: [],
                indexes: [],
                order: 1,
            },
        ],
        relationships: [],
    };

    const diagram = convertToChartDBDiagram(
        parserResult,
        DatabaseType.POSTGRESQL,
        DatabaseType.POSTGRESQL
    );

    expect(diagram.tables).toBeDefined();
    expect(diagram.tables?.[1].x).toBe(300);
    expect(diagram.tables?.[1].y).toBe(0);
});

it('encloses SQLite identifiers in double quotes', () => {
    const identifier = 'users_table';
    const quoted = quoteIdentifier(identifier, DatabaseType.SQLITE);

    expect(quoted).toBe('"users_table"');
});
