import { it, expect } from 'vitest';
import {
    KeyboardShortcutAction,
    keyboardShortcuts,
    keyboardShortcutsForOS,
} from '../keyboard-shortcuts';
import { getOperatingSystem } from '@/lib/utils';

it('assigns hotkey identifiers rather than display labels to OS shortcuts', () => {
    const isMac = getOperatingSystem() === 'mac';
    const expected = isMac
        ? keyboardShortcuts[KeyboardShortcutAction.UNDO].keyCombinationMac
        : keyboardShortcuts[KeyboardShortcutAction.UNDO].keyCombinationWin;

    expect(
        keyboardShortcutsForOS[KeyboardShortcutAction.UNDO].keyCombination
    ).toBe(expected);
});

it('configures redo shortcut on macOS with meta and shift keys', () => {
    expect(
        keyboardShortcuts[KeyboardShortcutAction.REDO].keyCombinationMac
    ).toBe('meta+shift+z');
});
