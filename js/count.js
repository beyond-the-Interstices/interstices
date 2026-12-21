// Visit counts without cookies: adds one to a daily total for the page (and the site that linked here, if any).
// Nothing about the visitor is sent or kept: no identifier, no cookie, no device. Skipped when the browser asks not to be tracked.
(() => {
  if (navigator.doNotTrack === '1' || !/interstices\.ae$/.test(location.hostname)) return;
  const URL_ = 'https://evvniyinywrykaquckjn.supabase.co/rest/v1/rpc/count_view';
  const KEY = 'sb_publishable_7Xfzkwx8HqSgG5x2myQWjw_7CPJQy-y';
  let ref = '';
  if (!window.__navCount) try { const r = new URL(document.referrer); if (r.hostname && !/interstices\.ae$/.test(r.hostname)) ref = r.hostname.replace(/^www\./, ''); } catch {}
  let last = '';
  const send = () => {
    const page = location.pathname.replace(/index\.html$/, '') + (location.hash && /^#[a-z-]+$/.test(location.hash) ? location.hash : '');
    if (page === last) return; last = page;
    fetch(URL_, { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_path: page.slice(0, 80), p_ref: ref }) }).catch(() => {});
    ref = '';
  };
  send();
  addEventListener('hashchange', send);
})();
