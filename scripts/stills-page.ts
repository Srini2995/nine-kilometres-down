/** Runs inside the browser that make-pictures.mjs opens. Draws one stop with the site's own engine and hands back a PNG. */
import { Dive } from "../engine/dive";
import { ORDER, type StopId } from "../lib/stops";
import { drawing } from "../lib/cup";

export interface Pose { lamp: [number, number]; seconds: number; tap?: number; stir?: boolean; turn?: number }
type Id = StopId | "giant-squid";

async function still(id: Id, { lamp, seconds, tap, stir, turn = 0 }: Pose, w: number, h: number, alone: boolean): Promise<string> {
  const canvas = document.createElement("canvas"); canvas.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px`; document.body.append(canvas);
  const at = ORDER.indexOf(id === "giant-squid" ? "alarm" : id), dive = new Dive({ canvas, drawing: alone ? undefined : drawing(), touch: false, only: alone ? id : undefined });
  dive.stage.resize(w, h, 8); dive.place(); dive.stage.grain = 0.006;
  await dive.prepare(at); dive.turn(turn / 0.008, 0); dive.push(-turn * 20, 0);
  const real = dive.stage.render.bind(dive.stage), n = Math.round(seconds * 30);
  dive.stage.render = () => {}; dive.keep = true;
  for (let k = 0; k < n; k++) {
    const t = k / 30, s = stir ? 0.10 : 0; dive.pose(at, at !== 0, [lamp[0] + Math.sin(t * 3.1) * s, lamp[1] + Math.cos(t * 2.3) * s]);
    if (tap !== undefined && k === Math.max(0, n - Math.round(tap * 30))) dive.touch();
    if (k === n - 1) { dive.stage.render = real; dive.keep = false; }
    dive.step(1 / 30);
  }
  const url = canvas.toDataURL("image/png");
  dive.dispose(); return url.slice(url.indexOf(",") + 1);
}
Object.assign(window, { still });
