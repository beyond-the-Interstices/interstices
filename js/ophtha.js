// OphthaRescue on its page: the app opening on a phone, then the three things that make a phone usable as an eye chart
// and a call bag. Sizes, letters, icons and search words come from the app itself.
import { cl, sm, out, mount } from './living.js?v=202612291445';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = s => document.querySelector(s);

// the phone: opening, home, a slow look down the page, and again
const ph = $('[data-play="phone"]');
if (ph) mount(ph, el => {
  const open = el.querySelector('.opening'), lines = [...open.querySelectorAll('[data-l]')], o = open.querySelector('circle'), page = el.querySelector('.home'), view = page.parentNode, parts = [...page.children], HOME = 2.6, L = 17; let T = 0;
  return dt => {
    T += dt; const t = still ? 5 : T % L, end = sm((t - L + .7) / .6);
    lines.forEach((l, i) => { const a = out((t - .15 - i * .2) / .7); l.style.opacity = a; l.style.filter = a < .99 ? `blur(${(6 * (1 - a)).toFixed(1)}px)` : ''; });
    const u = (t - 1.4) / .3, by = u > 0 && u < 1 ? 1 - .93 * Math.sin(Math.PI * u) : 1; o.setAttribute('transform', `translate(0 ${27 * (1 - by)}) scale(1 ${by})`);
    const gone = sm((t - HOME) / .35); open.style.opacity = Math.max(1 - gone, end); open.style.visibility = gone === 1 && !end ? 'hidden' : 'visible'; if (end) lines.forEach(l => { l.style.opacity = 0; });
    parts.forEach((p, i) => { const a = out((t - HOME - .15 - i * .07) / .5); p.style.opacity = a; p.style.transform = a < 1 ? `translateY(${14 * (1 - a)}px)` : ''; });
    const far = Math.max(0, page.scrollHeight - view.clientHeight), s = still ? 0 : sm((t - 5.2) / 4) - sm((t - 11.8) / 3); page.style.transform = `translateY(${-far * s}px)`;
  };
});

// the bank card: move the lines until they match its short side, and the phone knows how big a millimetre is
const bc = $('[data-play="card"]');
if (bc) {
  const inp = $('#card-size'), say = $('.card-say'); let mine = false, v = 60, T = 0, was = '';
  inp.addEventListener('input', () => { mine = true; v = +inp.value; if (still) draw(); });
  let draw;
  mount(bc, (el, svg) => {
    svg('0 0 300 210', '<rect x="62" y="50" width="176" height="110" rx="9" fill="#2457c5"/><rect x="62" y="68" width="176" height="20" fill="#121722" opacity=".55"/><rect x="78" y="112" width="26" height="20" rx="4" fill="#e8effc"/><path d="M78 122H104M91 112V132" stroke="#2457c5" stroke-width="1.2"/><path d="M118 122H222" stroke="#fff" stroke-width="5" stroke-dasharray="19 9" opacity=".55"/><g data-lines stroke-width="2.5"><path data-a d="M30 0H270"/><path data-b d="M30 0H270"/></g>');
    const a = el.querySelector('[data-a]'), b = el.querySelector('[data-b]'), g = el.querySelector('[data-lines]');
    draw = () => { const h = 110 * v / 100, ok = Math.abs(v - 100) < 1.6; a.setAttribute('transform', `translate(0 ${105 - h / 2})`); b.setAttribute('transform', `translate(0 ${105 + h / 2})`); g.setAttribute('stroke', ok ? '#0f766e' : '#e23b2e'); const w = ok ? 'Matched. The short side is 53.98 mm.' : v < 100 ? 'Move the lines out to the card’s edges.' : 'A little too far. Bring them in.'; if (w !== was) say.textContent = was = w; };
    if (still) { v = 100; inp.value = 100; }
    return dt => { T += dt; if (!mine && !still) { const t = T % 8; v = t < 6.4 ? 62 + 47 * sm((t - .6) / 1.7) - 9 * sm((t - 2.6) / 1) : 100 - 38 * sm((t - 6.4) / 1.4); if (Math.abs(v - 100) < .3) v = 100; inp.value = v; } draw(); };
  });
}

