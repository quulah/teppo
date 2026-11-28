export const WIDTH = 320;
export const HEIGHT = 180;

export interface View {
  /** Integer world position of the screen's top-left corner. */
  camX: number;
  camY: number;
  /** Animation clock in seconds, independent of simulation time so a paused scene keeps moving. */
  time: number;
  /** Teppo's fade-out after his retreat, 0 (not started) to 1 (invisible). */
  retreat: number;
}
