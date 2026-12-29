// The introduction's drawing of the escapement, moved with the same motion as the 3D piece above the name.
import { state, SPRING, springAngle } from './escapement.js?v=202612291439';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const speed = new URLSearchParams(location.search).get('speed') || 'calm';

document.querySelectorAll('[data-escape2d]').forEach(el => {
  const esc = el.querySelector('#e2-esc'), fork = el.querySelector('#e2-fork'), bal = el.querySelector('#e2-bal'), hs = el.querySelector('#e2-hs'), light = el.querySelector('#e2wheel');
  const n = SPRING.turns * 24;
  const draw = t => {
    const { th, phi, psi } = state(t, speed, reduce);
    esc.setAttribute('transform', `rotate(${psi.toFixed(3)})`);
    light.setAttribute('gradientTransform', `rotate(${(-psi).toFixed(3)})`); // the light stays put while the wheel turns under it
    fork.setAttribute('transform', `rotate(${phi.toFixed(3)})`);
    bal.setAttribute('transform', `rotate(${th.toFixed(2)})`);
    let d = '', px = 0, py = 0; // a smooth curve through the middles of short steps
    for (let i = 0; i <= n; i++) {
      const f = i / n, a = springAngle(f, th), r = SPRING.r0 + (SPRING.r1 - SPRING.r0) * f;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      d += !i ? `M${x.toFixed(2)} ${y.toFixed(2)}` : i === n ? `Q${px.toFixed(2)} ${py.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}` : i > 1 ? `Q${px.toFixed(2)} ${py.toFixed(2)} ${((px + x) / 2).toFixed(2)} ${((py + y) / 2).toFixed(2)}` : '';
      px = x; py = y;
    }
    hs.setAttribute('d', d);
  };
  draw(0);
  if (reduce) return;
  let on = false, t0 = performance.now();
  const sc = el.closest('.scene');
  const loop = now => { if (!on) return; if (!sc || sc.style.visibility !== 'hidden') draw((now - t0) / 1000); requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(loop); }).observe(el);
});
