// Three pieces of OphthaRescue to play with on its page: the tumbling E, the Amsler grid and peekaboo.
import { cl, sm, out, mount } from './living.js?v=202612291439';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = s => document.querySelector(s);

// the E: say which way it points and the next line is smaller. For play; nothing here measures sight.
const e = $('[data-play="e"]');
if (e) {
  const LINES = 8, DIR = ['right', 'down', 'left', 'up'], say = $('.e-say'), btn = [...document.querySelectorAll('.e-keys button')];
  let line = 0, d = 0, ang = 0, size = 1, blur = 1, shake = 0, wait = 0, G;
  const turn = () => { const n = (d + 1 + Math.floor(Math.random() * 3)) % 4; ang = d * 90; d = n; blur = 1; };
  const words = t => { say.textContent = t; };
  mount(e, (el, svg) => {
    svg('0 0 300 220', '<defs><filter id="eb" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="0"/></filter></defs><g data-g><path d="M-50-50H50V-30H-30V-10H50V10H-30V30H50V50H-50Z" fill="#111418"/></g>');
    G = el.querySelector('[data-g]'); const f = el.querySelector('feGaussianBlur'); let a = 0;
    return dt => {
      const k = still ? 1 : 1 - Math.exp(-dt * 7), want = d * 90, gap = ((want - a + 540) % 360) - 180; a += gap * k;
      size += (1.55 * Math.pow(.73, line) - size) * k; blur = Math.max(0, blur - dt * 1.3); if (still) blur = 0; shake = Math.max(0, shake - dt * 2.4);
      const s = 5 * sm(blur); f.setAttribute('stdDeviation', s.toFixed(2)); if (s > .05) G.setAttribute('filter', 'url(#eb)'); else G.removeAttribute('filter');
      G.setAttribute('transform', `translate(${150 + 9 * Math.sin(shake * 22) * shake} 110) rotate(${a}) scale(${size})`);
      if (wait && (wait -= dt) <= 0) { wait = 0; line = 0; turn(); words('Which way does it point?'); }
    };
  });
  const answer = n => {
    if (wait) return;
    if (n !== d) { shake = still ? 0 : 1; words('Not that way. Look again.'); return; }
    if (++line === LINES) { line = LINES - 1; words('That was the smallest one.'); if (still) { line = 0; turn(); } else wait = 2.4; return; }
    turn(); words(`Yes. Line ${line + 1} of ${LINES}.`);
  };
  btn.forEach(b => b.addEventListener('click', () => { answer(DIR.indexOf(b.dataset.d)); if (still) { G.setAttribute('transform', `translate(150 110) rotate(${d * 90}) scale(${1.55 * Math.pow(.73, line)})`); } }));
}

