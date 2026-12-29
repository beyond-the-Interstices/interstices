// 3D Ortho preview: implants you can turn with a finger.
// The models are drawn in code here (no files from the app), so nothing from 3D Ortho itself is exposed.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const MAT = {
  steel: () => new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.22 }),
  porous: () => new THREE.MeshStandardMaterial({ color: 0xa9adb5, metalness: 1, roughness: 0.62, side: THREE.DoubleSide }),
  ceramic: () => new THREE.MeshPhysicalMaterial({ color: 0xf1ece2, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }),
  poly: () => new THREE.MeshStandardMaterial({ color: 0xe7e3da, roughness: 0.55, side: THREE.DoubleSide }),
  gold: () => new THREE.MeshStandardMaterial({ color: 0xd2ad66, metalness: 1, roughness: 0.28 }),
  dark: () => new THREE.MeshStandardMaterial({ color: 0x1a1a1d, metalness: 0.6, roughness: 0.5 }),
};

// ---------- total hip replacement: stem, neck, ceramic head, cup with liner ----------
function hip() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-4, -112);
  s.quadraticCurveTo(0, -119, 4, -112);
  s.lineTo(9, -60);
  s.lineTo(12, -10);
  s.quadraticCurveTo(14.5, 20, 12, 32);
  s.lineTo(3, 35);
  s.quadraticCurveTo(-8, 33, -14, 25);
  s.quadraticCurveTo(-21, 17, -18, 10);
  s.quadraticCurveTo(-9, -12, -8, -40);
  s.lineTo(-4, -112);
  const stemGeo = new THREE.ExtrudeGeometry(s, { depth: 12, bevelEnabled: true, bevelThickness: 2.6, bevelSize: 2.2, bevelSegments: 6, curveSegments: 28 });
  stemGeo.translate(0, 0, -6);
  g.add(new THREE.Mesh(stemGeo, MAT.steel()));

  const d = new THREE.Vector3(-Math.SQRT1_2, Math.SQRT1_2, 0);       // neck axis, 135 degrees to the stem
  const n0 = new THREE.Vector3(-9, 22, 0);
  const neckLen = 38;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 7, neckLen, 40), MAT.steel());
  neck.position.copy(n0.clone().addScaledVector(d, neckLen / 2));
  neck.rotation.z = Math.PI / 4;
  g.add(neck);
  const headC = n0.clone().addScaledVector(d, neckLen + 7);
  const head = new THREE.Mesh(new THREE.SphereGeometry(14, 64, 48), MAT.ceramic());
  head.position.copy(headC);
  g.add(head);

  // acetabular cup: porous metal shell, polyethylene liner, opening facing back along the neck
  const cup = new THREE.Group();
  cup.add(new THREE.Mesh(new THREE.SphereGeometry(27, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), MAT.porous()));
  cup.add(new THREE.Mesh(new THREE.SphereGeometry(15.6, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), MAT.poly()));
  const rim = new THREE.Mesh(new THREE.RingGeometry(15.6, 27, 64), MAT.poly());
  rim.rotation.x = -Math.PI / 2;
  cup.add(rim);
  // three screw holes in the shell
  for (const [th, ph] of [[0.5, 0.55], [2.6, 0.5], [4.4, 0.62]]) {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), MAT.dark());
    const r = 27.05, p = new THREE.Vector3(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
    hole.position.copy(p);
    hole.lookAt(p.clone().multiplyScalar(2));
    cup.add(hole);
  }
  cup.rotation.z = Math.PI / 4;
  cup.position.copy(headC);
  cup.userData.home = headC.clone();
  cup.userData.away = headC.clone().addScaledVector(d, 46);
  g.add(cup);
  g.userData.cup = cup;
  g.rotation.z = -0.12;
  return g;
}

