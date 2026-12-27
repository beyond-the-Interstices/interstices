// 3D at the top of the home page: the watch escapement, ticking, that you can turn.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { escapement, state, SPRING } from './escapement.js?v=202612271400';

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
// ---------- finishing: soft edges, polished faces, and the studio light they reflect ----------
// Rounded edges with clean normals: curved outlines shade smoothly, real corners stay crisp, and each flat top is
// very slightly domed (k, per unit from its centre) so a reflection travels across it instead of filling it evenly.
function polish(g, k = 0, cx = 0, cy = 0, crease = 38) {
  const p = g.attributes.position, n = p.count, F = new Float32Array(n * 3), out = new Float32Array(n * 3), at = new Map(), cos = Math.cos(crease * Math.PI / 180);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); // length = area weight
    for (let j = i; j < i + 3; j++) { F[3 * j] = b.x; F[3 * j + 1] = b.y; F[3 * j + 2] = b.z; const key = `${Math.round(p.getX(j) * 500)},${Math.round(p.getY(j) * 500)},${Math.round(p.getZ(j) * 500)}`; at.has(key) ? at.get(key).push(j) : at.set(key, [j]); }
  }
  const len = j => Math.hypot(F[3 * j], F[3 * j + 1], F[3 * j + 2]) || 1e-9;
  for (const l of at.values()) for (const i of l) {
    const li = len(i); let x = 0, y = 0, z = 0, cap = 0;
    for (const j of l) { const lj = len(j); if ((F[3 * i] * F[3 * j] + F[3 * i + 1] * F[3 * j + 1] + F[3 * i + 2] * F[3 * j + 2]) / (li * lj) < cos) continue; const nz = F[3 * j + 2] / lj; if (Math.abs(nz) > .9995) cap = Math.sign(nz); x += F[3 * j]; y += F[3 * j + 1]; z += F[3 * j + 2]; }
    if (cap) { x = cap > 0 ? k * (p.getX(i) - cx) : 0; y = cap > 0 ? k * (p.getY(i) - cy) : 0; z = cap; }
    const l2 = Math.hypot(x, y, z) || 1; out[3 * i] = x / l2; out[3 * i + 1] = y / l2; out[3 * i + 2] = z / l2;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
// a turned part: the profile [radius, height] with its corners rounded off, spun about z
function turned(pts, r = .3, seg = 48, closed = false) {
  const P = pts.map(q => new THREE.Vector2(q[0], q[1])), o = [], n = P.length;
  P.forEach((q, i) => {
    if (!closed && (i === 0 || i === n - 1)) return o.push(q);
    const u = P[(i + n - 1) % n].clone().sub(q), v = P[(i + 1) % n].clone().sub(q), d = Math.min(r, u.length() * .45, v.length() * .45);
    u.normalize(); v.normalize(); const s = q.clone().addScaledVector(u, d), e = q.clone().addScaledVector(v, d);
    o.push(s.clone().addScaledVector(u, .01));
    for (let t = 0; t <= 5; t++) { const f = t / 5; o.push(new THREE.Vector2((1 - f) ** 2 * s.x + 2 * f * (1 - f) * q.x + f * f * e.x, (1 - f) ** 2 * s.y + 2 * f * (1 - f) * q.y + f * f * e.y)); }
    o.push(e.clone().addScaledVector(v, .01));
  });
  if (closed) o.push(o[0].clone());
  return new THREE.LatheGeometry(o, seg).rotateX(Math.PI / 2);
}
// a small tile of surface directions, for finishes cut into the metal
function grain(w, h, f, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [a, b] = f(i / w, j / h), l = Math.hypot(a, b, 1), o = 4 * (j * w + i); im.data[o] = 127.5 + 127.5 * a / l; im.data[o + 1] = 127.5 - 127.5 * b / l; im.data[o + 2] = 127.5 + 127.5 / l; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / rx, 1 / ry); t.anisotropy = 8; return t;
}
// Geneva stripes: broad parallel waves, each catching the light in turn
const geneva = () => { const t = grain(256, 8, u => [(u - .5) * .36 * Math.min(1, (1 - Math.abs(2 * u - 1)) * 14) + .012 * Math.sin(u * 420), 0], 7.4, 7.4); t.rotation = -.62; return t; };
// perlage: rows of overlapping spots, each a tiny cone of circular graining
const perlage = () => grain(128, 222, (u, v) => {
  const X = u, Y = v * 1.734, R = .74; let best = null;
  for (let j = -1; j <= 3; j++) for (let i = -1; i <= 2; i++) { const dx = X - i - (j & 1 ? .5 : 0), dy = Y - j * .867, d = Math.hypot(dx, dy); if (d < R) best = [dx, dy, d]; }
  if (!best) return [0, 0]; const [dx, dy, d] = best, m = (.11 + .03 * Math.sin(d * 60)) * Math.min(1, d * 6) / (d || 1); return [dx * m, dy * m];
}, 3.3, 5.72);
// the light: a dark studio with a large soft panel overhead, two strips, and a warm glow low down
function studio(renderer) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;
float panel(vec3 v,vec3 c,vec3 up,vec2 s,float f){c=normalize(c);vec3 r=normalize(cross(up,c)),u=cross(c,r);float k=dot(v,c);if(k<=.02)return 0.;vec2 p=abs(vec2(dot(v,r),dot(v,u))/k);return (1.-smoothstep(s.x-f,s.x+f,p.x))*(1.-smoothstep(s.y-f,s.y+f,p.y));}
void main(){vec3 v=normalize(d);
 vec3 c=mix(vec3(.045,.036,.034),vec3(.15,.16,.185),smoothstep(-.4,.9,v.y));
 c+=vec3(1.,.93,.84)*5.2*panel(v,vec3(-.52,.80,.52),vec3(0.,0.,1.),vec2(.34,.62),.16);
 c+=vec3(.74,.86,1.)*3.2*panel(v,vec3(.62,.74,.42),vec3(0.,0.,1.),vec2(.10,.80),.06);
 c+=vec3(1.,.96,.9)*2.6*panel(v,vec3(-1.,.12,.5),vec3(0.,1.,0.),vec2(.16,.9),.07);
 c+=vec3(.62,.76,1.)*2.2*panel(v,vec3(1.,.05,.35),vec3(0.,1.,0.),vec2(.2,.8),.1);
 c+=vec3(1.,.70,.42)*1.8*panel(v,vec3(.1,-.8,.6),vec3(0.,0.,1.),vec2(1.2,.35),.3);
 c+=vec3(1.,.95,.88)*1.2*panel(v,vec3(0.,.1,1.),vec3(0.,1.,0.),vec2(.7,.07),.06);
 c+=vec3(.62,.70,.86)*1.5*smoothstep(.15,.95,-v.z)*(.45+.55*smoothstep(-.7,.7,v.x+v.y)); // and a soft one behind, for when the watch is turned over
 gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 48, 32); s.add(new THREE.Mesh(g, m));
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .012).texture; g.dispose(); m.dispose(); p.dispose(); return t;
}

