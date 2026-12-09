// Generates public/bell-ring.json: notification bell swinging like a pendulum
// from its handle, with the clapper lagging behind and hitting each side.
// Geometry matches ../bell-icon/bell.svg. Run: node scripts/make-bell-lottie.mjs
import { writeFileSync } from "node:fs";

const FR = 60, OP = 150, S = 512;
const st = (k) => ({ a: 0, k });

// Eases (cubic-bezier control points). No linear motion anywhere.
const E = {
  inOut: { o: { x: [0.45], y: [0] }, i: { x: [0.55], y: [1] } }, // pendulum swing
  out: { o: { x: [0.2], y: [0] }, i: { x: [0.2], y: [1] } },     // decelerate (bounce off wall)
  in: { o: { x: [0.5], y: [0] }, i: { x: [0.9], y: [1] } },      // accelerate into a hit
};
// keys: [frame, value, easeToNextKey]
const anim = (keys) => ({
  a: 1,
  k: keys.map(([t, v, e], n) => (n < keys.length - 1 ? { t, s: [v], ...E[e] } : { t, s: [v] })),
});

const tr = (extra = {}) => ({ ty: "tr", p: st([0, 0]), a: st([0, 0]), s: st([100, 100]), r: st(0), o: st(100), ...extra });
const path = (verts, closed) => ({
  ty: "sh",
  ks: st({ c: closed, v: verts.map((v) => v[0]), i: verts.map((v) => v[1] ?? [0, 0]), o: verts.map((v) => v[2] ?? [0, 0]) }),
});
const WHITE = [1, 1, 1, 1];
const MAGENTA = [0xa5 / 255, 0x0f / 255, 0x6a / 255, 1];
const fill = { ty: "fl", c: st(MAGENTA), o: st(100), r: 1 };
const stroke = { ty: "st", c: st(WHITE), o: st(100), w: st(20), lc: 2, lj: 2 };
const q = 32 / 3; // quadratic -> cubic handle for the 16px rounded corners

// [vertex, inTangent, outTangent] (tangents relative to vertex)
const body = path([
  [[172, 282], [0, 16], [0, 0]],
  [[172, 204], [0, 0], [0, -48]],
  [[256, 118], [-46, 0], [46, 0]],
  [[340, 204], [0, -48], [0, 0]],
  [[340, 282], [0, 0], [0, 16]],
  [[370, 318], [-6, -16], [0, 0]],
  [[370, 352], [0, 0], [0, q]],
  [[354, 368], [q, 0], [0, 0]],
  [[158, 368], [0, 0], [-q, 0]],
  [[142, 352], [0, q], [0, 0]],
  [[142, 318], [0, 0], [6, -16]],
], true);

const k28 = 28 * 0.5523, k42 = 42 * 0.5523;
const handle = path([
  [[228, 118], [0, 0], [0, -k28]],
  [[256, 90], [-k28, 0], [k28, 0]],
  [[284, 118], [0, -k28], [0, 0]],
], false);
// Full circle; its upper half is hidden behind the bell body's fill, so only the
// part below the rim shows, and it never pokes into the bell while swinging.
const clapperCircle = { ty: "el", p: st([256, 368]), s: st([84, 84]), d: 1 };

// Bell: damped pendulum around the handle (positive = clockwise).
const bellRotation = anim([
  [0, 0, "inOut"], [10, 11, "inOut"], [26, -10, "inOut"], [42, 8, "inOut"],
  [58, -6, "inOut"], [72, 4, "inOut"], [84, -2.5, "inOut"], [94, 1, "inOut"], [104, 0],
]);

// Clapper, relative to the bell: lags while the bell accelerates, then keeps
// going after the bell turns back and hits the side (ease-in), bouncing off (ease-out).
const clapperRotation = anim([
  [0, 0, "inOut"], [5, -7, "in"],
  [13, 12, "out"], [17, 6, "inOut"], [22, 10, "in"],
  [29, -12, "out"], [33, -6, "inOut"], [38, -9, "in"],
  [45, 10, "out"], [49, 5, "inOut"], [54, 7, "in"],
  [61, -8, "out"], [65, -4, "inOut"], [70, -5, "in"],
  [75, 6, "out"], [79, 3, "inOut"], [87, -4, "inOut"],
  [96, 2, "inOut"], [106, -1, "inOut"], [116, 0],
]);

const PIVOT = [256, 90];            // top of the handle, in icon coordinates
const CLAPPER_PIVOT = [256, 220];   // clapper hangs from inside the dome
const SCALE = 1.1, CY = 245;        // same placement as bell.svg
const screen = (p) => [256 + (p[0] - 256) * SCALE, 256 + (p[1] - CY) * SCALE, 0];

const bellLayer = {
  ddd: 0, ind: 1, ty: 4, nm: "Bell", sr: 1, ao: 0, ip: 0, op: OP, st: 0, bm: 0,
  ks: { o: st(100), r: bellRotation, p: st(screen(PIVOT)), a: st([...PIVOT, 0]), s: st([110, 110, 100]) },
  // First item is drawn on top: body (stroke over a background-coloured fill) covers the clapper's upper half.
  shapes: [
    { ty: "gr", nm: "Handle", it: [handle, stroke, tr()] },
    { ty: "gr", nm: "Body", it: [body, stroke, fill, tr()] },
    { ty: "gr", nm: "Clapper", it: [clapperCircle, stroke, tr({ a: st(CLAPPER_PIVOT), p: st(CLAPPER_PIVOT), r: clapperRotation })] },
  ],
};

const bgLayer = {
  ddd: 0, ind: 2, ty: 4, nm: "Background", sr: 1, ao: 0, ip: 0, op: OP, st: 0, bm: 0,
  ks: { o: st(100), r: st(0), p: st([256, 256, 0]), a: st([0, 0, 0]), s: st([100, 100, 100]) },
  shapes: [{ ty: "gr", nm: "Circle", it: [
    { ty: "el", p: st([0, 0]), s: st([480, 480]), d: 1 },
    fill,
    tr(),
  ] }],
};

const lottie = { v: "5.7.4", fr: FR, ip: 0, op: OP, w: S, h: S, nm: "Bell Ring", ddd: 0, assets: [], layers: [bellLayer, bgLayer] };
const out = new URL("../public/bell-ring.json", import.meta.url);
writeFileSync(out, JSON.stringify(lottie));
writeFileSync(new URL("../../bell-icon/bell-ring.json", import.meta.url), JSON.stringify(lottie));
console.log("wrote public/bell-ring.json and ../bell-icon/bell-ring.json");