// ---------- screws and the sliding hip screw, built the way 3D Ortho's screw kit builds them ----------
// The same rules as the app's kit, written again here in code (no files from the app): a true right-hand thread whose
// profile follows the ISO families (a shallow asymmetric cortex thread; the hip screw's thin blade in a wide valley),
// a low rounded head with a hex socket, cutting flutes at the point, the dark that stays in a thread's root.
// Local frame of a screw: z = 0 at the top of the head, +z towards the point; millimetres.
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const interp = (pts, z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [z0, r0] = pts[i - 1], [z1, r1] = pts[i]; return r0 + (r1 - r0) * (z - z0) / (z1 - z0 || 1); } return pts[pts.length - 1][1]; };
const steel = () => new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 1, roughness: 0.3, vertexColors: true });
const socket = () => new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.8, roughness: 0.55, side: THREE.DoubleSide });

// a surface of revolution about z whose radius may depend on the angle too: r(z, a)
function solid(z0, z1, rows, seg, r, shade, capEnd = true) {
  const P = [], C = [], I = [];
  for (let i = 0; i <= rows; i++) {
    const z = z0 + (z1 - z0) * i / rows;
    for (let j = 0; j < seg; j++) { const a = j / seg * TAU, R = r(z, a); P.push(R * Math.cos(a), R * Math.sin(a), z); const c = shade ? shade(z, R) : 1; C.push(c, c, c); }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; I.push(a, c, b, b, c, d); }
  if (capEnd) { const k = P.length / 3; P.push(0, 0, z1); C.push(.6, .6, .6); for (let j = 0; j < seg; j++) I.push(rows * seg + j, k, rows * seg + (j + 1) % seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// one pitch of thread, from the head towards the point: [phase mm, radius]
function profileAt(prof, P, ph) { const p = ((ph % P) + P) % P; return interp([...prof, [P, prof[0][1]]], p); }
// cutting flutes at the point: `count` grooves, one steep cutting face, deepest at the point
function flute(z, a, L, len, count, rCore, deep, wide) {
  if (z < L - len) return Infinity;
  const k = (z - (L - len)) / len, w = wide * TAU / count;
  let cut = Infinity;
  for (let n = 0; n < count; n++) { let d = ((a - n * TAU / count - z * 0.06) % TAU + TAU) % TAU; if (d < w) { const ramp = d / w; cut = Math.min(cut, rCore * (1 - deep * k * (0.25 + 0.75 * ramp))); } }
  return cut;
}
// a low rounded head: flat top round a hex socket, a rounded shoulder, a spherical underside down to the neck
function head(dHead, dNeck, rise, hexAF, depth, seg = 64) {
  const g = new THREE.Group(), R = dHead / 2, rn = dNeck / 2, a0 = 0.7 * R, Rs = R * 1.02, zc = rise + 0.12 * R, o = [[0.05 * R, a0 + 0.07 * R]];
  for (const t of [.3, .53, .77, 1]) o.push([0.05 * R + (rise - 0.05 * R) * (1 - Math.cos(t * Math.PI / 2)), a0 + 0.07 * R + (R - a0 - 0.07 * R) * Math.sin(t * Math.PI / 2)]);
  o.push([zc, R]); let low = zc;
  for (const t of [.16, .33, .5, .66, .83, 1]) { const r = Math.sqrt(Math.max(Rs * Rs - (Rs * t) ** 2, 0)) * R / Rs; if (r <= rn * 1.25) break; o.push([zc + Rs * t * 0.7, r]); low = zc + Rs * t * 0.7; }
  const zn = low + 0.13 * R; o.push([low + 0.05 * R, rn * 1.14], [zn, rn]);
  const lathe = new THREE.LatheGeometry([[0, a0], ...o].map(([z, r]) => new THREE.Vector2(r, z)), seg); lathe.rotateX(Math.PI / 2);
  const cc = new Float32Array(lathe.attributes.position.count * 3).fill(1); lathe.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  g.add(new THREE.Mesh(lathe, steel()));
  const hexR = hexAF / Math.sqrt(3), hx = [...Array(6)].map((_, i) => [Math.cos(i * TAU / 6 + TAU / 12) * hexR, Math.sin(i * TAU / 6 + TAU / 12) * hexR]);
  const top = new THREE.Shape(); top.absarc(0, 0, a0, 0, TAU, false);
  const hole = new THREE.Path(); hx.forEach(([x, y], i) => i ? hole.lineTo(x, y) : hole.moveTo(x, y)); hole.closePath(); top.holes.push(hole);
  const tg = new THREE.ShapeGeometry(top, 24); tg.rotateX(Math.PI);
  const tc = new Float32Array(tg.attributes.position.count * 3).fill(1); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  g.add(new THREE.Mesh(tg, steel()));
  const wall = [], idx = [];
  hx.forEach(([x, y], i) => { const [x2, y2] = hx[(i + 1) % 6], k = wall.length / 3; wall.push(x, y, 0.02, x2, y2, 0.02, x, y, depth, x2, y2, depth); idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); });
  const k0 = wall.length / 3; wall.push(0, 0, depth + hexR * 0.55); hx.forEach((_, i) => idx.push(k0 - 24 + i * 4 + 2, k0 - 24 + i * 4 + 3, k0));
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3)); wg.setIndex(idx); wg.computeVertexNormals();
  g.add(new THREE.Mesh(wg, socket()));
  return { g, zn };
}
// fully threaded 4.5 mm cortex screw: core 3.0, pitch 1.75, head 8, hex 3.5 (ISO 5835 sizes, as in the app's kit)
function cortexScrew(L = 40, d = 4.5, core = 3.0, P = 1.75, dHead = 8, hexAF = 3.5) {
  const h = (d - core) / 2, up = h * Math.tan(3 * Math.PI / 180), down = h * Math.tan(35 * Math.PI / 180), e = 0.12, flat = P - up - e - down;
  const prof = [[0, core / 2 + 0.04 * h], [flat * 0.55, core / 2], [flat, core / 2 + 0.02 * h], [flat + up, d / 2], [flat + up + e, d / 2]];
  const rise = d / 3, { g, zn } = head(dHead, core, rise, hexAF, 2.8), tp = 0.75 * d;
  const env = [[zn - 0.35, core / 2 * .98], [zn, core / 2], [zn + 0.6 * P, d / 2 + .05], [L - tp, d / 2 + .05], [L - 0.25 * tp, core / 2 * .92], [L, core / 2 * .45]];
  const r = (z, a) => Math.min(profileAt(prof, P, z - a / TAU * P), interp(env, z), flute(z, a, L, Math.min(2.4 * d, .35 * L), 3, core / 2, 0.4, 0.62));
  const sh = (z, R) => 0.5 + 0.5 * clamp((R - core / 2) / h, 0, 1);
  g.add(new THREE.Mesh(solid(zn - 1, L, Math.round((L - zn) / P * 22), 56, r, sh), steel()));
  g.userData = { L, P, seat: rise };
  return g;
}
// the screw of a sliding hip screw: smooth shaft with two flats (it slides in the barrel, it cannot turn), a deep blunt
// thread 12.5 x 22 mm, cannulated for the guide wire, a tapped near end with a cross slot (sizes from the app's kit)
function lagScrew(L = 90, sd = 8, td = 12.5, thread = 22, flats = 7, root = 6.8, P = 3.2) {
  const g = new THREE.Group(), z1 = L - thread, rc = root / 2, rt = td / 2, hh = rt - rc, eC = 0.42;
  const prof = [[0, rc + .1 * hh], [.16 * P, rc], [.42 * P, rc], [.58 * P, rc + .1 * hh], [.68 * P, rt], [.68 * P + eC, rt]];
  const sRad = (z, a) => { const base = interp([[0, sd / 2 - .5], [.5, sd / 2], [z1 - 2.2, sd / 2], [z1 - .2, rc * 1.03], [z1 + .8, rc * .99]], z); return Math.min(base, flats / 2 / Math.max(Math.abs(Math.sin(a)), 1e-3)); };
  const env = [[z1 - .3, rc * .97], [z1 + .75 * P, rt + .05], [L - 3.4, rt + .05], [L - 1.2, rt * .8], [L - .3, rc * .92], [L, rc * .72]];
  g.add(new THREE.Mesh(solid(0, z1 + 1, 60, 64, sRad, null, false), steel()));
  const r = (z, a) => Math.min(profileAt(prof, P, z - a / TAU * P), interp(env, z), flute(z, a, L, 9, 3, rc, 0.7, 0.42));
  g.add(new THREE.Mesh(solid(z1 - .3, L, Math.round(thread / P * 26), 72, r, (z, R) => 0.5 + 0.5 * clamp((R - rc) / hh, 0, 1)), steel()));
  // near end: a flat face with the tapped hole and the slot of the wrench; the bore shows at the point
  const face = new THREE.Mesh(new THREE.CircleGeometry(sd / 2 - .5, 40), new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 1, roughness: .3 })); face.rotateX(Math.PI); g.add(face);
  const tapped = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), socket()); tapped.position.z = -0.02; tapped.rotation.x = Math.PI; g.add(tapped);
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(sd - 1.2, 2.2), socket()); slot.position.z = -0.03; slot.rotation.x = Math.PI; g.add(slot);
  const bore = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), socket()); bore.position.z = L + .02; g.add(bore);
  g.userData = { L, P, thread };
  return g;
}
// side plate with its barrel at 130 degrees, 19 wide, 5.8 thick, four holes (the app's sizes); outer face +x, bone side x = 0,
// long axis y (down the shaft is -y); the barrel's axis meets the bone side at the origin
function sidePlate(angle = 130, W = 19, T = 5.8, above = 14, holes = [22, 38, 54, 70], end = 10, bLen = 38, bD = 12.6, bore = 8.4) {
  const g = new THREE.Group(), a = (angle - 90) * Math.PI / 180, dir = new THREE.Vector3(-Math.cos(a), Math.sin(a), 0);
  const len = above + holes[holes.length - 1] + end, rr = 7;
  const sh = new THREE.Shape(); const y0 = -holes[holes.length - 1] - end, y1 = above, hw = W / 2;
  sh.moveTo(-hw + rr, y0); sh.lineTo(hw - rr, y0); sh.quadraticCurveTo(hw, y0, hw, y0 + rr); sh.lineTo(hw, y1 - rr); sh.quadraticCurveTo(hw, y1, hw - rr, y1); sh.lineTo(-hw + rr, y1); sh.quadraticCurveTo(-hw, y1, -hw, y1 - rr); sh.lineTo(-hw, y0 + rr); sh.quadraticCurveTo(-hw, y0, -hw + rr, y0);
  const pg = new THREE.ExtrudeGeometry(sh, { depth: T - 1.6, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 1.2, bevelSegments: 4, curveSegments: 16 });
  pg.rotateY(Math.PI / 2); pg.translate(0.8, 0, 0); // plan (z, y) -> outer face at x = T
  const pc = new Float32Array(pg.attributes.position.count * 3).fill(1); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  g.add(new THREE.Mesh(pg, steel()));
  // barrel: a tube along dir, cut flush with the outer face, a collar where it leaves the plate, a chamfer at its end
  const n1 = new THREE.Vector3(0, 0, 1), n2 = new THREE.Vector3().crossVectors(dir, n1).normalize();
  const rB = (s) => interp([[-30, bD / 2 + 1.9], [1, bD / 2 + 1.9], [3.6, bD / 2 + 1.55], [6, bD / 2 + .75], [8.2, bD / 2 + .18], [9.8, bD / 2], [bLen - .9, bD / 2], [bLen - .25, bD / 2 - .45], [bLen, bD / 2 - .95]], s);
  const seg = 64, rows = 60, P = [], I = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j < seg; j++) {
    const ph = j / seg * TAU, c = Math.cos(ph), sn = Math.sin(ph);
    const s0 = (T - 0.02 - (bD / 2 + 1.9) * n2.x * sn) / dir.x, s = s0 + (bLen - s0) * i / rows, R = rB(s);
    const p = dir.clone().multiplyScalar(s).addScaledVector(n1, R * c).addScaledVector(n2, R * sn); P.push(p.x, p.y, p.z);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const q = i * seg + j, w = i * seg + (j + 1) % seg; I.push(q, w, q + seg, w, w + seg, q + seg); }
  const k = P.length / 3; for (let j = 0; j < seg; j++) { const ph = j / seg * TAU, p = dir.clone().multiplyScalar(bLen).addScaledVector(n1, bore / 2 * Math.cos(ph)).addScaledVector(n2, bore / 2 * Math.sin(ph)); P.push(p.x, p.y, p.z); }
  for (let j = 0; j < seg; j++) { const q = rows * seg + j, w = rows * seg + (j + 1) % seg; I.push(q, w, k + j, w, k + (j + 1) % seg, k + j); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setIndex(I); bg.computeVertexNormals();
  bg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length).fill(1), 3));
  g.add(new THREE.Mesh(bg, steel()));
  // the bore's mouth on the outer face (an ellipse: the barrel meets the face at an angle), and the wells of the holes
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(1, 48), socket()), sx = T / dir.x;
  mouth.scale.set(bore / 2, bore / 2 / Math.abs(dir.x), 1); mouth.rotation.y = Math.PI / 2; mouth.position.set(T + .03, sx * dir.y, 0); g.add(mouth);
  const wells = holes.map(hy => { const w = new THREE.Mesh(new THREE.RingGeometry(.74, 1, 40), socket()); w.scale.set(5.3, 4.5, 1); w.rotation.y = Math.PI / 2; w.position.set(T + .03, -hy, 0); g.add(w); return new THREE.Vector3(T - 1.1, -hy, 0); });
  g.userData = { dir, wells };
  return g;
}
// a steady turn with a soft start and stop, like a driver's
const drive = t => { t = clamp(t, 0, 1); const a = .14, v = 1 / (1 - a); return t < a ? v * t * t / (2 * a) : t > 1 - a ? 1 - v * (1 - t) * (1 - t) / (2 * a) : v * (t - a / 2); };
function shs() {
  const g = new THREE.Group(), plate = sidePlate(), { dir, wells } = plate.userData;
  // the lag screw lies in the barrel, its near end 8 mm inside the barrel, its axis on the barrel's
  const lag = lagScrew(); const lagPivot = new THREE.Group(); lagPivot.add(lag);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  lagPivot.quaternion.copy(q); lagPivot.userData.home = dir.clone().multiplyScalar(8); lagPivot.position.copy(lagPivot.userData.home);
  const plateG = new THREE.Group(); plateG.add(plate);
  const screws = wells.map((w, i) => { const s = cortexScrew(i === 0 ? 38 : 36); const p = new THREE.Group(); p.add(s); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)); p.userData.home = w.clone(); p.position.copy(w); return p; });
  g.add(plateG, lagPivot, ...screws);
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  // the order of the operation, as on the app's page: the screw turns in over its wire, the plate slides over it, the
  // cortical screws go in one by one. A screw only turns while its thread bites, and then one pitch for every full turn
  // clockwise, seen from its head (all the threads are right-handed): the lag screw over its last 22 mm, the others 24.
  g.userData.duration = 11;
  g.userData.anim = t => {
    const bite = drive((t - 1) / 2.6) * 22, off = 70 - ease(t / 1.1) * 48 - bite;
    lagPivot.position.copy(lagPivot.userData.home).addScaledVector(dir, -off); lag.rotation.z = (bite - 22) / 3.2 * TAU;
    const kP = ease((t - 3.4) / 1.3); plateG.position.copy(dir).multiplyScalar(-(1 - kP) * 52);
    screws.forEach((p, i) => { const u = t - 4.8 - i * 0.7, b = drive((u - .35) / 3.4) * 24, o = 34 - ease(u / .4) * 10 - b; p.position.copy(p.userData.home).add(new THREE.Vector3(o, 0, 0)); p.children[0].rotation.z = (b - 24) / 1.75 * TAU; p.visible = u > 0; });
    plateG.visible = t > 3.3;
  };
  g.rotation.set(0.12, -0.5, 0.04);
  return g;
}
function screw() {
  const g = new THREE.Group(), s = cortexScrew(40); const p = new THREE.Group(); p.add(s); g.add(p);
  p.rotation.set(Math.PI / 2, 0, 0);             // point down
  // it drives itself in: 18 mm at its own pitch, so ten turns clockwise, then it seats
  g.userData.duration = 4;
  g.userData.anim = t => { const b = drive(t / 3.8) * 18; p.position.y = 18 - b; s.rotation.z = (b - 18) / 1.75 * TAU; };
  g.rotation.set(0.25, 0, 0.55);
  return g;
}
const BUILD = { hip, shs, screw };

