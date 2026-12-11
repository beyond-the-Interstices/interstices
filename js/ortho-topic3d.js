// Small turnable 3D views for the Ortho notes. Schematic, drawn for the web (not 3D Ortho's models).
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;


// ---------- proximal humerus: four segments that come apart (Codman, Neer) ----------
// 3D Ortho's right humerus (CT surface, Henninger Laboratory shoulder dataset, CC BY 4.0): x lateral, y up, z posterior; millimetres. Cut by tools/ortho_humerus_real.py.
const SEG_COL = { shaft: 0xdccfb6, head: 0xdccfb6, gt: 0xdcc38e, lt: 0xceac7e };
const CART = new THREE.Color(0xeae4d8), CUT = new THREE.Color(0x8e7854);
function decode(b64, T) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); }
function proximalHumerus(data) {
  const g = new THREE.Group(), parts = {}, cent = {};
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, metalness: 0, clearcoat: .35, clearcoatRoughness: .4, sheen: .3, sheenColor: 0xffffff });
  for (const [name, d] of Object.entries(data)) {
    const q = decode(d.p, Int16Array), idx = decode(d.i, Uint16Array), kind = decode(d.k, Uint8Array);
    const pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = q[i] / 100;
    const col = new Float32Array(q.length), base = new THREE.Color(SEG_COL[name]);
    for (let i = 0; i < d.n; i++) { const c = kind[i] === 1 ? CART : kind[i] === 2 ? CUT : base; col[3 * i] = c.r; col[3 * i + 1] = c.g; col[3 * i + 2] = c.b; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals(); geo.computeBoundingBox();
    const c = new THREE.Vector3(); geo.boundingBox.getCenter(c); cent[name] = c;
    const mesh = new THREE.Mesh(geo, m); mesh.position.copy(c).multiplyScalar(-1);
    const piv = new THREE.Group(); piv.position.copy(c); piv.add(mesh); parts[name] = piv; g.add(piv);
  }
  g.position.set(-25, -2, 6);   // centre the proximal humerus
  // per pattern: translation t (mm), rotation r (rad, xyz) about pivot o (default: the part's own centre)
  const HEADC = [22.6, 8.9, -6.9];
  const none = { t: [0, 0, 0], r: [0, 0, 0] };
  const shaft2 = { t: [-6, -9, -4], r: [-.06, 0, -.1] };          // pectoralis major: medial and anterior
  // poses checked for clearance between fragments (tools/pose_grid.py, tools/pose_path2.py)
  const states = {
    1: { shaft: none, head: none, gt: none, lt: none },
    2: { shaft: shaft2, head: none, gt: none, lt: none },
    3: { shaft: shaft2, gt: { t: [12, 0, 14], r: [-.12, 0, -.2] }, head: { t: [0, 1, 0], r: [0, .3, 0], o: HEADC }, lt: { t: [0, 1, 0], r: [0, .3, 0], o: HEADC } },
    4: { shaft: { t: [-7, -11, -4], r: [-.06, 0, -.1] }, gt: { t: [8, 8, 8], r: [-.12, 0, -.2] }, head: { t: [-5, 5, -1], r: [-.25, -.1, .35] }, lt: { t: [0, -3, -11], r: [0, 0, .2] } },
  };
  const cur = {}, from = {}, to = {};
  for (const k in parts) cur[k] = { t: [0, 0, 0], r: [0, 0, 0], o: null };
  let state = 1, t0 = 0, mix = 1;
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), tmp = new THREE.Vector3();
  function place(k, s) {
    const c = cent[k], o = s.o ? new THREE.Vector3(...s.o) : c;
    E.set(...s.r); Q.setFromEuler(E);
    tmp.copy(c).sub(o).applyQuaternion(Q).add(o);                 // the part's centre after turning about o
    parts[k].position.set(tmp.x + s.t[0], tmp.y + s.t[1], tmp.z + s.t[2]); parts[k].quaternion.copy(Q);
  }
  const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  return {
    group: g, radius: 78, target: new THREE.Vector3(0, -4, 0), view: new THREE.Vector3(45, 30, -185),
    set(n, now) { for (const k in parts) { from[k] = { ...cur[k] }; to[k] = states[n][k]; } state = n; t0 = now; mix = 0; },
    tick(t) {
      if (mix >= 1) return;
      mix = reduce ? 1 : Math.min(1, (t - t0) / .9); const e = ease(mix);
      for (const k in parts) {
        const a = from[k], b = to[k];
        const s = { t: lerp(a.t, b.t, e), r: lerp(a.r, b.r, e), o: b.o || a.o || null };
        cur[k] = { t: s.t, r: s.r, o: b.o || null }; place(k, s);
      }
    },
  };
}

const BUILD = { 'proximal-humerus': async () => proximalHumerus((await import('./ortho-humerus-data.js?v=202612101300')).humerus) };

async function mount(el) {
  const kind = el.dataset.model, model = await BUILD[kind]();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .8;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.querySelector('.stage').appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = 'pan-y';
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight(0xfff2dc, 1.6); key.position.set(60, 90, 80); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb8c4d6, .8); rim.position.set(-80, 40, -60); scene.add(rim);
  scene.add(model.group);
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 2000);
  camera.position.copy(model.target).add(model.view || new THREE.Vector3(18, 10, model.radius * 2.6));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(model.target); controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = .6;
  controls.addEventListener('start', () => { controls.autoRotate = false; });
  const resize = () => { const w = el.querySelector('.stage').clientWidth, h = el.querySelector('.stage').clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(el.querySelector('.stage')); resize();

  const buttons = [...el.querySelectorAll('[data-state]')], caption = el.querySelector('.cap');
  const pick = b => { buttons.forEach(x => x.setAttribute('aria-pressed', x === b)); model.set(+b.dataset.state, performance.now() / 1000); if (caption) caption.textContent = b.dataset.caption; };
  buttons.forEach(b => b.addEventListener('click', () => pick(b)));

  let on = false;
  const loop = () => { if (!on) return; model.tick(performance.now() / 1000); controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(loop); }).observe(el);
}
document.querySelectorAll('[data-model]').forEach(el => mount(el).catch(e => { el.classList.add('no3d'); console.warn('3D unavailable', e); }));
