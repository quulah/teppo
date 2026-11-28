export const OPEN_FREQ = 20000;
export const CLOSED_FREQ = 500;
export const CLOSE_TIME = 0.3;
/** Seconds after an `inked` event at which the filter starts to reopen; just under the sim's 4.5 s. */
export const HOLD_TIME = 4.2;
export const OPEN_TIME = 1;

/** Offsets in seconds from the `inked` event: closed at `closed`, reopening from `reopen` to `open`. */
export function muffleSchedule(): { closed: number; reopen: number; open: number } {
  return { closed: CLOSE_TIME, reopen: HOLD_TIME, open: HOLD_TIME + OPEN_TIME };
}

export interface Muffle {
  /** Music buses connect here. */
  input: AudioNode;
  inked(): void;
}

export function createMuffle(ctx: AudioContext, dest: AudioNode): Muffle {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = OPEN_FREQ;
  filter.connect(dest);
  const { frequency } = filter;
  return {
    input: filter,
    inked() {
      const now = ctx.currentTime;
      const s = muffleSchedule();
      // Anchor first so a refresh ramps from the current cutoff, not the last scheduled one.
      frequency.cancelScheduledValues(now);
      frequency.setValueAtTime(frequency.value, now);
      frequency.linearRampToValueAtTime(CLOSED_FREQ, now + s.closed);
      frequency.setValueAtTime(CLOSED_FREQ, now + s.reopen);
      frequency.linearRampToValueAtTime(OPEN_FREQ, now + s.open);
    },
  };
}
