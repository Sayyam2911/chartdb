import { it, expect } from 'vitest';
import { hasCrossDialectSupport, getSupportedTargetDialects } from '../index';
import { DatabaseType } from '@/lib/domain/database-type';

it('reports cross-dialect export support from PostgreSQL to MariaDB', () => {
    expect(
        hasCrossDialectSupport(DatabaseType.POSTGRESQL, DatabaseType.MARIADB)
    ).toBe(true);
    expect(getSupportedTargetDialects(DatabaseType.POSTGRESQL)).toContain(
        DatabaseType.MARIADB
    );
});