function mount(el) {
  const wrap = el.closest('.o3d') || el.parentElement;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xfff1dc, 1.4); key.position.set(80, 120, 100); scene.add(key);
  const rimL = new THREE.DirectionalLight(0x9fb3ff, 0.6); rimL.position.set(-120, -40, -80); scene.add(rimL);
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 5000);
  const controls = new OrbitControls(camera, renderer.domElement);
  renderer.domElement.style.touchAction = 'pan-y'; // vertical swipes still scroll the page on phones
  controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.6;
  let idle; controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idle); el.classList.add('touched'); });
  controls.addEventListener('end', () => { clearTimeout(idle); if (!reduce) idle = setTimeout(() => controls.autoRotate = true, 3500); });

  let model, t0 = 0;
  function show(name) {
    if (model) { scene.remove(model); model.traverse(o => { o.geometry && o.geometry.dispose(); }); }
    model = BUILD[name]();
    const box = new THREE.Box3().setFromObject(model), c = box.getCenter(new THREE.Vector3());
    model.position.sub(c);
    const holder = new THREE.Group(); holder.add(model); scene.add(holder); model = holder;
    const rad = box.getBoundingSphere(new THREE.Sphere()).radius;
    const dist = rad / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.08;
    camera.position.set(dist * 0.35, dist * 0.12, dist * 0.93); camera.near = dist / 50; camera.far = dist * 10; camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0); controls.minDistance = dist * 0.55; controls.maxDistance = dist * 1.6; controls.update();
    t0 = null;
    wrap.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === name));
  }
  function size() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(el);
  wrap.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => show(b.dataset.m)));
  show(el.dataset.model || 'hip'); size();

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(el);
  function loop(ts) {
    if (!visible) return;
    requestAnimationFrame(loop);
    if (ts === undefined) return;
    if (t0 === null) t0 = ts;
    // a model that moves plays its movement once each time it is shown
    const inner = model.children[0], an = inner && inner.userData.anim;
    const el_ = (ts - t0) / 1000;
    if (an) an(reduce ? inner.userData.duration : el_);
    controls.autoRotateSpeed = an && el_ < inner.userData.duration ? 0 : 1.6;   // hold still while it is being put together
    // the cup settles onto the head when the hip first appears
    const cup = inner && inner.userData.cup;
    if (cup) {
      const k = reduce ? 1 : Math.min(1, (ts - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
      cup.position.lerpVectors(cup.userData.away, cup.userData.home, e);
    }
    controls.update();
    renderer.render(scene, camera);
  }
}

document.querySelectorAll('.ortho3d').forEach(el => {
  try { mount(el); } catch (err) { el.closest('.o3d')?.classList.add('no3d'); console.warn('3D preview unavailable', err); }
});
