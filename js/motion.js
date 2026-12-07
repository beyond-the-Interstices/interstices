// Motion for the Interstices home page. Content is fully visible without this script;
// it only adds the choreography, and does nothing when reduced motion is requested.
{
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    document.documentElement.classList.add('js');

    // Letters of the wordmark rise one by one and are gilded in turn
    const word = document.querySelector('.hero .mark > span');
    if (word) {
      const text = word.textContent;
      word.textContent = '';
      [...text].forEach((c, i) => {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--i', i);
        s.textContent = c;
        word.appendChild(s);
      });
    }

    // Gold flakes drifting through the hero, and a light that follows the pointer
    const hero = document.querySelector('.hero');
    if (hero) {
      const dust = document.createElement('div');
      dust.className = 'dust';
      dust.setAttribute('aria-hidden', 'true');
      let seed = 11;
      const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 28; i++) {
        const f = document.createElement('i');
        f.style.cssText = `--x:${(rnd() * 100).toFixed(1)}%;--s:${(3 + rnd() * 6).toFixed(1)}px;--t:${(14 + rnd() * 16).toFixed(1)}s;--d:${(-rnd() * 26).toFixed(1)}s;--dx:${(rnd() * 80 - 40).toFixed(0)}px`;
        dust.appendChild(f);
      }
      hero.prepend(dust);
      if (window.matchMedia('(pointer: fine)').matches) {
        const glint = document.createElement('div');
        glint.className = 'glint';
        glint.setAttribute('aria-hidden', 'true');
        hero.prepend(glint);
        hero.addEventListener('pointermove', e => {
          const r = hero.getBoundingClientRect();
          glint.style.setProperty('--gx', (e.clientX - r.left) + 'px');
          glint.style.setProperty('--gy', (e.clientY - r.top) + 'px');
        });
      }
    }

    // The machine's layers shift with the pointer, nearest gears the most
    const mech = document.querySelector('.mech');
    if (mech && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', e => {
        mech.style.setProperty('--mx', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        mech.style.setProperty('--my', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      }, { passive: true });
    }

    // Scroll reveals
    const targets = [
      ...document.querySelectorAll('.apps h2, .panel h2, .card, .panel, footer svg, .screen, .plate')
    ];
    if (window.matchMedia('(max-width: 820px)').matches) targets.push(...document.querySelectorAll('.leafp'));
    targets.forEach(el => el.setAttribute('data-r', ''));
    document.querySelectorAll('.screen').forEach(el => el.removeAttribute('data-r'));
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(el => io.observe(el));

    // Eggshell bands drift slower than the page
    const par = [...document.querySelectorAll('.band, .shell')];
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const vh = window.innerHeight;
        par.forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.bottom > 0 && r.top < vh) el.style.setProperty('--py', ((r.top - vh / 2) * -0.15).toFixed(1) + 'px');
        });
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
}
