import { it, expect } from 'vitest';
import { dbRelationshipSchema } from '../../db-relationship';
import {
    createRelationshipDiffSchema,
    relationshipDiffAttributeSchema,
    relationshipDiffChangedSchema,
    type RelationshipDiffChanged,
    type RelationshipDiffRemoved,
} from '../relationship-diff';

it('validates a relationship changed diff when oldValue is null', () => {
    const diff: RelationshipDiffChanged = {
        object: 'relationship',
        type: 'changed',
        relationshipId: 'rel-1',
        newRelationshipId: 'rel-1',
        attribute: 'sourceSchema',
        oldValue: null,
        newValue: 'public',
    };

    expect(relationshipDiffChangedSchema.parse(diff)).toEqual(diff);
});

it('validates targetCardinality as an allowed relationship diff attribute', () => {
    expect(relationshipDiffAttributeSchema.parse('targetCardinality')).toBe(
        'targetCardinality'
    );
});

it('validates a relationship removed diff using createRelationshipDiffSchema', () => {
    const diff: RelationshipDiffRemoved = {
        object: 'relationship',
        type: 'removed',
        relationshipId: 'rel-123',
    };

    const schema = createRelationshipDiffSchema(dbRelationshipSchema);
    expect(schema.parse(diff)).toEqual(diff);
});
