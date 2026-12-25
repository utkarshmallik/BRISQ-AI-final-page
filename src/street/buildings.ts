/**
 * Flat-colour buildings for "The street", drawn to match the 3D town: forest bodies,
 * darker roofs, thin paper trims, and windows that are off (deep green) until lit.
 * Every window carries data-w; JS lights them in that order. Coordinates sit on a
 * ground line at the bottom of each viewBox. `door` is where the envelope lands.
 */
export interface Building {
  kind: string;
  w: number;
  h: number;
  /** x of the door centre, in viewBox units */
  door: number;
  svg: string;
}

const BODY = "#1d5743";
const BODY2 = "#184c3b";
const ROOF = "#103a2d";
const TRIM = "#f3f0e6";
const DOOR = "#0c3026";
const LEAF = "#2a6a50";
const LEAF2 = "#1f5a43";
const POT = "#c9b48e";
const LAMPC = "#ffc58a";

let n = 0;
/** a window that can light up */
const win = (x: number, y: number, w: number, h: number, extra = "") =>
  `<rect class="w" data-w="${n++}" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" ${extra}/>`;
const frame = (x: number, y: number, w: number, h: number) =>
  `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="2" fill="none" stroke="${TRIM}" stroke-opacity=".55" stroke-width="1.5"/>`;
const pane = (x: number, y: number, w: number, h: number) => win(x, y, w, h) + frame(x, y, w, h);

function house(): Building {
  n = 0;
  const W = 260, H = 260;
  const s = `
    <rect x="166" y="54" width="22" height="52" fill="${ROOF}"/>
    <rect x="163" y="50" width="28" height="7" fill="${TRIM}" fill-opacity=".8"/>
    <rect x="34" y="112" width="192" height="148" fill="${BODY}"/>
    <path d="M18 116 L130 38 L242 116 Z" fill="${ROOF}"/>
    <path d="M18 116 L130 38 L242 116" fill="none" stroke="${TRIM}" stroke-width="3" stroke-linejoin="round"/>
    ${win(119, 70, 22, 22, 'rx="11"')}
    ${pane(56, 134, 38, 42)}${pane(166, 134, 38, 42)}
    ${pane(56, 196, 38, 42)}
    <rect x="148" y="190" width="34" height="70" fill="${DOOR}"/>
    ${win(152, 194, 26, 18)}
    <rect x="144" y="186" width="42" height="4" fill="${TRIM}" fill-opacity=".8"/>
    <rect x="30" y="256" width="200" height="4" fill="${BODY2}"/>
    ${Array.from({ length: 6 }, (_, i) => `<rect x="${-46 + i * 13}" y="232" width="6" height="28" rx="2" fill="${TRIM}" fill-opacity=".7"/>`).join("")}
    <rect x="-48" y="240" width="80" height="4" fill="${TRIM}" fill-opacity=".6"/>
    <rect x="250" y="226" width="4" height="34" fill="${TRIM}" fill-opacity=".7"/>
    <rect x="240" y="214" width="26" height="15" rx="7" fill="${TRIM}" fill-opacity=".85"/>
    <rect x="263" y="208" width="3" height="10" fill="${LAMPC}"/>
    <ellipse cx="22" cy="252" rx="20" ry="12" fill="${LEAF2}"/>`;
  return { kind: "house", w: W, h: H, door: 165, svg: s };
}

function clinic(): Building {
  n = 0;
  const W = 310, H = 230;
  let s = `
    <rect x="22" y="68" width="266" height="162" fill="${BODY}"/>
    <rect x="14" y="58" width="282" height="12" fill="${ROOF}"/>
    <rect x="14" y="68" width="282" height="3" fill="${TRIM}" fill-opacity=".7"/>
    <rect x="112" y="80" width="86" height="28" rx="3" fill="${TRIM}"/>
    <g class="sign-x"><rect x="150" y="85" width="10" height="18" fill="${BODY}"/><rect x="146" y="89" width="18" height="10" fill="${BODY}"/></g>`;
  for (let i = 0; i < 4; i++) s += pane(40 + i * 64, 122, 40, 30);
  s += `
    <rect x="114" y="160" width="82" height="7" fill="${TRIM}" fill-opacity=".85"/>
    <rect x="124" y="170" width="62" height="60" fill="${DOOR}"/>
    ${win(128, 174, 25, 56)}${win(157, 174, 25, 56)}
    ${pane(40, 174, 56, 38)}${pane(214, 174, 56, 38)}
    <rect x="98" y="214" width="18" height="16" fill="${POT}"/><ellipse cx="107" cy="210" rx="13" ry="10" fill="${LEAF}"/>
    <rect x="194" y="214" width="18" height="16" fill="${POT}"/><ellipse cx="203" cy="210" rx="13" ry="10" fill="${LEAF}"/>
    <rect x="302" y="212" width="44" height="5" rx="2" fill="${TRIM}" fill-opacity=".75"/>
    <rect x="306" y="217" width="4" height="13" fill="${TRIM}" fill-opacity=".6"/><rect x="338" y="217" width="4" height="13" fill="${TRIM}" fill-opacity=".6"/>
    <rect x="302" y="200" width="44" height="4" rx="2" fill="${TRIM}" fill-opacity=".55"/>`;
  return { kind: "clinic", w: W, h: H, door: 155, svg: s };
}

