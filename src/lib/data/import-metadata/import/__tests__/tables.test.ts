import { it, expect } from 'vitest';
import {
    createTablesFromMetadata,
    decodeViewDefinition,
} from '@/lib/data/import-metadata/import/tables';
import { DatabaseType } from '@/lib/domain';
import { materializedViewColor } from '@/lib/colors';
import type { DatabaseMetadata } from '@/lib/data/import-metadata/metadata-types/database-metadata';

const createBaseMetadata = (): DatabaseMetadata => ({
    database_name: 'test_db',
    version: '1.0',
    fk_info: [],
    pk_info: [],
    columns: [],
    indexes: [],
    tables: [],
    views: [],
    check_constraints: [],
    custom_types: [],
});

it('matches composite primary key index when index columns are defined in non-alphabetical order', () => {
    const metadata = createBaseMetadata();
    metadata.tables = [
        {
            schema: 'public',
            table: 'locations',
            rows: 0,
            type: 'BASE TABLE',
            engine: '',
            collation: '',
            comment: '',
        },
    ];
    metadata.columns = [
        {
            schema: 'public',
            table: 'locations',
            name: 'zip',
            ordinal_position: 1,
            type: 'varchar',
            nullable: false,
        },
        {
            schema: 'public',
            table: 'locations',
            name: 'city',
            ordinal_position: 2,
            type: 'varchar',
            nullable: false,
        },
    ];
    metadata.pk_info = [
        {
            schema: 'public',
            table: 'locations',
            column: 'zip',
            pk_def: 'PRIMARY KEY (zip, city)',
        },
        {
            schema: 'public',
            table: 'locations',
            column: 'city',
            pk_def: 'PRIMARY KEY (zip, city)',
        },
    ];
    metadata.indexes = [
        {
            schema: 'public',
            table: 'locations',
            name: 'pk_locations',
            column: 'zip',
            index_type: 'btree',
            cardinality: 0,
            size: 8192,
            unique: true,
            column_position: 1,
            direction: 'asc',
        },
        {
            schema: 'public',
            table: 'locations',
            name: 'pk_locations',
            column: 'city',
            index_type: 'btree',
            cardinality: 0,
            size: 8192,
            unique: true,
            column_position: 2,
            direction: 'asc',
        },
    ];

    const tables = createTablesFromMetadata({
        databaseMetadata: metadata,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(tables).toHaveLength(1);
    const pkIndex = tables[0].indexes.find((idx) => idx.isPrimaryKey);
    expect(pkIndex).toBeDefined();
    expect(pkIndex?.name).toBe('pk_locations');
});

it('assigns materialized view color to materialized views', () => {
    const metadata = createBaseMetadata();
    metadata.tables = [
        {
            schema: 'public',
            table: 'mv_summary',
            rows: 0,
            type: 'VIEW',
            engine: '',
            collation: '',
            comment: '',
        },
    ];
    metadata.views = [
        {
            schema: 'public',
            view_name: 'mv_summary',
            view_definition: Buffer.from(
                'CREATE MATERIALIZED VIEW mv_summary AS SELECT 1'
            ).toString('base64'),
        },
    ];

    const tables = createTablesFromMetadata({
        databaseMetadata: metadata,
        databaseType: DatabaseType.POSTGRESQL,
    });

    expect(tables).toHaveLength(1);
    expect(tables[0].isMaterializedView).toBe(true);
    expect(tables[0].color).toBe(materializedViewColor);
});

it('decodes SQL Server view definition from UTF-16LE encoded base64', () => {
    const originalSql = 'CREATE VIEW v_active_users AS SELECT 1';
    const utf16leBase64 = Buffer.from(originalSql, 'utf16le').toString(
        'base64'
    );

    const decoded = decodeViewDefinition(
        DatabaseType.SQL_SERVER,
        utf16leBase64
    );

    expect(decoded).toBe(originalSql);
});
