// The owner's private page of visit counts. Sign-in by email code; the numbers come from public.site_stats, which only answers the owner.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const sb = createClient("https://evvniyinywrykaquckjn.supabase.co", "sb_publishable_7Xfzkwx8HqSgG5x2myQWjw_7CPJQy-y", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
const $ = s => document.querySelector(s);
const NAMES = { '/': 'Home', '/#apps': 'Apps', '/#name': 'The name', '/#contact': 'Contact', '/3d-ortho/': '3D Ortho', '/actin/': 'Actin', '/shared-countdowns/': 'Shared Countdowns', '/ortho/': 'Ortho', '/ortho/proximal-humerus/': 'Ortho › Proximal humerus', '/ortho/shoulder-approaches/': 'Ortho › Shoulder approaches', '/ortho/elbow-fractures/': 'Ortho › Elbow fractures', '/ortho/distal-radius/': 'Ortho › Distal radius' };
const label = p => NAMES[p] || p.replace(/\.html$/, '').split('/').filter(Boolean).map((x, i, a) => NAMES['/' + x + '/'] || x).join(' › ');
let email = '', days = 30;

function show(step) { document.querySelectorAll('[data-step]').forEach(el => el.hidden = el.dataset.step !== step); document.querySelector(`[data-step="${step}"] input`)?.focus(); }
function err(step, msg) { const e = $(`[data-step="${step}"] .err`); e.textContent = msg || ''; e.hidden = !msg; }
const fmt = n => n.toLocaleString('en-GB');
const day = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function list(el, rows, key, name) {
  el.innerHTML = '';
  if (!rows.length) { el.innerHTML = '<li class="empty">Nothing yet</li>'; return; }
  const max = Math.max(...rows.map(r => r.n));
  rows.forEach(r => { const li = document.createElement('li'); li.innerHTML = '<i></i><span></span><b></b>'; li.querySelector('i').style.width = (100 * r.n / max) + '%'; li.querySelector('span').textContent = name(r[key]); li.querySelector('b').textContent = fmt(r.n); el.append(li); });
}
function chart(rows) {
  const svg = $('.bars'), W = rows.length * 10, max = Math.max(1, ...rows.map(r => r.n));
  svg.setAttribute('viewBox', `0 0 ${W} 100`);
  svg.innerHTML = rows.map((r, i) => { const h = r.n ? Math.max(2, 96 * r.n / max) : 1.5; return `<rect class="bar${r.n ? '' : ' zero'}" x="${i * 10 + 1.5}" y="${100 - h}" width="7" height="${h}" rx="1.5"><title>${day(r.day)}: ${r.n}</title></rect>`; }).join('');
  $('.a0').textContent = rows.length ? day(rows[0].day) : ''; $('.a1').textContent = rows.length ? day(rows[rows.length - 1].day) : '';
}
async function load() {
  const { data, error } = await sb.rpc('site_stats', { p_days: days });
  if (error) { show(error.code === '42501' ? 'denied' : 'email'); return; }
  $('.n-today').textContent = fmt(data.today); $('.n-total').textContent = fmt(data.total); $('.l-total').textContent = `Last ${days} days`;
  $('.n-avg').textContent = fmt(Math.round(data.total / days * 10) / 10);
  chart(data.days); list($('.pages'), data.pages, 'path', label); list($('.refs'), data.refs, 'ref', r => r);
  show('stats');
}
async function refresh() {
  const { data: { session } } = await sb.auth.getSession();
  $('.who').hidden = !session;
  if (!session) { show('email'); return; }
  $('.who span').textContent = session.user.email;
  load();
}
$('[data-step="email"] form').addEventListener('submit', async e => {
  e.preventDefault(); err('email'); const b = e.submitter; b.disabled = true;
  email = $('#st-email').value.trim().toLowerCase();
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  b.disabled = false;
  if (error) { err('email', error.status === 429 ? 'Too many codes asked for. Wait a few minutes and try again.' : "The code couldn't be sent to that address."); return; }
  $('.sent-to').textContent = email; $('#st-code').value = ''; show('code');
});
$('[data-step="code"] form').addEventListener('submit', async e => {
  e.preventDefault(); err('code'); const b = e.submitter; b.disabled = true;
  const { error } = await sb.auth.verifyOtp({ email, token: $('#st-code').value.replace(/\D/g, ''), type: 'email' });
  b.disabled = false;
  if (error) { err('code', "That code didn't work. Check it, or ask for a new one."); return; }
  refresh();
});
$('.other').addEventListener('click', () => show('email'));
$('.signout').addEventListener('click', async () => { await sb.auth.signOut(); refresh(); });
document.querySelectorAll('.range button').forEach(b => b.addEventListener('click', () => { days = +b.dataset.d; document.querySelectorAll('.range button').forEach(x => x.setAttribute('aria-pressed', x === b)); load(); }));
refresh();
