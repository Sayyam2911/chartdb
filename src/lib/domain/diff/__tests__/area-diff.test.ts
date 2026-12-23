import { expect, it } from 'vitest';
import { areaSchema } from '../../area';
import {
    AreaDiffChangedSchema,
    createAreaDiffAddedSchema,
    createAreaDiffSchema,
    type AreaDiffChanged,
    type AreaDiffRemoved,
} from '../area-diff';

it('validates changed area diffs when height attribute is modified', () => {
    const diff: AreaDiffChanged = {
        object: 'area',
        type: 'changed',
        areaId: 'area-1',
        newAreaId: 'area-1',
        attribute: 'height',
        oldValue: 100,
        newValue: 200,
    };
    expect(AreaDiffChangedSchema.parse(diff)).toEqual(diff);
    expect(createAreaDiffSchema(areaSchema).parse(diff)).toEqual(diff);
});

it('rejects added area diffs when areaAdded payload is missing', () => {
    const addedSchema = createAreaDiffAddedSchema(areaSchema);
    expect(
        addedSchema.safeParse({
            object: 'area',
            type: 'added',
        }).success
    ).toBe(false);

    const diffSchema = createAreaDiffSchema(areaSchema);
    expect(
        diffSchema.safeParse({
            object: 'area',
            type: 'added',
        }).success
    ).toBe(false);
});

it('validates removed area diffs using the area diff schema', () => {
    const diff: AreaDiffRemoved = {
        object: 'area',
        type: 'removed',
        areaId: 'area-1',
    };
    const schema = createAreaDiffSchema(areaSchema);
    expect(schema.parse(diff)).toEqual(diff);
});
