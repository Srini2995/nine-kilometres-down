/**
 * How big a foam cup still is at a depth, as a share of its first height.
 *
 * One point is measured: NOAA sent a cup down 5,000 metres and it came back 6.5 cm tall instead of 13.5.
 * The curve through it is an estimate, steep at first because the air goes early.
 */
export const shrink = (metres: number) => 1 / (1 + 0.42 * (Math.max(0, metres) / 900) ** 0.55);

/** Pressure in atmospheres, counting the air above. Sea water is a little heavier than fresh, and slightly squashed at depth. */
export const atmospheres = (metres: number) => 1 + (metres * 1.0247 * 9.81 * (1 + metres * 2.3e-6)) / 101.325;

/** Pressure on a fingertip of one square centimetre, as a weight in kilograms. */
export const fingertip = (metres: number) => ((atmospheres(metres) - 1) * 101325 * 1e-4) / 9.81;

/** How wide the headline letters are, from 150 at the surface to 50 in the trench. Pressure squeezes type as well. */
export const width = (metres: number) => Math.round(50 + 100 * ((shrink(metres) - shrink(9533)) / (1 - shrink(9533))));

/** The colour behind words at a depth, as "r, g, b": pale water near the surface, then deep blue, then nearly black. */
export const veil = (metres: number) => metres < 42 ? "150, 224, 238" : [1, 92 * Math.exp(-0.0116 * metres) + 2, 138 * Math.exp(-0.0068 * metres) + 6].map(Math.round).join(", ");
