import { expect, it } from 'vitest';
import {
    areaSchema,
    dbCheckConstraintSchema,
    dbFieldSchema,
    dbIndexSchema,
    dbRelationshipSchema,
    dbTableSchema,
    noteSchema,
} from '../../index';
import { createChartDBDiffSchema, isDiffOfKind } from '../diff';
import type { NoteDiffRemoved } from '../note-diff';
import type { TableDiffChanged, TableDiffRemoved } from '../table-diff';

it('validates note diffs with the schema returned by createChartDBDiffSchema', () => {
    const schema = createChartDBDiffSchema(
        dbTableSchema,
        dbFieldSchema,
        dbIndexSchema,
        dbCheckConstraintSchema,
        dbRelationshipSchema,
        areaSchema,
        noteSchema
    );

    const noteDiff: NoteDiffRemoved = {
        object: 'note',
        type: 'removed',
        noteId: 'note-1',
    };

    expect(schema.parse(noteDiff)).toEqual(noteDiff);
});

it('distinguishes between added and removed diffs when checking diff kind', () => {
    const diff: TableDiffRemoved = {
        object: 'table',
        type: 'removed',
        tableId: 'table-1',
    };

    const matches = isDiffOfKind(diff, {
        object: 'table',
        type: 'added',
    });

    expect(matches).toBe(false);
});

it('distinguishes between different attributes when checking changed diff kind', () => {
    const diff: TableDiffChanged = {
        object: 'table',
        type: 'changed',
        tableId: 'table-1',
        newTableId: 'table-1',
        attribute: 'color',
        oldValue: '#ffffff',
        newValue: '#000000',
    };

    const matches = isDiffOfKind(diff, {
        object: 'table',
        type: 'changed',
        attribute: 'name',
    });

    expect(matches).toBe(false);
});
