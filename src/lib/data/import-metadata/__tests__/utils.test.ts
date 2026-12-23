import { it, expect } from 'vitest';
import { fixMetadataJson, minimizeQuery } from '../utils';

it('preserves delimiter when replacing array default values with null', () => {
    const input = '{"default": "[]", "type": "text"}';
    const result = fixMetadataJson(input);
    expect(result).toBe('{"default": null, "type": "text"}');
    expect(JSON.parse(result)).toEqual({ default: null, type: 'text' });
});

it('preserves trailing whitespace on query lines when removing leading spaces', () => {
    const query = "SELECT 'prefix \n suffix';";
    const result = minimizeQuery(query);
    expect(result).toBe("SELECT 'prefix \nsuffix';");
});

it('removes trailing escaped quote from default values without adding single quote', () => {
    const input = '{"default": "value\'\\", "type": "text"}';
    const result = fixMetadataJson(input);
    expect(result).toBe('{"default": "value", "type": "text"}');
    expect(JSON.parse(result)).toEqual({ default: 'value', type: 'text' });
});

it('preserves escaped backslashes preceding quotes in stringified JSON', () => {
    const input = '{\\"path\\": \\"C:\\\\\\\\", \\"name\\": \\"test\\"}';
    const result = fixMetadataJson(input);
    expect(result).toBe('{"path": "C:\\\\", "name": "test"}');
    expect(JSON.parse(result)).toEqual({ path: 'C:\\', name: 'test' });
});