// the distance: the letter grows as the phone moves away, so it always covers the same angle at the eye
const di = $('[data-play="distance"]');
if (di) {
  const SHAPE = {"C":{"filled":"M4.949 2A2.5 2.5 0 1 0 4.949 3L3.914 3A1.5 1.5 0 1 1 3.914 2Z","stroked":""},"D":{"filled":"","stroked":"M.5 .5H2.6A1.9 2 0 0 1 2.6 4.5H.5Z"},"H":{"filled":"","stroked":"M.5 0V5M4.5 0V5M.5 2.5H4.5"},"K":{"filled":"","stroked":"M.5 0V5M.8 3.5L4.7 -.4M1.9 2.3L4.6 5.4"},"N":{"filled":"","stroked":"M.5 0V5M4.5 0V5M.35 -.2L4.65 5.2"},"O":{"filled":"","stroked":"M2.5 .5A2 2 0 1 1 2.5 4.5A2 2 0 1 1 2.5 .5Z"},"R":{"filled":"","stroked":"M.5 5V.5H3.3A1.2 1.2 0 0 1 3.3 2.9H.5M2.7 2.9L4.6 5.4"},"S":{"filled":"","stroked":"M4.5 1.7C4.5 .9 3.7 .5 2.5 .5S.5 .9 .5 1.6C.5 3 4.5 2 4.5 3.4C4.5 4.1 3.7 4.5 2.5 4.5S.5 4.1 .5 3.3"},"V":{"filled":"","stroked":"M.42 -.2L2.5 4.3L4.58 -.2"},"Z":{"filled":"","stroked":"M0 .5H4.2L.8 4.5H5"}}, KEYS = Object.keys(SHAPE), M = [.4, 1, 2, 3], btn = [...document.querySelectorAll('.dist button')], say = $('.dist-say');
  let at = 3, x = 3, letter = 'N', T = 0, mine = false, step; const EX = 34, U = 64;
  const pick = i => { if (i === at) return; at = i; let n; do n = KEYS[Math.floor(Math.random() * KEYS.length)]; while (n === letter); letter = n; show(); };
  const show = () => { btn.forEach((b, i) => b.setAttribute('aria-pressed', i === at)); const mm = M[at] * 1000 * Math.tan(5 / 60 * Math.PI / 180) * 10; say.textContent = `A 20/200 letter is ${mm.toFixed(1)} mm tall.`; };
  btn.forEach((b, i) => b.addEventListener('click', () => { mine = true; pick(i); if (still) { x = M[at]; step(0); } }));
  mount(di, (el, svg) => {
    svg('0 0 300 150', '<path data-ray fill="#2457c5" opacity=".1"/><path data-edge fill="none" stroke="#2457c5" stroke-width="1.3" stroke-dasharray="3 4"/><path d="M12 75Q24 60 38 66Q42 75 38 84Q24 90 12 75Z" fill="#fff" stroke="#111418" stroke-width="2.4" stroke-linejoin="round"/><path d="M36 69a7 7 0 0 0 0 12Z" fill="#111418"/><g data-ph><rect x="-28" y="-58" width="56" height="116" rx="10" fill="#fff" stroke="#111418" stroke-width="3"/><rect x="-7" y="-53" width="14" height="3.500" rx="1.700" fill="#111418"/><g data-let fill="#111418" stroke="none"></g></g>');
    const q = s => el.querySelector(s), ray = q('[data-ray]'), edge = q('[data-edge]'), phone = q('[data-ph]'), let_ = q('[data-let]'); let drawn = '';
    show();
    return step = dt => {
      T += dt; if (!mine && !still && T > 3) { T = 0; pick((at + 3) % 4); }
      x += (M[at] - x) * (still ? 1 : 1 - Math.exp(-dt * 5));
      const px = EX + 26 + x * U, h = 39 * x / 3, y0 = 75 - h / 2, y1 = 75 + h / 2, lx = px - h / 2;
      phone.setAttribute('transform', `translate(${px} 75)`); if (drawn !== letter) { const s = SHAPE[letter]; let_.innerHTML = `<svg x="0" y="0" width="5" height="5" viewBox="0 0 5 5">${s.filled ? `<path d="${s.filled}"/>` : ''}${s.stroked ? `<path d="${s.stroked}" fill="none" stroke="#111418" stroke-width="1"/>` : ''}</svg>`; drawn = letter; }
      let_.setAttribute('transform', `translate(${-h / 2} ${-h / 2}) scale(${h / 5})`);
      ray.setAttribute('d', `M${EX} 75L${lx} ${y0}V${y1}Z`); edge.setAttribute('d', `M${EX} 75L${lx} ${y0}M${EX} 75L${lx} ${y1}`);
    };
  });
}

