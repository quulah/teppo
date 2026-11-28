import { describe, expect, it } from 'vitest';
import { createAudio } from '../src/audio/audio';
import { echoes } from '../src/audio/endings';
import { ROOT, midiToFreq, scaleNote } from '../src/audio/notes';

describe('notes', () => {
  it('maps MIDI numbers to frequencies', () => {
    expect(midiToFreq(69)).toBeCloseTo(440);
    expect(midiToFreq(57)).toBeCloseTo(220);
    expect(midiToFreq(ROOT)).toBeCloseTo(73.42, 1);
  });

  it('walks the minor pentatonic scale across octaves', () => {
    const root = ROOT + 12;
    expect([0, 1, 2, 3, 4, 5].map((d) => scaleNote(root, d) - root)).toEqual([0, 3, 5, 7, 10, 12]);
    expect(scaleNote(root, -1) - root).toBe(-2);
    expect(scaleNote(root, 10) - root).toBe(24);
  });
});

describe('echoes', () => {
  it('starts with the dry signal and decays', () => {
    const list = echoes(3, 0.2, 0.5);
    expect(list).toHaveLength(4);
    expect(list[0]).toEqual({ offset: 0, gain: 1 });
    expect(list[3].offset).toBeCloseTo(0.6);
    expect(list[3].gain).toBeCloseTo(0.125);
  });
});

describe('createAudio without WebAudio', () => {
  it('is a safe no-op', () => {
    const audio = createAudio();
    expect(() => {
      audio.setMood('boss');
      audio.handle([{ type: 'lowOxygen' }]);
      audio.resume();
      audio.resume();
      audio.setMood('calm');
      audio.handle([]);
    }).not.toThrow();
  });

  it('toggles the muted state', () => {
    const audio = createAudio();
    expect(audio.toggleMute()).toBe(true);
    expect(audio.toggleMute()).toBe(false);
  });
});
