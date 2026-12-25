/**
 * Procedural layout for the model town: a few small streets, houses that face
 * them, trees in the gaps, and a clear avenue in front of the "b" for the camera.
 */
export type RoofKind = 0 | 1 | 2; // gable, hip, flat

export interface House {
  x: number;
  z: number;
  w: number; // along the facade
  d: number; // depth
  h: number; // wall height
  ry: number; // rotation so the front (+z local) faces the street
  roof: RoofKind;
  roofH: number;
}
export interface Tree {
  x: number;
  z: number;
  s: number;
}
export interface Rect {
  x: number;
  z: number;
  w: number; // extent in x
  d: number; // extent in z
}
export interface TownLayout {
  half: number;
  houses: House[];
  trees: Tree[];
  roads: Rect[];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const overlap = (a: Rect, b: Rect, m = 0) =>
  Math.abs(a.x - b.x) * 2 < a.w + b.w + m * 2 && Math.abs(a.z - b.z) * 2 < a.d + b.d + m * 2;

export function generateTown(mobile: boolean): TownLayout {
  const rand = mulberry32(mobile ? 20261 : 4711);
  const R = (a: number, b: number) => a + rand() * (b - a);

  const half = mobile ? 16 : 22;
  const roadW = 1.4;
  const xs = mobile ? [-6.6, 6.6] : [-15, -7.2, 7.2, 15];
  const zs = mobile ? [-6.4, 6.4] : [-14.5, -6.8, 6.8, 14.5];
  const targetHouses = mobile ? 30 : 80;
  const targetTrees = mobile ? 80 : 150;

  const roads: Rect[] = [];
  for (const x of xs) roads.push({ x, z: 0, w: roadW, d: half * 2 });
  for (const z of zs) roads.push({ x: 0, z, w: half * 2, d: roadW });
  // the avenue leading to the b — doubles as the camera's corridor
  const avenue: Rect = { x: 0, z: (1.4 + half) / 2, w: 2.2, d: half - 1.4 };
  roads.push(avenue);

  // keep-out zones: the b itself and a wide corridor down the avenue
  const keepOut: Rect[] = [
    { x: -1.0, z: 0, w: 9.2, d: 4.4 },
    { x: 0, z: (1 + half) / 2, w: 4.4, d: half - 1 },
  ];

  type Cand = { h: House; box: Rect };
  const cands: Cand[] = [];
  const makeHouse = (): Omit<House, "x" | "z" | "ry"> => {
    const roof = (rand() < 0.5 ? 0 : rand() < 0.62 ? 1 : 2) as RoofKind;
    const tall = rand() < 0.34;
    const h = tall ? R(1.55, 2.25) : R(0.85, 1.35);
    return {
      w: R(1.25, 2.35),
      d: R(1.25, 2.05),
      h,
      roof,
      roofH: roof === 2 ? 0.12 : R(0.55, 0.95),
    };
  };

  // houses along streets running in z (vertical roads)
  for (const x0 of xs) {
    for (const s of [-1, 1]) {
      let c = -half + 0.8;
      while (c < half - 1.2) {
        const b = makeHouse();
        const x = x0 + s * (roadW / 2 + 0.4 + b.d / 2);
        const z = c + b.w / 2;
        const ry = s > 0 ? -Math.PI / 2 : Math.PI / 2;
        cands.push({ h: { ...b, x, z, ry }, box: { x, z, w: b.d, d: b.w } });
        c += b.w + R(0.25, 0.9);
      }
    }
  }
  // houses along streets running in x (horizontal roads)
  for (const z0 of zs) {
    for (const s of [-1, 1]) {
      let c = -half + 0.8;
      while (c < half - 1.2) {
        const b = makeHouse();
        const z = z0 + s * (roadW / 2 + 0.4 + b.d / 2);
        const x = c + b.w / 2;
        const ry = s > 0 ? Math.PI : 0;
        cands.push({ h: { ...b, x, z, ry }, box: { x, z, w: b.w, d: b.d } });
        c += b.w + R(0.25, 0.9);
      }
    }
  }

  // shuffle, then accept non-overlapping candidates
  for (let i = cands.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cands[i], cands[j]] = [cands[j], cands[i]];
  }
  const houses: House[] = [];
  const boxes: Rect[] = [];
  const inside = (b: Rect, m: number) => Math.abs(b.x) + b.w / 2 < half - m && Math.abs(b.z) + b.d / 2 < half - m;
  for (const c of cands) {
    if (houses.length >= targetHouses) break;
    if (!inside(c.box, 0.5)) continue;
    if (roads.some((r) => overlap(c.box, r, 0.05))) continue;
    if (keepOut.some((k) => overlap(c.box, k))) continue;
    if (boxes.some((b) => overlap(c.box, b, 0.18))) continue;
    houses.push(c.h);
    boxes.push(c.box);
  }

  // trees fill the gaps
  const trees: Tree[] = [];
  let guard = 0;
  while (trees.length < targetTrees && guard++ < 8000) {
    const s = R(0.7, 1.25);
    const t: Rect = { x: R(-half + 0.8, half - 0.8), z: R(-half + 0.8, half - 0.8), w: 0.9 * s, d: 0.9 * s };
    if (roads.some((r) => overlap(t, r, 0.1))) continue;
    if (keepOut.some((k) => overlap(t, k))) continue;
    if (boxes.some((b) => overlap(t, b, 0.12))) continue;
    if (trees.some((o) => Math.hypot(o.x - t.x, o.z - t.z) < 0.85)) continue;
    trees.push({ x: t.x, z: t.z, s });
  }

  return { half, houses, trees, roads };
}
