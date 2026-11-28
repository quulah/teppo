import type { Input } from './sim/types';

export interface KeyPress {
  code: string;
  key: string;
}

const SCROLL_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function createInput(target: Window) {
  const held = new Set<string>();
  const presses: KeyPress[] = [];
  let attackLatched = false;

  target.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (SCROLL_KEYS.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'Space') attackLatched = true;
    presses.push({ code: event.code, key: event.key });
  });
  target.addEventListener('keyup', (event) => held.delete(event.code));
  target.addEventListener('blur', () => held.clear());

  const axis = (negative: string[], positive: string[]) =>
    ((positive.some((c) => held.has(c)) ? 1 : 0) - (negative.some((c) => held.has(c)) ? 1 : 0)) as
      -1 | 0 | 1;

  return {
    /** Keys pressed since the last call, in order. */
    takePresses: (): KeyPress[] => presses.splice(0),
    /** Held keys as a simulation input; `useSalve` is an edge and is set by the caller. */
    snapshot: (): Input => {
      const attack = held.has('Space') || attackLatched;
      attackLatched = false;
      return {
        moveX: axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']),
        moveY: axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']),
        attack,
        useSalve: false,
        interact: held.has('KeyF'),
      };
    },
    /** Forgets a held or pending Space, so a menu confirm does not swing the knife. */
    clearAttack: (): void => {
      held.delete('Space');
      attackLatched = false;
    },
  };
}
