import { expect, it } from 'vitest';
import { createCustomTypesFromMetadata } from '../custom-types';
import type { DBCustomTypeInfo } from '../../metadata-types/custom-type-info';

it('assigns the type name to the custom type name property rather than the schema name', () => {
    const customTypes: DBCustomTypeInfo[] = [
        {
            schema: 'public',
            type: 'status_enum',
            kind: 'enum',
            values: ['active', 'inactive'],
        },
    ];

    const result = createCustomTypesFromMetadata({ customTypes });

    expect(result[0].name).toBe('status_enum');
});

it('preserves field definitions when importing composite custom types', () => {
    const fields = [
        { field: 'street', type: 'text' },
        { field: 'city', type: 'text' },
    ];
    const customTypes: DBCustomTypeInfo[] = [
        {
            schema: 'public',
            type: 'address_type',
            kind: 'composite',
            fields,
        },
    ];

    const result = createCustomTypesFromMetadata({ customTypes });

    expect(result[0].fields).toEqual(fields);
});

it('normalizes whitespace-only custom type schema names to undefined', () => {
    const customTypes: DBCustomTypeInfo[] = [
        {
            schema: '   ',
            type: 'status_enum',
            kind: 'enum',
            values: ['active', 'inactive'],
        },
    ];

    const result = createCustomTypesFromMetadata({ customTypes });

    expect(result[0].schema).toBeUndefined();
});
