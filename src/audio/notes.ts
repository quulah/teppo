/** MIDI number of D2, the root every pattern set is written around. */
export const ROOT = 38;

const PENTATONIC = [0, 3, 5, 7, 10];

export function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Note `degree` steps up (or down, if negative) the minor pentatonic scale above `root`. */
export function scaleNote(root: number, degree: number): number {
  const octave = Math.floor(degree / PENTATONIC.length);
  return root + octave * 12 + PENTATONIC[degree - octave * PENTATONIC.length];
}
