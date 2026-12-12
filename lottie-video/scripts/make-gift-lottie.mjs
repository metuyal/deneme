// Generates public/gift-box.json from ../gift-icon/campaign.svg:
// the lid hovers above the box, drops and closes it (the box squashes and
// bounces with the impact), then the ribbon wraps up around the box and the
// bow pops out, ending exactly like the SVG. Run: node scripts/make-gift-lottie.mjs
import { writeFileSync } from "node:fs";

const FR = 60, S = 64;
const st = (k) => ({ a: 0, k });

// ---- SVG path -> Lottie bezier (absolute M L H V C Z, as in the source SVG)
function svgPath(d) {
  const tok = d.match(/[MLHVCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi);
  let i = 0, cmd = "", x = 0, y = 0;
  const v = [], ins = [], outs = [];
  const num = () => parseFloat(tok[i++]);
  const add = (px, py) => { v.push([px, py]); ins.push([0, 0]); outs.push([0, 0]); };
  while (i < tok.length) {
    if (/[A-Z]/i.test(tok[i])) cmd = tok[i++];
    if (cmd === "M" || cmd === "L") { x = num(); y = num(); add(x, y); }
    else if (cmd === "H") { x = num(); add(x, y); }
    else if (cmd === "V") { y = num(); add(x, y); }
    else if (cmd === "C") {
      const [x1, y1, x2, y2, x3, y3] = [num(), num(), num(), num(), num(), num()];
      outs[outs.length - 1] = [x1 - x, y1 - y];
      add(x3, y3); ins[ins.length - 1] = [x2 - x3, y2 - y3];
      x = x3; y = y3;
    } else if (cmd === "Z") {
      // drop the closing vertex if it repeats the first one
      const [fx, fy] = v[0], [lx, ly] = v[v.length - 1];
      if (v.length > 1 && Math.hypot(fx - lx, fy - ly) < 1e-3) { ins[0] = ins.pop(); v.pop(); outs.pop(); }
      break;
    }
  }
  return { ty: "sh", ks: st({ c: true, v, i: ins, o: outs }) };
}

const rgb = (hex, a = 1) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16) / 255).concat(a);
const fill = (hex, op = 100) => ({ ty: "fl", c: st(rgb(hex)), o: st(op), r: 1 });
const tr = (extra = {}) => ({ ty: "tr", p: st([0, 0]), a: st([0, 0]), s: st([100, 100]), r: st(0), o: st(100), ...extra });
const group = (nm, items) => ({ ty: "gr", nm, it: [...items, tr()] });

// ---- eases: soft and bouncy, nothing linear
const E = {
  inOut: { o: { x: [0.45], y: [0] }, i: { x: [0.55], y: [1] } },
  out: { o: { x: [0.2], y: [0] }, i: { x: [0.2], y: [1] } },
  fall: { o: { x: [0.55], y: [0] }, i: { x: [0.9], y: [0.55] } },  // gravity: hits with speed
  pop: { o: { x: [0.25], y: [0] }, i: { x: [0.3], y: [1] } },
  easeIn: { o: { x: [0.42], y: [0] }, i: { x: [1], y: [1] } },
  easeOut: { o: { x: [0], y: [0] }, i: { x: [0.58], y: [1] } },
  cruise: { o: { x: [0.3], y: [0.35] }, i: { x: [0.7], y: [0.65] } },
};
const anim = (keys) => ({
  a: 1,
  k: keys.map(([t, s, e], n) => {
    const kf = { t, s: Array.isArray(s) ? s : [s] };
    if (n === keys.length - 1) return kf;
    const ease = E[e];
    const dim = kf.s.length;
    return { ...kf, o: { x: Array(dim).fill(ease.o.x[0]), y: Array(dim).fill(ease.o.y[0]) }, i: { x: Array(dim).fill(ease.i.x[0]), y: Array(dim).fill(ease.i.y[0]) } };
  }),
});

const layerBase = (ind, nm, ty, ks, extra = {}) => ({
  ddd: 0, ind, ty, nm, sr: 1, ao: 0, ip: 0, op: OP, st: 0, bm: 0,
  ks: { o: st(100), r: st(0), p: st([0, 0, 0]), a: st([0, 0, 0]), s: st([100, 100, 100]), ...ks },
  ...extra,
});

