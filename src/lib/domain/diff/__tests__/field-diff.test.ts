import { it, expect } from 'vitest';
import {
    fieldDiffChangedSchema,
    fieldDiffAttributeSchema,
    type FieldDiffChanged,
} from '../field-diff';

it('validates changed field diffs with a data type object as oldValue', () => {
    const diff: FieldDiffChanged = {
        object: 'field',
        type: 'changed',
        fieldId: 'field-1',
        newFieldId: 'field-1',
        tableId: 'table-1',
        attribute: 'type',
        oldValue: { id: 'int', name: 'integer' },
        newValue: { id: 'varchar', name: 'varchar' },
    };

    expect(fieldDiffChangedSchema.parse(diff)).toEqual(diff);
});

it('validates field diffs modifying column scale attribute', () => {
    const diff: FieldDiffChanged = {
        object: 'field',
        type: 'changed',
        fieldId: 'field-1',
        newFieldId: 'field-1',
        tableId: 'table-1',
        attribute: 'scale',
        oldValue: '2',
        newValue: '4',
    };

    expect(fieldDiffAttributeSchema.parse('scale')).toBe('scale');
    expect(fieldDiffChangedSchema.parse(diff)).toEqual(diff);
});
