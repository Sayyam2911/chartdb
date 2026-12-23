import { it, expect } from 'vitest';
import { DatabaseEdition } from '@/lib/domain/database-edition';
import { getMySQLQuery } from '../mysql-script';

it('prepends session group_concat_max_len configuration when database edition is MySQL 5.7', () => {
    const query = getMySQLQuery({
        databaseEdition: DatabaseEdition.MYSQL_5_7,
    });

    expect(
        query.startsWith('SET SESSION group_concat_max_len = 1000000;')
    ).toBe(true);
});

it('defines foreign key actions with update_rule for ON UPDATE and delete_rule for ON DELETE', () => {
    const query = getMySQLQuery();

    expect(query).toContain(
        "'ON UPDATE ', rc.update_rule,\n            ' ON DELETE ', rc.delete_rule) AS fk_def"
    );
});

it('orders primary key columns by ordinal position in pk_def', () => {
    const query = getMySQLQuery();

    expect(query).toContain(
        "GROUP_CONCAT(inc.COLUMN_NAME ORDER BY inc.ORDINAL_POSITION SEPARATOR ', ')"
    );
});
