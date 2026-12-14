// Aqua Leads — interactions
(() => {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');

  // Solid nav after scrolling past the top
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  links.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

  // "Shop" dropdown: opens on hover (desktop) or tap
  document.querySelectorAll('.nav__drop').forEach((drop) => {
    const btn = drop.querySelector('.nav__dropbtn');
    btn.addEventListener('click', () => {
      const open = !drop.classList.contains('is-open');
      drop.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!drop.contains(e.target)) { drop.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }
    });
  });

  // Reveal on scroll, with a small stagger for siblings
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
        el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 6) * 70}ms`;
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-in'));
  }

  document.getElementById('year').textContent = new Date().getFullYear();

  /* Background videos (free Pexels clips, no attribution required),
     stored in /videos.  <div data-bgvideo='{"720":"videos/x-720.mp4","1080":"...","2160":"..."}'>
     Picks 720p / 1080p / 4K for the screen + connection, loads only when
     near the viewport, pauses off-screen, and is skipped for reduced motion
     or data-saver. The image underneath stays as the poster/fallback.
     Other scripts can swap a video with window.AquaLeadsVideo(holder, sources). */
  const conn = navigator.connection || {};
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const videoOK = !reduce && !conn.saveData;
  const slow = /2g|3g/.test(conn.effectiveType || '');
  const phone = window.innerWidth < 768;
  const px = Math.max(window.innerWidth, window.innerHeight * 16 / 9) * Math.min(window.devicePixelRatio || 1, 2);
  const pick = (s) => {
    if (slow || phone) return s['720'] || s['1080'];
    if (px > 2600 && s['2160']) return s['2160'];
    if (px > 1100 && s['1080']) return s['1080'];
    return s['720'] || s['1080'];
  };
  const makeVideo = (cls) => {
    const v = document.createElement('video');
    v.className = cls;
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.addEventListener('playing', () => v.classList.add('is-in'));
    return v;
  };

  function mountBgVideo(holder) {
    if (holder._bg) return holder._bg;
    const v = makeVideo('bgvideo');
    holder.appendChild(v);
    const state = { v, src: null, visible: false, loaded: null };
    const sync = () => {
      if (!state.src) return;
      const want = pick(state.src);
      if (state.visible) {
        if (state.loaded !== want) {
          v.classList.remove('is-in');
          v.src = want;
          state.loaded = want;
        }
        v.play().catch(() => {});
      } else if (state.loaded) v.pause();
    };
    state.set = (src) => { state.src = src; sync(); };
    new IntersectionObserver(([e]) => { state.visible = e.isIntersecting; sync(); }, { rootMargin: '200px 0px' }).observe(holder);
    holder._bg = state;
    return state;
  }

  window.AquaLeadsVideo = (holder, src) => {
    if (!videoOK || !holder) return;
    holder.dataset.bgvideo = JSON.stringify(src);
    mountBgVideo(holder).set(src);
  };

  if (videoOK) {
    document.querySelectorAll('[data-bgvideo]').forEach((holder) => {
      try { mountBgVideo(holder).set(JSON.parse(holder.dataset.bgvideo)); } catch (e) { /* bad JSON: keep the image */ }
    });

    // Hover previews on cards: <a data-hovervideo="videos/x-720.mp4">
    if (window.matchMedia('(hover: hover)').matches) {
      document.querySelectorAll('[data-hovervideo]').forEach((card) => {
        let v = null;
        card.addEventListener('mouseenter', () => {
          if (!v) {
            v = makeVideo('hovervideo');
            v.preload = 'auto';
            v.src = card.dataset.hovervideo;
            (card.querySelector('[data-hoverslot]') || card).appendChild(v);
          }
          v.play().catch(() => {});
        });
        card.addEventListener('mouseleave', () => { if (v) { v.pause(); v.classList.remove('is-in'); } });
      });
    }
  }
})();