// ---- source shapes (campaign.svg)
const P = {
  bow: "M21.4249 17.4981C21.4249 16.1049 22.6259 14.9039 24.0191 14.9039C27.1899 14.9039 29.0634 18.0266 29.9763 20.0923H30.6008H33.4833H34.1078C35.0207 18.0266 36.8942 14.9039 40.065 14.9039C41.4582 14.9039 42.6592 16.1049 42.6592 17.4981C42.6592 18.9393 41.5543 20.0923 40.113 20.0923H44.869C45.3014 19.3237 45.5416 18.4589 45.5416 17.4981C45.5416 14.4715 43.0915 12.0214 40.0649 12.0214C35.9333 12.0214 33.4352 15.1441 32.042 17.7383C30.6488 15.1441 28.1507 12.0214 24.0191 12.0214C20.9925 12.0214 18.5424 14.4715 18.5424 17.4981C18.5424 18.4589 18.7826 19.3237 19.215 20.0923H23.971C22.5299 20.0923 21.4249 18.9393 21.4249 17.4981Z",
  boxR: "M33.0029 51.9917H48.9046C49.7214 51.9917 50.3458 51.3672 50.3458 50.5505V31.9105H33.0029V51.9917Z",
  boxL: "M13.6903 31.9105V50.5505C13.6903 51.3673 14.3149 51.9917 15.1315 51.9917H31.0812V31.9105H13.6903Z",
  lidR: "M51.5948 20.0923H44.869H40.113H34.1078H33.0029V32.3909H50.3458H51.5949C52.4117 32.3909 53.0361 31.7663 53.0361 30.9497V21.5336C53.0361 20.7169 52.4116 20.0923 51.5948 20.0923Z",
  lidL: "M31.0813 20.0923H29.9764H23.9712H19.2151H12.4412C11.6246 20.0923 11 20.7169 11 21.5336V30.9497C11 31.7664 11.6246 32.3909 12.4412 32.3909H13.6903H31.0813V20.0923Z",
};
// The SVG draws lid and box as two halves; the ribbon hides the seam. Fill the
// seam so the package reads as one piece before the ribbon arrives.
const rect = (x1, y1, x2, y2) => svgPath(`M${x1} ${y1}H${x2}V${y2}H${x1}Z`);
const RIBBON_X = 32.042, RIBBON_W = 2.8825, RIBBON_TOP = 19.9923, RIBBON_BOTTOM = 51.9923;

