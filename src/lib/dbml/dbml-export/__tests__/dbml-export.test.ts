import { it, expect } from 'vitest';
import { generateDBMLFromDiagram, sanitizeSQLforDBML } from '../dbml-export';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import { DBCustomTypeKind } from '@/lib/domain/db-custom-type';

it('encloses restored check constraint expressions in backticks within table checks block', () => {
    const diagram: Diagram = {
        id: 'test-diagram-check',
        name: 'Check Constraint Test',
        databaseType: DatabaseType.POSTGRESQL,
        createdAt: new Date(),
        updatedAt: new Date(),
        tables: [
            {
                id: 't-users',
                name: 'users',
                x: 0,
                y: 0,
                fields: [
                    {
                        id: 'f-age',
                        name: 'age',
                        type: { id: 'integer', name: 'integer' },
                        primaryKey: false,
                        nullable: false,
                        unique: false,
                        createdAt: Date.now(),
                    },
                ],
                indexes: [],
                color: 'blue',
                isView: false,
                createdAt: Date.now(),
                checkConstraints: [
                    {
                        id: 'chk-age',
                        expression: 'age >= 18',
                        createdAt: Date.now(),
                    },
                ],
            },
        ],
        relationships: [],
    };

    const result = generateDBMLFromDiagram(diagram);

    expect(result.error).toBeUndefined();
    expect(result.standardDbml).toContain('`age >= 18`');
});

it('qualifies enum types with their schema name when generating DBML for non-default schema enums', () => {
    const diagram: Diagram = {
        id: 'test-diagram-enum',
        name: 'Enum Schema Test',
        databaseType: DatabaseType.POSTGRESQL,
        createdAt: new Date(),
        updatedAt: new Date(),
        customTypes: [
            {
                id: 'type-order-status',
                schema: 'billing',
                name: 'order_status',
                kind: DBCustomTypeKind.enum,
                values: ['pending', 'completed'],
            },
        ],
        tables: [
            {
                id: 't-orders',
                schema: 'billing',
                name: 'orders',
                x: 0,
                y: 0,
                fields: [
                    {
                        id: 'f-id',
                        name: 'id',
                        type: { id: 'bigint', name: 'bigint' },
                        primaryKey: true,
                        nullable: false,
                        unique: false,
                        createdAt: Date.now(),
                    },
                ],
                indexes: [],
                color: 'green',
                isView: false,
                createdAt: Date.now(),
            },
        ],
        relationships: [],
    };

    const result = generateDBMLFromDiagram(diagram);

    expect(result.error).toBeUndefined();
    expect(result.standardDbml).toContain('Enum "billing"."order_status"');
});

it('deduplicates index names that differ only in letter case during SQL sanitization', () => {
    const sql = `
CREATE INDEX "idx_users_email" ON users (email);
CREATE INDEX "IDX_USERS_EMAIL" ON archived_users (email);
`;

    const sanitized = sanitizeSQLforDBML(sql);

    expect(sanitized).toContain('IDX_USERS_EMAIL_1');
});

it('preserves increment attribute on auto-incrementing columns that are not primary keys', () => {
    const diagram: Diagram = {
        id: 'test-diagram-increment',
        name: 'Increment Test',
        databaseType: DatabaseType.POSTGRESQL,
        createdAt: new Date(),
        updatedAt: new Date(),
        tables: [
            {
                id: 't-events',
                name: 'events',
                x: 0,
                y: 0,
                fields: [
                    {
                        id: 'f-id',
                        name: 'id',
                        type: { id: 'integer', name: 'integer' },
                        primaryKey: true,
                        nullable: false,
                        unique: false,
                        createdAt: Date.now(),
                    },
                    {
                        id: 'f-seq',
                        name: 'seq_num',
                        type: { id: 'integer', name: 'integer' },
                        primaryKey: false,
                        nullable: false,
                        unique: false,
                        increment: true,
                        createdAt: Date.now(),
                    },
                ],
                indexes: [],
                color: 'blue',
                isView: false,
                createdAt: Date.now(),
            },
        ],
        relationships: [],
    };

    const result = generateDBMLFromDiagram(diagram);

    expect(result.error).toBeUndefined();
    expect(result.standardDbml).toContain(
        '"seq_num" integer [not null, increment]'
    );
});
