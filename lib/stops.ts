/** Every stop, from the top down, with its depth in metres. The engine and the pages both read this list. */
export const ORDER = ["surface", "kelp", "crystal", "sardines", "ledge", "comb", "barreleye", "alarm", "whale", "angler", "vent", "living", "octopus", "snailfish", "garden"] as const;
export const DEPTHS = [0, 12, 30, 60, 268, 400, 650, 760, 1200, 2000, 2500, 3800, 6957, 8336, 9533] as const;
export type StopId = (typeof ORDER)[number];
export const depthOf = (id: StopId) => DEPTHS[ORDER.indexOf(id)]!;
