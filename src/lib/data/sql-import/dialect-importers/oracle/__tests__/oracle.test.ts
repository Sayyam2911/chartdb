import { it, expect } from 'vitest';
import { isOracleFormat } from '../oracle';

it('should identify Oracle SQL script with lowercase keywords and data types', () => {
    const sql = 'create table products (id number(10), name varchar2(100));';
    expect(isOracleFormat(sql)).toBe(true);
});
