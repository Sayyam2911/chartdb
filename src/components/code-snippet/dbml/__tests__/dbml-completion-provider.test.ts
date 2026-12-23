import { it, expect, vi } from 'vitest';
import type { Monaco } from '@monaco-editor/react';
import type { editor, languages } from 'monaco-editor';
import { registerDBMLCompletionProvider } from '../dbml-completion-provider';

interface CompilerWithSource {
    parse: {
        source: () => string;
    };
}

function createMockMonaco() {
    const disposeMock = vi.fn();
    const registerSpy = vi.fn().mockReturnValue({ dispose: disposeMock });
    const monaco = {
        languages: {
            registerCompletionItemProvider: registerSpy,
        },
    } as unknown as Monaco;
    return { monaco, registerSpy, disposeMock };
}

it('unregisters completion provider when manager dispose is called', () => {
    const { monaco, disposeMock } = createMockMonaco();
    const manager = registerDBMLCompletionProvider(monaco);

    manager.dispose();

    expect(disposeMock).toHaveBeenCalledTimes(1);
});

it('clears compiler source and schema suggestions when updateSource is called with empty content', () => {
    const { monaco, registerSpy } = createMockMonaco();
    const initialContent = 'Table users { id int }\nRef: ';
    const manager = registerDBMLCompletionProvider(monaco, initialContent);

    expect(registerSpy).toHaveBeenCalledTimes(1);
    const provider = registerSpy.mock.calls[0][1];

    manager.updateSource('');

    const model = {
        getOffsetAt: () => initialContent.length,
    } as unknown as editor.ITextModel;
    const position = {
        lineNumber: 2,
        column: 6,
    };

    const completions = provider.provideCompletionItems(model, position);
    const userSuggestion = completions.suggestions.find(
        (item: languages.CompletionItem) =>
            (typeof item.label === 'string' ? item.label : item.label.label) ===
            'users'
    );

    expect(userSuggestion).toBeUndefined();
    expect(
        (
            provider as unknown as { compiler: CompilerWithSource }
        ).compiler.parse.source()
    ).toBe('');
});

it('registers completion provider with dot trigger character for member access', () => {
    const { monaco, registerSpy } = createMockMonaco();

    registerDBMLCompletionProvider(monaco);

    expect(registerSpy).toHaveBeenCalledTimes(1);
    const provider = registerSpy.mock.calls[0][1];
    expect(provider.triggerCharacters).toContain('.');
});
