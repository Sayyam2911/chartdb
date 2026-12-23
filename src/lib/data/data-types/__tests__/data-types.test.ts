import { it, expect } from 'vitest';
import { DatabaseType } from '../../../domain/database-type';
import {
    areFieldTypesCompatible,
    sortDataTypes,
    supportsArrayDataType,
    type DataTypeData,
} from '../data-types';

it('disallows serial as an array data type in PostgreSQL', () => {
    expect(supportsArrayDataType('serial', DatabaseType.POSTGRESQL)).toBe(
        false
    );
});

it('recognizes field type compatibility symmetrically when integer is checked against serial', () => {
    const integerType = { id: 'integer', name: 'integer' };
    const serialType = { id: 'serial', name: 'serial' };

    expect(
        areFieldTypesCompatible(
            integerType,
            serialType,
            DatabaseType.POSTGRESQL
        )
    ).toBe(true);
});

it('sorts data types with explicit usage levels before data types without a usage level', () => {
    const types: DataTypeData[] = [
        { id: 'blob', name: 'blob' },
        { id: 'varchar', name: 'varchar', usageLevel: 1 },
    ];

    expect(sortDataTypes(types)).toEqual([
        { id: 'varchar', name: 'varchar', usageLevel: 1 },
        { id: 'blob', name: 'blob' },
    ]);
});
