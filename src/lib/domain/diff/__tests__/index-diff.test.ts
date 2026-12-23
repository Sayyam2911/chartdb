import { it, expect } from 'vitest';
import {
    createIndexDiffSchema,
    indexDiffChangedSchema,
    type IndexDiffChanged,
} from '../index-diff';
import { dbIndexSchema } from '../../db-index';

it('validates an index changed diff using createIndexDiffSchema', () => {
    const schema = createIndexDiffSchema(dbIndexSchema);
    const changedDiff: IndexDiffChanged = {
        object: 'index',
        type: 'changed',
        indexId: 'idx-1',
        newIndexId: 'idx-1',
        tableId: 'table-1',
        attribute: 'name',
        oldValue: 'idx_users_email',
        newValue: 'idx_users_email_unique',
    };

    expect(schema.parse(changedDiff)).toEqual(changedDiff);
});

it('validates an index changed diff with an array of string field IDs as newValue', () => {
    const changedDiff: IndexDiffChanged = {
        object: 'index',
        type: 'changed',
        indexId: 'idx-1',
        newIndexId: 'idx-1',
        tableId: 'table-1',
        attribute: 'fieldIds',
        oldValue: ['col-1'],
        newValue: ['col-1', 'col-2'],
    };

    expect(indexDiffChangedSchema.parse(changedDiff)).toEqual(changedDiff);
});

it('validates an index changed diff when the attribute is comments', () => {
    const changedDiff: IndexDiffChanged = {
        object: 'index',
        type: 'changed',
        indexId: 'idx-1',
        newIndexId: 'idx-1',
        tableId: 'table-1',
        attribute: 'comments',
        oldValue: 'old index comment',
        newValue: 'new index comment',
    };

    expect(indexDiffChangedSchema.parse(changedDiff)).toEqual(changedDiff);
});
