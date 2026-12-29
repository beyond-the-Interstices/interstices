/* The site's music: a playlist of 78s from 1927 to 1943, off until the visitor asks, and it keeps playing from page to
   page (js/nav.js keeps the page alive) until they stop it. Every control on any page is found by its class, so pages
   only need the markup: .music (the switch in the home header), .hear (a record pill), .skip (next record),
   .credit .now (the footer line). On pages without the header switch a small player appears once music has started.
   Uses window.__raw timers so nav.js never stops them when the page changes. */
const R = window.__raw || { setTimeout, clearTimeout, setInterval, clearInterval, add: EventTarget.prototype.addEventListener };
const T = [
  ['love-me-or-leave-me-1928', 'Love Me or Leave Me', 1928, 'Ruth Etting, New York'],
  ['nuages-1940', 'Nuages', 1940, 'Django Reinhardt and the Quintette du Hot Club de France, Paris'],
  ['my-blue-heaven-1927', 'My Blue Heaven', 1927, 'Gene Austin, New York'],
  ['jitterbug-waltz-1942', 'Jitterbug Waltz', 1942, 'Fats Waller at the organ with his Rhythm and Orchestra, New York'],
  ['belleville-1942', 'Belleville', 1942, 'Django Reinhardt and the Quintette du Hot Club de France, Paris'],
  ['makin-whoopee-1928', 'Makin\u2019 Whoopee', 1928, 'Ben Bernie and his Hotel Roosevelt Orchestra, sung by Scrappy Lambert, New York'],
  ['vipers-drag-1934', 'Viper\u2019s Drag', 1934, 'Fats Waller, solo piano, New York'],
  ['manoir-de-mes-reves-1943', 'Manoir de mes r\u00eaves', 1943, 'Django Reinhardt and the Quintette du Hot Club de France, Paris'],
  ['moonlight-serenade-1939', 'Moonlight Serenade', 1939, 'Glenn Miller and his Orchestra, New York'],
  ['swing-42-1941', 'Swing 42', 1941, 'Django Reinhardt and the Quintette du Hot Club de France, Paris'],
  ['handful-of-keys-1929', 'Handful of Keys', 1929, 'Fats Waller, solo piano, New York']];
// one line about each record, and a label colour for its sleeve on the shelf
const NOTE = {
  'love-me-or-leave-me-1928': ['Written for the 1928 Broadway show Whoopee!, and the song Ruth Etting is remembered for.', '#a8231b', 'Ruth Etting'],
  'nuages-1940': ['Recorded in Paris in December 1940, under the Occupation, and an instant hit.', '#c8a256', 'Quintette du Hot Club de France'],
  'my-blue-heaven-1927': ['One of the best-selling records of the 1920s.', '#2f4a6b', 'Gene Austin'],
  'jitterbug-waltz-1942': ['One of the first jazz waltzes, with Waller on the Hammond organ.', '#6b2f5a', 'Fats Waller and his Rhythm'],
  'belleville-1942': ['Named after the Paris neighbourhood.', '#c8a256', 'Quintette du Hot Club de France'],
  'makin-whoopee-1928': ['Also from Whoopee!, the 1928 show starring Eddie Cantor.', '#a8231b', 'Ben Bernie, sung by Scrappy Lambert'],
  'vipers-drag-1934': ['Stride piano: the left hand leaps between bass notes and chords.', '#1f1f22', 'Fats Waller'],
  'manoir-de-mes-reves-1943': ['\u201cManor of my dreams\u201d, one of Django\u2019s gentlest ballads.', '#c8a256', 'Django Reinhardt'],
  'moonlight-serenade-1939': ['Glenn Miller\u2019s theme, which opened his broadcasts.', '#2f4a6b', 'Glenn Miller and his Orchestra'],
  'swing-42-1941': ['A quick swing written in Paris in wartime.', '#c8a256', 'Quintette du Hot Club de France'],
  'handful-of-keys-1929': ['A showpiece of Harlem stride piano.', '#1f1f22', 'Fats Waller']};
let ti = 0, on = false, started = false, fade = 0, wait = 0, sw = false;
const src = i => '/music/' + T[i][0] + '.mp3';
const a = document.getElementById('bgm') || Object.assign(document.createElement('audio'), { id: 'bgm', preload: 'none' });
a.setAttribute('data-persist', ''); if (!a.getAttribute('src')) a.src = src(0); a.volume = 0;
if (!a.isConnected) document.body.appendChild(a);

