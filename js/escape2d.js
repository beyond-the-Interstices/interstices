// The introduction's drawing of the escapement, moved with the same motion as the 3D piece above the name.
import { state, SPRING, springAngle } from './escapement.js?v=202612100917';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const speed = new URLSearchParams(location.search).get('speed') || 'calm';

document.querySelectorAll('[data-escape2d]').forEach(el => {
  const esc = el.querySelector('#e2-esc'), fork = el.querySelector('#e2-fork'), bal = el.querySelector('#e2-bal'), hs = el.querySelector('#e2-hs');
  const n = SPRING.turns * 40;
  const draw = t => {
    const { th, phi, psi } = state(t, speed, reduce);
    esc.setAttribute('transform', `rotate(${psi.toFixed(3)})`);
    fork.setAttribute('transform', `rotate(${phi.toFixed(3)})`);
    bal.setAttribute('transform', `rotate(${th.toFixed(2)})`);
    let d = '';
    for (let i = 0; i <= n; i++) {
      const f = i / n, a = springAngle(f, th), r = SPRING.r0 + (SPRING.r1 - SPRING.r0) * f;
      d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2);
    }
    hs.setAttribute('d', d);
  };
  draw(0);
  if (reduce) return;
  let on = false, t0 = performance.now();
  const loop = now => { if (!on) return; draw((now - t0) / 1000); requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(loop); }).observe(el);
});
