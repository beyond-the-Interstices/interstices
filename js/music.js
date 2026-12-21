/* The site's music: a playlist of 78s from 1927 to 1943, off until the visitor asks, and it keeps playing from page to
   page (js/nav.js keeps the page alive) until they stop it. Every control on any page is found by its class, so pages
   only need the markup: .music (the switch in the home header), .hear (a record pill), .skip (next record),
   .credit .now (the footer line). On pages without the header switch a small player appears once music has started.
   Uses window.__raw timers so nav.js never stops them when the page changes. */
const R = window.__raw || { setInterval, clearInterval, add: EventTarget.prototype.addEventListener };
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
let ti = 0, on = false, started = false, fade = 0;
const src = i => '/music/' + T[i][0] + '.mp3';
const a = document.getElementById('bgm') || Object.assign(document.createElement('audio'), { id: 'bgm', preload: 'none' });
a.setAttribute('data-persist', ''); if (!a.getAttribute('src')) a.src = src(0); a.volume = 0;
if (!a.isConnected) document.body.appendChild(a);

function ramp(to, done) {
  R.clearInterval(fade);
  fade = R.setInterval(() => { const d = to - a.volume; if (Math.abs(d) < .02) { a.volume = to; R.clearInterval(fade); done && done(); } else a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(d) * .02)); }, 40);
}
function toggle() {
  on = !on;
  if (on) { started = true; a.play().then(() => ramp(.45)).catch(() => { on = false; sync(); }); } else ramp(0, () => a.pause());
  sync();
}
function next(newTrack = true) {
  ti = (ti + 1) % T.length; a.src = src(ti); a.play().catch(() => {}); sync(newTrack);
}
function skip() { R.clearInterval(fade); a.volume = 0; next(); ramp(.45); }
a.addEventListener('ended', () => next());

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
@media (max-width:600px){.mm{left:50%;right:auto;transform:translateX(-50%)}.mm[hidden]{transform:translate(-50%,12px)}}`;
document.head.appendChild(css);
const mm = document.createElement('div'); mm.className = 'mm'; mm.setAttribute('data-persist', ''); mm.hidden = true;
mm.innerHTML = '<button type="button" class="mm-play"><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="mm-t"></span><span class="mm-y"></span></button>'
  + '<button type="button" class="mm-skip" aria-label="Next record" title="Next record"><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M1.5 1.6v8.8L8 6z" fill="currentColor"/><rect x="8.6" y="1.6" width="1.7" height="8.8" rx=".5" fill="currentColor"/></svg></button>';
document.body.appendChild(mm);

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
  mm.classList.toggle('on', on); mm.hidden = !started || !!document.querySelector('.top .music');
}
R.add.call(document, 'click', e => {
  const el = e.target.closest && e.target.closest('.music,.hear,.mm-play,.skip,.mm-skip'); if (!el) return;
  if (el.matches('.skip,.mm-skip')) skip(); else toggle();
});
R.add.call(document, 'page:load', () => sync());
window.__music = { audio: a, sync: () => sync(), tracks: T, get index() { return ti; }, get on() { return on; } };
sync();