// the search: the app's own list, found by any of the names people use
const se = $('[data-play="search"]');
if (se) {
  const ALL = [["Chemical injury","Chemical burn · alkali · acid caustic alkaline eye burn"],["Open globe injury","Penetrating trauma · rupture ruptured globe globe rupture perforating penetrating IOFB"],["Acute angle closure","AACG · high pressure AAC acute glaucoma angle closure glaucoma"],["Central retinal artery occlusion","CRAO retinal artery occlusion eye stroke"],["Retinal detachment","RD detached retina RRD rhegmatogenous"],["Endophthalmitis","Post-op infection postoperative infection"],["Orbital cellulitis","Post-septal cellulitis postseptal"],["Bacterial keratitis","Corneal ulcer microbial keratitis infectious keratitis"],["Herpes simplex or zoster","HSV · HZO herpetic keratitis dendritic ulcer shingles"],["Scleritis","Deep boring pain"],["Central retinal vein occlusion","CRVO retinal vein occlusion"],["Vitreous haemorrhage","Sudden floaters vitreous hemorrhage VH"],["Total hyphema","Blood fills anterior chamber hyphaema eight-ball"],["Arteritic AION","Giant cell arteritis GCA AAION temporal arteritis ischaemic optic neuropathy ischemic optic neuropathy"],["New third nerve palsy","CN III 3rd nerve palsy oculomotor nerve palsy CN3"],["Optic neuritis","Painful vision loss retrobulbar neuritis"],["Cavernous sinus thrombosis","CST"],["Corneal abrasion","Scratch · epithelial defect corneal scratch"],["Orbital fracture","Blow-out fracture blowout orbital floor fracture"],["Symptomatic PVD","Posterior vitreous detachment"],["Small hyphema, normal IOP","Microhyphema hyphaema"],["Preseptal cellulitis","Lid swelling periorbital cellulitis"],["Acute dacryocystitis","Lacrimal sac infection tear sac infection"],["Photokeratitis","Welder’s flash · snow blindness arc eye UV keratitis"],["Marginal keratitis","Staph hypersensitivity staphylococcal marginal ulcer"],["Wet AMD","Neovascular AMD ARMD age-related macular degeneration CNV"],["Conjunctivitis","Pink eye"],["Subconjunctival haemorrhage","Red spot on the white subconjunctival hemorrhage"],["Dry eye","Grittiness DED keratoconjunctivitis sicca"],["Blepharitis","Lid margin inflammation"],["Chalazion","Lid lump meibomian cyst"],["Pterygium","Conjunctival growth surfer’s eye"],["Lid malposition","Entropion · ectropion eyelid"]].map(([n, w]) => [n, (n + ' ' + w).toLowerCase()]), inp = se.querySelector('input'), list = se.querySelector('ul'), DEMO = ['alkali', 'curtain', 'crao', 'lens']; let mine = false, last = null;
  const show = () => {
    const w = inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean), hit = w.length ? ALL.filter(a => w.every(x => a[1].split(/[^a-z0-9]+/).some(p => p.startsWith(x)))) : ALL, key = hit.map(h => h[0]).join('|') ; if (key === last) return; last = key;
    list.replaceChildren(...(hit.length ? hit.slice(0, 4) : [['Nothing by that name']]).map(([n]) => { const li = document.createElement('li'); li.textContent = n; if (hit.length) li.className = 'hit'; return li; })); se.querySelector('.count').textContent = w.length ? `${hit.length} of 33` : '33 conditions';
    if (!still) [...list.children].forEach((li, i) => li.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 40, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
  };
  inp.addEventListener('focus', () => { if (!mine) { mine = true; inp.value = ''; show(); } }); inp.addEventListener('input', show); show();
  if (!still) { let i = 0, t = 0; mount(se, () => dt => { if (mine) return; t += dt; const w = DEMO[i % DEMO.length], n = t < .8 ? 0 : t < 3.8 + w.length * .13 ? Math.min(w.length, Math.floor((t - .8) / .13)) : Math.max(0, w.length - Math.floor((t - 3.8 - w.length * .13) / .05)); if (inp.value !== w.slice(0, n)) { inp.value = w.slice(0, n); show(); } if (t > 4.6 + w.length * .18) { t = 0; i++; } }); }
}
