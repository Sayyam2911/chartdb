import { it, expect } from 'vitest';
import { getPostgresPreferredSynonym } from '../postgres-data-types';

it('returns null when the data type is already in its preferred form', () => {
    expect(getPostgresPreferredSynonym('varchar')).toBeNull();
});

it('resolves a synonym when the type name has surrounding whitespace', () => {
    expect(getPostgresPreferredSynonym(' integer ')).toEqual({
        name: 'int',
        id: 'int',
        usageLevel: 1,
    });
});

it('resolves float8 synonym to double precision type', () => {
    expect(getPostgresPreferredSynonym('float8')).toEqual({
        name: 'double precision',
        id: 'double_precision',
    });
});