// Fade, then done(). iPhones don't let a page change the volume (it stays at 1), so the fade counts its own steps and
// always ends: where the volume doesn't follow, done() runs at once instead of never, and the music really stops.
function ramp(to, done) {
  R.clearInterval(fade);
  let v = a.volume, first = true;
  const end = () => { a.volume = to; R.clearInterval(fade); done && done(); };
  fade = R.setInterval(() => {
    if (!first && Math.abs(a.volume - v) > .015) return end();
    first = false;
    if (Math.abs(to - v) < .02) return end();
    v = Math.max(0, Math.min(1, v + Math.sign(to - v) * .02)); a.volume = v;
  }, 40);
}
function toggle() {
  on = !on; R.clearTimeout(wait);                              // a record change may be waiting for its needle
  if (on) { started = true; a.play().then(() => ramp(.45)).catch(() => { on = false; sync(); }); } else ramp(0, () => a.pause());
  sync();
}
// Changing record. If the gramophone is in view it lifts the arm, swaps the record and lowers the needle first, and
// window.deckLead() says how long that takes, so the sound starts when the needle lands.
function go(i, play = on) {
  R.clearInterval(fade); R.clearTimeout(wait); a.volume = 0; sw = true;
  const lead = play && on && !document.hidden && window.deckLead ? window.deckLead() : 0;
  ti = (i + T.length) % T.length; a.src = src(ti);
  if (play) { on = true; started = true; }
  sync(true);
  if (!play) return;
  const start = () => a.play().then(() => ramp(.45)).catch(() => { on = false; sync(); });
  if (lead) wait = R.setTimeout(start, lead); else start();
}
function skip() { go(ti + 1, true); }
function prev() {                                              // like a CD player: back to the start, or the record before
  if (a.currentTime > 4) { a.currentTime = 0; return; }
  go(ti - 1, on);
}
function pick(i) { if (i === ti && on) return; go(i, true); }  // put a record on from the shelf
a.addEventListener('ended', () => go(ti + 1, true));
a.addEventListener('playing', () => { sw = false; });
// if the phone pauses the sound by itself (a call, another app, headphones out), show it as paused
a.addEventListener('pause', () => { if (on && !sw && !a.ended && a.volume > .01) { on = false; sync(); } });

