/* Keeps one page alive across the site, so the music never stops when someone moves between pages.
   A click on a link to another interstices.ae page fetches that page and swaps its content into this one (head styles,
   body, scripts) and updates the address bar; back, forward and direct links work as normal. Anything that goes wrong
   falls back to an ordinary page load.
   Each page's scripts run in a "generation": the timers, frame callbacks, window/document listeners and observers they
   start are tracked and stopped when the visitor leaves the page, and its WebGL views are released. Code that must
   outlive pages (the music) uses window.__raw and marks its elements data-persist. */
(() => {
  if (window.__nav) return;
  const W = window, D = document, ET = EventTarget.prototype;
  const raw = W.__raw = {
    setTimeout: W.setTimeout.bind(W), clearTimeout: W.clearTimeout.bind(W),
    setInterval: W.setInterval.bind(W), clearInterval: W.clearInterval.bind(W),
    raf: W.requestAnimationFrame.bind(W), add: ET.addEventListener, remove: ET.removeEventListener,
  };
  const EXCLUDE = [/^\/stats\//, /^\/3d-ortho\/decide\.html$/];
  let gen = 1, cur = 1, path = location.pathname, n = 0;
  let want = 0, ctl = null, early = []; const coming = new Set();   // the latest page asked for, its fetch and styles; scripts on their way
  const bags = new Map();
  const bag = g => { let b = bags.get(g); if (!b) bags.set(g, b = { l: [], t: new Set(), i: new Set(), o: new Set() }); return b; };
  const ctx = (fn, g) => function (...a) { const p = cur; cur = g; try { return fn.apply(this, a); } finally { cur = p; } };
  const live = g => g === gen;

  W.setTimeout = (fn, ms, ...r) => {
    if (typeof fn !== 'function') return raw.setTimeout(fn, ms);
    const g = cur; const id = raw.setTimeout(() => { bag(g).t.delete(id); if (live(g)) ctx(fn, g)(...r); }, ms); bag(g).t.add(id); return id;
  };
  W.setInterval = (fn, ms, ...r) => {
    if (typeof fn !== 'function') return raw.setInterval(fn, ms);
    const g = cur; const id = raw.setInterval(() => { if (live(g)) ctx(fn, g)(...r); else raw.clearInterval(id); }, ms); bag(g).i.add(id); return id;
  };
  W.requestAnimationFrame = fn => { const g = cur; return raw.raf(t => { if (live(g)) ctx(fn, g)(t); }); };

  const wrapped = new WeakMap();
  for (const tg of [W, D]) {
    tg.addEventListener = function (type, fn, opt) {
      if (!fn) return;
      const g = cur, f = typeof fn === 'function' ? fn : e => fn.handleEvent(e), w = ctx(f, g);
      let m = wrapped.get(fn); if (!m) wrapped.set(fn, m = []);
      m.push({ type, w, cap: !!(opt && (opt === true || opt.capture)), tg }); bag(g).l.push({ tg, type, w, opt });
      raw.add.call(tg, type, w, opt);
    };
    tg.removeEventListener = function (type, fn, opt) {
      const m = wrapped.get(fn), cap = !!(opt && (opt === true || opt.capture));
      const k = m ? m.findIndex(x => x.type === type && x.cap === cap && x.tg === tg) : -1;
      if (k < 0) return raw.remove.call(tg, type, fn, opt);
      raw.remove.call(tg, type, m[k].w, opt); m.splice(k, 1);
    };
  }
  for (const name of ['IntersectionObserver', 'ResizeObserver', 'MutationObserver']) {
    const O = W[name]; if (!O) continue;
    W[name] = class extends O { constructor(cb, o) { const g = cur; super(ctx(cb, g), o); bag(g).o.add(this); } };
  }

  // resource URLs are pinned to absolute ones as soon as a page is in place, so when the address changes (a click here or
  // the back button) the browser never re-requests the old page's files from the wrong folder
  const pin = () => D.querySelectorAll('link[href],script[src],img[src],image[href],iframe[src]').forEach(el => {   // never media: setting src restarts it
    for (const k of ['href', 'src']) { const v = el.getAttribute(k); if (v && !/^[a-z]+:|^\/\/|^#/i.test(v)) el.setAttribute(k, new URL(v, location.href).href); } });
  raw.add.call(D, 'DOMContentLoaded', pin);
  let globals = new Set(Object.keys(W));
  function leave(g) {
    const b = bag(g);
    b.l.forEach(x => raw.remove.call(x.tg, x.type, x.w, x.opt));
    b.t.forEach(raw.clearTimeout); b.i.forEach(raw.clearInterval); b.o.forEach(o => { try { o.disconnect(); } catch {} });
    bags.delete(g);
    D.querySelectorAll('canvas').forEach(c => { try { const gl = c.getContext('webgl2') || c.getContext('webgl'); gl && gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} });
    for (const k of Object.keys(W)) if (!globals.has(k) && !k.startsWith('__')) { try { delete W[k]; } catch {} }
  }

  const keepHead = el => el.hasAttribute('data-keep') || (el.tagName === 'META' && (el.hasAttribute('charset') || el.name === 'viewport'))
    || (el.tagName === 'SCRIPT' && el.type === 'importmap');
  const same = (a, b) => a.tagName === b.tagName && a.outerHTML === b.outerHTML;

  function runScript(old) {
    return new Promise(res => {
      const s = D.createElement('script');
      for (const at of old.attributes) s.setAttribute(at.name, at.value);
      if (old.src) {
        if (D.querySelector(`script[data-keep][src="${old.getAttribute('src')}"]`)) return res();
        if (old.type === 'module') { const u = new URL(old.src, location.href); u.searchParams.set('_p', String(n)); s.src = u.href; }
        else s.async = false;
        const r = { src: s.src }; coming.add(r); r.p = new Promise(ok => { s.onload = s.onerror = () => { coming.delete(r); ok(); res(); }; });
      } else s.textContent = old.textContent;
      old.replaceWith(s);
      if (!old.src) res();
    });
  }

  // a newer click always wins: drop whatever an earlier one was still bringing in
  const drop = () => { want++; ctl && ctl.abort(); ctl = null; early.forEach(el => el.remove()); early = []; };

  async function go(url, push, sy) {
    drop(); const me = want, old = () => me !== want; ctl = new AbortController();
    try {
      const r = await fetch(url, { credentials: 'same-origin', signal: ctl.signal });
      if (!r.ok || !(r.headers.get('content-type') || '').includes('html')) throw 0;
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      if (old()) return;
      if (doc.querySelector('meta[name="soft-nav"][content="off"]')) throw 0;
      if (push && location.pathname === path) try { history.replaceState({ ...(history.state || {}), sy: scrollY }, ''); } catch {}
      if (push) history.pushState({ sy: 0 }, '', url);
      // head: bring in the new page's styles first and wait for them, so nothing shows unstyled
      const oldHead = [...D.head.children].filter(el => !keepHead(el)), reuse = new Set(), waits = [], headScripts = [];
      for (const el of doc.head.children) {
        if (keepHead(el)) continue;
        const twin = oldHead.find(o => !reuse.has(o) && same(o, el));
        if (twin) { reuse.add(twin); continue; }
        if (el.tagName === 'SCRIPT') { headScripts.push(el); continue; }
        const c = D.importNode(el, true); D.head.appendChild(c); early.push(c);
        if (c.tagName === 'LINK' && c.rel === 'stylesheet') waits.push(new Promise(ok => { c.onload = c.onerror = ok; raw.setTimeout(ok, 2500); }));
      }
      await Promise.all(waits); if (old()) return;
      // a script of a page already left may still be on its way; if the new page uses it too, let it land first, or it
      // would run twice there
      const uses = [...doc.querySelectorAll('script[src]')].map(s => s.getAttribute('src').split('?')[0].replace(/^(\.*\/)+/, ''));
      await Promise.all([...coming].filter(r => uses.some(u => r.src.includes(u))).map(r => r.p)); if (old()) return;
      early = []; ctl = null;
      // body: everything goes except what the music keeps (data-persist); nothing persisted ever leaves the document
      leave(gen); gen++; cur = gen; n++; W.__navCount = n;
      const keep = [...D.body.children].filter(el => el.hasAttribute('data-persist'));
      const ids = new Set(keep.map(el => el.id).filter(Boolean));
      [...D.body.children].forEach(el => { if (!el.hasAttribute('data-persist')) el.remove(); });
      const nb = doc.body; ids.forEach(id => nb.querySelector('#' + CSS.escape(id))?.remove());
      for (const at of [...D.body.attributes]) D.body.removeAttribute(at.name);
      for (const at of nb.attributes) D.body.setAttribute(at.name, at.value);
      const frag = D.createDocumentFragment(); [...nb.childNodes].forEach(x => frag.appendChild(D.importNode(x, true)));
      D.body.insertBefore(frag, keep[0] || null);
      pin();
      const H = D.documentElement, nh = doc.documentElement, playing = H.classList.contains('playing');
      for (const at of [...H.attributes]) if (at.name !== 'style') H.removeAttribute(at.name);
      for (const at of nh.attributes) H.setAttribute(at.name, at.value);
      H.classList.toggle('playing', playing);
      D.title = doc.title;
      oldHead.forEach(el => { if (!reuse.has(el)) el.remove(); });
      path = location.pathname; globals = new Set(Object.keys(W));
      const h = location.hash && D.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (h) h.scrollIntoView(); else scrollTo(0, sy || 0);
      for (const s of headScripts) { const ph = D.importNode(s, true); D.head.appendChild(ph); await runScript(ph); if (old()) return; }
      for (const s of [...D.body.querySelectorAll('script')]) if (!s.closest('[data-persist]')) { await runScript(s); if (old()) return; }
      D.dispatchEvent(new Event('page:load'));
    } catch (e) { if (!old()) location.href = url; }
  }

  raw.add.call(D, 'click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    if (a.target && a.target !== '_self' || a.hasAttribute('download') || a.dataset.reload !== undefined) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname) return;                                // same page: hash links are the page's own
    if (!/(\/|\.html)$/.test(u.pathname) || EXCLUDE.some(x => x.test(u.pathname))) return;
    e.preventDefault(); go(u.href, true);
  });
  raw.add.call(W, 'popstate', e => { if (location.pathname !== path) go(location.href, false, e.state && e.state.sy); else if (ctl) drop(); });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  W.__nav = { go };
})();
