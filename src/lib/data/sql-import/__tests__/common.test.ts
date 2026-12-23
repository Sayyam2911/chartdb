import { it, expect } from 'vitest';
import {
    buildSQLFromAST,
    convertToChartDBDiagram,
    determineCardinality,
    mapSQLTypeToGenericType,
    quoteIdentifier,
    type SQLBinaryExpr,
    type SQLFunctionNode,
    type SQLParserResult,
} from '../common';
import { DatabaseType } from '@/lib/domain/database-type';

it('preserves correct source and target schemas when converting cross-schema relationships', () => {
    const parserResult: SQLParserResult = {
        tables: [
            {
                id: 'table-orders',
                name: 'orders',
                schema: 'public',
                columns: [
                    {
                        name: 'id',
                        type: 'integer',
                        nullable: false,
                        primaryKey: true,
                        unique: true,
                    },
                    {
                        name: 'user_id',
                        type: 'integer',
                        nullable: false,
                        primaryKey: false,
                        unique: false,
                    },
                ],
                indexes: [],
                order: 0,
            },
            {
                id: 'table-users',
                name: 'users',
                schema: 'auth',
                columns: [
                    {
                        name: 'id',
                        type: 'integer',
                        nullable: false,
                        primaryKey: true,
                        unique: true,
                    },
                ],
                indexes: [],
                order: 1,
            },
        ],
        relationships: [
            {
                name: 'fk_orders_user_id',
                sourceTable: 'orders',
                sourceSchema: 'public',
                sourceColumn: 'user_id',
                sourceTableId: 'table-orders',
                targetTable: 'users',
                targetSchema: 'auth',
                targetColumn: 'id',
                targetTableId: 'table-users',
            },
        ],
    };

    const diagram = convertToChartDBDiagram(
        parserResult,
        DatabaseType.POSTGRESQL,
        DatabaseType.POSTGRESQL
    );

    expect(diagram.relationships).toHaveLength(1);
    const relationship = diagram.relationships![0];
    expect(relationship.sourceSchema).toBe('auth');
    expect(relationship.targetSchema).toBe('public');
});

it('formats identifiers inside binary expressions using the specified database dialect', () => {
    const binaryExpr: SQLBinaryExpr = {
        type: 'binary_expr',
        operator: '+',
        left: {
            type: 'column_ref',
            column: 'price',
        },
        right: {
            type: 'column_ref',
            column: 'tax',
        },
    };

    const result = buildSQLFromAST(binaryExpr, DatabaseType.MYSQL);

    expect(result).toBe('`price` + `tax`');
});

it('resolves column data types to preferred synonyms of the target database dialect', () => {
    const parserResult: SQLParserResult = {
        tables: [
            {
                id: 'table-products',
                name: 'products',
                schema: 'public',
                columns: [
                    {
                        name: 'price',
                        type: 'decimal',
                        nullable: false,
                        primaryKey: false,
                        unique: false,
                    },
                ],
                indexes: [],
                order: 0,
            },
        ],
        relationships: [],
    };

    const diagram = convertToChartDBDiagram(
        parserResult,
        DatabaseType.MYSQL,
        DatabaseType.POSTGRESQL
    );

    const priceField = diagram.tables?.[0]?.fields.find(
        (f) => f.name === 'price'
    );
    expect(priceField).toBeDefined();
    expect(priceField!.type.name).toBe('numeric');
    expect(priceField!.type.id).toBe('numeric');
});

it('positions tables in a grid layout across columns before advancing to the next row', () => {
    const parserResult: SQLParserResult = {
        tables: [
            { id: 't0', name: 'table_0', columns: [], indexes: [], order: 0 },
            { id: 't1', name: 'table_1', columns: [], indexes: [], order: 1 },
            { id: 't2', name: 'table_2', columns: [], indexes: [], order: 2 },
            { id: 't3', name: 'table_3', columns: [], indexes: [], order: 3 },
            { id: 't4', name: 'table_4', columns: [], indexes: [], order: 4 },
        ],
        relationships: [],
    };

    const diagram = convertToChartDBDiagram(
        parserResult,
        DatabaseType.GENERIC,
        DatabaseType.GENERIC
    );

    const tables = diagram.tables!;
    expect(tables[1].x).toBe(300);
    expect(tables[1].y).toBe(0);
    expect(tables[4].x).toBe(0);
    expect(tables[4].y).toBe(300);
});

it('maps character varying with length parameters to generic varchar type', () => {
    const mappedType = mapSQLTypeToGenericType('character varying(255)');

    expect(mappedType.id).toBe('varchar');
});

it('determines many-to-one cardinality when only the target field is unique', () => {
    const cardinality = determineCardinality(false, true);

    expect(cardinality).toEqual({
        sourceCardinality: 'many',
        targetCardinality: 'one',
    });
});

it('quotes SQLite identifiers with double quotes', () => {
    const result = quoteIdentifier('user name', DatabaseType.SQLITE);

    expect(result).toBe('"user name"');
});

it('appends parentheses to zero-argument function calls when building SQL from AST', () => {
    const funcNode: SQLFunctionNode = {
        type: 'function',
        name: 'random',
    };

    const result = buildSQLFromAST(funcNode, DatabaseType.POSTGRESQL);

    expect(result).toBe('RANDOM()');
});

it('falls back to default text type for data types with whitespace before parameters', () => {
    const result = mapSQLTypeToGenericType('varchar (100)');
    expect(result.id).toBe('text');
});