const SHELFBTN = '<button type="button" class="shelfbtn" aria-label="The record shelf" title="The record shelf"><svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true"><circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="7" cy="7" r="2.1" fill="currentColor"/></svg></button>';
// the small player for pages without the header switch
const css = document.createElement('style'); css.setAttribute('data-keep', '');
css.textContent = `.mm{position:fixed;z-index:60;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;padding:6px;border-radius:999px;background:rgba(14,15,17,.86);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 0 0 1px rgba(200,162,86,.45),0 10px 30px rgba(0,0,0,.45);font:400 14px/1 "Josefin Sans",system-ui,sans-serif;transition:opacity .4s ease,transform .4s ease}
.mm[hidden]{display:flex;opacity:0;transform:translateY(12px);pointer-events:none}
.mm button{display:flex;align-items:center;gap:10px;font:inherit;color:#d8d3c8;background:transparent;border:0;border-radius:999px;padding:8px 12px 6px;cursor:pointer;white-space:nowrap}
.mm button:hover,.mm button:focus-visible{color:#f3e7c9}.mm button:focus-visible{outline:2px solid #c8a256;outline-offset:2px}
.mm .mm-t{max-width:44vw;overflow:hidden;text-overflow:ellipsis;letter-spacing:.04em}.mm .mm-y{font-size:11px;letter-spacing:.16em;opacity:.65}
.mm .mm-skip{padding:0;width:32px;height:32px;justify-content:center;border:1px solid rgba(200,162,86,.4)}
.mm .bars{display:inline-flex;align-items:flex-end;gap:2px;height:12px}.mm .bars i{display:block;width:2px;height:4px;background:#c8a256;border-radius:1px}
@media (prefers-reduced-motion:no-preference){.mm.on .bars i{animation:mmeq .9s ease-in-out infinite alternate}.mm.on .bars i:nth-child(2){animation-delay:-.3s}.mm.on .bars i:nth-child(3){animation-delay:-.6s}.mm.on .bars i:nth-child(4){animation-delay:-.15s}@keyframes mmeq{from{height:3px}to{height:12px}}}
@media (max-width:600px){.mm{left:50%;right:auto;transform:translateX(-50%)}.mm[hidden]{transform:translate(-50%,12px)}}
.shelfbtn{display:inline-grid;place-items:center;width:34px;height:34px;padding:0;color:#d8d3c8;background:transparent;border:1px solid rgba(200,162,86,.4);border-radius:50%;cursor:pointer;transition:color .3s,border-color .3s}
.shelfbtn:hover,.shelfbtn:focus-visible{color:#f3e7c9;border-color:#c8a256}.mm .shelfbtn{width:32px;height:32px}
.shelf{width:min(560px,100vw);max-height:min(86vh,760px);margin:auto;padding:0;color:#d8d3c8;background:#111214;border:1px solid rgba(200,162,86,.4);border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.6);font:300 16px/1.45 "Josefin Sans",system-ui,sans-serif;overflow:hidden}
.shelf::backdrop{background:rgba(5,5,6,.6);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
.shelf[open]{display:flex;flex-direction:column;animation:shin .35s cubic-bezier(.2,.8,.2,1)}
@keyframes shin{from{opacity:0;transform:translateY(18px)}}
.shelf header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:24px 24px 14px;border-bottom:1px solid rgba(200,162,86,.18)}
.shelf h2{margin:0;font:400 26px/1.1 Limelight,serif;color:#d9b768}.shelf header p{margin:6px 0 0;font-size:14px;color:#9d978c}
.shelf .shx{flex:none;width:34px;height:34px;border-radius:50%;border:1px solid rgba(200,162,86,.4);background:transparent;color:#d8d3c8;font:300 20px/1 system-ui;cursor:pointer}
.shelf ol{list-style:none;margin:0;padding:8px 10px 18px;overflow:auto;overscroll-behavior:contain}
.shelf li button{display:grid;grid-template-columns:58px 1fr auto;align-items:center;gap:14px;width:100%;padding:10px 12px;text-align:left;color:inherit;font:inherit;background:transparent;border:0;border-radius:14px;cursor:pointer;transition:background .25s}
.shelf li button:hover,.shelf li button:focus-visible{background:rgba(200,162,86,.07)}.shelf li button:focus-visible{outline:2px solid #c8a256;outline-offset:-2px}
.shelf li button[aria-current="true"]{background:rgba(200,162,86,.1);box-shadow:inset 0 0 0 1px rgba(200,162,86,.35)}
.shelf .sv{width:58px;height:58px;display:block}
.shelf .st{display:block;font:400 17px/1.2 Limelight,serif;color:#eadcb8}.shelf .sa{display:block;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#a39d91;margin-top:3px}
.shelf .sn{display:block;font-size:14px;color:#8f897e;margin-top:5px}.shelf .sy{font-size:13px;letter-spacing:.16em;color:#c8a256;align-self:start;padding-top:3px}
.shelf .sv .disc{transform-origin:29px 29px;transform-box:view-box}
@media (prefers-reduced-motion:no-preference){.shelf li button[aria-current="true"] .disc{animation:shspin 1.8s linear infinite}@keyframes shspin{to{transform:rotate(360deg)}}}
@media (max-width:600px){.shelf{width:100vw;max-width:100vw;margin:auto 0 0;border-radius:22px 22px 0 0;border-bottom:0;max-height:88vh}.shelf[open]{animation-name:shup}@keyframes shup{from{transform:translateY(40%)}}}`;
document.head.appendChild(css);
const mm = document.createElement('div'); mm.className = 'mm'; mm.setAttribute('data-persist', ''); mm.hidden = true;
mm.innerHTML = '<button type="button" class="mm-play"><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="mm-t"></span><span class="mm-y"></span></button>'
  + '<button type="button" class="mm-skip" aria-label="Next record" title="Next record"><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M1.5 1.6v8.8L8 6z" fill="currentColor"/><rect x="8.6" y="1.6" width="1.7" height="8.8" rx=".5" fill="currentColor"/></svg></button>' + SHELFBTN;
document.body.appendChild(mm);

const shelf = document.createElement('dialog'); shelf.className = 'shelf'; shelf.setAttribute('data-persist', ''); shelf.setAttribute('aria-labelledby', 'shelf-h');
const sleeve = c => `<svg class="sv" viewBox="0 0 58 58" aria-hidden="true"><rect x="1" y="1" width="56" height="56" rx="3" fill="#cdb58a"/><rect x="1" y="1" width="56" height="56" rx="3" fill="none" stroke="#8c7347" stroke-width=".8"/>`
  + `<g class="disc"><circle cx="29" cy="29" r="21" fill="#0c0c0d"/><circle cx="29" cy="29" r="16" fill="none" stroke="#222" stroke-width=".6"/><circle cx="29" cy="29" r="12" fill="none" stroke="#222" stroke-width=".6"/><circle cx="29" cy="29" r="8" fill="${c}"/><path d="M24 29h10" stroke="#000" stroke-opacity=".35" stroke-width=".8"/><circle cx="29" cy="29" r="1.1" fill="#ddd"/></g>`
  + `<path d="M29 29m-22.5 0a22.5 22.5 0 1 0 45 0a22.5 22.5 0 1 0-45 0" fill="none" stroke="#8c7347" stroke-opacity=".5" stroke-width=".6"/></svg>`;
