import { expect, it } from 'vitest';
import {
    convertTemplateToNewDiagram,
    getTemplatesAndAllTags,
} from '../template-utils';
import { employeeDb } from '../templates/employee-db';

it('returns a deduplicated list of tags across all templates', async () => {
    const { tags } = await getTemplatesAndAllTags();

    expect(tags.length).toBeGreaterThan(0);
    expect(tags).toEqual([...new Set(tags)]);
});

it('generates fresh IDs for diagram tables when converting template to diagram', () => {
    const originalTable = employeeDb.diagram.tables?.[0];
    expect(originalTable).toBeDefined();

    const newDiagram = convertTemplateToNewDiagram(employeeDb);
    const newTable = newDiagram.tables?.[0];

    expect(newTable).toBeDefined();
    expect(newTable?.id).not.toBe(originalTable?.id);
    expect(newTable?.fields[0]?.id).not.toBe(originalTable?.fields[0]?.id);
});

it('filters templates by tag using case-insensitive matching', async () => {
    const { templates } = await getTemplatesAndAllTags({ tag: 'mysql' });

    expect(templates.length).toBeGreaterThan(0);
    expect(templates.some((t) => t.slug === 'employees-database')).toBe(true);
});
