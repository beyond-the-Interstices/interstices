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

// ---------- cortical bone screw: hex head, threaded shaft, tip ----------
function screw() {
  const g = new THREE.Group();
  const m = MAT.gold();
  const headPts = [[0, 0], [17, 0], [19.5, 3], [19.5, 7.5], [15.5, 13.5], [7, 15], [0, 15]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(headPts, 64), m));
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 6, 6), MAT.dark());
  hex.position.y = 12.8;
  g.add(hex);
  const len = 138;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, len, 48), m);
  core.position.y = -len / 2;
  g.add(core);
  const turns = 10.4, pitch = 12.4, r = 11.2;
  class Helix extends THREE.Curve {
    getPoint(t, out = new THREE.Vector3()) {
      const a = t * turns * Math.PI * 2, taper = Math.min(1, (1 - t) * 6);
      return out.set(Math.cos(a) * (8.6 + (r - 8.6) * taper), -6 - t * turns * pitch, Math.sin(a) * (8.6 + (r - 8.6) * taper));
    }
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new Helix(), Math.round(turns * 64), 2.7, 10, false), m));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(8.6, 12, 48), m);
  tip.rotation.x = Math.PI;
  tip.position.y = -len - 6;
  g.add(tip);
  g.rotation.z = 0.5;
  g.rotation.x = 0.25;
  return g;
}

const BUILD = { hip, screw };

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
    t0 = performance.now();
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
  function loop() {
    if (!visible) return;
    requestAnimationFrame(loop);
    // the cup settles onto the head when the hip first appears
    const cup = model.children[0] && model.children[0].userData.cup;
    if (cup) {
      const k = reduce ? 1 : Math.min(1, (performance.now() - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
      cup.position.lerpVectors(cup.userData.away, cup.userData.home, e);
    }
    controls.update();
    renderer.render(scene, camera);
  }
}

document.querySelectorAll('.ortho3d').forEach(el => {
  try { mount(el); } catch (err) { el.closest('.o3d')?.classList.add('no3d'); console.warn('3D preview unavailable', err); }
});
