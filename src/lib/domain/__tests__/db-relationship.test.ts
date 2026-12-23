import { it, expect } from 'vitest';
import {
    determineRelationshipType,
    determineCardinalities,
} from '../db-relationship';

it('determines many_to_many relationship type when both source and target cardinalities are many', () => {
    const result = determineRelationshipType({
        sourceCardinality: 'many',
        targetCardinality: 'many',
    });

    expect(result).toBe('many_to_many');
});

it('determines many source cardinality and one target cardinality for many_to_one relationship type', () => {
    const result = determineCardinalities('many_to_one');

    expect(result).toEqual({
        sourceCardinality: 'many',
        targetCardinality: 'one',
    });
});
