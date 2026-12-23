import { it, expect } from 'vitest';
import { getMySQLQuery } from '../mysql-script';
import { DatabaseEdition } from '@/lib/domain/database-edition';

it('should format column default expression with empty string fallback for null defaults', () => {
    const query = getMySQLQuery();
    expect(query).toContain("JSON_QUOTE(IFNULL(cols.column_default, ''))");
});

it('should normalize column data types to lowercase in MySQL query', () => {
    const query = getMySQLQuery();
    expect(query).toContain(`',"type":"', LOWER(cols.data_type),`);
});

it('should extract table comment instead of collation for MySQL 5.7 tables metadata', () => {
    const query = getMySQLQuery({ databaseEdition: DatabaseEdition.MYSQL_5_7 });
    expect(query).toContain(
        `'","comment":', JSON_QUOTE(IFNULL(tbls.TABLE_COMMENT, '')), '}'`
    );
});

it('should define an empty string view definition for MySQL 5.7 views query', () => {
    const query = getMySQLQuery({ databaseEdition: DatabaseEdition.MYSQL_5_7 });
    expect(query).toContain("'' AS view_definition");
});
