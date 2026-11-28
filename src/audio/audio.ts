import type { Mood, SimEvent } from '../sim/types';

export interface Audio {
  /** Called on every key press; the first call may create the audio context. */
  resume(): void;
  setMood(mood: Mood): void;
  handle(events: readonly SimEvent[]): void;
  /** Returns the new muted state. */
  toggleMute(): boolean;
}

/** Silent placeholder. */
export function createAudio(): Audio {
  let muted = false;
  return {
    resume() {},
    setMood() {},
    handle() {},
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