shelf.innerHTML = '<header><div><h2 id="shelf-h">The record shelf</h2><p>Eleven 78s from 1927 to 1943. Choose one to put it on.</p></div><button type="button" class="shx" aria-label="Close">\u00d7</button></header><ol>'
  + T.map((t, i) => `<li><button type="button" data-i="${i}">${sleeve(NOTE[t[0]][1])}<span><span class="st">${t[1]}</span><span class="sa">${NOTE[t[0]][2]}</span><span class="sn">${NOTE[t[0]][0]}</span></span><span class="sy">${t[2]}</span></button></li>`).join('') + '</ol>';
document.body.appendChild(shelf);
R.add.call(shelf, 'click', e => {
  if (e.target === shelf || e.target.closest('.shx')) return shelf.close();
  const b = e.target.closest('button[data-i]'); if (b) { pick(+b.dataset.i); }
});
function sync(newTrack = false) {
  const t = T[ti], label = (on ? 'Pause ' : 'Play ') + t[1] + ', ' + t[2];
  document.querySelectorAll('.music').forEach(b => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Pause music' : 'Play music'); b.title = on ? 'Pause music' : 'Play music'; });
  document.querySelectorAll('.hear').forEach(h => { h.setAttribute('aria-pressed', on); h.setAttribute('aria-label', label); const x = h.querySelector('.ht'), y = h.querySelector('.hy'); if (x) x.textContent = t[1]; if (y) y.textContent = t[2]; });
  document.querySelectorAll('.skip').forEach(k => { k.hidden = !on; });
  const now = document.querySelector('.credit .now'); if (now) now.textContent = (on ? 'Now playing ' : 'Up next: ') + t[1] + ', ' + t[3] + ', ' + t[2] + '.';
  document.documentElement.classList.toggle('playing', on);
  if (document.querySelector('[data-deck]')) { window.deckLabel && window.deckLabel(t); window.deckSync && window.deckSync(on, newTrack); }
  mm.querySelector('.mm-t').textContent = t[1]; mm.querySelector('.mm-y').textContent = t[2];
  mm.querySelector('.mm-play').setAttribute('aria-label', label); mm.querySelector('.mm-play').setAttribute('aria-pressed', on);
  shelf.querySelectorAll('button[data-i]').forEach(b => b.setAttribute('aria-current', String(+b.dataset.i === ti && on)));
  mm.classList.toggle('on', on); mm.hidden = !started || !!document.querySelector('.top .music');
  media();
}
R.add.call(document, 'click', e => {
  if (e.target.closest && e.target.closest('.shelfbtn')) { shelf.showModal(); shelf.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' }); return; }
  const el = e.target.closest && e.target.closest('.music,.hear,.mm-play,.skip,.mm-skip'); if (!el) return;
  if (el.matches('.skip,.mm-skip')) skip(); else toggle();
});
// the lock screen and Control Center: title, label, play, pause, next and previous record
const MS = 'mediaSession' in navigator ? navigator.mediaSession : null;
let msTrack = -1;
function pos() { if (!MS || !MS.setPositionState || !isFinite(a.duration) || !a.duration) return; try { MS.setPositionState({ duration: a.duration, playbackRate: 1, position: Math.min(a.currentTime || 0, a.duration) }); } catch (e) {} }
function media() {
  if (!MS) return;
  if (msTrack !== ti && typeof MediaMetadata === 'function') {
    msTrack = ti; const t = T[ti];
    MS.metadata = new MediaMetadata({ title: t[1], artist: NOTE[t[0]][2], album: t[2] + ', from the Interstices record shelf', artwork: [{ src: '/img/records/' + t[0] + '.jpg', sizes: '512x512', type: 'image/jpeg' }] });
  }
  MS.playbackState = on ? 'playing' : started ? 'paused' : 'none';
}
if (MS) {
  const h = (k, f) => { try { MS.setActionHandler(k, f); } catch (e) {} };
  h('play', () => { if (!on) toggle(); });
  h('pause', () => { if (on) toggle(); });
  h('stop', () => { if (on) toggle(); });
  h('nexttrack', () => go(ti + 1, true));
  h('previoustrack', () => prev());
  h('seekto', d => { if (d.seekTime != null) { a.currentTime = d.seekTime; pos(); } });
  a.addEventListener('loadedmetadata', pos); a.addEventListener('seeked', pos);
}
R.add.call(document, 'page:load', () => sync());
window.__music = { audio: a, sync: () => sync(), tracks: T, get index() { return ti; }, get on() { return on; } };
sync();
