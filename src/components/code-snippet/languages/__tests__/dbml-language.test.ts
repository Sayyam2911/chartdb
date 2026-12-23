import { it, expect } from 'vitest';
import * as monaco from 'monaco-editor';
import { setupDBMLLanguage } from '../dbml-language';

it('tokenizes compound data types like national character varying as a single type token', () => {
    setupDBMLLanguage(monaco);
    const tokens = monaco.editor.tokenize('national character varying', 'dbml');
    expect(tokens[0]).toEqual([
        { offset: 0, type: 'type.dbml', language: 'dbml' },
    ]);
});

it('tokenizes the hyphen relationship operator between tables as an operator', () => {
    setupDBMLLanguage(monaco);
    const tokens = monaco.editor.tokenize(
        'Ref: posts.user_id - users.id',
        'dbml'
    );
    const hyphenToken = tokens[0].find((token) => token.offset === 19);
    expect(hyphenToken).toEqual({
        offset: 19,
        type: 'operator.dbml',
        language: 'dbml',
    });
});

it('configures double slash as the line comment syntax for toggle comment action', async () => {
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = (() => ({
        webkitBackingStorePixelRatio: 1,
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    try {
        setupDBMLLanguage(monaco);
        const container = document.createElement('div');
        const editor = monaco.editor.create(container, {
            value: 'Table users {}',
            language: 'dbml',
        });
        const action = editor.getAction('editor.action.commentLine');
        await action?.run();
        expect(editor.getValue()).toBe('// Table users {}');
    } finally {
        HTMLCanvasElement.prototype.getContext = origGetContext;
    }
});
