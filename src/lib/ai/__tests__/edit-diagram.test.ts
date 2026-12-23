import { it, expect } from 'vitest';
import { reconcileDiagram, type AIDiagram } from '../edit-diagram';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import { DatabaseType } from '@/lib/domain/database-type';

const createDiagram = (tables: DBTable[] = []): Diagram => ({
    id: 'test-diagram-id',
    name: 'Test Diagram',
    databaseType: DatabaseType.POSTGRESQL,
    createdAt: new Date(),
    updatedAt: new Date(),
    tables,
    relationships: [],
});

it('positions a new table with an x-offset relative to the rightmost existing table', () => {
    const baseTable: DBTable = {
        id: 'table-1',
        name: 'users',
        schema: 'public',
        x: 500,
        y: 100,
        color: '#111111',
        isView: false,
        createdAt: 0,
        indexes: [],
        fields: [
            {
                id: 'f1',
                name: 'id',
                type: { id: 'integer', name: 'integer' },
                primaryKey: true,
                unique: true,
                nullable: false,
                createdAt: 0,
            },
        ],
    };

    const diagram = createDiagram([baseTable]);

    const ai: AIDiagram = {
        tables: [
            {
                id: 'table-1',
                name: 'users',
                schema: 'public',
                fields: [{ id: 'f1', name: 'id', type: 'integer' }],
            },
            {
                name: 'posts',
                schema: 'public',
                fields: [{ name: 'id', type: 'integer' }],
            },
        ],
        relationships: [],
    };

    const result = reconcileDiagram(diagram, ai);
    const newTable = result.tables?.find((t) => t.name === 'posts');
    expect(newTable?.x).toBe(800);
});

it('assigns the target table schema as targetSchema on cross-schema relationships', () => {
    const authTable: DBTable = {
        id: 'auth-users-id',
        name: 'users',
        schema: 'auth',
        x: 100,
        y: 100,
        color: '#111111',
        isView: false,
        createdAt: 0,
        indexes: [],
        fields: [
            {
                id: 'auth-pk',
                name: 'id',
                type: { id: 'integer', name: 'integer' },
                primaryKey: true,
                unique: true,
                nullable: false,
                createdAt: 0,
            },
            {
                id: 'auth-account-id',
                name: 'account_id',
                type: { id: 'integer', name: 'integer' },
                primaryKey: false,
                unique: false,
                nullable: false,
                createdAt: 0,
            },
        ],
    };

    const billingTable: DBTable = {
        id: 'billing-accounts-id',
        name: 'accounts',
        schema: 'billing',
        x: 400,
        y: 100,
        color: '#222222',
        isView: false,
        createdAt: 0,
        indexes: [],
        fields: [
            {
                id: 'billing-pk',
                name: 'id',
                type: { id: 'integer', name: 'integer' },
                primaryKey: true,
                unique: true,
                nullable: false,
                createdAt: 0,
            },
        ],
    };

    const diagram = createDiagram([authTable, billingTable]);

    const ai: AIDiagram = {
        tables: [
            {
                id: 'auth-users-id',
                name: 'users',
                schema: 'auth',
                fields: [
                    { id: 'auth-pk', name: 'id', type: 'integer' },
                    {
                        id: 'auth-account-id',
                        name: 'account_id',
                        type: 'integer',
                    },
                ],
            },
            {
                id: 'billing-accounts-id',
                name: 'accounts',
                schema: 'billing',
                fields: [{ id: 'billing-pk', name: 'id', type: 'integer' }],
            },
        ],
        relationships: [
            {
                sourceTable: 'users',
                sourceField: 'account_id',
                targetTable: 'accounts',
                targetField: 'id',
            },
        ],
    };

    const result = reconcileDiagram(diagram, ai);
    expect(result.relationships).toHaveLength(1);
    expect(result.relationships?.[0].sourceSchema).toBe('auth');
    expect(result.relationships?.[0].targetSchema).toBe('billing');
});

it('preserves existing non-nullable field property when AI omits nullable', () => {
    const tableWithNonNullableField: DBTable = {
        id: 'table-1',
        name: 'users',
        schema: 'public',
        x: 0,
        y: 0,
        color: '#111111',
        isView: false,
        createdAt: 0,
        indexes: [],
        fields: [
            {
                id: 'f-email',
                name: 'email',
                type: { id: 'varchar', name: 'varchar' },
                primaryKey: false,
                unique: false,
                nullable: false,
                createdAt: 0,
            },
        ],
    };

    const diagram = createDiagram([tableWithNonNullableField]);

    const ai: AIDiagram = {
        tables: [
            {
                id: 'table-1',
                name: 'users',
                schema: 'public',
                fields: [
                    {
                        id: 'f-email',
                        name: 'email',
                        type: 'varchar',
                    },
                ],
            },
        ],
        relationships: [],
    };

    const result = reconcileDiagram(diagram, ai);
    const emailField = result.tables?.[0].fields.find(
        (f) => f.id === 'f-email'
    );
    expect(emailField?.nullable).toBe(false);
});

it('matches existing fields with uppercase characters by name when id is omitted', () => {
    const tableWithUppercaseField: DBTable = {
        id: 'table-1',
        name: 'users',
        schema: 'public',
        x: 0,
        y: 0,
        color: '#111111',
        isView: false,
        createdAt: 0,
        indexes: [],
        fields: [
            {
                id: 'field-user-id',
                name: 'UserID',
                type: { id: 'integer', name: 'integer' },
                primaryKey: true,
                unique: true,
                nullable: false,
                createdAt: 0,
            },
        ],
    };

    const diagram = createDiagram([tableWithUppercaseField]);

    const ai: AIDiagram = {
        tables: [
            {
                id: 'table-1',
                name: 'users',
                schema: 'public',
                fields: [
                    {
                        name: 'UserID',
                        type: 'integer',
                    },
                ],
            },
        ],
        relationships: [],
    };

    const result = reconcileDiagram(diagram, ai);
    expect(result.tables?.[0].fields[0].id).toBe('field-user-id');
});
