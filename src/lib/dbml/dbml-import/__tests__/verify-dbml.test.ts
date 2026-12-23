import { it, expect, vi } from 'vitest';
import { Parser } from '@dbml/core';
import { verifyDBML } from '../verify-dbml';
import { DatabaseType } from '@/lib/domain/database-type';

it('fails verification when DBML contains array fields for a database that does not support arrays', () => {
    const dbml = `
Table users {
  id integer [pk]
  tags varchar(255)[]
}
`;
    const result = verifyDBML(dbml, { databaseType: DatabaseType.MYSQL });
    expect(result.hasError).toBe(true);
    if (result.hasError) {
        expect(result.errorText).toContain(
            'Array types are not supported for mysql database'
        );
    }
});

it('includes parsed error location details when DBML has a syntax error', () => {
    const dbml = 'Table {';
    const result = verifyDBML(dbml, {
        databaseType: DatabaseType.POSTGRESQL,
    });
    expect(result.hasError).toBe(true);
    if (result.hasError) {
        expect(result.parsedError).toEqual({
            message: 'A Table must have a name',
            line: 1,
            column: 1,
        });
    }
});

it('returns the error message when an unexpected Error is thrown during parsing', () => {
    const parseSpy = vi
        .spyOn(Parser.prototype, 'parse')
        .mockImplementation(() => {
            throw new Error('Parser failed');
        });

    try {
        const result = verifyDBML('Table users { id integer }', {
            databaseType: DatabaseType.POSTGRESQL,
        });
        expect(result.hasError).toBe(true);
        if (result.hasError) {
            expect(result.errorText).toBe('Parser failed');
        }
    } finally {
        parseSpy.mockRestore();
    }
});