// ---- timeline (60 fps)
// ---- bow loops as ribbon centrelines (derived from the bow outline's inner/outer contours)
const RX = 32.042;
const mirror = (pts) => pts.map(([v, i, o]) => [[2 * RX - v[0], v[1]], [-i[0], i[1]], [-o[0], o[1]]]);
const reverse = (pts) => pts.slice().reverse().map(([v, i, o]) => [v, o, i]);
// Right loop: leaves the knot (from under the lid), curls up and round to the right,
// lands on the lid and carries on down behind it (hidden by the lid = behind the box).
const RIGHT_LOOP = [
  [[32.042, 21.0], [0, 0], [0, -1.0]],
  [[33.075, 18.915], [-0.4, 0.8], [1.155, -2.33]],
  [[40.06, 13.46], [-3.65, 0], [2.21, 0]],
  [[44.1, 17.5], [0, -2.215], [0, 1.2]],
  [[42.49, 20.09], [0.94, -0.39], [-0.6, 0.25]],
  [[41.3, 23.8], [0.25, -1.2], [0, 0]],
];
// Left loop: rises again from behind the box on the left and curls into the knot.
const LEFT_LOOP = reverse(mirror(RIGHT_LOOP));
const bezLen = (pts) => {
  let L = 0;
  for (let n = 0; n < pts.length - 1; n++) {
    const p0 = pts[n][0], p3 = pts[n + 1][0];
    const p1 = [p0[0] + pts[n][2][0], p0[1] + pts[n][2][1]], p2 = [p3[0] + pts[n + 1][1][0], p3[1] + pts[n + 1][1][1]];
    let prev = p0;
    for (let k = 1; k <= 40; k++) {
      const t = k / 40, u = 1 - t;
      const q = [0, 1].map((d) => u * u * u * p0[d] + 3 * u * u * t * p1[d] + 3 * u * t * t * p2[d] + t * t * t * p3[d]);
      L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q;
    }
  }
  return L;
};
// Front ribbon accelerates (ease-in) and hands over to the right loop at the same
// speed (ease-out), so the two read as one continuous ribbon.
const FRONT_LEN = RIBBON_BOTTOM - RIBBON_TOP, FRONT_DUR = 22;
const SPEED = (1 / 0.58) * FRONT_LEN / FRONT_DUR;       // end speed of ease-in (0.42,0,1,1)
// Both loops are drawn back to back as one motion: the right loop keeps the
// front ribbon's speed ("cruise", ends at the same speed), the ribbon only
// briefly ducks behind the box, then the left loop starts at that speed and
// slows down into the knot (ease-out).
const LOOP_LEN = bezLen(RIGHT_LOOP);
const CRUISE_DUR = Math.round((0.35 / 0.3) * LOOP_LEN / SPEED);   // start slope of "cruise"
const LAST_DUR = Math.round((1 / 0.58) * LOOP_LEN / SPEED);       // start slope of "easeOut"
const LOOP_DUR = CRUISE_DUR;
const T = { drop: 20, impact: 38, ribbon: 62 };
T.loopA = T.ribbon + FRONT_DUR;
T.behind = T.loopA + CRUISE_DUR;        // ribbon ducks behind the box
T.loopB = T.behind + 3;
T.knot = T.loopB + LAST_DUR;
T.bow = T.knot;                          // swap to the exact SVG bow, then a springy settle
const OP = T.knot + 70;

// Package: everything that sits on the box, scaled from the box's bottom centre.
const BASE = [32, 52, 0];
const pkgScale = anim([
  [0, [100, 100, 100], "inOut"],
  [T.impact, [100, 100, 100], "out"],
  [T.impact + 5, [107, 89, 100], "inOut"],   // squash from the lid's momentum
  [T.impact + 14, [96, 105, 100], "inOut"],  // rebound stretch
  [T.impact + 22, [101.5, 98.5, 100], "inOut"],
  [T.impact + 30, [100, 100, 100], "inOut"],
  [T.behind - 2, [100, 100, 100], "out"],
  [T.behind + 5, [98.8, 101.2, 100], "inOut"],   // ribbon pulls around the back
  [T.behind + 12, [100, 100, 100], "inOut"],
  [T.bow, [100, 100, 100], "out"],
  [T.bow + 6, [103, 97, 100], "inOut"],      // knot pulled tight
  [T.bow + 18, [99, 101, 100], "inOut"],
  [T.bow + 26, [100, 100, 100]],
]);
const pkg = layerBase(1, "Package", 3, { p: st(BASE), a: st(BASE), s: pkgScale });

// Lid: hovers above, rises a touch (anticipation), falls, rebounds a little.
const lidY = anim([
  [0, [0, -9, 0], "inOut"],
  [T.drop, [0, -11.5, 0], "fall"],
  [T.impact, [0, 0, 0], "out"],
  [T.impact + 6, [0, -0.6, 0], "inOut"],
  [T.impact + 12, [0, 0, 0]],
]);
// slight tilt while hovering, levels out as it lands
const lidRot = anim([
  [0, -3, "inOut"], [T.drop, 2, "inOut"], [T.impact, 0],
]);
const LID_PIVOT = [32, 32.39, 0];
const lid = layerBase(4, "Lid", 4, { p: lidY, r: lidRot, a: st([0, 0, 0]) }, {
  parent: 1,
  shapes: [group("Lid", [svgPath(P.lidR), svgPath(P.lidL), fill("#870052")]), group("LidSeam", [rect(30, 20.0923, 34, 32.3909), fill("#870052")])],
});
// rotate the lid around its own bottom centre: wrap in a group transform
lid.shapes = [{ ty: "gr", nm: "LidPivot", it: [...lid.shapes, tr({ a: st(LID_PIVOT.slice(0, 2)), p: st(LID_PIVOT.slice(0, 2)) })] }];
lid.ks.r = st(0);
lid.shapes[0].it[lid.shapes[0].it.length - 1].r = lidRot;

