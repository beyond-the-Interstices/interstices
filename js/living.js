// The apps, alive: one small scene per app, each showing what that app does. Used on the apps page (data-scene on each
// card) and again inside each app's own page. A scene only runs while it can be seen, and stands still, finished, for
// anyone who asks for less motion.
//   sc      an hourglass turns, a day passes, and the plan that reaches today is celebrated
//   actin   the bar is lifted by its actin rope; when the last rep is done the weight goes up
//   ortho   a hip goes together, then moves, with its angle read as it goes
//   ophtha  the app opens as it does on the phone: the name comes into focus, the O blinks, and its tools rise in
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const sm = t => (t = cl(t), t * t * (3 - 2 * t));
export const out = t => 1 - Math.pow(1 - cl(t), 3);
const back = t => (t = cl(t) - 1, 1 + 2.4 * t * t * t + 1.4 * t * t);
let uid = 0;

export const scenes = {
  sc(el, svg) {
    const id = 'sc' + ++uid, H0 = 60, B0 = 36;
    svg('0 0 480 270', `<defs><linearGradient id="${id}s" x1="0" x2="1"><stop stop-color="#e6b866"/><stop offset="1" stop-color="#c08a35"/></linearGradient>
      <linearGradient id="${id}w" x1="0" x2="1"><stop stop-color="#3a322d"/><stop offset=".3" stop-color="#7a5a3e"/><stop offset=".55" stop-color="#40352e"/><stop offset="1" stop-color="#211c19"/></linearGradient>
      <clipPath id="${id}t"><path d="M-37-84C-38-40-3-24-3 0H3C3-24 38-40 37-84Z"/></clipPath><clipPath id="${id}b"><path d="M-37 84C-38 40-3 24-3 0H3C3 24 38 40 37 84Z"/></clipPath></defs>
      <ellipse cx="118" cy="243" rx="66" ry="6" fill="#000" opacity=".12"/><circle cx="118" cy="135" r="98" fill="none" stroke="#c99a4c" stroke-width="2.5" opacity=".55"/>
      <g data-g><path d="M-37-84C-38-40-3-24-3 0C-3 24-38 40-37 84H37C38 40 3 24 3 0C3-24 38-40 37-84Z" fill="#fff" opacity=".5"/>
      <g clip-path="url(#${id}t)"><path data-t fill="url(#${id}s)"/></g><g clip-path="url(#${id}b)"><path data-b fill="url(#${id}s)"/></g><rect data-f x="-1.3" width="2.6" fill="#d3a04a"/>
      <path d="M-37-84C-38-40-3-24-3 0C-3 24-38 40-37 84M37-84C38-40 3-24 3 0C3 24 38 40 37 84" fill="none" stroke="#a89c8a" stroke-width="2"/><path d="M-27-74C-27-46-14-34-9-22M-27 74C-28 58-22 46-16 38" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <g fill="url(#${id}w)"><rect x="-55" y="-86" width="8" height="172" rx="3"/><rect x="47" y="-86" width="8" height="172" rx="3"/><rect x="-58" y="-7" width="14" height="14" rx="6"/><rect x="44" y="-7" width="14" height="14" rx="6"/><rect x="-66" y="-100" width="132" height="17" rx="6"/><rect x="-66" y="83" width="132" height="17" rx="6"/></g></g>
      <g data-list></g><g data-conf></g>`);
    const q = s => el.querySelector(s), g = q('[data-g]'), top = q('[data-t]'), bot = q('[data-b]'), fall = q('[data-f]'), list = q('[data-list]'), conf = q('[data-conf]');
    const DECK = [['🎂', 'Birthday', '#a3209c'], ['🍽️', 'Dinner', '#b0701c'], ['🎵', 'Concert', '#5a2aa8'], ['🦷', 'Dentist', '#44669c'], ['🧳', 'Weekend away', '#a8603a'], ['⚽', 'Football', '#3f7d3a']];
    let next = 0, rows = [], bits = [], T = 0, passed = false;
    const add = (days, at) => {
      const [e, n, c] = DECK[next++ % DECK.length], x = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      x.innerHTML = `<rect width="234" height="62" rx="17" fill="${c}"/><rect width="234" height="62" rx="17" fill="#fff" opacity=".05"/><text x="16" y="40" font-size="24">${e}</text><text x="54" y="38" font-size="19" font-weight="600" fill="#fff">${n}</text><g data-n><text text-anchor="middle" fill="#fff" font-weight="700" font-size="27" y="1"></text><text text-anchor="middle" fill="#fff" opacity=".8" font-size="12" y="17"></text></g>`;
      list.appendChild(x); const r = { el: x, n: x.querySelector('[data-n]'), days, y: at + .6, to: at, x: 0, a: 0, pop: 0, gone: false }; rows.push(r); say(r); return r;
    };
    const say = r => { const [a, b] = r.n.children; if (r.days > 0) { a.textContent = r.days; b.textContent = r.days === 1 ? 'day left' : 'days left'; a.setAttribute('font-size', 27); a.setAttribute('y', 1); } else { a.textContent = 'Today'; b.textContent = ''; a.setAttribute('font-size', 19); a.setAttribute('y', 6); } };
    add(1, 0); add(2, 1); add(5, 2);
    const day = () => {
      const up = rows.filter(r => !r.gone); if (up[0].days === 0) { up[0].gone = true; up.slice(1).forEach((r, i) => r.to = i); add(up[up.length - 1].days + 1 + (next % 3 ? 2 : 1), 2); }
      rows.forEach(r => { if (!r.gone) { r.days--; r.pop = 1; say(r); if (r.days === 0) burst(r); } });
    };
    const COL = ['#e8a33d', '#ff5aa5', '#5bd1c2', '#8f6bff', '#f7f1e3'];
    const burst = r => { for (let i = 0; i < 26; i++) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); e.setAttribute('width', 6); e.setAttribute('height', 4); e.setAttribute('fill', COL[i % 5]); conf.appendChild(e); bits.push({ e, x: 330 + Math.random() * 90, y: 34 + r.to * 74 + 20, vx: (Math.random() - .5) * 190, vy: -30 - Math.random() * 90, r: Math.random() * 360, w: (Math.random() - .5) * 700, l: 0 }); } };
    const RUN = 4.4, TURN = 1.1;
    const sand = (f, m) => {             // f: how much has run through; m: how far a turning glass has let its sand slide to the neck
      const h = H0 * Math.sqrt(1 - f), dip = 9 * Math.sin(Math.PI * Math.min(1, f * 1.2)) * (1 - f);
      top.setAttribute('d', f < .995 ? `M-44 ${-h}Q0 ${-h + dip * 2} 44 ${-h}V4H-44Z` : '');
      const k = B0 * Math.pow(f, .7), a = 84 - k, y1 = a + (4 - a) * m, y2 = 86 + (H0 - 86) * m, p = 12 * f * (1 - m);
      bot.setAttribute('d', f > .01 ? `M-44 ${y1}Q0 ${y1 - p * 2} 44 ${y1}V${y2}H-44Z` : '');
      const on = f > 0 && f < .985 && m === 0; fall.setAttribute('height', on ? Math.max(0, a - p) : 0);
    };
    return (dt) => {
      T += dt; let t = T % (RUN + TURN), rot = 0, f = 1, m = 0;
      if (t < RUN) { f = still ? .45 : t / RUN; passed = false; } else { const u = (t - RUN) / TURN; rot = 180 * sm(u); m = sm((u - .35) / .6); if (u > .5 && !passed) { passed = true; day(); } }
      g.setAttribute('transform', `translate(118 135) rotate(${rot})`); sand(f, m);
      const k = still ? 1 : 1 - Math.exp(-dt * 5);
      rows = rows.filter(r => {
        r.y += (r.to - r.y) * k; r.a += ((r.gone ? 0 : 1) - r.a) * k; if (r.gone) r.x += dt * 260; r.pop = Math.max(0, r.pop - dt * 2.2);
        if (r.gone && r.a < .02) { r.el.remove(); return false; }
        r.el.setAttribute('transform', `translate(${232 + r.x} ${30 + r.y * 74})`); r.el.setAttribute('opacity', r.a); r.n.setAttribute('transform', `translate(196 31) scale(${1 + .28 * Math.sin(Math.PI * r.pop)})`); return true;
      });
      bits = bits.filter(b => { b.l += dt; b.vy += 210 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt; if (b.l > 1.9) { b.e.remove(); return false; } b.e.setAttribute('transform', `translate(${b.x} ${b.y}) rotate(${b.r})`); b.e.setAttribute('opacity', cl((1.9 - b.l) / .6)); return true; });
    };
  },

  actin(el, svg) {
    const N = 17, bead = Array.from({ length: N * 2 }, () => '<circle/>').join('');
    svg('0 0 480 270', `<g stroke="#d8a86c" stroke-opacity=".13"><path d="M60 62H420M60 100H420M60 138H420"/></g><path data-ghost d="M90 138H390" stroke="#d8a86c" stroke-opacity=".3" stroke-dasharray="2 7"/>
      <g data-bar><g data-back>${bead}</g><g data-front>${bead}</g>${[-1, 1].map(s => `<g data-side="${s}"><rect x="-11" y="-12" width="22" height="24" rx="6" fill="#d8a86c"/><g fill="#2a3450" stroke="#dcb277" stroke-width="3"><rect x="${s > 0 ? 8 : -32}" y="-55" width="24" height="110" rx="8"/><rect x="${s > 0 ? 33 : -53}" y="-39" width="20" height="78" rx="7"/><g data-more>${[0, 1, 2].map(i => `<rect x="${s > 0 ? 55 + i * 12 : -64 - i * 12}" y="${-24 + i * 4}" width="9" height="${48 - i * 8}" rx="4"/>`).join('')}</g></g></g>`).join('')}</g>
      <text data-w x="240" y="222" text-anchor="middle" fill="#f4e3c8" font-size="31" font-weight="600"></text><g data-reps>${Array.from({ length: 5 }, (_, i) => `<circle cx="${204 + i * 18}" cy="245" r="4.6" fill="#d8a86c" stroke="#d8a86c" stroke-width="1.4"/>`).join('')}</g>
      <text data-up x="318" y="221" fill="#d8a86c" font-size="19" font-weight="600">+2.5</text>`);
    const q = s => el.querySelector(s), bar = q('[data-bar]'), B = [...q('[data-back]').children], F = [...q('[data-front]').children], side = [...el.querySelectorAll('[data-side]')], more = [...el.querySelectorAll('[data-more]')], w = q('[data-w]'), reps = [...q('[data-reps]').children], up = q('[data-up]');
    [B, F].forEach((S, k) => S.forEach((c, i) => c.setAttribute('fill', i % 2 ? (k ? '#dcb26f' : '#9c7238') : (k ? '#b98744' : '#80592a'))));
    const REP = 1.7, REPS = 5, REST = 2.1, L = REP * REPS + REST; let T = 0, shown = '';
    return dt => {
      T += dt; const n = Math.floor(T / L), t = T % L, rep = t / REP, done = Math.min(REPS, Math.floor(rep + .42)), lifting = rep < REPS;
      const u = rep % 1, lift = still ? .5 : lifting ? (u < .45 ? sm(u / .45) : 1 - sm((u - .45) / .55)) : 0;   // up a little quicker than down, as it is lifted
      const half = 100 - 9 * lift, ph = lift * 2.6 + T * .35;
      bar.setAttribute('transform', `translate(240 ${138 - 60 * lift})`); side.forEach((s, i) => s.setAttribute('transform', `translate(${(i ? 1 : -1) * half} 0)`));
      for (let i = 0; i < N * 2; i++) { const k = i >> 1, x = -half + 8 + k * (2 * half - 16) / (N - 1), a = ph + k * .52 + (i & 1) * Math.PI, z = Math.cos(a), y = 11.5 * Math.sin(a), r = 9.2 + 1.3 * z, f = z > 0;
        for (const [c, on] of [[F[i], f], [B[i], !f]]) { c.setAttribute('r', on ? r : 0); if (on) { c.setAttribute('cx', x); c.setAttribute('cy', y); } } }
      const rise = lifting ? 0 : (t - REP * REPS) / REST, step = n % 4, now = 80 + 2.5 * (step + (rise > .42 ? 1 : 0)), label = now + ' kg';
      if (label !== shown) w.textContent = shown = label;
      reps.forEach((c, i) => c.setAttribute('fill-opacity', i < done && rise < .85 ? 1 : 0));
      up.setAttribute('opacity', lifting ? 0 : cl(rise / .15) * cl((.8 - rise) / .15)); up.setAttribute('transform', `translate(${-14 * sm((rise - .2) / .3)} ${-10 * out(rise * 2)})`);
      more.forEach(m => [...m.children].forEach((r, i) => { const a = i < step ? (step === 3 && rise > .7 ? 1 - sm((rise - .7) / .3) : 1) : i === step ? back((rise - .35) / .35) * (rise > .35 ? 1 : 0) : 0; r.setAttribute('opacity', cl(a)); r.setAttribute('transform', `translate(${(m.closest('[data-side]').dataset.side) * 26 * (1 - cl(a))} 0)`); }));
    };
  },

  ortho(el, svg) {
    svg('0 0 480 270', `<g data-axis fill="none" stroke="#ff6b55" stroke-width="1.6"><path data-n0 stroke-opacity=".4" stroke-dasharray="3 6"/><path data-n1 stroke-opacity=".9"/><path data-arc/></g><text data-deg fill="#ff8d7b" font-size="23" font-weight="600" text-anchor="middle"></text>
      <g transform="translate(228 100) scale(3.5) translate(-26 -24)"><path data-cup d="M10.1 28.3A16.5 16.5 0 0 1 34.2 9.7" fill="none" stroke="#f4f1ea" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="40"/><g data-leg><path data-stem d="M30.5 33.5 36.5 27.5 47 36 44.5 56.5Q43 59.5 41.5 56.5L39 45Q37.5 38.5 30.5 33.5Z" fill="#f4f1ea" stroke="#f4f1ea" stroke-width="3" stroke-linejoin="round"/><circle data-head cx="26" cy="24" r="9.5" fill="#ff6b55"/><circle data-hi cx="22.6" cy="20.4" r="2.6" fill="#fff" opacity=".28"/></g></g>`);
    const q = s => el.querySelector(s), cup = q('[data-cup]'), leg = q('[data-leg]'), stem = q('[data-stem]'), head = q('[data-head]'), hi = q('[data-hi]'), axis = q('[data-axis]'), n0 = q('[data-n0]'), n1 = q('[data-n1]'), arc = q('[data-arc]'), deg = q('[data-deg]');
    const L = 15, A0 = 63, C = [228, 100], at = (a, r) => [C[0] + r * Math.cos(a * Math.PI / 180), C[1] + r * Math.sin(a * Math.PI / 180)].map(v => v.toFixed(1)).join(' '); let T = still ? 4.6 : 0;
    return dt => {
      T += dt; const t = T % L, off = sm((t - 13) / 1.4);                         // together, a slow swing, then apart again
      cup.setAttribute('stroke-dashoffset', 40 * (1 - out(t / 1.1)) + 40 * off); cup.setAttribute('opacity', t < .03 || off > .97 ? 0 : 1);
      const s = back((t - .6) / 1) , h = back((t - 1.5) / .7), so = t > .6 ? 1 : 0;
      stem.setAttribute('transform', `translate(${14 * (1 - s) + 12 * off} ${18 * (1 - s) + 15 * off})`); stem.setAttribute('opacity', so * cl((t - .6) / .3) * (1 - off));
      for (const c of [head, hi]) { c.setAttribute('transform', `translate(${-7 * off} ${-15 * (1 - h) - 13 * off})`); c.setAttribute('opacity', (c === hi ? .28 : 1) * cl((t - 1.5) / .25) * (1 - off)); }
      const w = sm((t - 2.6) / .8) * (1 - sm((t - 11.8) / .9)), a = -34 * w * Math.sin((t - 2.6) * Math.PI / 4.6);   // the leg swings about the centre of the head
      leg.setAttribute('transform', `rotate(${a} 26 24)`);
      axis.setAttribute('opacity', w); deg.setAttribute('opacity', w); const R = 150;
      n0.setAttribute('d', `M${at(A0, 44)}L${at(A0, R + 8)}`); n1.setAttribute('d', `M${at(A0 + a, 44)}L${at(A0 + a, R + 8)}`); arc.setAttribute('d', `M${at(A0, R)}A${R} ${R} 0 0 ${a < 0 ? 0 : 1} ${at(A0 + a, R)}`);
      const side = a <= 0 ? -1 : 1, [x, y] = at(A0 + a + side * 12, R - 4).split(' '); deg.setAttribute('x', x); deg.setAttribute('y', +y + 6); deg.textContent = Math.round(Math.abs(a)) + '°';
    };
  },

  ophtha(el, svg) {
    const id = 'op' + ++uid, P = ['M35.62 63.5V48.8H41.39Q42.99 48.8 44.23 49.44Q45.47 50.08 46.17 51.2Q46.87 52.33 46.87 53.82Q46.87 55.27 46.19 56.41Q45.51 57.56 44.29 58.21Q43.07 58.86 41.5 58.86H39V63.5ZM39 55.75H41.41Q42.32 55.75 42.86 55.22Q43.41 54.68 43.41 53.82Q43.41 52.96 42.83 52.42Q42.25 51.89 41.31 51.89H39ZM51.51 63.5V48.78H54.89V54.45H61V48.8H64.38V63.5H61V57.56H54.89V63.5Z', 'M35.1 79.5V71.22H32.04V69H40.56V71.22H37.5V79.5ZM44.41 79.5V68.98H46.82V73.03H51.18V69H53.6V79.5H51.18V75.25H46.82V79.5ZM57.34 79.5 61.42 69H64L68.08 79.5H65.53L64.77 77.5H60.66L59.89 79.5ZM61.44 75.38H63.97L62.71 72.02Z', 'M25.45 92V84.65H28.34Q29.13 84.65 29.75 84.96Q30.37 85.27 30.73 85.82Q31.08 86.37 31.08 87.09Q31.08 87.81 30.7 88.37Q30.33 88.93 29.71 89.23L31.37 92H29.44L28.03 89.53Q27.97 89.53 27.9 89.53Q27.83 89.53 27.77 89.53H27.14V92ZM27.14 87.98H28.28Q28.58 87.98 28.81 87.86Q29.04 87.75 29.17 87.54Q29.3 87.34 29.3 87.09Q29.3 86.7 29.01 86.45Q28.73 86.19 28.25 86.19H27.14ZM34.32 92V84.65H39.1V86.2H36.01V87.55H38.6V89.05H36.01V90.45H39.16V92ZM45 92.13Q44.46 92.13 43.98 91.98Q43.49 91.84 43.09 91.6Q42.7 91.35 42.45 91.04Q42.2 90.73 42.13 90.37L43.8 89.9Q43.92 90.2 44.21 90.43Q44.5 90.66 44.94 90.67Q45.37 90.68 45.66 90.47Q45.94 90.26 45.94 89.92Q45.94 89.66 45.74 89.46Q45.54 89.26 45.16 89.15L44.12 88.89Q43.57 88.76 43.17 88.46Q42.76 88.17 42.54 87.74Q42.31 87.32 42.31 86.77Q42.31 85.71 43.02 85.12Q43.72 84.52 45 84.52Q45.7 84.52 46.23 84.72Q46.75 84.91 47.13 85.29Q47.5 85.67 47.72 86.24L46.06 86.73Q45.98 86.45 45.7 86.21Q45.42 85.98 44.98 85.98Q44.54 85.98 44.29 86.18Q44.04 86.38 44.04 86.76Q44.04 87.02 44.24 87.2Q44.44 87.37 44.79 87.45L45.83 87.72Q46.72 87.94 47.22 88.54Q47.72 89.14 47.72 89.91Q47.72 90.6 47.4 91.1Q47.08 91.59 46.47 91.86Q45.86 92.13 45 92.13ZM54.13 92.13Q53.04 92.13 52.2 91.64Q51.37 91.15 50.89 90.29Q50.41 89.44 50.41 88.33Q50.41 87.21 50.89 86.36Q51.37 85.5 52.2 85.01Q53.04 84.52 54.13 84.52Q54.93 84.52 55.59 84.8Q56.26 85.08 56.75 85.58Q57.24 86.09 57.5 86.75L55.91 87.29Q55.76 86.92 55.49 86.65Q55.22 86.37 54.88 86.22Q54.54 86.08 54.13 86.08Q53.55 86.08 53.1 86.36Q52.65 86.64 52.4 87.15Q52.14 87.66 52.14 88.33Q52.14 88.99 52.4 89.5Q52.66 90 53.12 90.29Q53.57 90.58 54.16 90.58Q54.59 90.58 54.93 90.42Q55.26 90.27 55.51 89.98Q55.76 89.7 55.94 89.33L57.52 89.87Q57.27 90.54 56.78 91.05Q56.28 91.56 55.61 91.84Q54.94 92.13 54.13 92.13ZM63.4 92.14Q62.45 92.14 61.76 91.78Q61.07 91.42 60.71 90.77Q60.34 90.11 60.34 89.21V84.65H62.03V89.21Q62.03 89.63 62.2 89.93Q62.37 90.24 62.68 90.4Q62.99 90.57 63.42 90.57Q63.84 90.57 64.15 90.4Q64.47 90.24 64.63 89.93Q64.8 89.63 64.8 89.21V84.65H66.49V89.21Q66.49 90.11 66.12 90.77Q65.75 91.42 65.05 91.78Q64.35 92.14 63.4 92.14ZM69.82 92V84.65H74.6V86.2H71.51V87.55H74.1V89.05H71.51V90.45H74.66V92Z'];
    const TOOLS = [['Emergencies', 'r', '<g stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" fill="none" stroke="currentColor" stroke-width="2"/></g>'],
      ['Distance chart', 'b', '<g stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M7 12h10M10 18h4" fill="none" stroke="currentColor" stroke-width="2"/></g>'],
      ['Swinging light', 'g', '<g stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h9l5-3v12l-5-3H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 9v6M21.5 9v6" fill="none" stroke="currentColor" stroke-width="2"/></g>'],
      ['Near card', 'b', '<g stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 8h6M9 12h6M9 16h3" fill="none" stroke="currentColor" stroke-width="2"/></g>'],
      ['Pupil gauge', 'g', '<g stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></g>'],
      ['Duochrome', 'b', '<g stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 5v14" fill="none" stroke="currentColor" stroke-width="2"/></g>'],
      ['Colour plates', 'g', '<g stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="1.5" fill="currentColor" stroke="none"/><circle cx="14" cy="9" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="15" r="1.5" fill="currentColor" stroke="none"/></g>'],
      ['Worth 4 dot', 'g', '<g stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="2.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="2.5" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="2.5" fill="currentColor" stroke="none"/></g>']];
    const COL = { r: ['#c42b2b', '#fbe3e3'], b: ['#2457c5', '#e8effc'], g: ['#0f766e', '#ddf3f0'] }, ROW = 62, SEEN = 4;
    svg('0 0 480 270', `<defs>${[0, 1, 2, 3].map(i => `<filter id="${id}${i}" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="0"/></filter>`).join('')}<linearGradient id="${id}f" x2="0" y2="1"><stop stop-color="#000"/><stop offset=".09" stop-color="#fff"/><stop offset=".91" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="215" y="0" width="265" height="270"><rect x="215" width="265" height="270" fill="url(#${id}f)"/></mask></defs>
      <g mask="url(#${id}m)"><g data-list font-family="-apple-system,system-ui,'Segoe UI',sans-serif" font-size="18" font-weight="600">${TOOLS.map(([t, c, i]) => `<g data-row><rect x="222" width="236" height="52" rx="15" fill="#fff" stroke="#e1e6ee"/><rect x="231" y="8" width="36" height="36" rx="11" fill="${COL[c][1]}"/><g transform="translate(239 16) scale(.84)" color="${COL[c][0]}">${i}</g><text x="279" y="32" fill="#121722">${t}</text></g>`).join('')}</g></g>
      <g data-logo><g data-l="0"><circle data-eye cx="50" cy="27" r="13.5" fill="none" stroke="#111418" stroke-width="8"/></g>${P.map((d, i) => `<path data-l="${i + 1}" d="${d}" fill="${i === 2 ? '#E23B2E' : '#111418'}"/>`).join('')}</g>`);
    const q = s => el.querySelector(s), logo = q('[data-logo]'), lines = [...el.querySelectorAll('[data-l]')], blur = [...el.querySelectorAll('feGaussianBlur')], eye = q('[data-eye]'), rows = [...el.querySelectorAll('[data-row]')];
    const N = rows.length, HOME = 2.5, STEP = 1.7, L = HOME + 1.2 + STEP * N + 1.2, blink = (t, at) => { const u = (t - at) / .32; return u > 0 && u < 1 ? 1 - .93 * Math.sin(Math.PI * u) : 1; }; let T = 0;
    return dt => {
      T += dt; const t = still ? HOME + 1.5 : T % L, away = sm((t - L + .8) / .7), home = sm((t - HOME) / .6) ;
      lines.forEach((l, i) => { const a = Math.min(out((t - .1 - i * .2) / .7), 1 - away), s = 5.2 * (1 - a); blur[i].setAttribute('stdDeviation', s.toFixed(2)); if (s > .05) l.setAttribute('filter', `url(#${id}${i})`); else l.removeAttribute('filter'); l.setAttribute('opacity', a); });
      const by = blink(t, 1.35); eye.setAttribute('transform', `translate(0 ${27 * (1 - by)}) scale(1 ${by})`);
      const k = 2.44 - .54 * home; logo.setAttribute('transform', `translate(${240 - 128 * home - 50 * k} ${136 - 55.3 * k}) scale(${k})`);
      const m = Math.max(0, (t - HOME - 1.2) / STEP), roll = still ? 0 : Math.floor(m) + sm((m % 1 - .62) / .38);
      rows.forEach((r, i) => { const slot = ((i - roll) % N + N + 1) % N - 1, up = out((t - HOME - .15 - Math.max(0, slot) * .09) / .5); r.setAttribute('opacity', slot > SEEN ? 0 : up * (1 - away)); r.setAttribute('transform', `translate(0 ${16 + slot * ROW + 20 * (1 - up)})`); });
    };
  },
};

