import { it, expect } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type React from 'react';
import { useContext, createElement } from 'react';
import { useUpdateTableField } from '../use-update-table-field';
import { chartDBContext } from '@/context/chartdb-context/chartdb-context';
import {
    DBCustomTypeKind,
    type DBCustomType,
    type DBField,
    type DBTable,
} from '@/lib/domain';

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: 'f1',
    name: 'col1',
    type: { id: 'integer', name: 'integer' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: Date.now(),
    ...overrides,
});

const createTable = (fields: DBField[] = []): DBTable => ({
    id: 't1',
    name: 'test_table',
    x: 0,
    y: 0,
    fields,
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: Date.now(),
});

it('leaves scale undefined when specifying only precision for a decimal type', () => {
    let updatedAttrs: Partial<DBField> | undefined;
    const field = createField({ id: 'f1' });
    const table = createTable([field]);
    const { result } = renderHook(() =>
        useUpdateTableField(table, field, (attrs) => {
            updatedAttrs = attrs;
        })
    );

    act(() => {
        result.current.handleDataTypeChange('decimal', ['decimal(10)', '10']);
    });

    expect(updatedAttrs?.precision).toBe(10);
    expect(updatedAttrs?.scale).toBeUndefined();
});

it('formats attribute suffix using the selected type option instead of the current field type', () => {
    const field = createField({
        id: 'f1',
        type: { id: 'integer', name: 'integer' },
    });
    const table = createTable([field]);
    const { result } = renderHook(() => useUpdateTableField(table, field));

    expect(result.current.generateFieldSuffix('varchar')).toBe('(n)');
});

it('resets field default value to undefined when changing data type', () => {
    let updatedAttrs: Partial<DBField> | undefined;
    const field = createField({
        id: 'f1',
        type: { id: 'boolean', name: 'boolean' },
        default: 'true',
    });
    const table = createTable([field]);
    const { result } = renderHook(() =>
        useUpdateTableField(table, field, (attrs) => {
            updatedAttrs = attrs;
        })
    );

    act(() => {
        result.current.handleDataTypeChange('integer');
    });

    expect(updatedAttrs).toHaveProperty('default', undefined);
    expect({ ...field, ...updatedAttrs }.default).toBeUndefined();
});

it('sets characterMaximumLength to the numeric length rather than the full type declaration', () => {
    let updatedAttrs: Partial<DBField> | undefined;
    const field = createField({ id: 'f1' });
    const table = createTable([field]);
    const { result } = renderHook(() =>
        useUpdateTableField(table, field, (attrs) => {
            updatedAttrs = attrs;
        })
    );

    act(() => {
        result.current.handleDataTypeChange('varchar', ['varchar(255)', '255']);
    });

    expect(updatedAttrs?.characterMaximumLength).toBe('255');
});

it('uses custom type name as option value in dataFieldOptions', () => {
    const field = createField({ id: 'f1' });
    const table = createTable([field]);
    const customType: DBCustomType = {
        id: 'type_123',
        name: 'order_status',
        kind: DBCustomTypeKind.enum,
        values: ['pending', 'shipped'],
    };

    const Wrapper = ({ children }: { children: React.ReactNode }) => {
        const baseContext = useContext(chartDBContext);
        return createElement(
            chartDBContext.Provider,
            {
                value: {
                    ...baseContext,
                    customTypes: [customType],
                },
            },
            children
        );
    };

    const { result } = renderHook(() => useUpdateTableField(table, field), {
        wrapper: Wrapper,
    });

    const customOption = result.current.dataFieldOptions.find(
        (opt) => opt.label === 'order_status'
    );
    expect(customOption?.value).toBe('order_status');
});

it('clears increment when toggling an auto-incrementing field to nullable', async () => {
    let updatedAttrs: Partial<DBField> | undefined;
    const field = createField({
        id: 'f1',
        increment: true,
        nullable: false,
    });
    const table = createTable([field]);
    const { result } = renderHook(() =>
        useUpdateTableField(table, field, (attrs) => {
            updatedAttrs = attrs;
        })
    );

    act(() => {
        result.current.handleNullableToggle(true);
    });

    await waitFor(() => {
        expect(updatedAttrs).toHaveProperty('nullable', true);
    });

    expect(updatedAttrs).toHaveProperty('increment', undefined);
    expect({ ...field, ...updatedAttrs }.increment).toBeUndefined();
});
