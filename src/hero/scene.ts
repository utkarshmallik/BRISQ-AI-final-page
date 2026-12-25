import * as THREE from "three";
import { LOGO } from "../brand";
import { generateTown, type House } from "./town";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */
const S = 0.62; // logo units → world units
const LOGO_DEPTH = 3.8; // logo units: the b is thick enough to read as a tunnel
const B_DEPTH = LOGO_DEPTH * S;
export const HOLE_R = LOGO.holeR * S;
export const HOLE_Y = LOGO.bowlR * S;
const FRONT_Z = B_DEPTH / 2;
/** inside the bevelled wall of the hole, so the laminated sleeve is what you see */
const INNER_R = (LOGO.holeR - 0.09) * S;
const TAU = Math.PI * 2;

const NIGHT = {
  bg: 0x0d3a2b,
  plinth: 0x15493a,
  plinthSide: 0x113a2d,
  road: 0x0f3b2d,
  house: 0x2b6a53,
  roof: 0x1d5241,
  tree: 0x1f5a45,
  trunk: 0x173f31,
  b: 0xf3f0e6,
  windowOff: 0x0b2a21,
};

/** The closing view: the same town at sunrise. Pale sky, cream houses, a forest-green b. */
const SUNRISE: typeof NIGHT = {
  bg: 0xf1e4cf,
  plinth: 0xf0e6d2,
  plinthSide: 0xdccdb1,
  road: 0xe7dbc4,
  house: 0xf6efe1,
  roof: 0xe2d3b9,
  tree: 0x7fa08c,
  trunk: 0x8c7455,
  b: 0x0f3d2e,
  windowOff: 0x6d8b7c,
};

const LAMP = new THREE.Color(0xffc58a);
const WIN_ON = LAMP.clone().multiplyScalar(1.18);
const WIN_OFF = new THREE.Color(NIGHT.windowOff);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ss = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ------------------------------------------------------------------ */
/* Camera path                                                          */
/* Each key: [p, theta, radius, height, targetX, targetY, targetZ]     */
/* theta 0 = straight in front of the b (looking down -z).              */
/* Radius passes through 0 on the final push: that is the fly-through. */
/* ------------------------------------------------------------------ */
type Key = [number, number, number, number, number, number, number];
const HY = HOLE_Y;
const KEYS: Key[] = [
  [0.0, 0.42, 27, 14.5, 0, 1.3, 0],
  [0.1, 0.55, 26, 13.4, 0, 1.3, 0],
  [0.27, 1.95, 24, 11.5, 0, 1.5, 0],
  [0.42, 3.8, 24, 10.5, 0, 1.7, 0],
  [0.52, 5.35, 20, 7.6, 0, 1.9, -2],
  [0.585, 5.95, 13, 3.8, 0, HY, -8],
  [0.64, TAU, 8.5, HY, 0, HY, -20],
  [0.73, TAU, 4.6, HY, 0, HY, -20],
  [0.8, TAU, 2.2, HY, 0, HY, -20],
  [0.845, TAU, 0.6, HY, 0, HY, -20],
  [0.9, TAU, -0.45, HY, 0, HY, -20],
  [1.0, TAU, -0.8, HY, 0, HY, -20],
];

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t,
    t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function sampleKeys(keys: Key[], p: number, out: number[]) {
  const n = keys.length;
  let i = 0;
  while (i < n - 2 && p > keys[i + 1][0]) i++;
  const k1 = keys[i],
    k2 = keys[i + 1];
  const k0 = keys[Math.max(0, i - 1)],
    k3 = keys[Math.min(n - 1, i + 2)];
  const t = clamp01((p - k1[0]) / (k2[0] - k1[0]));
  for (let c = 1; c < 7; c++) out[c - 1] = catmull(k0[c], k1[c], k2[c], k3[c], t);
  return out;
}

