// Generates public/success.json — a hand-built Lottie (bodymovin) animation:
// a green circle pops in, a white check mark draws itself, a ring bursts outward
// and confetti dots fly out. Run: node scripts/make-lottie.mjs
import { writeFileSync } from "node:fs";

const FR = 30, OP = 90, W = 512, H = 512, C = [W / 2, H / 2, 0];
const easeOut = { i: { x: [0.2], y: [1] }, o: { x: [0.3], y: [0] } };
const overshoot = { i: { x: [0.3], y: [1.6] }, o: { x: [0.4], y: [0] } };
const st = (k) => ({ a: 0, k });
const anim = (frames, ease = easeOut) => ({
  a: 1,
  k: frames.map(([t, s], idx) => (idx < frames.length - 1 ? { t, s, ...ease } : { t, s })),
});
const tr = () => ({ ty: "tr", p: st([0, 0]), a: st([0, 0]), s: st([100, 100]), r: st(0), o: st(100) });
const layer = (ind, nm, ks, shapes) => ({
  ddd: 0, ind, ty: 4, nm, sr: 1, ao: 0, ip: 0, op: OP, st: 0, bm: 0,
  ks: { o: st(100), r: st(0), p: st(C), a: st([0, 0, 0]), s: st([100, 100, 100]), ...ks },
  shapes,
});
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).concat(1);

const circle = layer(3, "Circle", {
  s: anim([[0, [0, 0, 100]], [14, [100, 100, 100]]], overshoot),
}, [{ ty: "gr", nm: "c", it: [
  { ty: "el", p: st([0, 0]), s: st([240, 240]), d: 1 },
  { ty: "fl", c: st(rgb("#22c55e")), o: st(100), r: 1 },
  tr(),
] }]);

const check = layer(4, "Check", {}, [{ ty: "gr", nm: "k", it: [
  { ty: "sh", ks: st({ c: false, v: [[-52, 2], [-14, 40], [58, -36]], i: [[0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0]] }) },
  { ty: "tm", s: st(0), e: anim([[12, [0]], [30, [100]]]), o: st(0), m: 1 },
  { ty: "st", c: st([1, 1, 1, 1]), o: st(100), w: st(24), lc: 2, lj: 2 },
  tr(),
] }]);

const ring = layer(2, "Ring", {
  s: anim([[8, [100, 100, 100]], [32, [175, 175, 100]]]),
  o: anim([[8, [100]], [32, [0]]]),
}, [{ ty: "gr", nm: "r", it: [
  { ty: "el", p: st([0, 0]), s: st([240, 240]), d: 1 },
  { ty: "st", c: st(rgb("#86efac")), o: st(100), w: anim([[8, [16]], [32, [2]]]), lc: 2, lj: 2 },
  tr(),
] }]);

const colors = ["#facc15", "#38bdf8", "#f472b6", "#a78bfa"];
const dots = Array.from({ length: 10 }, (_, n) => {
  const ang = (n / 10) * Math.PI * 2 - Math.PI / 2;
  const r0 = 120, r1 = 200 + (n % 2) * 30;
  const at = (r) => [C[0] + Math.cos(ang) * r, C[1] + Math.sin(ang) * r, 0];
  return layer(10 + n, `Dot ${n}`, {
    p: anim([[10, at(r0)], [36, at(r1)]]),
    s: anim([[10, [0, 0, 100]], [16, [100, 100, 100]], [36, [0, 0, 100]]]),
  }, [{ ty: "gr", nm: "d", it: [
    { ty: "el", p: st([0, 0]), s: st([n % 2 ? 18 : 26, n % 2 ? 18 : 26]), d: 1 },
    { ty: "fl", c: st(rgb(colors[n % colors.length])), o: st(100), r: 1 },
    tr(),
  ] }]);
});

const lottie = {
  v: "5.7.4", fr: FR, ip: 0, op: OP, w: W, h: H, nm: "Success", ddd: 0, assets: [],
  // Lottie draws the first layer on top
  layers: [check, circle, ring, ...dots],
};

writeFileSync(new URL("../public/success.json", import.meta.url), JSON.stringify(lottie));
console.log("wrote public/success.json");
