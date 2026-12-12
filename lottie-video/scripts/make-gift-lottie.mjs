// Generates public/gift-box.json from ../gift-icon/campaign.svg:
// the lid hovers above the box, drops and closes it (the box squashes and
// bounces with the impact), then the ribbon wraps up around the box and the
// bow pops out, ending exactly like the SVG. Run: node scripts/make-gift-lottie.mjs
import { writeFileSync } from "node:fs";

const FR = 60, OP = 150, S = 64;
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
const T = { drop: 20, impact: 38, ribbon: 62, ribbonEnd: 86, bow: 80 };

// Package: everything that sits on the box, scaled from the box's bottom centre.
const BASE = [32, 52, 0];
const pkgScale = anim([
  [0, [100, 100, 100], "inOut"],
  [T.impact, [100, 100, 100], "out"],
  [T.impact + 5, [107, 89, 100], "inOut"],   // squash from the lid's momentum
  [T.impact + 14, [96, 105, 100], "inOut"],  // rebound stretch
  [T.impact + 22, [101.5, 98.5, 100], "inOut"],
  [T.impact + 30, [100, 100, 100], "inOut"],
  [T.bow + 4, [100, 100, 100], "out"],
  [T.bow + 9, [103, 97, 100], "inOut"],      // small reaction when the bow pops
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
    { ty: "tm", s: st(0), e: anim([[0, 0, "inOut"], [T.ribbon, 0, "out"], [T.ribbonEnd, 100]]), o: st(0), m: 1 },
    { ty: "st", c: st(rgb("#C380A8")), o: st(100), w: st(RIBBON_W), lc: 1, lj: 1 },
    tr(),
  ] }],
});

// Bow: pops out of the knot with a springy overshoot and a little wobble.
const KNOT = [32.04, 20.09];
const bow = layerBase(2, "Bow", 4, {}, {
  parent: 1,
  shapes: [{ ty: "gr", nm: "Bow", it: [
    svgPath(P.bow), fill("#C380A8"),
    tr({
      a: st(KNOT), p: st(KNOT),
      s: anim([
        [0, [0, 0], "inOut"], [T.bow, [0, 0], "pop"],
        [T.bow + 12, [112, 108], "inOut"], [T.bow + 22, [94, 97], "inOut"],
        [T.bow + 31, [104, 102], "inOut"], [T.bow + 40, [100, 100]],
      ]),
      r: anim([
        [0, 0, "inOut"], [T.bow, 0, "inOut"], [T.bow + 12, -4, "inOut"],
        [T.bow + 22, 4, "inOut"], [T.bow + 31, -1.5, "inOut"], [T.bow + 40, 0],
      ]),
    }),
  ] }],
});

const bg = layerBase(6, "Background", 4, {}, {
  shapes: [group("Circle", [{ ty: "el", p: st([32, 32]), s: st([64, 64]), d: 1 }, fill("#839FCA", 10)])],
});

const lottie = { v: "5.7.4", fr: FR, ip: 0, op: OP, w: S, h: S, nm: "Gift Box", ddd: 0, assets: [],
  layers: [bow, ribbon, lid, box, pkg, bg] };
const json = JSON.stringify(lottie);
writeFileSync(new URL("../public/gift-box.json", import.meta.url), json);
writeFileSync(new URL("../../gift-icon/gift-box.json", import.meta.url), json);
console.log("wrote gift-box.json", json.length, "bytes");
