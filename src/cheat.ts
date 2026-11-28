export const TEST_CODE = '+TEPPOISBEST';

export type CodeResult = 'ignored' | 'progress' | 'done' | 'cancel';

const MODIFIERS = new Set(['Shift', 'CapsLock', 'Control', 'Alt', 'Meta', 'AltGraph', 'NumLock']);

/** Matches `code` one KeyboardEvent.key at a time, case-insensitively. */
export function createCodeMatcher(code: string) {
  const target = code.toLowerCase();
  let index = 0;
  return {
    feed(key: string): CodeResult {
      if (MODIFIERS.has(key)) return 'ignored';
      if (key.toLowerCase() === target[index]) {
        index++;
        if (index < target.length) return 'progress';
        index = 0;
        return 'done';
      }
      if (index === 0) return 'ignored';
      index = 0;
      return 'cancel';
    },
    reset(): void {
      index = 0;
    },
  };
}
