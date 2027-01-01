/** How much of the full width and height is drawn at each step. */
export const LEVELS = [1, 0.82, 0.66, 0.52] as const;
const LAST = LEVELS.length - 1;

/**
 * Draws fewer pixels when a device can't keep up, and more again when it can.
 *
 * Some devices hold every page at 30 frames a second, for example to save the battery. Fewer pixels don't help there and only
 * blur the picture. So if two steps down make no difference, this goes straight back up and remembers the limit.
 */
export class Quality {
  private late: number[] = [];
  private calm = 0;
  private trial: { before: number; from: number } | null = null;
  private limit = 0;
  constructor(public level = 0) {}

  /** Takes the time since the last frame in milliseconds. Says whether the level has changed. */
  frame(ms: number): boolean {
    if (ms > 400) return false; // the page was hidden, or something big was loading
    this.late.push(ms);
    if (this.late.length < 40) return false;
    const t = this.late.sort((a, b) => a - b)[24]!, was = this.level;
    this.late = [];
    if (this.trial) {
      if (t < this.trial.before * 0.85) { this.trial = null; this.calm = -12; } // it helped
      else if (this.level < Math.min(LAST, this.trial.from + 2)) this.level++;
      else { this.limit = t; this.level = this.trial.from; this.trial = null; }
    } else if (t > Math.max(24, this.limit * 1.3) && this.level < LAST) { this.trial = { before: t, from: this.level }; this.level++; }
    else if (t < Math.max(17.8, this.limit * 1.06)) { if (++this.calm > 8 && this.level > 0) { this.calm = -40; this.level--; } }
    else this.calm = Math.min(this.calm, 0);
    return this.level !== was;
  }
}