/* ------------------------------------------------------------------ */
/* Textures                                                             */
/* ------------------------------------------------------------------ */
function envelopeTexture(back: boolean) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 176;
  const g = c.getContext("2d")!;
  g.fillStyle = "#F3F0E6";
  g.fillRect(0, 0, 256, 176);
  g.strokeStyle = "#B9AE93";
  g.lineWidth = 5;
  g.lineJoin = "round";
  if (back) {
    // flap and side folds
    g.beginPath();
    g.moveTo(4, 4);
    g.lineTo(128, 100);
    g.lineTo(252, 4);
    g.stroke();
    g.lineWidth = 3;
    g.globalAlpha = 0.7;
    g.beginPath();
    g.moveTo(4, 172);
    g.lineTo(104, 92);
    g.moveTo(252, 172);
    g.lineTo(152, 92);
    g.stroke();
    g.globalAlpha = 1;
    // a small lamplight seal where the flap meets
    g.fillStyle = "#E9A766";
    g.beginPath();
    g.arc(128, 96, 11, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 0.5;
  g.lineWidth = 4;
  g.strokeRect(2, 2, 252, 172);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function lanternTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  // a lamp: a bright warm centre falling off into #FFC58A, meeting the wall's lit end
  grd.addColorStop(0, "#FFF4E2");
  grd.addColorStop(0.18, "#FFEBCF");
  grd.addColorStop(0.45, "#FFD6A6");
  grd.addColorStop(0.75, "#FFC58A");
  grd.addColorStop(1, "#FDC48E");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The tunnel's inner wall: cream card, warmly lit by the lantern, a few soft bands so it reads as moving. */
function tunnelTexture() {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 512;
  const g = c.getContext("2d")!;
  // canvas top = tunnel mouth (front), bottom = the lantern end
  const grd = g.createLinearGradient(0, 0, 0, 512);
  // cream at the mouth, warming into lamplight as the wall nears the lamp
  grd.addColorStop(0, "#EADBC0");
  grd.addColorStop(0.4, "#F5E2C3");
  grd.addColorStop(0.72, "#FCD9AC");
  grd.addColorStop(0.9, "#FFCD96");
  grd.addColorStop(1, "#FDC48E");
  g.fillStyle = grd;
  g.fillRect(0, 0, 32, 512);
  // three broad, soft bands: enough to feel the wall slide past, never ridged
  const img = g.getImageData(0, 0, 32, 512);
  for (let y = 0; y < 512; y++) {
    const k = 1 + 0.015 * Math.sin((y / 512) * Math.PI * 2 * 3);
    for (let x = 0; x < 32; x++) {
      const o = (y * 32 + x) * 4;
      img.data[o] = Math.min(255, img.data[o] * k);
      img.data[o + 1] = Math.min(255, img.data[o + 1] * k);
      img.data[o + 2] = Math.min(255, img.data[o + 2] * k);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** radial falloff for the halo ring: strongest at the hole's edge, gone by the ring's outer edge */
function haloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(255,255,255,0.7)");
  grd.addColorStop(0.42, "rgba(255,255,255,0.7)");
  grd.addColorStop(0.55, "rgba(255,255,255,0.35)");
  grd.addColorStop(0.75, "rgba(255,255,255,0.1)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function poolTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.35, "rgba(255,255,255,0.55)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                     */
/* ------------------------------------------------------------------ */
function logoGeometry() {
  const L = LOGO;
  const stem = new THREE.Shape();
  stem.moveTo(0, 0);
  stem.lineTo(L.stemW, 0);
  stem.lineTo(L.stemW, L.stemH);
  stem.lineTo(0, L.stemH);
  stem.closePath();

  const bowl = new THREE.Shape();
  bowl.moveTo(L.bowlX, 0);
  bowl.lineTo(L.cx, 0);
  bowl.absarc(L.cx, L.bowlR, L.bowlR, -Math.PI / 2, Math.PI / 2, false);
  bowl.lineTo(L.bowlX, L.bowlH);
  bowl.closePath();
  const hole = new THREE.Path();
  hole.absarc(L.cx, L.bowlR, L.holeR, 0, TAU, true);
  bowl.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry([stem, bowl], {
    depth: LOGO_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 56,
  });
  // centre depth, put the hole centre on x = 0, scale into the world
  geo.translate(-L.cx, 0, -LOGO_DEPTH / 2);
  geo.scale(S, S, S);
  return geo;
}

function gableGeometry() {
  // unit triangular prism: base 1 × 1 at y = 0, ridge along x at y = 1
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(0.5, 0);
  shape.lineTo(0, 1);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  g.rotateY(Math.PI / 2); // ridge runs along local x (parallel to the facade)
  return g;
}

function hipGeometry() {
  const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
  g.rotateY(Math.PI / 4);
  g.translate(0, 0.5, 0);
  return g;
}

/* ------------------------------------------------------------------ */
/* Scene                                                                */
/* ------------------------------------------------------------------ */
type Envelope = {
  active: boolean;
  house: number;
  t: number;
  dur: number;
  a: THREE.Vector3;
  b: THREE.Vector3;
  c: THREE.Vector3;
  seed: number;
};

export interface TownOptions {
  mobile: boolean;
  bloom: boolean;
  reducedMotion: boolean;
  /** "sunrise" is the closing view: no night lights, no envelopes, long low shadows */
  palette?: "night" | "sunrise";
}

export class TownScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  private scene = new THREE.Scene();
  private opts: TownOptions;
  private keys: Key[];
  private houses: House[];
  private winStart: Int32Array;
  private winCount: Int32Array;
  private winThresh: Float32Array;
  private windows!: THREE.InstancedMesh;
  private pools!: THREE.InstancedMesh;
  private envMesh!: THREE.InstancedMesh;
  private envs: Envelope[] = [];
  private L: Float32Array; // current light level per house
  private Lt: Float32Array; // target level
  private state: Uint8Array; // 0 off, 1 lit, 2 envelope in flight, 3 dimming
  private litOrder: number[] = [];
  private inflight = 0;
  private sinceSpawn = 0;
  private lantern!: THREE.Mesh;
  /** a soft warm pool on the model under the cursor (a texture, not a light: lights cost every pixel) */
  private mousePool!: THREE.Mesh;
  /** corners of the b's bounding box, to keep its top clear of the hero copy on phones */
  private bCorners: THREE.Vector3[] = [];
  /** on phones: the b's top must sit below this many CSS px on the opening view */
  private clearTop = 0;
  private probe = new THREE.Vector3();
  private mouseNdc = new THREE.Vector2(0.3, -0.1);
  private mouseTarget = new THREE.Vector3(4, 1.2, 6);
  private ray = new THREE.Raycaster();
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private tmpM = new THREE.Matrix4();
  private tmpQ = new THREE.Quaternion();
  private tmpA = new THREE.Vector3();
  private tmpB = new THREE.Vector3();
  private tmpCv = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);
  private tmpV = new THREE.Vector3();
  private tmpV2 = new THREE.Vector3();
  private tmpS = new THREE.Vector3();
  private tmpC = new THREE.Color();
  private camVals = [0, 0, 0, 0, 0, 0];
  private shift = new THREE.Vector2();
  private pal = NIGHT;
  private sunrise = false;
  /** closing view only: a small orbit driven by scroll */
  private drift = 0;
  private width = 1;
  private height = 1;
  private parallax = new THREE.Vector2();
  readonly hole = new THREE.Vector3(0, HOLE_Y, 0);

  constructor(canvas: HTMLCanvasElement, opts: TownOptions) {
    this.opts = opts;
    this.sunrise = opts.palette === "sunrise";
    this.pal = this.sunrise ? SUNRISE : NIGHT;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // shadows are static: render once

    this.camera = new THREE.PerspectiveCamera(opts.mobile ? 47 : 36, 1, 0.04, 220);
    this.keys = opts.mobile
      ? KEYS.map((k) => (k[0] <= 0.44 ? ([k[0], k[1], k[2] * 1.22, k[3] * 1.2, k[4], k[5], k[6]] as Key) : k))
      : KEYS;

    const layout = generateTown(opts.mobile);
    this.houses = layout.houses;
    const n = this.houses.length;
    this.L = new Float32Array(n);
    this.Lt = new Float32Array(n);
    this.state = new Uint8Array(n);
    this.winStart = new Int32Array(n);
    this.winCount = new Int32Array(n);
    this.winThresh = new Float32Array(n * 16);

    this.build(layout.half, layout.trees, layout.roads);
    this.prelight();
  }

  /* -------------------------------- build -------------------------------- */
  private build(half: number, trees: { x: number; z: number; s: number }[], roads: { x: number; z: number; w: number; d: number }[]) {
    const { scene } = this;
    scene.background = new THREE.Color(this.pal.bg);
    scene.fog = new THREE.Fog(this.pal.bg, this.opts.mobile ? 46 : 38, this.opts.mobile ? 105 : 92);

    // light
    scene.add(this.sunrise ? new THREE.HemisphereLight(0xfff8ec, 0xc9b493, 1.35) : new THREE.HemisphereLight(0x8fb5a3, 0x06180f, 0.85));
    // at sunrise the one light is a low warm sun, so the shadows run long across the town
    const moon = this.sunrise ? new THREE.DirectionalLight(0xffe4c4, 2.0) : new THREE.DirectionalLight(0xe6eee8, 2.1);
    if (this.sunrise) moon.position.set(34, 8.5, 14);
    else moon.position.set(-16, 26, 12);
    moon.castShadow = true;
    const sc = moon.shadow.camera;
    sc.left = sc.bottom = -(half + 3);
    sc.right = sc.top = half + 3;
    sc.near = 1;
    sc.far = 80;
    moon.shadow.mapSize.set(this.opts.mobile ? 1024 : 2048, this.opts.mobile ? 1024 : 2048);
    moon.shadow.bias = -0.0005;
    moon.shadow.normalBias = 0.03;
    moon.shadow.radius = 3;
    scene.add(moon);


    // plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(half * 2 + 2, 1.4, half * 2 + 2),
      [
        new THREE.MeshStandardMaterial({ color: this.pal.plinthSide, roughness: 1 }),
        new THREE.MeshStandardMaterial({ color: this.pal.plinthSide, roughness: 1 }),
        new THREE.MeshStandardMaterial({ color: this.pal.plinth, roughness: 0.97 }),
        new THREE.MeshStandardMaterial({ color: this.pal.plinthSide, roughness: 1 }),
        new THREE.MeshStandardMaterial({ color: this.pal.plinthSide, roughness: 1 }),
        new THREE.MeshStandardMaterial({ color: this.pal.plinthSide, roughness: 1 }),
      ],
    );
    plinth.position.y = -0.7;
    plinth.receiveShadow = true;
    scene.add(plinth);
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x7fa08c, roughness: 0.9 });
    const e = half + 1;
    for (const [x, z, w, d] of [
      [0, e, e * 2 + 0.16, 0.08],
      [0, -e, e * 2 + 0.16, 0.08],
      [e, 0, 0.08, e * 2],
      [-e, 0, 0.08, e * 2],
    ]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), trimMat);
      trim.position.set(x, 0.0, z);
      scene.add(trim);
    }

    // roads
    const roadMat = new THREE.MeshStandardMaterial({ color: this.pal.road, roughness: 1 });
    const roadMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), roadMat, roads.length);
    roads.forEach((r, i) => {
      this.tmpM.compose(this.tmpV.set(r.x, 0.004, r.z), this.tmpQ.identity(), this.tmpS.set(r.w, 1, r.d));
      roadMesh.setMatrixAt(i, this.tmpM);
    });
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // houses
    const n = this.houses.length;
    const houseMat = new THREE.MeshStandardMaterial({ color: this.pal.house, roughness: 0.92 });
    const roofMat = new THREE.MeshStandardMaterial({ color: this.pal.roof, roughness: 0.95, flatShading: true });
    const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), houseMat, n);
    const roofGeos = [gableGeometry(), hipGeometry(), new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)];
    const roofCounts = [0, 0, 0];
    this.houses.forEach((h) => roofCounts[h.roof]++);
    const roofs = roofGeos.map((g, k) => new THREE.InstancedMesh(g, roofMat, Math.max(1, roofCounts[k])));
    const roofIdx = [0, 0, 0];

    // windows: count first
    const winLocal: THREE.Matrix4[][] = [];
    let totalWin = 0;
    const rand = mulberry(97);
    this.houses.forEach((h, i) => {
      const list: THREE.Matrix4[] = [];
      const floors = h.h > 1.5 ? 2 : 1;
      const ys = floors === 2 ? [h.h * 0.3, h.h * 0.72] : [h.h * 0.52];
      const faces: [number, number, number][] = [
        // [axis offset sign, rotation, span]
        [1, 0, h.w],
        [-1, Math.PI, h.w],
        [1, Math.PI / 2, h.d],
        [-1, -Math.PI / 2, h.d],
      ];
      faces.forEach(([sgn, rot, span], f) => {
        const cols = span > 1.85 ? 3 : span > 1.35 ? 2 : 1;
        for (const y of ys) {
          for (let c = 0; c < cols; c++) {
            if (list.length >= 16) break;
            const u = -span / 2 + (span * (c + 0.5)) / cols;
            const m = new THREE.Matrix4();
            const pos =
              f < 2 ? new THREE.Vector3(u * sgn, y, (sgn * h.d) / 2 + sgn * 0.012) : new THREE.Vector3((sgn * h.w) / 2 + sgn * 0.012, y, -u * sgn);
            m.compose(pos, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(1, 1, 1));
            list.push(m);
          }
        }
      });
      winLocal.push(list);
      this.winStart[i] = totalWin;
      this.winCount[i] = list.length;
      for (let k = 0; k < list.length; k++) this.winThresh[i * 16 + k] = rand() * 0.72;
      totalWin += list.length;
    });

    const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    this.windows = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.32), winMat, totalWin);

    const poolMat = new THREE.MeshBasicMaterial({
      map: poolTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, n + 2);
    this.pools.renderOrder = 2;

    const houseM = new THREE.Matrix4();
    const yAxis = new THREE.Vector3(0, 1, 0);
    this.houses.forEach((h, i) => {
      const q = new THREE.Quaternion().setFromAxisAngle(yAxis, h.ry);
      houseM.compose(new THREE.Vector3(h.x, 0, h.z), q, new THREE.Vector3(1, 1, 1));
      // body
      this.tmpM.compose(this.tmpV.set(h.x, 0, h.z), q, this.tmpS.set(h.w, h.h, h.d));
      bodies.setMatrixAt(i, this.tmpM);
      // roof
      const rs = h.roof === 2 ? this.tmpS.set(h.w + 0.08, h.roofH, h.d + 0.08) : this.tmpS.set(h.w + 0.14, h.roofH, h.d + 0.16);
      this.tmpM.compose(this.tmpV.set(h.x, h.h, h.z), q, rs);
      roofs[h.roof].setMatrixAt(roofIdx[h.roof]++, this.tmpM);
      // windows
      winLocal[i].forEach((lm, k) => {
        this.tmpM.multiplyMatrices(houseM, lm);
        this.windows.setMatrixAt(this.winStart[i] + k, this.tmpM);
        this.windows.setColorAt(this.winStart[i] + k, this.sunrise ? this.tmpC.set(this.pal.windowOff) : WIN_OFF);
      });
      // pool of light on the ground in front of the house
      const front = this.tmpV2.set(Math.sin(h.ry), 0, Math.cos(h.ry));
      const ps = Math.max(h.w, h.d) * 1.9;
      this.tmpM.compose(
        this.tmpV.set(h.x + front.x * (h.d / 2 + 0.5), 0.02 + i * 0.00002, h.z + front.z * (h.d / 2 + 0.5)),
        this.tmpQ.identity(),
        this.tmpS.set(ps, 1, ps),
      );
      this.pools.setMatrixAt(i, this.tmpM);
      this.pools.setColorAt(i, this.tmpC.setRGB(0, 0, 0));
    });
    // two constant pools: the lantern's light in front of and behind the b
    [FRONT_Z + 1.6, -FRONT_Z - 1.4].forEach((z, k) => {
      // the front pool is the lamp's light falling out of the hole onto the ground
      this.tmpM.compose(this.tmpV.set(0, 0.021, k === 0 ? z + 0.6 : z), this.tmpQ.identity(), k === 0 ? this.tmpS.set(7, 1, 6.5) : this.tmpS.set(5.5, 1, 4));
      this.pools.setMatrixAt(n + k, this.tmpM);
      this.pools.setColorAt(n + k, this.tmpC.copy(LAMP).multiplyScalar(k === 0 ? 0.62 : 0.34));
    });

    bodies.castShadow = bodies.receiveShadow = true;
    roofs.forEach((r) => {
      r.castShadow = true;
      r.receiveShadow = true;
      scene.add(r);
    });
    scene.add(bodies, this.windows, this.pools);

    // trees
    const canopy = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({ color: this.pal.tree, roughness: 1, flatShading: true }),
      trees.length,
    );
    const trunk = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.5, 5).translate(0, 0.25, 0),
      new THREE.MeshStandardMaterial({ color: this.pal.trunk, roughness: 1 }),
      trees.length,
    );
    trees.forEach((t, i) => {
      this.tmpQ.setFromAxisAngle(yAxis, t.x * 3.1 + t.z);
      this.tmpM.compose(this.tmpV.set(t.x, 0.35 * t.s + 0.42 * t.s, t.z), this.tmpQ, this.tmpS.set(t.s * 0.95, t.s * 1.25, t.s * 0.95));
      canopy.setMatrixAt(i, this.tmpM);
      this.tmpM.compose(this.tmpV.set(t.x, 0, t.z), this.tmpQ.identity(), this.tmpS.set(1, t.s, 1));
      trunk.setMatrixAt(i, this.tmpM);
    });
    canopy.castShadow = canopy.receiveShadow = true;
    trunk.castShadow = true;
    scene.add(canopy, trunk);

    // the b
    const bMesh = new THREE.Mesh(
      logoGeometry(),
      this.sunrise
        ? new THREE.MeshStandardMaterial({ color: this.pal.b, roughness: 0.8 })
        : new THREE.MeshStandardMaterial({ color: this.pal.b, roughness: 0.86, emissive: 0xf4e6cc, emissiveIntensity: 0.56 }),
    );
    bMesh.castShadow = bMesh.receiveShadow = true;
    scene.add(bMesh);
    bMesh.geometry.computeBoundingBox();
    const bb = bMesh.geometry.boundingBox!;
    for (const x of [bb.min.x, bb.max.x]) for (const z of [bb.min.z, bb.max.z]) this.bCorners.push(new THREE.Vector3(x, bb.max.y, z));
    // a narrow warm light on the b alone: the landmark reads cream, the town stays dark
    // a thin plinth under the b, like a model's base block
    const bBase = new THREE.Mesh(
      new THREE.BoxGeometry(LOGO.width * S + 1.1, 0.12, B_DEPTH + 1.1),
      new THREE.MeshStandardMaterial({ color: 0x1a5240, roughness: 1 }),
    );
    bBase.position.set((LOGO.width / 2 - LOGO.cx) * S, 0.06, 0);
    bBase.receiveShadow = true;
    scene.add(bBase);

    this.lantern = new THREE.Mesh(
      new THREE.CircleGeometry(INNER_R, 64),
      new THREE.MeshBasicMaterial({ map: lanternTexture(), color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }),
    );
    this.lantern.position.set(0, HOLE_Y, -FRONT_Z + 0.02);
    scene.add(this.lantern);
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(INNER_R, INNER_R, B_DEPTH + 0.06, 72, 1, true).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: tunnelTexture(), side: THREE.BackSide, toneMapped: false }),
    );
    sleeve.position.set(0, HOLE_Y, 0);
    scene.add(sleeve);
    // lamplight spilling out of the hole onto the b's face: painted, not a light
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(HOLE_R * 1.06, HOLE_R * 2.5, 72, 1),
      new THREE.MeshBasicMaterial({ map: haloTexture(), color: LAMP.clone().multiplyScalar(0.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    halo.position.set(0, HOLE_Y, B_DEPTH / 2 + 0.012);
    halo.renderOrder = 2;
    scene.add(halo);
    this.mousePool = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: poolTexture(), color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    this.mousePool.scale.set(11, 1, 11);
    this.mousePool.position.set(0, 0.03, 0);
    this.mousePool.renderOrder = 3;
    scene.add(this.mousePool);

    // envelopes
    const back = envelopeTexture(true),
      front = envelopeTexture(false);
    const edge = new THREE.MeshLambertMaterial({ color: 0xd9d2c0 });
    const mk = (map: THREE.Texture) =>
      new THREE.MeshLambertMaterial({ map, color: 0xe6e0cf, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16 });
    const envSize = this.opts.mobile ? 1.3 : 1.18;
    this.envMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(envSize, 0.03, envSize * 0.69),
      [edge, edge, mk(back), mk(front), edge, edge],
      16,
    );
    this.envMesh.frustumCulled = false;
    for (let i = 0; i < 16; i++) {
      this.envs.push({ active: false, house: -1, t: 0, dur: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), seed: Math.random() * 10 });
      this.envMesh.setMatrixAt(i, this.tmpM.makeScale(0, 0, 0));
    }
    scene.add(this.envMesh);

    if (this.sunrise) {
      // daylight: the lamp is out, nothing glows, the hole is just the b's own green
      this.lantern.visible = false;
      halo.visible = false;
      this.pools.visible = false;
      this.mousePool.visible = false;
      this.envMesh.visible = false;
      (sleeve.material as THREE.MeshBasicMaterial).map = null;
      (sleeve.material as THREE.MeshBasicMaterial).color.set(0x0a2e22);
    }

    // post
    // no bloom: at the threshold the design needs it showed almost nothing and cost a third of the frame

    this.renderer.shadowMap.needsUpdate = true;
  }

  /* --------------------------- light bookkeeping --------------------------- */
  private targetLit(p: number) {
    return Math.round(this.houses.length * lerp(0.2, 0.84, ss(0.03, 0.52, p)));
  }

  private prelight() {
    if (this.sunrise) return; // morning: every window is dark
    const n = this.houses.length;
    const want = this.targetLit(0);
    // light the houses the opening view can see, nearest the b first (with some randomness)
    const order = [...Array(n).keys()]
      .map((i) => [i, Math.hypot(this.houses[i].x, this.houses[i].z) * (0.6 + Math.random() * 0.8)] as const)
      .sort((a, b) => a[1] - b[1])
      .map(([i]) => i);
    for (let k = 0; k < want; k++) {
      const i = order[k];
      this.L[i] = this.Lt[i] = 1;
      this.state[i] = 1;
      this.litOrder.push(i);
      this.paintHouse(i);
    }
  }

  private paintHouse(i: number) {
    const l = this.L[i];
    const s = this.winStart[i];
    for (let k = 0; k < this.winCount[i]; k++) {
      const th = this.winThresh[i * 16 + k];
      const w = clamp01((l - th) / 0.26);
      this.tmpC.copy(WIN_OFF).lerp(WIN_ON, w);
      this.windows.setColorAt(s + k, this.tmpC);
    }
    this.pools.setColorAt(i, this.tmpC.copy(LAMP).multiplyScalar(0.26 * easeInOut(clamp01(l))));
  }

  private pickUnlit(): number {
    const n = this.houses.length;
    let fallback = -1;
    for (let tries = 0; tries < 24; tries++) {
      const i = Math.floor(Math.random() * n);
      if (this.state[i] !== 0) continue;
      if (fallback < 0) fallback = i;
      const h = this.houses[i];
      this.tmpV.set(h.x, h.h, h.z).project(this.camera);
      if (Math.abs(this.tmpV.x) < 0.92 && Math.abs(this.tmpV.y) < 0.92 && this.tmpV.z < 1) return i;
    }
    if (fallback >= 0) return fallback;
    for (let i = 0; i < n; i++) if (this.state[i] === 0) return i;
    return -1;
  }

  private spawn(t0 = 0) {
    const env = this.envs.find((e) => !e.active);
    if (!env) return;
    const i = this.pickUnlit();
    if (i < 0) return;
    const h = this.houses[i];
    this.state[i] = 2;
    this.inflight++;
    env.active = true;
    env.house = i;
    env.t = t0;
    const fx = Math.sin(h.ry),
      fz = Math.cos(h.ry);
    env.a.set(0, HOLE_Y, 0);
    env.c.set(h.x + fx * (h.d / 2 + 0.05), h.h * 0.45, h.z + fz * (h.d / 2 + 0.05));
    const dist = Math.hypot(env.c.x, env.c.z);
    env.b.set(env.c.x * 0.5, HOLE_Y + 2.4 + dist * 0.22, env.c.z * 0.5 + (env.c.z >= 0 ? 1.2 : -1.2));
    env.dur = 1.5 + dist * 0.055;
  }

  /* -------------------------------- update -------------------------------- */
  setMouse(nx: number, ny: number) {
    this.mouseNdc.set(nx, ny);
  }

  resize(w: number, h: number) {
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // portrait: widen the lens a little more so the town still reads
    if (this.opts.mobile) this.camera.fov = w / h < 0.6 ? 50 : 46;
    // the closing view sits back a little so the b clears the heading above it
    if (this.sunrise && !this.opts.mobile) this.camera.fov = 42;
    this.camera.updateProjectionMatrix();
  }

  /** Closing view: a small orbit as the section scrolls by (-1..1). */
  setDrift(d: number) {
    this.drift = d * 0.22;
  }

  /** Phones: the b's top stays below this line (CSS px from the top of the canvas) on the opening view. */
  setClearTop(px: number) {
    this.clearTop = px;
  }

  /** Projected hole centre and radius in CSS pixels, plus distance along the axis. */
  holeOnScreen() {
    const back = this.tmpV2.set(0, HOLE_Y, -FRONT_Z);
    const dist = back.distanceTo(this.camera.position);
    const v = this.tmpV.copy(back).project(this.camera);
    const focal = this.height / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
    return {
      x: (v.x * 0.5 + 0.5) * this.width,
      y: (-v.y * 0.5 + 0.5) * this.height,
      r: (HOLE_R / Math.max(dist, 0.001)) * focal,
      dist,
    };
  }

  update(p: number, dt: number, animate: boolean) {
    const cam = this.camera;
    /* camera */
    const [th, r, hgt, tx, ty, tz] = sampleKeys(this.keys, p, this.camVals);
    // mouse parallax fades out as we line up with the hole
    const par = 1 - ss(0.46, 0.6, p);
    this.parallax.x += (this.mouseNdc.x * 0.05 * par - this.parallax.x) * Math.min(1, dt * 2.5);
    this.parallax.y += (this.mouseNdc.y * 0.035 * par - this.parallax.y) * Math.min(1, dt * 2.5);
    const theta = th + this.parallax.x + this.drift;
    cam.position.set(Math.sin(theta) * r, hgt + this.parallax.y * r * 0.6, Math.cos(theta) * r);
    const swing = -3.2 * Math.sin(theta) * (1 - ss(0.47, 0.6, p));
    cam.lookAt(tx, ty, tz + swing);

    // lens shift: frame the b off-centre on the opening view, centred by the orbit
    const k = this.sunrise ? 0 : 1 - ss(0.02, 0.24, p);
    if (this.sunrise) this.shift.set(this.opts.mobile ? 0.04 : 0.06, this.opts.mobile ? -0.46 : -0.8); // low enough to clear the words above it
    else if (this.opts.mobile) this.shift.set(0.14 * k, -0.3 * k);
    else this.shift.set(0.36 * k, -0.04 * k);
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -this.shift.x;
    cam.projectionMatrix.elements[9] = -this.shift.y;
    if (this.opts.mobile && this.clearTop > 0 && k > 0) {
      // measure where the b's top lands and slide the frame down until it clears the buttons
      cam.updateMatrixWorld();
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      let top = Infinity;
      for (const c of this.bCorners) {
        this.probe.copy(c).project(cam);
        top = Math.min(top, (-this.probe.y * 0.5 + 0.5) * this.height);
      }
      const need = this.clearTop - top;
      if (need > 0) {
        this.shift.y -= ((need * 2) / this.height) * k;
        cam.projectionMatrix.elements[9] = -this.shift.y;
      }
    }
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();

    /* warm light under the cursor */
    this.ray.setFromCamera(this.mouseNdc, cam);
    if (this.ray.ray.intersectPlane(this.ground, this.tmpV2)) {
      this.mouseTarget.set(this.tmpV2.x, 3.2, this.tmpV2.z);
    }
    this.mousePool.position.lerp(this.tmpV2.set(this.mouseTarget.x, 0.03, this.mouseTarget.z), Math.min(1, dt * 3));
    (this.mousePool.material as THREE.MeshBasicMaterial).color.copy(LAMP).multiplyScalar(0.2 * par);


    if (!animate) return;

    /* lights: keep lit count near the scroll target */
    const target = this.targetLit(p);
    this.sinceSpawn += dt;
    if (p < 0.56) {
      const committed = this.litOrder.length + this.inflight;
      const deficit = target - committed;
      const interval = deficit > 6 ? 0.16 : deficit > 0 ? 0.55 : 1.7;
      if (this.sinceSpawn > interval) {
        this.spawn();
        this.sinceSpawn = 0;
      }
    }
    while (this.litOrder.length > 0 && this.litOrder.length + this.inflight > target + 1) {
      const i = this.litOrder.shift()!;
      this.Lt[i] = 0;
      this.state[i] = 3;
    }

    let dirty = false;
    for (let i = 0; i < this.houses.length; i++) {
      const l = this.L[i],
        lt = this.Lt[i];
      if (l === lt) continue;
      const rate = lt > l ? 1.1 : 0.16;
      this.L[i] = lt > l ? Math.min(lt, l + rate * dt) : Math.max(lt, l - rate * dt);
      if (this.L[i] === 0 && this.state[i] === 3) this.state[i] = 0;
      this.paintHouse(i);
      dirty = true;
    }
    if (dirty) {
      this.windows.instanceColor!.needsUpdate = true;
      this.pools.instanceColor!.needsUpdate = true;
    }

    /* envelopes */
    for (let e = 0; e < this.envs.length; e++) {
      const env = this.envs[e];
      if (!env.active) continue;
      env.t += dt / env.dur;
      if (env.t >= 1) {
        env.active = false;
        this.inflight--;
        this.state[env.house] = 1;
        this.Lt[env.house] = 1;
        this.litOrder.push(env.house);
        this.envMesh.setMatrixAt(e, this.tmpM.makeScale(0, 0, 0));
        continue;
      }
      const t = easeFlight(env.t);
      const u = 1 - t;
      // quadratic Bézier position and tangent
      const pos = this.tmpV.set(0, 0, 0).addScaledVector(env.a, u * u).addScaledVector(env.b, 2 * u * t).addScaledVector(env.c, t * t);
      const tan = this.tmpV2
        .set(0, 0, 0)
        .addScaledVector(env.a, -2 * u)
        .addScaledVector(env.b, 2 * u - 2 * t)
        .addScaledVector(env.c, 2 * t);
      const fwd = tan.normalize();
      const n = this.tmpA.copy(cam.position).sub(pos).normalize();
      n.addScaledVector(fwd, -n.dot(fwd));
      if (n.lengthSq() < 1e-4) n.set(0, 1, 0);
      n.normalize().lerp(this.up, 0.22).normalize();
      n.applyAxisAngle(fwd, Math.sin(env.t * 6.5 + env.seed) * 0.32);
      const x = this.tmpB.crossVectors(n, fwd).normalize();
      const z = this.tmpCv.crossVectors(x, n);
      const sc = ss(0, 0.08, env.t) * (1 - ss(0.9, 1, env.t));
      this.tmpM.makeBasis(x.multiplyScalar(sc), n.multiplyScalar(sc), z.multiplyScalar(sc)).setPosition(pos);
      this.envMesh.setMatrixAt(e, this.tmpM);
    }
    this.envMesh.instanceMatrix.needsUpdate = true;
  }

  /** Puts a couple of envelopes mid-flight, for still frames. */
  seedStill() {
    this.spawn(0.38);
    this.spawn(0.62);
    this.update(0, 0.0001, true);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
  }
}

function easeFlight(t: number) {
  // leaves the lantern briskly, glides, then settles into the door
  return 1 - Math.pow(1 - t, 1.6) * (1 - 0.15 * t);
}

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
