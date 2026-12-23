import { it, expect } from 'vitest';
import {
    validateArrayTypesForDatabase,
    parseDBMLError,
    getPositionFromIndex,
    DBMLValidationError,
} from '../dbml-import-error';
import { DatabaseType } from '@/lib/domain/database-type';

it('rejects array fields with length parameters on databases without array support', () => {
    const dbml = 'Table users {\n  bio varchar(255)[]\n}';
    expect(() =>
        validateArrayTypesForDatabase(dbml, DatabaseType.MYSQL)
    ).toThrow(
        'Array types are not supported for mysql database. Field "bio" has array type "varchar(255)[]" which is not allowed.'
    );
});

it('parses DBMLValidationError into DBMLError object', () => {
    const validationError = new DBMLValidationError(
        'Check constraint is invalid',
        3,
        5
    );
    const parsed = parseDBMLError(validationError);
    expect(parsed).toEqual({
        message: 'Check constraint is invalid',
        line: 3,
        column: 5,
    });
});

it('calculates column position relative to current line for multiline content', () => {
    const content = 'line 1\nline 2\n    errorToken';
    const matchIndex = content.indexOf('errorToken');
    const position = getPositionFromIndex(content, matchIndex);
    expect(position).toEqual({ line: 3, column: 5 });
});