const box = layerBase(5, "Box", 4, {}, {
  parent: 1,
  shapes: [group("Box", [svgPath(P.boxR), svgPath(P.boxL), fill("#D9AEC9")]), group("BoxSeam", [rect(30, 31.9105, 34, 51.9917), fill("#D9AEC9")])],
});

// Ribbon: drawn as a stroke that wraps up from under the box over the front to the lid top.
const ribbon = layerBase(3, "Ribbon", 4, {}, {
  parent: 1,
  shapes: [{ ty: "gr", nm: "Ribbon", it: [
    { ty: "sh", ks: st({ c: false, v: [[RIBBON_X, RIBBON_BOTTOM], [RIBBON_X, RIBBON_TOP]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }) },
    { ty: "tm", s: st(0), e: anim([[0, 0, "inOut"], [T.ribbon, 0, "easeIn"], [T.loopA, 100]]), o: st(0), m: 1 },
    { ty: "st", c: st(rgb("#C380A8")), o: st(100), w: st(RIBBON_W), lc: 1, lj: 1 },
    tr(),
  ] }],
});

// Bow: pops out of the knot with a springy overshoot and a little wobble.
const KNOT = [32.04, 20.09];
const loopPath = (pts) => ({ ty: "sh", ks: st({ c: false, v: pts.map((p) => p[0]), i: pts.map((p) => p[1]), o: pts.map((p) => p[2]) }) });
const loopStroke = { ty: "st", c: st(rgb("#C380A8")), o: st(100), w: st(RIBBON_W), lc: 1, lj: 2 };
// Drawn BELOW the lid, so the ends that tuck under the lid disappear behind the box.
const loops = layerBase(7, "Bow loops (drawing)", 4, {}, {
  parent: 1, op: T.knot,
  shapes: [
    { ty: "gr", nm: "Right loop", it: [loopPath(RIGHT_LOOP),
      { ty: "tm", s: st(0), e: anim([[0, 0, "inOut"], [T.loopA, 0, "cruise"], [T.behind, 100]]), o: st(0), m: 1 },
      loopStroke, tr()] },
    { ty: "gr", nm: "Left loop", it: [loopPath(LEFT_LOOP),
      { ty: "tm", s: st(0), e: anim([[0, 0, "inOut"], [T.loopB, 0, "easeOut"], [T.knot, 100]]), o: st(0), m: 1 },
      loopStroke, tr()] },
  ],
});

const bow = layerBase(2, "Bow", 4, {}, {
  parent: 1, ip: T.knot,
  shapes: [{ ty: "gr", nm: "Bow", it: [
    svgPath(P.bow), fill("#C380A8"),
    tr({
      a: st(KNOT), p: st(KNOT),
      // knot is pulled tight: the loops spring out a little and settle
      s: anim([
        [T.bow, [100, 100], "out"], [T.bow + 9, [109, 104], "inOut"],
        [T.bow + 19, [96, 98.5], "inOut"], [T.bow + 28, [102, 100.5], "inOut"], [T.bow + 38, [100, 100]],
      ]),
      r: anim([
        [T.bow, 0, "inOut"], [T.bow + 9, -1.2, "inOut"],
        [T.bow + 19, 1, "inOut"], [T.bow + 28, -0.4, "inOut"], [T.bow + 38, 0],
      ]),
    }),
  ] }],
});

const bg = layerBase(6, "Background", 4, {}, {
  shapes: [group("Circle", [{ ty: "el", p: st([32, 32]), s: st([64, 64]), d: 1 }, fill("#839FCA", 10)])],
});

const lottie = { v: "5.7.4", fr: FR, ip: 0, op: OP, w: S, h: S, nm: "Gift Box", ddd: 0, assets: [],
  layers: [bow, ribbon, lid, loops, box, pkg, bg] };
const json = JSON.stringify(lottie);
writeFileSync(new URL("../public/gift-box.json", import.meta.url), json);
writeFileSync(new URL("../../gift-icon/gift-box.json", import.meta.url), json);
console.log("wrote gift-box.json", json.length, "bytes", JSON.stringify({ ...T, OP, LOOP_DUR }));
