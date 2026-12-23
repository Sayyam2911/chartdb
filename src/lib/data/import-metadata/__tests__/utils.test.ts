import { it, expect } from 'vitest';
import { fixMetadataJson, isStringMetadataJson, minimizeQuery } from '../utils';

it('should extract inner JSON from wrapper when payload contains escaped quotes', () => {
    const input =
        '[{"metadata_json_to_import": "{"fk_info": [], "pk_info": [], "columns": [{"schema": "public", "table": "users", "name": "c1", "type": "int", "ordinal_position": 1, "nullable": false, "comment": "escaped \\"quote\\" test"}], "indexes": [], "tables": [], "views": [], "database_name": "db", "version": "1.0"}"}]';
    const result = fixMetadataJson(input);
    expect(isStringMetadataJson(result)).toBe(true);
    const parsed = JSON.parse(result);
    expect(parsed.columns[0].comment).toBe('escaped "quote" test');
    expect(parsed.database_name).toBe('db');
});

it('should not remove whitespace between keywords on lines without leading indentation', () => {
    const query = 'SELECT id FROM users;';
    expect(minimizeQuery(query)).toBe('SELECT id FROM users;');
});
