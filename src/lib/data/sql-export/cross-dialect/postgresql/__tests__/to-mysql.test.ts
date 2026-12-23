import { it, expect } from 'vitest';
import { exportPostgreSQLToMySQL } from '../to-mysql';
import { DatabaseType } from '@/lib/domain/database-type';
import type { Diagram } from '@/lib/domain/diagram';
import type { DBTable } from '@/lib/domain/db-table';
import type { DBField } from '@/lib/domain/db-field';
import type { DBRelationship } from '@/lib/domain/db-relationship';
import {
    type DBCustomType,
    DBCustomTypeKind,
} from '@/lib/domain/db-custom-type';

let idCounter = 0;
const testId = () => `test-id-${++idCounter}`;
const testTime = Date.now();

const createField = (overrides: Partial<DBField>): DBField =>
    ({
        id: testId(),
        name: 'field',
        type: { id: 'text', name: 'text' },
        primaryKey: false,
        nullable: true,
        unique: false,
        createdAt: testTime,
        ...overrides,
    }) as DBField;

const createTable = (overrides: Partial<DBTable>): DBTable =>
    ({
        id: testId(),
        name: 'table',
        fields: [],
        indexes: [],
        color: '#000000',
        isView: false,
        createdAt: testTime,
        x: 0,
        y: 0,
        width: 200,
        ...overrides,
    }) as DBTable;

const createDiagram = (overrides: Partial<Diagram>): Diagram =>
    ({
        id: testId(),
        name: 'diagram',
        databaseType: DatabaseType.POSTGRESQL,
        tables: [],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        ...overrides,
    }) as Diagram;

it('references the target table schema in foreign key constraints when source and target tables belong to different schemas', () => {
    const ordersTableId = testId();
    const ordersUserIdFieldId = testId();
    const usersTableId = testId();
    const usersIdFieldId = testId();

    const ordersTable = createTable({
        id: ordersTableId,
        name: 'orders',
        schema: 'sales',
        fields: [
            createField({
                id: ordersUserIdFieldId,
                name: 'user_id',
                type: { id: 'int', name: 'int' },
            }),
        ],
    });

    const usersTable = createTable({
        id: usersTableId,
        name: 'users',
        schema: 'auth',
        fields: [
            createField({
                id: usersIdFieldId,
                name: 'id',
                type: { id: 'int', name: 'int' },
                primaryKey: true,
                nullable: false,
            }),
        ],
    });

    const relationship: DBRelationship = {
        id: testId(),
        name: 'fk_orders_user_id',
        sourceTableId: ordersTableId,
        targetTableId: usersTableId,
        sourceFieldId: ordersUserIdFieldId,
        targetFieldId: usersIdFieldId,
        sourceCardinality: 'many',
        targetCardinality: 'one',
        createdAt: testTime,
    };

    const diagram = createDiagram({
        tables: [ordersTable, usersTable],
        relationships: [relationship],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain(
        'ALTER TABLE `sales`.`orders` ADD CONSTRAINT `fk_orders_user_id` FOREIGN KEY(`user_id`) REFERENCES `auth`.`users`(`id`);'
    );
});

it('marks uppercase SERIAL fields as AUTO_INCREMENT in MySQL export', () => {
    const table = createTable({
        name: 'accounts',
        fields: [
            createField({
                name: 'id',
                type: { id: 'serial', name: 'SERIAL' },
                primaryKey: true,
                nullable: false,
            }),
        ],
    });

    const diagram = createDiagram({
        tables: [table],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain('`id` INT NOT NULL AUTO_INCREMENT');
});

it('maps schema-qualified custom enum types when fields reference them by unqualified name', () => {
    const customTypes: DBCustomType[] = [
        {
            id: testId(),
            schema: 'auth',
            name: 'role',
            kind: DBCustomTypeKind.enum,
            values: ['admin', 'user'],
        },
    ];

    const table = createTable({
        name: 'users',
        fields: [
            createField({
                name: 'role',
                type: { id: 'role', name: 'role' },
            }),
        ],
    });

    const diagram = createDiagram({
        customTypes,
        tables: [table],
    });

    const result = exportPostgreSQLToMySQL({ diagram });

    expect(result).toContain('`role` VARCHAR(255)');
});
