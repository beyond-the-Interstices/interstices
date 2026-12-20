// 3D at the top of the home page: the watch escapement, ticking, that you can turn.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { escapement, state, SPRING } from './escapement.js?v=202612202243';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#0e0f11';

// ---------- the escapement: a Swiss club-tooth lever escapement, drawn to Playtner's construction ----------
// 15 teeth, pallets spanning 2.5 spaces (tangent construction), lock 1.5 deg, run 0.25 deg, drop 1.5 deg,
// draw 12 deg, fork 10.25 deg bank to bank, lift angle 50 deg, balance amplitude 220 deg, shown calmer: one full swing there and back in 3 s (a real watch at 21,600 vph takes 1/3 s).
// The escape wheel's angle against the fork's angle comes from a contact simulation of these outlines.
function shapeFrom(p) {
  const v = ([x, y]) => new THREE.Vector2(x, y);
  const s = new THREE.Shape(p.outer.map(v));
  p.holes.forEach(h => s.holes.push(new THREE.Path(h.map(v))));
  return s;
}
// perlage: rows of overlapping circular-grained spots, as on a fine movement's plate
function perlage() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  x.fillStyle = '#17191c'; x.fillRect(0, 0, N, N);
  const step = 30, r = 22;
  for (let j = -1; j * step * .87 < N + r; j++) for (let i = -1; i * step < N + r; i++) {
    const cx = i * step + (j % 2 ? step / 2 : 0), cy = j * step * .87;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, '#1f2125'); g.addColorStop(1, '#16181b');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    for (let k = 2; k < r; k += 1.6) { x.strokeStyle = `rgba(255,255,255,${.018 + .028 * (Math.sin(k * 1.3) + 1) / 2})`; x.lineWidth = .7; x.beginPath(); x.arc(cx, cy, k, 0, Math.PI * 2); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 70, 1 / 70);  t.anisotropy = 8; return t;
}
function buildEscapement(opts = {}) {
  const E = escapement, root = new THREE.Group(), mech = new THREE.Group(); root.add(mech);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b46a, metalness: 1, roughness: .26 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xe2e5ea, metalness: 1, roughness: .16 });
  const black = new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: .4, roughness: .45 });
  const ruby = new THREE.MeshPhysicalMaterial({ color: 0x7d0816, emissive: 0x3a0410, roughness: .1, clearcoat: .8, clearcoatRoughness: .06, ior: 1.76, envMapIntensity: .6 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x27408a, metalness: 1, roughness: .26 });
  const ex = (polys, depth, mats, bevel, z) => { const g = new THREE.Group(); polys.forEach(p => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeFrom(p), { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 12 }), mats); g.add(m); }); g.position.z = z; return g; };
  const cyl = (r, z0, z1, mat, x = 0, y = 0, seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, z1 - z0, seg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, (z0 + z1) / 2); return m; };
  const disc = (r, hole, z0, z1, mat) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2); if (hole) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 48 }), mat); m.position.z = z0; return m; };
  const jewelAt = (x, y, z) => { const c = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1, 10, 32), gold); c.position.set(x, y, z); const j = new THREE.Mesh(new THREE.SphereGeometry(3, 20, 12), ruby); j.scale.z = .45; j.position.set(x, y, z); mech.add(c, j); };
  const [Fx, Fy] = E.F, [Bx, By] = E.B;

  // escape wheel and its seven-leaf pinion, on one arbour at O
  const esc = new THREE.Group();
  esc.add(ex(E.wheel, 1.3, steel, .12, 0), ex(E.pinion, 6, steel, .1, -6.6), cyl(1.25, -9, 3.4, steel));
  mech.add(esc);

  // pallet fork: pallet arms, lever, slot and horns; ruby stones go down into the wheel's plane; guard pin under the slot
  const fork = new THREE.Group(); fork.position.set(Fx, Fy, 0);
  const local = p => ({ outer: p.outer.map(([x, y]) => [x - Fx, y - Fy]), holes: p.holes.map(h => h.map(([x, y]) => [x - Fx, y - Fy])) });
  fork.add(ex(E.fork.map(local), 1.3, steel, .15, 2.5));
  fork.add(ex(E.stones.map(local), 4.3, ruby, 0, -.2));
  fork.add(cyl(1, -3, 5, steel));
  const dartFrom = E.L - 3, dartTo = E.c - E.rs - .45;
  const dart = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, dartTo - dartFrom, 12), steel); dart.rotation.z = -Math.PI / 2; dart.position.set((dartFrom + dartTo) / 2, 0, 1.3); fork.add(dart);
  fork.add(cyl(.5, 1.1, 2.6, steel, dartFrom + .4, 0, 10));
  mech.add(fork);
  // banking pins
  E.banking.forEach(([x, y]) => mech.add(cyl(1, -1, 5, steel, x, y, 16)));

  // balance: rim with timing screws, two crossings, staff, double roller (impulse roller with ruby pin, safety roller with its crescent)
  const bal = new THREE.Group(); bal.position.set(Bx, By, 0);
  const rim = disc(E.balR, E.balR - 6, 7.8, 10.6, gold); bal.add(rim);
  [0, Math.PI / 2].forEach(r => { const arm = new THREE.Mesh(new THREE.BoxGeometry(E.balR * 2 - 6, 4.2, 1.8), gold); arm.rotation.z = r + Math.PI / 4; arm.position.z = 9.6; bal.add(arm); });
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, s = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 5, 16), gold); s.position.set(Math.cos(a) * (E.balR + 2.4), Math.sin(a) * (E.balR + 2.4), 9.2); s.rotation.z = a - Math.PI / 2; bal.add(s); }
  bal.add(cyl(1.6, -2.5, 18, steel), cyl(5.2, 8.6, 11, gold, 0, 0, 32));
  bal.add(disc(10.8, 1.6, 4.6, 5.6, steel));
  const ip = cyl(1.15, 2.1, 4.7, ruby, -E.rp, 0, 20); bal.add(ip);
  bal.add(ex(E.safety, 1.5, steel, 0, .6));
  mech.add(bal);

  // hairspring: Archimedean, 13 turns; inner end on the collet turns with the balance, outer end held in the stud
  const { turns, r0, r1 } = SPRING, outA = SPRING.outer * Math.PI / 180, n = turns * 72, pts = [], frac = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = outA - (1 - t) * turns * Math.PI * 2, r = r0 + (r1 - r0) * t; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
  const sg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, .42, 5, false);
  const sp = sg.attributes.position, sn = sg.attributes.normal, base = Float32Array.from(sp.array), nbase = Float32Array.from(sn.array), tf = new Float32Array(sp.count);
  for (let i = 0; i < sp.count; i++) { const x = base[3 * i], y = base[3 * i + 1], r = Math.hypot(x, y); tf[i] = Math.min(1, Math.max(0, (r - r0) / (r1 - r0))); }
  const spring = new THREE.Mesh(sg, blue); spring.position.set(Bx, By, 12.4); mech.add(spring);
  mech.add(cyl(r0 - .2, 11.6, 13.2, steel, Bx, By, 32));
  const stud = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 3.2), steel); stud.position.set(Bx + Math.cos(outA) * r1, By + Math.sin(outA) * r1, 13.4); mech.add(stud);

  // bridges: escape-and-pallet bridge, balance cock; black faces, polished edges, blued screws, jewels
  mech.add(ex(E.cock, 2.6, [black, gold], .5, 14.8));
  [[...E.cockScrew, 18]].forEach(([x, y, z]) => { const s = cyl(4.4, z, z + 1.6, blue, x, y, 28); mech.add(s); const slot = new THREE.Mesh(new THREE.BoxGeometry(7, .9, .6), black); slot.position.set(x, y, z + 1.7); slot.rotation.z = .5; mech.add(slot); });
  jewelAt(Bx, By, 18);

  // a skeleton lower bridge under the movement, as in an openworked watch: anthracite with perlage, polished gold bevelled edges,
  // jewelled pivots for the escape wheel, pallet fork and balance, and a blued screw at its foot
  const PC = [77, 0];
  const BR = [[-30.8,25.67],[-31.81,27.02],[-34.37,28.54],[-35.77,30.04],[-36.72,32.05],[-36.97,34.6],[-36.21,37.22],[-34.5,39.35],[-32.11,40.67],[-29.4,40.97],[-26.18,39.86],[-23.87,37.37],[-23.0,34.09],[-24.15,29.49],[-23.86,27.76],[-21.27,22.59],[-18.85,18.77],[-16.12,15.25],[-12.48,11.53],[-9.62,9.21],[-7.99,8.71],[-1.16,10.93],[2.06,10.8],[4.29,10.13],[7.04,8.45],[9.09,6.18],[10.5,3.27],[11.21,0.05],[12.02,-1.12],[13.56,-1.97],[18.47,-2.76],[24.44,-2.34],[29.63,-0.7],[31.04,0.64],[32.17,3.69],[33.67,5.71],[36.12,7.35],[39.17,8.0],[41.5,7.68],[43.77,6.6],[45.86,4.51],[48.05,0.27],[52.48,-1.72],[56.69,-2.83],[61.03,-3.36],[65.31,-3.28],[69.66,-2.6],[72.12,-1.91],[73.4,-0.83],[75.52,6.05],[78.71,9.99],[82.13,12.04],[87.11,13.0],[92.07,11.97],[96.27,9.13],[99.06,4.89],[100.33,-1.14],[101.94,-2.8],[109.1,-5.35],[116.29,-7.12],[125.18,-8.13],[131.8,-7.94],[139.95,-6.46],[145.94,-4.39],[151.78,-1.5],[157.46,2.23],[161.25,5.28],[166.38,10.2],[167.1,11.82],[167.07,14.87],[167.93,17.69],[169.43,19.71],[171.88,21.35],[174.15,21.95],[175.89,21.95],[179.53,20.6],[181.26,19.01],[182.37,17.14],[182.99,13.3],[182.03,10.16],[180.03,7.76],[177.42,6.37],[174.26,5.93],[172.96,5.38],[164.42,-2.49],[155.92,-8.35],[146.71,-12.69],[139.86,-14.73],[134.85,-15.64],[125.08,-16.13],[117.26,-15.4],[109.41,-13.75],[96.99,-9.69],[95.39,-10.03],[91.91,-12.04],[88.21,-12.94],[83.33,-12.46],[77.83,-10.05],[67.48,-12.3],[59.06,-12.45],[51.04,-10.91],[42.32,-7.63],[39.17,-8.0],[35.25,-7.53],[28.51,-10.0],[22.62,-11.07],[15.66,-10.93],[7.52,-8.99],[2.23,-10.77],[-0.99,-10.95],[-5.26,-9.66],[-8.55,-6.91],[-10.5,-3.27],[-11.5,1.34],[-18.19,7.0],[-23.17,12.5],[-27.47,18.94]];
  const bs = new THREE.Shape(BR.map(([x, y]) => new THREE.Vector2(x, y)));
  const face = new THREE.MeshStandardMaterial({ map: perlage(), metalness: .4, roughness: .55 });
  const bridge = new THREE.Mesh(new THREE.ExtrudeGeometry(bs, { depth: 1.6, bevelEnabled: true, bevelThickness: .55, bevelSize: .7, bevelSegments: 3, curveSegments: 8 }), [face, gold]);
  bridge.position.z = -12.4; mech.add(bridge);
  [[0, 0], E.F, E.B].forEach(([x, y]) => jewelAt(x, y, -10.1));
  { const s = cyl(3.6, -10.3, -9.1, blue, -30, 34, 28); mech.add(s); const slot = new THREE.Mesh(new THREE.BoxGeometry(5.6, .8, .5), black); slot.position.set(-30, 34, -9); slot.rotation.z = .7; mech.add(slot); }

  mech.position.set(-PC[0], 0, 0);
  root.rotation.x = -.5; root.rotation.y = .16;
  const g = new THREE.Group(); g.add(root);
  const D2R = Math.PI / 180;
  return {
    group: g, radius: 106, tick(t) {
      if (!reduce) g.rotation.y = Math.sin(t * .22) * .22;
      const { th, phi, psi } = state(t, opts.speed, reduce);
      bal.rotation.z = th * D2R; fork.rotation.z = phi * D2R; esc.rotation.z = psi * D2R;
      const a = th * D2R, arr = sp.array, nrm = sn.array;
      for (let i = 0; i < sp.count; i++) { const k = a * (1 - tf[i]), c = Math.cos(k), s2 = Math.sin(k), j = 3 * i, x = base[j], y = base[j + 1], nx = nbase[j], ny = nbase[j + 1]; arr[j] = x * c - y * s2; arr[j + 1] = x * s2 + y * c; nrm[j] = nx * c - ny * s2; nrm[j + 1] = nx * s2 + ny * c; }
      sp.needsUpdate = true; sn.needsUpdate = true;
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
  const rim = new THREE.DirectionalLight(0xffd59a, .7); rim.position.set(-5, 6, -2); scene.add(rim);
  const model = BUILD[kind]({ speed: el.dataset.speed || new URLSearchParams(location.search).get('speed') || 'calm' }); scene.add(model.group);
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
    if (!el.classList.contains('live')) el.classList.add('live'); // the still picture underneath fades out
  }
}
document.querySelectorAll('.hero3d').forEach(el => { try { mount(el); } catch (e) { el.querySelector('canvas')?.remove(); console.warn('3D unavailable, the still picture stays', e); } });