// the grid: some patients see straight lines bend. Here they bend around the pointer.
const am = $('[data-play="amsler"]');
if (am) {
  const c = am.appendChild(document.createElement('canvas')), g = c.getContext('2d'); c.setAttribute('aria-hidden', 'true');
  let W = 0, x = .5, y = .5, tx = .62, ty = .4, k = 0, T = 0, held = 0, on = false, raf = 0, last = 0;
  const N = 20, draw = () => {
    const w = am.clientWidth; if (!w) return; const r = Math.min(2, devicePixelRatio || 1); if (W !== w) { W = w; c.width = c.height = w * r; }
    g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(255,255,255,.86)'; g.lineWidth = 1;
    const m = w * .07, S = w - 2 * m, bend = (u, v) => { const dx = u - x, dy = v - y, q = Math.exp(-(dx * dx + dy * dy) / .022) * k, s = 2.2 * q; return [m + S * (u - dx * s * .32 + .018 * q * Math.sin(v * 42 + T * 2)), m + S * (v - dy * s * .32 + .018 * q * Math.sin(u * 38 - T * 1.7))]; };
    for (let a = 0; a < 2; a++) for (let i = 0; i <= N; i++) { g.beginPath(); for (let j = 0; j <= 60; j++) { const p = a ? bend(j / 60, i / N) : bend(i / N, j / 60); j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(m + S / 2, m + S / 2, Math.max(3.5, w * .013), 0, 7); g.fill();
  };
  const loop = t => { raf = 0; if (!on || !c.isConnected) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; T += dt; held = Math.max(0, held - dt);
    if (!held) { tx = .5 + .26 * Math.sin(T * .43); ty = .5 + .24 * Math.sin(T * .61 + 1); }
    const e = 1 - Math.exp(-dt * (held ? 9 : 1.6)); x += (tx - x) * e; y += (ty - y) * e; k += (1 - k) * (1 - Math.exp(-dt * 1.5)); draw(); raf = requestAnimationFrame(loop); };
  am.addEventListener('pointermove', v => { const r = am.getBoundingClientRect(); tx = cl(((v.clientX - r.left) / r.width - .07) / .86); ty = cl(((v.clientY - r.top) / r.height - .07) / .86); held = 1.6; if (still) { x = tx; y = ty; k = 1; draw(); } }, { passive: true });
  addEventListener('resize', draw); draw();
  if (!still) new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(am);
}

// peekaboo: something to look at for a child who will not look at a chart
const pk = $('[data-play="peek"]');
if (pk) mount(pk, (el, svg) => {
  const SPOT = [[62, 118], [150, 118], [238, 118], [100, 206], [202, 206]], tree = x => `<path d="M${x - 5} 150h10v28h-10z" fill="#8b5a33"/><circle cx="${x}" cy="128" r="32" fill="#3f9b4c"/><circle cx="${x - 9}" cy="118" r="9" fill="#58b562" opacity=".7"/>`, bush = (x, w) => `<path d="M${x - w} 240c-14-2-14-24 4-25 2-15 24-19 32-8 10-10 28-6 31 6 18-3 26 22 8 27Z" fill="#2f8a3f"/>`;
  svg("0 0 300 260", `<rect width="300" height="260" fill="#bfe5fb"/><circle cx="262" cy="36" r="17" fill="#ffd34d"/><g fill="#fff" data-cloud><path d="M30 52c0-16 22-20 28-8 8-14 32-8 31 7 14 0 14 17 0 17H36c-14 0-16-14-6-16Z"/><path d="M160 40c0-12 17-15 22-6 6-11 25-6 24 6 11 0 11 13 0 13h-42c-11 0-12-11-4-13Z"/></g><rect y="158" width="300" height="102" fill="#a5dd86"/>
    <g data-back></g><g data-trees>${tree(62)}${tree(150)}${tree(238)}</g><g data-mid></g>${bush(86, 34)}${bush(188, 34)}<g data-near></g><g data-conf></g>
    <g data-owl><path d="M-17-27l7 13h20l7-13c5 12 6 20 4 30 2 22-10 31-21 31s-23-9-21-31c-2-10-1-18 4-30Z" fill="#f7a233"/><path d="M-10 12c0 14 20 14 20 0 0-9-20-9-20 0Z" fill="#ffd9a0"/><g data-eyes><circle cx="-9" cy="-4" r="9" fill="#fff"/><circle cx="9" cy="-4" r="9" fill="#fff"/><circle cx="-8" cy="-4" r="4.4" fill="#1b1613"/><circle cx="8" cy="-4" r="4.4" fill="#1b1613"/><circle cx="-6.500" cy="-5.600" r="1.4" fill="#fff"/><circle cx="9.500" cy="-5.600" r="1.4" fill="#fff"/></g><path d="M-3.500 4h7L0 10Z" fill="#e4572e"/></g>`);
  el.firstElementChild.setAttribute("preserveAspectRatio", "xMidYMid slice");
  const q = s => el.querySelector(s), owl = q('[data-owl]'), eyes = q('[data-eyes]'), conf = q('[data-conf]'), cloud = q('[data-cloud]'), layers = [q('[data-back]'), q('[data-mid]'), q('[data-near]')];
  let T = 0, t = 0, i = 1, boo = 0, bits = []; const LONG = 3.6;
  const go = () => { i = (i + 1 + Math.floor(Math.random() * 4)) % 5; t = 0; };
  const surprise = () => { if (boo || still) return; boo = .001; };
  el.addEventListener('click', surprise);
  return dt => {
    T += dt; cloud.setAttribute('transform', `translate(${10 * Math.sin(T * .25)} 0)`);
    const [x, y] = SPOT[i], top = i < 3 ? 52 : 40; let sc = 1, ox = x, oy, layer = i < 3 ? 0 : 1;
    if (boo) {
      boo += dt; const u = cl(boo / .75), z = sm(u); sc = 1 + 2.1 * z; ox = x + (150 - x) * z; oy = y - top + (130 - y + top) * z; layer = 2;
      if (boo > 1.15) { for (let n = 0; n < 40; n++) { const b = document.createElementNS('http://www.w3.org/2000/svg', 'rect'), a = Math.random() * 6.3, v = 60 + Math.random() * 190; b.setAttribute('width', 7); b.setAttribute('height', 7); b.setAttribute('rx', n % 2 ? 3.5 : 1); b.setAttribute('fill', ['#f7a233', '#e4572e', '#ffd34d', '#5b8def', '#fff'][n % 5]); conf.appendChild(b); bits.push({ b, x: 150, y: 130, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, l: 0 }); } boo = 0; go(); t = -1.1; }
    } else { t += dt; const up = still ? 1 : t < 0 ? 0 : out(t / .5) * (1 - sm((t - LONG + .4) / .4)), bob = up > .9 ? 1.5 * Math.sin(T * 4) : 0; oy = y + 22 - (top + 22) * up + bob; if (!still && t > LONG) go(); sc = t < 0 ? 0 : 1; }
    if (owl.parentNode !== layers[layer]) layers[layer].appendChild(owl);
    owl.setAttribute('transform', `translate(${ox} ${oy}) scale(${sc})`);
    const b = T % 2.9; eyes.setAttribute('transform', b < .22 && !boo ? `translate(0 ${-4 * (1 - Math.abs(b / .11 - 1))}) scale(1 ${Math.max(.08, Math.abs(b / .11 - 1))})` : '');
    bits = bits.filter(p => { p.l += dt; p.vy += 230 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.l > 1.5) { p.b.remove(); return false; } p.b.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.l * 300})`); p.b.setAttribute('opacity', cl((1.5 - p.l) / .5)); return true; });
  };
});
