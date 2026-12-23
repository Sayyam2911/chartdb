import { it, expect } from 'vitest';
import { detectImportMethod } from '../detect-import-method';

it('detects DBML schema starting with a comment before the table definition', () => {
    const content = `// Database schema
Table users {
  id int
  name varchar
}`;
    expect(detectImportMethod(content)).toBe('dbml');
});
