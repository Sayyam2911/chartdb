import { it, expect } from 'vitest';
import { DatabaseType } from '@/lib/domain/database-type';
import {
    DBCustomTypeKind,
    type DBCustomType,
} from '@/lib/domain/db-custom-type';
import type { DBField } from '@/lib/domain/db-field';
import type { DBIndex } from '@/lib/domain/db-index';
import type { DBTable } from '@/lib/domain/db-table';
import type { Diagram } from '@/lib/domain/diagram';
import {
    detectUnsupportedFeatures,
    formatWarningsHeader,
    type UnsupportedFeature,
} from '../unsupported-features';

const createField = (overrides: Partial<DBField> = {}): DBField => ({
    id: 'f-1',
    name: 'col',
    type: { id: 'text', name: 'text' },
    primaryKey: false,
    unique: false,
    nullable: true,
    createdAt: Date.now(),
    ...overrides,
});

const createTable = (overrides: Partial<DBTable> = {}): DBTable => ({
    id: 't-1',
    name: 'tbl',
    x: 0,
    y: 0,
    fields: [],
    indexes: [],
    color: '#000000',
    isView: false,
    createdAt: Date.now(),
    ...overrides,
});

const createDiagram = (overrides: Partial<Diagram> = {}): Diagram => ({
    id: 'd-1',
    name: 'diag',
    databaseType: DatabaseType.POSTGRESQL,
    tables: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

it('detects default value conversions for array columns', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'posts',
                fields: [
                    createField({
                        name: 'tags',
                        type: { id: 'varchar', name: 'varchar[]' },
                        isArray: true,
                        default: "'{}'",
                    }),
                ],
            }),
        ],
    });

    const features = detectUnsupportedFeatures(diagram, DatabaseType.MYSQL);

    expect(features).toEqual(
        expect.arrayContaining([
            expect.objectContaining({
                type: 'array',
                objectName: 'tags',
                feature: 'Array type: varchar[]',
            }),
            expect.objectContaining({
                type: 'default',
                objectName: 'tags',
                feature: 'Array default value',
            }),
        ])
    );
});

it('formats warning header with table name prefix for table-level items', () => {
    const features: UnsupportedFeature[] = [
        {
            type: 'type',
            tableName: 'users',
            objectName: 'balance',
            feature: 'Type: money',
            recommendation: 'PostgreSQL money type converted to DECIMAL(19,4)',
        },
    ];

    const header = formatWarningsHeader(features, 'PostgreSQL', 'MySQL');

    expect(header).toContain('- users.balance: Type: money');
});

it('includes schema prefix in objectName when reporting custom type issues', () => {
    const customType: DBCustomType = {
        id: 'type-1',
        schema: 'auth',
        name: 'user_role',
        kind: DBCustomTypeKind.enum,
        values: ['admin', 'member'],
    };

    const diagram = createDiagram({
        customTypes: [customType],
    });

    const features = detectUnsupportedFeatures(diagram, DatabaseType.MYSQL);

    expect(features).toHaveLength(1);
    expect(features[0]).toEqual(
        expect.objectContaining({
            type: 'custom_type',
            objectName: 'auth.user_role',
        })
    );
});

it('formats enum custom type values with individually quoted items', () => {
    const customType: DBCustomType = {
        id: 'type-enum',
        name: 'status',
        kind: DBCustomTypeKind.enum,
        values: ['active', 'inactive'],
    };

    const diagram = createDiagram({
        customTypes: [customType],
    });

    const features = detectUnsupportedFeatures(diagram, DatabaseType.MYSQL);

    expect(features).toContainEqual(
        expect.objectContaining({
            type: 'custom_type',
            objectName: 'status',
            feature: "ENUM type with values: 'active', 'inactive'",
            recommendation:
                'Converted to VARCHAR(255). Consider using MySQL ENUM or CHECK constraint.',
        })
    );
});

it('detects uppercase UUID generation default values as unsupported features', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'users',
                fields: [
                    createField({
                        name: 'id',
                        type: { id: 'uuid', name: 'uuid' },
                        default: 'GEN_RANDOM_UUID()',
                    }),
                ],
            }),
        ],
    });

    const features = detectUnsupportedFeatures(diagram, DatabaseType.MYSQL);

    expect(features).toContainEqual(
        expect.objectContaining({
            type: 'default',
            tableName: 'users',
            objectName: 'id',
            feature: 'UUID generation function',
            recommendation: 'Use UUID() function in MySQL.',
        })
    );
});

it('detects unsupported index types on unique indexes', () => {
    const index: DBIndex = {
        id: 'idx-1',
        name: 'idx_posts_tags_gin',
        unique: true,
        fieldIds: ['f-1'],
        createdAt: Date.now(),
        type: 'gin',
    };

    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'posts',
                fields: [createField({ id: 'f-1', name: 'tags' })],
                indexes: [index],
            }),
        ],
    });

    const features = detectUnsupportedFeatures(diagram, DatabaseType.MYSQL);

    expect(features).toContainEqual(
        expect.objectContaining({
            type: 'index',
            tableName: 'posts',
            objectName: 'idx_posts_tags_gin',
            feature: 'GIN index',
            recommendation:
                'GIN index downgraded to BTREE (MySQL does not support GIN)',
        })
    );
});

it('provides SQL Server specific recommendation for custom enum types', () => {
    const customType: DBCustomType = {
        id: 'type-enum-sqlserver',
        name: 'user_status',
        kind: DBCustomTypeKind.enum,
        values: ['pending', 'active'],
    };

    const diagram = createDiagram({
        customTypes: [customType],
    });

    const features = detectUnsupportedFeatures(
        diagram,
        DatabaseType.SQL_SERVER
    );

    expect(features).toContainEqual(
        expect.objectContaining({
            type: 'custom_type',
            objectName: 'user_status',
            recommendation:
                'Converted to NVARCHAR(255). Consider using CHECK constraint.',
        })
    );
});

it('detects array constructor expressions in column default values', () => {
    const diagram = createDiagram({
        tables: [
            createTable({
                name: 'articles',
                fields: [
                    createField({
                        name: 'scores',
                        type: { id: 'integer', name: 'integer[]' },
                        isArray: true,
                        default: 'ARRAY[1, 2]',
                    }),
                ],
            }),
        ],
    });

    const features = detectUnsupportedFeatures(diagram, DatabaseType.MYSQL);

    expect(features).toContainEqual(
        expect.objectContaining({
            type: 'default',
            tableName: 'articles',
            objectName: 'scores',
            feature: 'Array default value',
            recommendation: 'Converted to JSON array literal.',
        })
    );
});

it('formats warning header category sections with human-readable labels', () => {
    const features: UnsupportedFeature[] = [
        {
            type: 'custom_type',
            objectName: 'user_role',
            feature: "ENUM type with values: 'admin', 'user'",
            recommendation:
                'Converted to VARCHAR(255). Consider using MySQL ENUM or CHECK constraint.',
        },
    ];

    const header = formatWarningsHeader(features, 'PostgreSQL', 'MySQL');

    expect(header).toContain('-- Custom Types (ENUM/Composite):\n');
});