function shop(): Building {
  n = 0;
  const W = 250, H = 270;
  let s = `
    <rect x="22" y="44" width="206" height="226" fill="${BODY}"/>
    <rect x="16" y="34" width="218" height="12" fill="${ROOF}"/>
    <rect x="16" y="44" width="218" height="3" fill="${TRIM}" fill-opacity=".7"/>`;
  for (let i = 0; i < 3; i++) s += pane(44 + i * 60, 66, 42, 50);
  s += `<rect x="22" y="132" width="206" height="14" fill="${BODY2}"/>`;
  // awning: alternating paper and forest stripes, sloping out
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const x0 = 18 + (i * 214) / stripes, x1 = 18 + ((i + 1) * 214) / stripes;
    s += `<path d="M${x0 + 4} 146 L${x1 + 4} 146 L${x1} 170 L${x0} 170 Z" fill="${i % 2 ? "#2e6b55" : TRIM}" fill-opacity="${i % 2 ? 1 : 0.92}"/>`;
  }
  s += `
    ${win(36, 182, 118, 72)}${frame(36, 182, 118, 72)}
    <rect x="94" y="182" width="2" height="72" fill="${TRIM}" fill-opacity=".5"/>
    <rect x="170" y="180" width="42" height="90" fill="${DOOR}"/>
    ${win(176, 186, 30, 44)}
    <rect x="30" y="258" width="130" height="6" fill="${BODY2}"/>
    <path d="M244 270 L254 226 L264 270" fill="none" stroke="${TRIM}" stroke-opacity=".7" stroke-width="3"/>
    <rect x="246" y="232" width="16" height="22" rx="1" fill="${TRIM}" fill-opacity=".85"/>
    <rect x="249" y="238" width="10" height="2" fill="${BODY}"/><rect x="249" y="243" width="7" height="2" fill="${BODY}"/>
    <rect x="40" y="256" width="16" height="14" fill="${POT}"/><ellipse cx="48" cy="252" rx="11" ry="9" fill="${LEAF}"/>
    <rect x="134" y="256" width="16" height="14" fill="${POT}"/><ellipse cx="142" cy="252" rx="11" ry="9" fill="${LEAF}"/>`;
  return { kind: "shop", w: W, h: H, door: 191, svg: s };
}

function townhouse(): Building {
  n = 0;
  const W = 180, H = 330;
  let s = `
    <rect x="24" y="40" width="132" height="290" fill="${BODY}"/>
    <rect x="18" y="28" width="144" height="14" fill="${ROOF}"/>
    <rect x="18" y="40" width="144" height="3" fill="${TRIM}" fill-opacity=".7"/>`;
  for (let f = 0; f < 3; f++) {
    const y = 64 + f * 76;
    s += pane(44, y, 34, 50) + pane(102, y, 34, 50);
    s += `<rect x="38" y="${y + 54}" width="46" height="4" fill="${TRIM}" fill-opacity=".55"/><rect x="96" y="${y + 54}" width="46" height="4" fill="${TRIM}" fill-opacity=".55"/>`;
    if (f < 2) s += `<rect x="40" y="${y + 58}" width="42" height="7" fill="${POT}"/><path d="M42 ${y + 58} q5 -9 10 0 q5 -9 10 0 q5 -9 10 0 q5 -9 8 0Z" fill="${LEAF}"/>`;
  }
  s += `
    <path d="M96 290 a15 15 0 0 1 30 0 Z" fill="${DOOR}"/>
    ${win(100, 278, 22, 11, 'rx="0"')}
    <rect x="96" y="290" width="30" height="34" fill="${DOOR}"/>
    <rect x="88" y="324" width="46" height="6" fill="${TRIM}" fill-opacity=".6"/>
    ${pane(44, 282, 34, 38)}
    <rect x="128" y="300" width="3" height="24" fill="${TRIM}" fill-opacity=".7"/><rect x="128" y="300" width="22" height="3" fill="${TRIM}" fill-opacity=".7"/>
    <rect x="40" y="10" width="16" height="20" fill="${ROOF}"/><rect x="124" y="14" width="14" height="16" fill="${ROOF}"/>`;
  return { kind: "townhouse", w: W, h: H, door: 111, svg: s };
}

