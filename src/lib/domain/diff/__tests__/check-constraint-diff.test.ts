import { it, expect } from 'vitest';
import {
    createCheckConstraintDiffSchema,
    type CheckConstraintDiffChanged,
} from '../check-constraint-diff';
import { dbCheckConstraintSchema } from '../../db-check-constraint';

it('validates a changed check constraint diff against the schema', () => {
    const schema = createCheckConstraintDiffSchema(dbCheckConstraintSchema);

    const changedDiff: CheckConstraintDiffChanged = {
        object: 'checkConstraint',
        type: 'changed',
        checkConstraintId: 'cc-1',
        newCheckConstraintId: 'cc-1',
        tableId: 'table-1',
        attribute: 'expression',
        oldValue: 'age > 0',
        newValue: 'age >= 0',
    };

    expect(schema.parse(changedDiff)).toEqual(changedDiff);
});
