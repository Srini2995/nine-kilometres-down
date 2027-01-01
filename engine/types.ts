import type { Group, Vector3 } from "three";
import type { Puffs } from "./drift";
import type { Sound } from "./sound";

export interface Tick {
  dt: number;
  time: number;
  /** 0 when this stop is in the middle of the screen, -1 a stop above, 1 a stop below. */
  offset: number;
  /** 1 when it is in the middle, 0 when it is out of sight. */
  near: number;
  narrow: boolean;
  /** The dive is over, and the cup is back in the hand. */
  end: boolean;
  /** In the field guide, with nothing else around. */
  alone: boolean;
  /** How much of a standard wide screen there is from side to side. */
  wide: number;
  /** The lamp, in this stop's own space. */
  lamp: Vector3;
  /** How fast the lamp is moving. */
  speed: number;
  held: boolean;
  bubbles: Puffs;
  sparks: Puffs;
  sound: Sound | null;
  /** Call when the visitor has done the thing this stop is about. */
  met: () => void;
}

export interface Stop {
  id: string;
  group: Group;
  /** Where the animal sits on a wide screen, and how wide it is. Both in scene units. */
  at: [number, number];
  span: number;
  /** For the field guide, where it is alone: how far to move it to the middle, and how much bigger or smaller to draw it. */
  solo?: [number, number, number];
  /** If set, the lamp is carried just above a sea floor at this height instead of in front of the animal. */
  floor?: number;
  /** How bright the lamp is here. */
  lamp?: number;
  load(): Promise<unknown>;
  step(t: Tick): void;
  /** Tapped at a point in this stop's own space, or asked for with the button. */
  touch?(at: Vector3 | null, t: Tick): void;
}
