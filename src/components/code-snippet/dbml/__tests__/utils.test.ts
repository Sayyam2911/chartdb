import { it, expect } from 'vitest';
import * as monaco from 'monaco-editor';
import type { DBMLError } from '@/lib/dbml/dbml-import/dbml-import-error';
import { highlightErrorLine } from '../utils';

interface MockDecorationsCollection
    extends monaco.editor.IEditorDecorationsCollection {
    readonly decorations: readonly monaco.editor.IModelDeltaDecoration[];
    readonly setCallCount: number;
    readonly appendCallCount: number;
}

function createMockDecorationsCollection(): MockDecorationsCollection {
    let storedDecorations: readonly monaco.editor.IModelDeltaDecoration[] = [];
    let sets = 0;
    let appends = 0;

    return {
        get length(): number {
            return storedDecorations.length;
        },
        onDidChange: () => ({
            dispose: () => undefined,
        }),
        getRange: (index: number): monaco.Range | null => {
            const dec = storedDecorations[index];
            return dec && dec.range instanceof monaco.Range ? dec.range : null;
        },
        getRanges: (): monaco.Range[] => {
            return storedDecorations
                .map((d) => (d.range instanceof monaco.Range ? d.range : null))
                .filter((r): r is monaco.Range => r !== null);
        },
        has: (decoration: monaco.editor.IModelDecoration): boolean => {
            return storedDecorations.some((d) => d.range === decoration.range);
        },
        set: (
            newDecorations: readonly monaco.editor.IModelDeltaDecoration[]
        ): string[] => {
            sets += 1;
            storedDecorations = [...newDecorations];
            return storedDecorations.map((_, i) => String(i));
        },
        append: (
            newDecorations: readonly monaco.editor.IModelDeltaDecoration[]
        ): string[] => {
            appends += 1;
            storedDecorations = [...storedDecorations, ...newDecorations];
            return storedDecorations.map((_, i) => String(i));
        },
        clear: (): void => {
            storedDecorations = [];
        },
        get decorations(): readonly monaco.editor.IModelDeltaDecoration[] {
            return storedDecorations;
        },
        get setCallCount(): number {
            return sets;
        },
        get appendCallCount(): number {
            return appends;
        },
    };
}

it('attaches hover message with error details to the decoration options', () => {
    const model = monaco.editor.createModel('line 1\nline 2\nline 3');
    const collection = createMockDecorationsCollection();
    const error: DBMLError = {
        message: 'syntax error near line 2',
        line: 2,
        column: 1,
    };

    highlightErrorLine({
        error,
        model,
        editorDecorationsCollection: collection,
    });

    expect(collection.decorations).toHaveLength(1);
    expect(collection.decorations[0].options.hoverMessage).toEqual({
        value: 'syntax error near line 2',
    });

    model.dispose();
});

it('creates decoration range starting on the error line rather than the first line', () => {
    const model = monaco.editor.createModel(
        'line 1\nline 2\nline 3\nline 4\nline 5'
    );
    const collection = createMockDecorationsCollection();
    const error: DBMLError = {
        message: 'error on line 4',
        line: 4,
        column: 1,
    };

    highlightErrorLine({
        error,
        model,
        editorDecorationsCollection: collection,
    });

    expect(collection.decorations).toHaveLength(1);
    const range = collection.decorations[0].range as monaco.Range;
    expect(range.startLineNumber).toBe(4);
    expect(range.endLineNumber).toBe(4);

    model.dispose();
});

it('replaces previous decorations using set instead of appending them', () => {
    const model = monaco.editor.createModel(
        'line 1\nline 2\nline 3\nline 4\nline 5'
    );
    const collection = createMockDecorationsCollection();

    highlightErrorLine({
        error: { message: 'first error', line: 2, column: 1 },
        model,
        editorDecorationsCollection: collection,
    });

    highlightErrorLine({
        error: { message: 'second error', line: 5, column: 1 },
        model,
        editorDecorationsCollection: collection,
    });

    expect(collection.decorations).toHaveLength(1);
    expect(collection.appendCallCount).toBe(0);
    expect(collection.setCallCount).toBe(2);

    model.dispose();
});
