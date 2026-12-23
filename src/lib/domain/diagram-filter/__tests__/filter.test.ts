import { expect, it } from 'vitest';
import { filterRelationship, filterTable } from '../filter';

it('should hide tables when table filter is an empty list', () => {
    const isVisible = filterTable({
        table: { id: 'table-1' },
        filter: { tableIds: [] },
    });

    expect(isVisible).toBe(false);
});

it('should hide cross-schema relationship when target table schema is not in filter', () => {
    const isVisible = filterRelationship({
        tableA: { id: 'table-1', schema: 'schema-a' },
        tableB: { id: 'table-2', schema: 'schema-b' },
        filter: { schemaIds: ['schema-a'] },
    });

    expect(isVisible).toBe(false);
});

it('should match table schema against normalized schema ID in filter', () => {
    const isVisible = filterTable({
        table: { id: 'table-1', schema: 'Order Details' },
        filter: { schemaIds: ['order_details'] },
    });

    expect(isVisible).toBe(true);
});
