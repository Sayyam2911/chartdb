import { it, expect } from 'vitest';
import {
    databaseTypesWithCommentSupport,
    supportsCheckConstraints,
    supportsCustomTypes,
} from '../database-capabilities';
import { DatabaseType } from '../database-type';

it('reports that MySQL supports check constraints', () => {
    expect(supportsCheckConstraints(DatabaseType.MYSQL)).toBe(true);
});

it('reports that CockroachDB does not support custom types', () => {
    expect(supportsCustomTypes(DatabaseType.COCKROACHDB)).toBe(false);
});

it('includes only database types that support comments in databaseTypesWithCommentSupport', () => {
    expect(databaseTypesWithCommentSupport).toEqual([
        DatabaseType.POSTGRESQL,
        DatabaseType.COCKROACHDB,
        DatabaseType.ORACLE,
    ]);
});
