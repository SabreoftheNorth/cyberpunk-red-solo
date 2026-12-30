export interface RandomSourcePort {
  /**
   * Returns a random integer between min and max,
   * including both boundaries.
   *
   * Implementations must reject invalid ranges.
   */
  nextInteger(min: number, max: number): number;
}
