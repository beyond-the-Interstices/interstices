// 3D at the top of the home page: the watch escapement, ticking, that you can turn.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { escapement } from './hero3d-data.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#0e0f11';

// ---------- the escapement: balance, hairspring, pallet fork, escape wheel, cock ----------
function shapeFrom(p, flip = true) {
  const v = ([x, y]) => new THREE.Vector2(x, flip ? -y : y);
  const s = new THREE.Shape(p.outer.map(v));
  p.holes.forEach(h => s.holes.push(new THREE.Path(h.map(v))));
  return s;
}
function buildEscapement() {
  const E = escapement, root = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b46a, metalness: 1, roughness: .26 });
  const black = new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: .4, roughness: .45 });
  const ruby = new THREE.MeshPhysicalMaterial({ color: 0xb3221a, roughness: .12, clearcoat: 1, transmission: .25, thickness: 2 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x2d58b8, metalness: 1, roughness: .22 });
  const ex = (shape, depth, mats) => new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: .6, bevelSize: .6, bevelSegments: 2, curveSegments: 24 }), mats);
  // balance cock: black face, polished gold edges
  E.cock.forEach(p => { const m = ex(shapeFrom(p), 3, [black, gold]); m.position.z = 7; root.add(m); });
  E.screws.forEach(([x, y]) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 2, 24), blue); s.rotation.x = Math.PI / 2; s.position.set(x, -y, 11); root.add(s); });
  // escape wheel
  const escG = new THREE.Group(); E.escape.forEach(p => escG.add(ex(shapeFrom(p), 1.6, gold)));
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 10, 16), gold); pin.rotation.x = Math.PI / 2; escG.add(pin);
  escG.position.set(E.escAt[0], -E.escAt[1], 0); root.add(escG);
  // pallet fork with its two ruby stones
  const fork = new THREE.Group(); E.fork.forEach(p => fork.add(ex(shapeFrom(p), 1.4, gold)));
  E.stones.forEach(([x, y]) => { const st = new THREE.Mesh(new THREE.BoxGeometry(4.4, 9, 3), ruby); st.position.set(x, -y, 1); st.rotation.z = -E.stoneDeg * Math.PI / 180; fork.add(st); });
  fork.position.set(E.forkAt[0], -E.forkAt[1], 2); root.add(fork);
  // balance wheel: rim, cross arms, timing screws
  const bal = new THREE.Group();
  const ring = new THREE.Shape(); ring.absarc(0, 0, 78, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absarc(0, 0, 71.5, 0, Math.PI * 2, true); ring.holes.push(hole);
  bal.add(ex(ring, 3, gold));
  [0, Math.PI / 2].forEach(r => { const arm = new THREE.Mesh(new THREE.BoxGeometry(150, 5, 2.4), gold); arm.rotation.z = r; arm.position.z = 1.4; bal.add(arm); });
  for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, s = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 6, 12), gold); s.position.set(Math.cos(a) * 81, Math.sin(a) * 81, 1.5); s.rotation.z = a - Math.PI / 2; bal.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 6, 24), gold); hub.rotation.x = Math.PI / 2; hub.position.z = 1.5; bal.add(hub);
  bal.position.z = 3; root.add(bal);
  // hairspring: a flat blued spiral that breathes with the balance
  const turns = 13, pts = [];
  for (let i = 0; i <= turns * 64; i++) { const t = i / (turns * 64), a = t * turns * Math.PI * 2, r = 11 + 49 * t; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 64, .55, 5, false), blue);
  spring.position.z = 6.5; root.add(spring);
  // jewel on the cock
  const chaton = new THREE.Mesh(new THREE.TorusGeometry(7.5, 1.6, 12, 32), gold); chaton.position.z = 11; root.add(chaton);
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(4.6, 24, 16), ruby); jewel.scale.z = .5; jewel.position.z = 11; root.add(jewel);
  root.rotation.x = -.8; root.rotation.y = .3;
  const g = new THREE.Group(); g.add(root); root.position.x = 30;
  return {
    group: g, radius: 108, tick(t) {
      if (!reduce) g.rotation.y = Math.sin(t * .35) * .45;
      const ph = Math.PI * t / 1.2, th = (reduce ? 0 : 165) * Math.cos(ph) * Math.PI / 180;
      bal.rotation.z = th;
      spring.rotation.z = th * .16; const k = 1 + .035 * Math.cos(ph); spring.scale.set(k, k, 1);
      fork.rotation.z = (reduce ? 0 : 8) * Math.tanh(Math.sin(ph) * 6) * Math.PI / 180;
      const beats = Math.floor((t + .6) / 1.2), f = Math.min(1, ((t + .6) % 1.2) / .08);
      escG.rotation.z = -(reduce ? 0 : (beats - 1 + f) * 12) * Math.PI / 180;
    }
  };
}

const BUILD = { escapement: buildEscapement };

function mount(el) {
  const kind = el.dataset.hero, bg = el.dataset.mode === 'background';
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight(0xfff1dc, 1.3); key.position.set(3, 4, 5); scene.add(key);
  const model = BUILD[kind](); scene.add(model.group);
  const camera = new THREE.PerspectiveCamera(30, 1, .01, 5000);
  const dist = model.radius / Math.sin(THREE.MathUtils.degToRad(15)) * (bg ? .92 : 1.02);
  camera.position.set(0, 0, dist);
  if (bg) scene.fog = new THREE.Fog(new THREE.Color(css('--m-bg')), dist - model.radius * .2, dist + model.radius * 1.1);
  let controls = null;
  if (!bg) {
    controls = new OrbitControls(camera, renderer.domElement);
    renderer.domElement.style.touchAction = 'pan-y'; // vertical swipes still scroll the page on phones
    Object.assign(controls, { enablePan: false, enableZoom: false, enableDamping: true, dampingFactor: .08, autoRotate: !reduce && kind !== 'escapement', autoRotateSpeed: 1.1 });
    let idle; controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idle); });
    controls.addEventListener('end', () => { clearTimeout(idle); if (!reduce && kind !== 'escapement') idle = setTimeout(() => controls.autoRotate = true, 3500); });
  }
  // the background lattice leans toward the pointer
  let tx = 0, ty = 0, cx = 0, cy = 0;
  if (bg && matchMedia('(pointer:fine)').matches && !reduce) addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * .5; ty = (e.clientY / innerHeight - .5) * .35; }, { passive: true });
  const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(el); size();
  let on = false; new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) requestAnimationFrame(loop); }).observe(el);
  const t0 = performance.now();
  function loop(now) {
    if (!on) return; requestAnimationFrame(loop);
    const t = (now - t0) / 1000;
    model.tick(t);
    if (bg) { cx += (tx - cx) * .04; cy += (ty - cy) * .04; model.group.rotation.y = (reduce ? 0 : t * .06) + cx; model.group.rotation.x = cy; }
    if (model.spin && !reduce) model.spin.rotation.y = t * .25;
    controls && controls.update();
    renderer.render(scene, camera);
  }
}
document.querySelectorAll('.hero3d').forEach(el => { try { mount(el); } catch (e) { el.remove(); console.warn('3D unavailable', e); } });
