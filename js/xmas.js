/* Aqua Leads — Christmas theme (snow, Santa's sleigh, Santa hat on the logo).
   Runs only in December (the visitor's local time) and removes itself at
   midnight on 31 December, so it comes back on its own every year.
   Preview any time with ?xmas=1, turn off with ?xmas=0.
   Everything lives in this one file: delete the <script> tag to drop it. */
(function () {
  'use strict';
  const flag = new URLSearchParams(location.search).get('xmas');
  const inSeason = () => new Date().getMonth() === 11; // December
  if (flag === '0' || (flag !== '1' && !inSeason())) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = window.innerWidth < 768;
  const nodes = [];
  const add = (el, parent = document.body) => { parent.appendChild(el); nodes.push(el); return el; };
  const h = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html) el.innerHTML = html; return el; };

  /* ---------- styles ---------- */
  add(h('style', '', `
    .xm-snow { position: fixed; inset: 0; z-index: 45; pointer-events: none; }
    .xm-sleigh { position: absolute; top: 40%; left: 0; z-index: 1; width: ${small ? 110 : 170}px; pointer-events: none;
      transform: translateX(-120%); animation: xmFly ${small ? 11 : 16}s linear 1.5s infinite; filter: drop-shadow(0 8px 14px rgba(0,0,0,.35)); }
    .xm-sleigh img { display: block; width: 100%; height: auto; animation: xmBob 1.6s ease-in-out infinite; }
    @keyframes xmFly { 0% { transform: translateX(-120%) } 55% { transform: translateX(calc(100vw + 20%)) } 100% { transform: translateX(calc(100vw + 20%)) } }
    @keyframes xmBob { 50% { transform: translateY(-9px) rotate(-1.5deg) } }

    .xm-hat { position: absolute; left: -9px; top: -13px; width: 26px; height: auto; transform: rotate(-18deg); pointer-events: none; }
    .nav__logo { position: relative; }

    .xm-credit { flex-basis: 100%; margin-top: 10px; font-size: 11.5px; line-height: 1.5; opacity: .6; }
    .xm-credit a { text-decoration: underline; text-underline-offset: 2px; }
  `), document.head);

  /* ---------- snow ---------- */
  if (!reduce) {
    const c = add(h('canvas', 'xm-snow'));
    c.setAttribute('aria-hidden', 'true');
    const ctx = c.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W, H, flakes = [];
    const resize = () => { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize(); addEventListener('resize', resize);
    const count = small ? 45 : 110;
    const flake = (top) => ({ x: Math.random() * W, y: top ? -10 : Math.random() * H, r: Math.random() * 2.4 + .8,
      vy: Math.random() * .6 + .35, vx: Math.random() * .4 - .2, sway: Math.random() * Math.PI * 2, o: Math.random() * .5 + .45 });
    for (let i = 0; i < count; i++) flakes.push(flake(false));
    let running = true, last = performance.now();
    const tick = (now) => {
      if (!c.isConnected) return;
      const dt = Math.min((now - last) / 16.7, 3); last = now;
      if (running) {
        ctx.clearRect(0, 0, W, H);
        // white flakes with a soft teal rim, so they also show on the light sections
        ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(3, 33, 30, .28)'; ctx.lineWidth = .8;
        for (const f of flakes) {
          f.sway += .02 * dt; f.y += f.vy * dt * (f.r * .45 + .6); f.x += (f.vx + Math.sin(f.sway) * .35) * dt;
          if (f.y > H + 10 || f.x < -10 || f.x > W + 10) Object.assign(f, flake(true));
          ctx.globalAlpha = f.o; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); ctx.stroke();
        }
      }
      requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', () => { running = !document.hidden; last = performance.now(); });
    requestAnimationFrame(tick);
  }

  /* ---------- Santa's sleigh flying across the top ----------
     Animated render of the 3D model "Stylized Christmas Characters & Santa's
     Sleigh" by WillowBoxArt (CC BY 4.0): the credit is added to the footer below. */
  // It flies inside the page's top section, under the text layer, so it passes behind the headline.
  const hero = document.querySelector('.hero, .page-hero');
  if (!reduce && hero) {
    const s = h('div', 'xm-sleigh', '<img src="images/xmas/santa-sleigh.webp" alt="" width="480" height="216" decoding="async" />');
    s.setAttribute('aria-hidden', 'true');
    const bg = hero.querySelector('.hero__media, .page-hero__bg');
    add(s, hero);
    if (bg) bg.after(s); // before the text in the DOM: drawn under it
    const title = hero.querySelector('h1');
    const place = () => {
      if (!title) return;
      const top = title.getBoundingClientRect().top - hero.getBoundingClientRect().top;
      s.style.top = Math.max(0, top + title.offsetHeight * 0.5 - s.offsetHeight * 0.55) + 'px';
    };
    place();
    s.querySelector('img').addEventListener('load', place);
    addEventListener('resize', place);
    document.fonts && document.fonts.ready.then(place);
  }

  /* ---------- Santa hat on the logo ---------- */
  const logo = document.querySelector('.nav__logo');
  if (logo) {
    const hat = h('span', '', `<svg class="xm-hat" viewBox="0 0 40 34" aria-hidden="true">
      <path d="M4 26 Q 10 2 30 6 Q 36 12 35 22 L 28 16 Z" fill="#d62828"/>
      <circle cx="35" cy="23" r="4" fill="#fff"/><rect x="1" y="23" width="30" height="8" rx="4" fill="#fff"/></svg>`).firstElementChild;
    add(hat, logo);
  }

  /* ---------- credit the licence asks for, wherever the sleigh picture is shown ---------- */
  const foot = document.querySelector('.footer__bottom') || document.querySelector('footer');
  if (foot) {
    add(h('p', 'xm-credit', 'Santa&rsquo;s sleigh made from the 3D model '
      + '<a href="https://sketchfab.com/3d-models/stylized-christmas-characters-santas-sleigh-516e18053eb540839a9d9a1a6b721b81" target="_blank" rel="noopener">Stylized Christmas Characters &amp; Santa&rsquo;s Sleigh</a> by '
      + '<a href="https://sketchfab.com/willowboxart" target="_blank" rel="noopener">WillowBoxArt</a>, licensed under '
      + '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.'), foot);
  }

  /* ---------- switch off at midnight on 31 December, even if the page is open ---------- */
  if (flag !== '1') {
    const timer = setInterval(() => {
      if (inSeason()) return;
      clearInterval(timer);
      nodes.forEach((n) => n.remove());
    }, 60 * 1000);
  }
})();
