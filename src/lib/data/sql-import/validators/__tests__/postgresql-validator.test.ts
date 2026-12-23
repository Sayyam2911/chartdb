import { expect, it } from 'vitest';
import {
    quickValidate,
    validatePostgreSQLDialect,
} from '../postgresql-validator';

it('counts views defined with CREATE OR REPLACE VIEW in viewCount and warnings summary', () => {
    const sql =
        'CREATE OR REPLACE VIEW active_users AS SELECT id, name FROM users;';
    const result = validatePostgreSQLDialect(sql);

    expect(result.isValid).toBe(true);
    expect(result.viewCount).toBe(1);
    expect(result.warnings).toContainEqual({
        message: 'Found 1 view to import.',
        type: 'compatibility',
    });
});

it('counts all occurrences of invalid cast operators in quick validation', () => {
    const sql = 'SELECT a: :text, b: :int, c: :varchar;';
    const result = quickValidate(sql);

    expect(result.hasErrors).toBe(true);
    expect(result.errorCount).toBe(3);
});

it('warns about performance when a multiline SQL script contains over 100 statements', () => {
    const sql = Array.from(
        { length: 105 },
        (_, i) => `CREATE TABLE item_${i} (id INT PRIMARY KEY);`
    ).join('\n');
    const result = validatePostgreSQLDialect(sql);

    const performanceWarning = result.warnings.find(
        (w) => w.type === 'performance'
    );
    expect(performanceWarning).toEqual({
        message:
            'Large SQL file detected (105 statements). Import may take some time.',
        type: 'performance',
    });
});
