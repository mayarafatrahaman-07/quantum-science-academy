/* The camera path: one camera, one forward move, one progress value.

   Every world is nested inside the one before it, and the camera always flies at the same point: the nucleus of
   one atom. What changes is scale. "view" is half the screen diagonal measured at that point, in the units of the
   current world. It shrinks at a constant rate, so the move never stalls when one world hands over to the next. */
import { clamp, lerp, smooth } from './studio.js';

//             at entry   at exit   in units of
const VIEW = {
  lens: [2.15, .52],   // barrel radius = 1.15
  cell: [3.1, .262],   // onion cell width = .85
  dna:  [84, 4.3],     // angstroms
  atom: [31, 3.7]      // Bohr radii
};
export const WORLDS = ['lens', 'cell', 'dna', 'atom'];
const folds = WORLDS.map(w => Math.log(VIEW[w][0] / VIEW[w][1])), total = folds.reduce((a, b) => a + b, 0);
// where each world starts, measured in e-folds of zoom
export const STARTS = folds.map((f, i) => folds.slice(0, i).reduce((a, b) => a + b, 0));
export const ZOOM = total, LANDING = .86;  // the last 14% of the time is the light and the arrival

/* Time to progress: one ease in, a constant cruise, one ease out. */
export function ease(t, a = .16, b = .20) {
  t = clamp(t); const v = 1 / (1 - a / 2 - b / 2);
  if (t < a) { const x = t / a; return v * a * (x * x * x - x * x * x * x / 2); }
  if (t <= 1 - b) return v * (a / 2 + t - a);
  const x = (1 - t) / b; return 1 - v * b * (x * x * x - x * x * x * x / 2);
}

const FOV = [[0, 27], [1.1, 34], [2.2, 47], [6.4, 52], [total, 58]];
const track = (keys, x) => { for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(x, keys[i - 1][0], keys[i][0])); return keys[keys.length - 1][1]; };

/* The still images are rendered in a few shapes and the page shows them like "object-fit: cover". The live picture
   uses exactly the same crop, so nothing jumps when one replaces the other.
   shape: width / height of the still. at: which part stays when it is cropped (the CSS object-position). */
export const SHAPES = [
  { name: 'phone', below: .62, shape: 390 / 844, at: [.5, 1] }, { name: 'tablet', below: 1.1, shape: .75, at: [.5, 1] },
  { name: 'square', below: 1.45, shape: 4 / 3, at: [.7, .5] }, { name: 'laptop', below: 1.72, shape: 1.6, at: [.7, .5] }, { name: 'wide', below: 99, shape: 1.92, at: [.7, .5] }];
export const shapeFor = aspect => SHAPES.find(s => aspect < s.below);
export function cover(aspect, shape, at) {
  const s = aspect > shape ? aspect / shape : shape / aspect;
  return aspect > shape ? { aspect: shape, sx: 1, sy: s, tx: 0, ty: (s - 1) * (2 * at[1] - 1) } : { aspect: shape, sx: s, sy: 1, tx: (s - 1) * (1 - 2 * at[0]), ty: 0 };
}
/* Pose for zoom z (0 to ZOOM). Directions are in lens space: +Z is out of the glass. */
export function pose(z, wide) {
  let world = 3; while (world > 0 && z < STARTS[world]) world--;
  const view = i => VIEW[WORLDS[i]][0] * Math.exp(STARTS[i] - z);
  // swing from a three-quarter view onto the lens axis, then drift gently so near things keep passing
  const on = smooth(z, .0, 1.15);
  const yaw = lerp(wide ? .60 : .52, 0, on) + .16 * Math.sin((z - 1.2) * .62) * smooth(z, 1.2, 2.4);
  const pitch = lerp(.10, 0, on) + .11 * Math.sin((z - 1.2) * .47 + .5) * smooth(z, 1.2, 2.6);
  const roll = -.05 * smooth(z, .6, 2.2) + .22 * smooth(z, 2.2, total);
  const c = Math.cos(pitch), dir = [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c];
  const fov = track(FOV, z), shift = wide ? [lerp(.13, 0, smooth(z, 0, 1.0)), 0] : [lerp(.16, 0, smooth(z, 0, 1.0)), lerp(-.10, 0, smooth(z, 0, 1.0))];
  return { world, view, dir, roll, fov, shift, local: clamp((z - STARTS[world]) / folds[world]) };
}
/* The finished hero. l runs from 0 (just after the light) to 1 (at rest). On wide screens the lens sits beside the
   headline and runs off the right edge; on phones it sits below. */
export function rest(aspect, l = 1) {
  const wide = aspect > 1.02, k = smooth(aspect, 1.02, 1.7);
  const end = wide ? { view: lerp(2.6, 2.92, k), yaw: .545, pitch: .085, fov: 28, shift: [lerp(.36, .325, k), -.03] } : { view: lerp(3.05, 3.0, smooth(aspect, .5, 1)), yaw: .50, pitch: .10, fov: 27, shift: [.20, lerp(-.46, -.36, smooth(aspect, .46, .8))] };
  const far = Math.pow(1 - l, 2.2);
  return { world: 0, view: end.view * (1 + far * .55), dir: [Math.sin(end.yaw - far * .10) * Math.cos(end.pitch + far * .05), Math.sin(end.pitch + far * .05), Math.cos(end.yaw - far * .10) * Math.cos(end.pitch + far * .05)], roll: far * .05, fov: end.fov, shift: end.shift };
}
/* The app section: the lens turns until it faces the visitor. k runs from 0 to 1 with the scroll. */
export function facing(aspect, k) {
  const wide = aspect > 1.1, e = smooth(k, 0, .72), yaw = lerp(.95, .085, e), pitch = lerp(.16, .03, e);
  return { view: lerp(wide ? 3.5 : 3.3, wide ? 1.86 : 1.98, e), dir: [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], roll: 0, fov: 26, shift: wide ? [lerp(.46, .42, e), lerp(-.10, 0, e)] : [lerp(.22, 0, e), lerp(.36, .33, e)] };
}
/* Camera distance for a given view size. */
export const distance = (view, fov, aspect) => view / Math.sqrt(1 + aspect * aspect) / Math.tan(fov * Math.PI / 360);
export const FLOOR = [0, .292, 0, 0]; // never go through the surface of the nucleus before the hand-over
