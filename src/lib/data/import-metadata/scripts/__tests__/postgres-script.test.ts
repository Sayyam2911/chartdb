import { it, expect } from 'vitest';
import { getPostgresQuery } from '../postgres-script';

it('should extract referenced table from confrelid for foreign key metadata', () => {
    const query = getPostgresQuery();
    expect(query).toMatch(
        /WHEN\s+position\('\.' in confrelid::regclass::text\) > 0\s+THEN\s+split_part\(confrelid::regclass::text, '\.', 2\)\s+ELSE\s+confrelid::regclass::text\s+END AS reference_table/
    );
});

it('should filter table row count lookup by both schema and table name', () => {
    const query = getPostgresQuery();
    expect(query).toContain(
        'WHERE tbls.TABLE_SCHEMA = s.schemaname AND tbls.TABLE_NAME = s.relname),'
    );
});

it('should set default value to empty string for sequence nextval expressions on columns', () => {
    const query = getPostgresQuery();
    expect(query).toContain(
        `',"default":"', CASE WHEN cols.column_default IS NOT NULL AND cols.column_default LIKE 'nextval(%' THEN '' ELSE COALESCE(replace(replace(cols.column_default, '"', '\\"'), '\\x', '\\\\x'), '') END`
    );
});

it('should sanitize newlines in check constraint expressions', () => {
    const query = getPostgresQuery();
    expect(query).toContain(
        `',"expression":"', replace(replace(check_expr, '"', '\\"'), E'\\n', ' '),`
    );
});

it('should report numeric scale for decimal and numeric columns', () => {
    const query = getPostgresQuery();
    expect(query).toContain(
        `',"scale":', COALESCE(cols.numeric_scale::text, 'null'), '}')`
    );
});

it('should extract table name without schema for primary key metadata', () => {
    const query = getPostgresQuery();
    expect(query).toContain(
        `WHEN strpos(conrelid::regclass::text, '.') > 0
                    THEN split_part(conrelid::regclass::text, '.', 2)
                    ELSE conrelid::regclass::text
                END AS pk_table`
    );
});