function buildEscapement(opts = {}) {
  const E = escapement, root = new THREE.Group(), mech = new THREE.Group(); root.add(mech);
  const metal = (color, roughness, more) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, ...more });
  const gold = metal(0xe3ac5c, .2), pale = metal(0xf0cf95, .16), steel = metal(0xd3d8e0, .15), blue = metal(0x3b62b8, .22), dark = metal(0x08090b, .5);
  const ruby = new THREE.MeshPhysicalMaterial({ color: 0xb3062a, emissive: 0x33010b, metalness: .55, roughness: .14, clearcoat: 1, clearcoatRoughness: .03, ior: 1.76 });
  const cockFace = metal(0x5b606b, .27, { normalMap: geneva() }), plateFace = metal(0x4a4e57, .34, { normalMap: perlage() });
  const add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  // an outline cut from sheet, its edge rounded inwards so the working outline stays exact
  const cut = (shape, depth, r, k, cx, cy) => polish(new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * r, bevelEnabled: r > 0, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 4, curveSegments: 24 }).translate(0, 0, r), k, cx, cy);
  const ex = (polys, depth, mats, r, z, k = 0, cx = 0, cy = 0) => { const g = new THREE.Group(); polys.forEach(p => add(g, cut(shapeFrom(p), depth, r, k, cx, cy), mats)); g.position.z = z; return g; };
  const rod = (r, z0, z1, mat, x = 0, y = 0, seg = 28) => { const m = new THREE.Mesh(turned([[0, z0], [r, z0], [r, z1], [0, z1]], Math.min(.35, r * .4), seg), mat); m.position.set(x, y, 0); m.castShadow = m.receiveShadow = true; return m; };
  const [Fx, Fy] = E.F, [Bx, By] = E.B;
  // a jewel in its polished gold setting, with the pivot showing in the oil sink
  const jewel = (x, y, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); add(g, turned([[3, -.6], [5.2, -.6], [5.2, .75], [4.2, .95], [3, .2]], .3, 56), pale); add(g, turned([[0, -.5], [3.15, -.5], [3.15, .35], [1.9, .85], [.95, .55], [0, .5]], .5, 48), ruby); add(g, new THREE.SphereGeometry(.62, 20, 12), steel, 0, 0, .5); mech.add(g); };
  // a blued screw: a domed, polished head with a real slot
  const screw = (x, y, z, r, turn) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = turn; const w = r * .11, s = new THREE.Shape(); const a0 = Math.asin(w / r);
    add(g, turned([[0, -.6], [r + .75, -.6], [r + .75, .12], [r + .1, .12]], .1, 56), pale); add(g, turned([[0, -.5], [r * .98, -.5], [r * .98, .3], [0, .3]], .1, 48), dark);
    s.absarc(0, 0, r, a0, Math.PI - a0); s.closePath(); const half = cut(s, 1.5, .28, .05); add(g, half, blue); add(g, half, blue).rotation.z = Math.PI; mech.add(g); };

  // escape wheel and its seven-leaf pinion, on one arbour at O
  const esc = new THREE.Group();
  esc.add(ex(E.wheel, 1.54, steel, .26, -.12, .0075), ex(E.pinion, 6.2, steel, .16, -6.7, .02), rod(1.25, -9, 3.4, steel)); add(esc, turned([[1.2, 1.3], [3.4, 1.3], [3, 2.1], [1.2, 2.1]], .25, 40), pale);
  mech.add(esc);

  // pallet fork: pallet arms, lever, slot and horns; ruby stones go down into the wheel's plane; guard pin under the slot
  const fork = new THREE.Group(); fork.position.set(Fx, Fy, 0);
  const local = p => ({ outer: p.outer.map(([x, y]) => [x - Fx, y - Fy]), holes: p.holes.map(h => h.map(([x, y]) => [x - Fx, y - Fy])) });
  fork.add(ex(E.fork.map(local), 1.6, steel, .28, 2.35, .012, 12, 0));
  fork.add(ex(E.stones.map(local), 4.3, ruby, .22, -.2, .03, -3, 0));
  fork.add(rod(1, -3, 5, steel)); add(fork, turned([[.95, 3.8], [2.7, 3.8], [2.3, 4.5], [.95, 4.5]], .25, 40), pale);
  const dartFrom = E.L - 3, dartTo = E.c - E.rs - .45;
  const dart = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, dartTo - dartFrom, 16), steel); dart.rotation.z = -Math.PI / 2; dart.position.set((dartFrom + dartTo) / 2, 0, 1.3); fork.add(dart);
  fork.add(rod(.5, 1.1, 2.6, steel, dartFrom + .4, 0, 14));
  mech.add(fork);
  // banking pins
  E.banking.forEach(([x, y]) => mech.add(rod(1, -1, 5, steel, x, y, 24)));

  // balance: crowned rim with timing screws, two tapered crossings, staff, double roller (impulse roller with ruby pin, safety roller with its crescent)
  const bal = new THREE.Group(); bal.position.set(Bx, By, 0); const R = E.balR;
  add(bal, turned([[R, 7.5], [R, 10.3], [R - 1.5, 10.95], [R - 4.5, 10.95], [R - 6, 10.3], [R - 6, 7.5]], .75, 180, true), gold);
  const arm = new THREE.Shape(); arm.moveTo(3, -3.4); arm.bezierCurveTo(9, -2.6, 13, -1.75, 20, -1.65); arm.lineTo(R - 16, -1.35); arm.bezierCurveTo(R - 10, -1.35, R - 7, -2.2, R - 5, -4.6); arm.lineTo(R - 5, 4.6); arm.bezierCurveTo(R - 7, 2.2, R - 10, 1.35, R - 16, 1.35); arm.lineTo(20, 1.65); arm.bezierCurveTo(13, 1.75, 9, 2.6, 3, 3.4); arm.closePath();
  const armG = cut(arm, 2, .6, .006, 36, 0); for (let i = 0; i < 4; i++) add(bal, armG, gold, 0, 0, 8.3).rotation.z = Math.PI / 4 + i * Math.PI / 2;
  const many = (geo, mat, place) => { const m = new THREE.InstancedMesh(geo, mat, 16), o = new THREE.Object3D(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; o.position.set(Math.cos(a) * R, Math.sin(a) * R, 9.1); o.rotation.set(0, 0, a); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.castShadow = m.receiveShadow = true; bal.add(m); };
  const out = g => g.rotateY(Math.PI / 2); // turned along z, laid along the radius
  many(out(turned([[0, -.4], [1.15, -.4], [1.15, 1], [2.25, 1], [2.25, 4.5], [0, 4.5]], .4, 28)), pale);
  many(new THREE.BoxGeometry(.5, .5, 3.9).translate(4.3, 0, 0), dark);
  bal.add(rod(1.6, -2.5, 18, steel)); add(bal, turned([[1.5, 8.3], [6, 8.3], [6, 10.6], [4.4, 11.4], [1.5, 11.4]], .5, 56), pale);
  add(bal, turned([[1.5, 4.5], [10.8, 4.5], [10.8, 5.7], [1.5, 5.7]], .35, 72), steel);
  bal.add(rod(1.15, 2.1, 4.7, ruby, -E.rp, 0, 24));
  bal.add(ex(E.safety, 1.5, steel, .2, .6, .02));
  mech.add(bal);

  // hairspring: Archimedean, 13 turns; inner end on the collet turns with the balance, outer end held in the stud
  const { turns, r0, r1 } = SPRING, outA = SPRING.outer * Math.PI / 180, n = turns * 84, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = outA - (1 - t) * turns * Math.PI * 2, r = r0 + (r1 - r0) * t; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
  const sg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, .4, 7, false).scale(1, 1, 1.7); // a flat ribbon, taller than it is wide
  const sp = sg.attributes.position, sn = sg.attributes.normal, base = Float32Array.from(sp.array), nbase = Float32Array.from(sn.array), tf = new Float32Array(sp.count);
  for (let i = 0; i < sp.count; i++) { const x = base[3 * i], y = base[3 * i + 1], r = Math.hypot(x, y); tf[i] = Math.min(1, Math.max(0, (r - r0) / (r1 - r0))); }
  const spring = new THREE.Mesh(sg, blue); spring.position.set(Bx, By, 12.4); spring.castShadow = true; spring.frustumCulled = false; mech.add(spring);
  add(mech, turned([[1.7, 11.5], [r0 - .1, 11.5], [r0 - .1, 13.4], [1.7, 13.4]], .3, 48), pale, Bx, By);
  add(mech, turned([[0, 11.2], [1.7, 11.2], [1.7, 15], [0, 15]], .4, 28), steel, Bx + Math.cos(outA) * r1, By + Math.sin(outA) * r1);

  // balance cock: Geneva stripes, polished gold edge, blued screw, jewel
  mech.add(ex(E.cock, 3.6, [cockFace, pale], .8, 14.3, .0035, (Bx + E.cockScrew[0]) / 2, 7));
  screw(...E.cockScrew, 17.95, 4.4, .5);
  jewel(Bx, By, 18);

  // a skeleton lower bridge under the movement, as in an openworked watch: anthracite with perlage, polished gold edges,
  // jewelled pivots for the escape wheel, pallet fork and balance, and a blued screw at its foot
  const PC = [77, 0];
  const BR = [[-30.8,25.67],[-31.81,27.02],[-34.37,28.54],[-35.77,30.04],[-36.72,32.05],[-36.97,34.6],[-36.21,37.22],[-34.5,39.35],[-32.11,40.67],[-29.4,40.97],[-26.18,39.86],[-23.87,37.37],[-23.0,34.09],[-24.15,29.49],[-23.86,27.76],[-21.27,22.59],[-18.85,18.77],[-16.12,15.25],[-12.48,11.53],[-9.62,9.21],[-7.99,8.71],[-1.16,10.93],[2.06,10.8],[4.29,10.13],[7.04,8.45],[9.09,6.18],[10.5,3.27],[11.21,0.05],[12.02,-1.12],[13.56,-1.97],[18.47,-2.76],[24.44,-2.34],[29.63,-0.7],[31.04,0.64],[32.17,3.69],[33.67,5.71],[36.12,7.35],[39.17,8.0],[41.5,7.68],[43.77,6.6],[45.86,4.51],[48.05,0.27],[52.48,-1.72],[56.69,-2.83],[61.03,-3.36],[65.31,-3.28],[69.66,-2.6],[72.12,-1.91],[73.4,-0.83],[75.52,6.05],[78.71,9.99],[82.13,12.04],[87.11,13.0],[92.07,11.97],[96.27,9.13],[99.06,4.89],[100.33,-1.14],[101.94,-2.8],[109.1,-5.35],[116.29,-7.12],[125.18,-8.13],[131.8,-7.94],[139.95,-6.46],[145.94,-4.39],[151.78,-1.5],[157.46,2.23],[161.25,5.28],[166.38,10.2],[167.1,11.82],[167.07,14.87],[167.93,17.69],[169.43,19.71],[171.88,21.35],[174.15,21.95],[175.89,21.95],[179.53,20.6],[181.26,19.01],[182.37,17.14],[182.99,13.3],[182.03,10.16],[180.03,7.76],[177.42,6.37],[174.26,5.93],[172.96,5.38],[164.42,-2.49],[155.92,-8.35],[146.71,-12.69],[139.86,-14.73],[134.85,-15.64],[125.08,-16.13],[117.26,-15.4],[109.41,-13.75],[96.99,-9.69],[95.39,-10.03],[91.91,-12.04],[88.21,-12.94],[83.33,-12.46],[77.83,-10.05],[67.48,-12.3],[59.06,-12.45],[51.04,-10.91],[42.32,-7.63],[39.17,-8.0],[35.25,-7.53],[28.51,-10.0],[22.62,-11.07],[15.66,-10.93],[7.52,-8.99],[2.23,-10.77],[-0.99,-10.95],[-5.26,-9.66],[-8.55,-6.91],[-10.5,-3.27],[-11.5,1.34],[-18.19,7.0],[-23.17,12.5],[-27.47,18.94]];
  const bs = new THREE.Shape(new THREE.CatmullRomCurve3(BR.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(420).slice(0, -1).map(p => new THREE.Vector2(p.x, p.y)));
  add(mech, polish(new THREE.ExtrudeGeometry(bs, { depth: 1.4, bevelEnabled: true, bevelThickness: .75, bevelSize: .9, bevelSegments: 5 }), .003, 70, 0), [plateFace, pale], 0, 0, -12.5);
  [[0, 0], E.F, E.B].forEach(([x, y]) => jewel(x, y, -10.3, .92));
  screw(-30, 34, -10.3, 3.5, .7);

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
  scene.environment = studio(renderer);
  const key = new THREE.DirectionalLight(0xfff1dc, 1.3); key.position.set(-140, 230, 260); scene.add(key);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; key.castShadow = true; key.shadow.mapSize.setScalar(matchMedia('(max-width:600px)').matches ? 1024 : 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .25; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 100, far: 650 });
  const rim = new THREE.DirectionalLight(0xffd59a, .7); rim.position.set(-5, 6, -2); scene.add(rim);
  const model = BUILD[kind]({ speed: el.dataset.speed || new URLSearchParams(location.search).get('speed') || 'calm' }); scene.add(model.group);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
  const dist = model.radius / Math.sin(THREE.MathUtils.degToRad(15)) * (bg ? .92 : .84);
  camera.position.set(0, 0, dist); if (!bg) { camera.near = dist * .4; camera.far = dist * 2.4; } // a tight range, so parts that touch keep clean edges
  const FIT = 1.42; // the watch fills a frame of this shape; narrower screens step back so the balance never leaves the picture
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
  const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; if (!bg) camera.position.setLength(dist * Math.max(1, FIT / camera.aspect)); camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(el); size();
  let on = false, ready = false, raf = 0; const go = () => { if (on && ready && !raf) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }).observe(el);
  renderer.compileAsync(scene, camera).catch(() => {}).then(() => { ready = true; go(); }); // prepared on the side; the still shows until then
  const t0 = performance.now();
  function loop(now) {
    raf = 0; if (!on || !el.isConnected) return; raf = requestAnimationFrame(loop);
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
