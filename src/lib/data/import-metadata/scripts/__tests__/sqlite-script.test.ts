import { it, expect } from 'vitest';
import { getSQLiteQuery } from '../sqlite-script';
import { DatabaseEdition } from '@/lib/domain/database-edition';

it('returns Cloudflare D1 query when databaseEdition is SQLITE_CLOUDFLARE_D1 without Wrangler client', () => {
    const query = getSQLiteQuery({
        databaseEdition: DatabaseEdition.SQLITE_CLOUDFLARE_D1,
    });
    expect(query).toContain('/* Cloudflare D1 SQLite */');
    expect(query).not.toContain('/* Standard SQLite */');
});

it('includes char column types when extracting character maximum length in SQLite query', () => {
    const query = getSQLiteQuery();
    expect(query).toContain(
        "WHEN LOWER(p.type) LIKE 'char%' OR LOWER(p.type) LIKE 'varchar%' THEN"
    );
});

it('defines foreign key action rules with ON UPDATE followed by ON DELETE in SQLite query', () => {
    const query = getSQLiteQuery();
    expect(query).toContain(
        "' ON UPDATE ' || fk.on_update || ' ON DELETE ' || fk.on_delete"
    );
});