// draw a scene in its place and run it while it shows. data-box narrows the view to part of the drawing.
export function mount(el, make) {
  const svg = (box, inner) => { el.insertAdjacentHTML('beforeend', `<svg viewBox="${el.dataset.box || box}" aria-hidden="true" focusable="false">${inner}</svg>`); };
  const tick = make(el, svg); el.classList.add('alive'); tick(0); if (still) return;
  let raf = 0, last = 0, on = false; const loop = t => { raf = 0; if (!on || !el.isConnected) return; tick(Math.min(.05, (t - last) / 1000 || 0)); last = t; raf = requestAnimationFrame(loop); };
  new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: '40px' }).observe(el);
}
document.querySelectorAll('[data-scene]:not(.alive)').forEach(el => scenes[el.dataset.scene] && mount(el, scenes[el.dataset.scene]));

// inside an app's page, what lies further down comes up as it is reached. Anything already on screen is left alone.
if (!still) {
  const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
    io.unobserve(e.target); e.target.style.opacity = '';
    e.target.animate([{ opacity: 0, transform: `translateY(${e.target.dataset.rise || 34}px) scale(.985)` }, { opacity: 1, transform: 'none' }], { duration: 900, delay: i * 110, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
  }), { rootMargin: '0px 0px -7% 0px' });
  document.querySelectorAll('.rises>*,.rise').forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.style.opacity = 0; io.observe(e); } });
}