function office(): Building {
  n = 0;
  const W = 240, H = 370;
  let s = `
    <rect x="24" y="74" width="192" height="296" fill="${BODY}"/>
    <rect x="18" y="62" width="204" height="14" fill="${ROOF}"/>
    <rect x="18" y="74" width="204" height="3" fill="${TRIM}" fill-opacity=".7"/>`;
  // light the grid from the ground floor up
  const rows = 5, cols = 4;
  const cells: string[] = [];
  for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) cells.push(win(42 + c * 42, 94 + r * 44, 30, 30));
  s += cells.join("");
  s += `
    <rect x="86" y="316" width="68" height="7" fill="${TRIM}" fill-opacity=".85"/>
    <rect x="96" y="326" width="48" height="44" fill="${DOOR}"/>
    ${win(100, 330, 19, 40)}${win(121, 330, 19, 40)}
    <rect x="150" y="40" width="46" height="24" fill="${ROOF}"/><rect x="156" y="46" width="34" height="3" fill="${TRIM}" fill-opacity=".35"/><rect x="156" y="53" width="34" height="3" fill="${TRIM}" fill-opacity=".35"/>
    <rect x="50" y="48" width="4" height="16" fill="${TRIM}" fill-opacity=".5"/>
    <rect x="62" y="348" width="22" height="22" fill="${POT}"/><ellipse cx="73" cy="342" rx="15" ry="13" fill="${LEAF}"/>
    <rect x="156" y="348" width="22" height="22" fill="${POT}"/><ellipse cx="167" cy="342" rx="15" ry="13" fill="${LEAF}"/>
    <path d="M232 370 v-16 a8 8 0 0 1 16 0 v16 M252 370 v-16 a8 8 0 0 1 16 0 v16" fill="none" stroke="${TRIM}" stroke-opacity=".65" stroke-width="3"/>`;
  return { kind: "office", w: W, h: H, door: 120, svg: s };
}

export const BUILDINGS: Building[] = [house(), clinic(), shop(), townhouse(), office()];

export function buildingSvg(b: Building) {
  return `<svg class="bld" viewBox="0 0 ${b.w} ${b.h}" width="${b.w}" height="${b.h}" aria-hidden="true" focusable="false">${b.svg}</svg>`;
}

/** A tree and a street lamp for the gap between buildings. The lamp head lights with its stop. */
export function propsSvg(i: number) {
  const tall = i % 2 === 0;
  const tree = tall
    ? `<rect x="22" y="150" width="8" height="60" fill="#0e3528"/><ellipse cx="26" cy="118" rx="34" ry="48" fill="${LEAF2}"/><ellipse cx="16" cy="104" rx="18" ry="24" fill="${LEAF}" opacity=".55"/>`
    : `<rect x="22" y="168" width="8" height="42" fill="#0e3528"/><circle cx="26" cy="142" r="34" fill="${LEAF2}"/><circle cx="16" cy="132" r="16" fill="${LEAF}" opacity=".55"/>`;
  const lamp = `<g transform="translate(96 0)">
      <rect x="-2.5" y="64" width="5" height="146" fill="#0b2a21"/>
      <path d="M0 66 q0 -14 16 -14" fill="none" stroke="#0b2a21" stroke-width="4"/>
      <path d="M8 50 h18 l-3 9 h-12 z" fill="#0b2a21"/>
      <rect class="lamp__head" x="11" y="58" width="12" height="5" rx="1.5"/>
      <rect x="-8" y="206" width="16" height="4" fill="#0b2a21"/>
    </g>`;
  return `<svg class="props" viewBox="0 0 140 210" width="140" height="210" aria-hidden="true" focusable="false">${tree}${lamp}</svg>`;
}

/** The far row of rooftops behind the street: darker, quieter, a few windows on. Deterministic. */
export function skylineSvg(width = 3600) {
  let x = 0;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  let out = "";
  const H = 260;
  while (x < width) {
    const w = 70 + rnd() * 110;
    const h = 70 + rnd() * 150;
    const top = H - h;
    const kind = rnd();
    if (kind < 0.4) out += `<path d="M${x} ${H} V${top + 30} L${x + w / 2} ${top - 8} L${x + w} ${top + 30} V${H}Z"/>`;
    else out += `<rect x="${x}" y="${top}" width="${w}" height="${h}"/>`;
    if (kind >= 0.4 && rnd() < 0.45) out += `<rect x="${x + w * 0.65}" y="${top - 16}" width="12" height="16"/>`;
    // a few windows, mostly dark, now and then a dim one on
    for (let k = 0; k < 3; k++) {
      if (rnd() < 0.55) continue;
      const wx = x + 12 + rnd() * (w - 30);
      const wy = top + 40 + rnd() * Math.max(10, h - 70);
      out += `<rect class="${rnd() < 0.35 ? "sky__on" : "sky__off"}" x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="9" height="11"/>`;
    }
    x += w + 4 + rnd() * 26;
  }
  return `<svg class="sky" viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false">${out}</svg>`;
}

export const ENVELOPE = `<svg class="carrier__env" viewBox="0 -10 64 54" aria-hidden="true" focusable="false">
  <path d="M3 9 L32 -8 L61 9 Z" fill="#ffd3a2"/>
  <path d="M3 9 L32 -4 L61 9 Z" fill="#ffc58a"/>
  <rect x="3" y="9" width="58" height="33" rx="2.5" fill="#f3f0e6"/>
  <path d="M3 11 L32 30 L61 11" fill="none" stroke="#c9bfa6" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M3 42 L26 25 M61 42 L38 25" fill="none" stroke="#ded6c2" stroke-width="1.2"/>
</svg>`;
