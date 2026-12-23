import { it, expect } from 'vitest';
import {
    createNoteDiffSchema,
    NoteDiffChangedSchema,
    type NoteDiffChanged,
    type NoteDiffRemoved,
} from '../note-diff';
import { noteSchema } from '../../note';

it('validates removed note diffs when parsing with note diff schema', () => {
    const noteDiffSchema = createNoteDiffSchema(noteSchema);
    const diff: NoteDiffRemoved = {
        object: 'note',
        type: 'removed',
        noteId: 'note-1',
    };

    expect(noteDiffSchema.parse(diff)).toEqual(diff);
});

it('validates note changed diffs when updating note height attribute', () => {
    const diff: NoteDiffChanged = {
        object: 'note',
        type: 'changed',
        noteId: 'note-1',
        newNoteId: 'note-1',
        attribute: 'height',
        oldValue: 50,
        newValue: 100,
    };

    expect(NoteDiffChangedSchema.parse(diff)).toEqual(diff);
});

it('validates note changed diffs when newValue is a numeric value', () => {
    const diff: NoteDiffChanged = {
        object: 'note',
        type: 'changed',
        noteId: 'note-1',
        newNoteId: 'note-1',
        attribute: 'x',
        oldValue: 10,
        newValue: 20,
    };

    expect(NoteDiffChangedSchema.parse(diff)).toEqual(diff);
});
