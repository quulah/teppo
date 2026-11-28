import { describe, expect, it } from 'vitest';
import { createAudio } from '../src/audio/audio';
import { echoes } from '../src/audio/endings';
import { muffleSchedule } from '../src/audio/muffle';
import { RESUME_WINDOW, resumeStep, trackFor } from '../src/audio/music';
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

describe('muffleSchedule', () => {
  it('closes, holds, then reopens in order', () => {
    const s = muffleSchedule();
    expect(s.closed).toBeGreaterThan(0);
    expect(s.reopen).toBeGreaterThan(s.closed);
    expect(s.open).toBeGreaterThan(s.reopen);
    expect(s.reopen).toBeLessThan(4.5);
  });
});

describe('trackFor', () => {
  it('plays danger and boss at any depth and the depth track when calm', () => {
    for (const depth of ['shallows', 'kelp', 'abyss'] as const) {
      expect(trackFor('danger', depth)).toBe('danger');
      expect(trackFor('boss', depth)).toBe('boss');
      expect(trackFor('calm', depth)).toBe(`calm-${depth}`);
    }
  });
});

describe('createAudio without WebAudio', () => {
  it('is a safe no-op', () => {
    const audio = createAudio();
    expect(() => {
      audio.setMusic('boss', 'abyss');
      audio.handle([{ type: 'lowOxygen' }]);
      audio.resume();
      audio.resume();
      audio.setMusic('calm', 'kelp');
      audio.handle([]);
    }).not.toThrow();
  });

  it('toggles the muted state', () => {
    const audio = createAudio();
    expect(audio.toggleMute()).toBe(true);
    expect(audio.toggleMute()).toBe(false);
  });
});

describe('resumeStep', () => {
  it('continues a track that fell silent recently', () => {
    expect(resumeStep(10, 10 + RESUME_WINDOW - 1, 300)).toBe(300);
  });

  it('restarts a track that has been silent for long', () => {
    expect(resumeStep(10, 10 + RESUME_WINDOW + 1, 300)).toBe(0);
  });
});
