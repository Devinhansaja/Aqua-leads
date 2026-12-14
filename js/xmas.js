/* Aqua Leads — Christmas theme (snow, Santa's sleigh, Santa hat, greeting).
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
    .xm-sleigh { position: fixed; top: 92px; left: 0; z-index: 46; width: ${small ? 190 : 300}px; pointer-events: none;
      transform: translateX(-120%); animation: xmFly ${small ? 13 : 18}s linear 2.5s infinite; filter: drop-shadow(0 8px 18px rgba(0,0,0,.35)); }
    .xm-sleigh svg { display: block; width: 100%; height: auto; animation: xmBob 1.6s ease-in-out infinite; }
    .xm-sleigh .xm-legs { transform-box: fill-box; transform-origin: top; animation: xmGallop .5s ease-in-out infinite alternate; }
    .xm-sleigh .xm-wave { transform-box: fill-box; transform-origin: 0% 100%; animation: xmWave .7s ease-in-out infinite alternate; }
    @keyframes xmFly { 0% { transform: translateX(-120%) } 55% { transform: translateX(calc(100vw + 20%)) } 100% { transform: translateX(calc(100vw + 20%)) } }
    @keyframes xmBob { 50% { transform: translateY(-9px) rotate(-1.5deg) } }
    @keyframes xmGallop { to { transform: rotate(14deg) } }
    @keyframes xmWave { to { transform: rotate(-22deg) } }

    .xm-hat { position: absolute; left: -9px; top: -13px; width: 26px; height: auto; transform: rotate(-18deg); pointer-events: none; }
    .nav__logo { position: relative; }

    .xm-card { position: fixed; left: 20px; bottom: 22px; z-index: 44; display: flex; align-items: center; gap: 12px;
      max-width: calc(100vw - 110px); padding: 10px 40px 10px 10px; border-radius: 999px;
      background: linear-gradient(120deg, #b3122a, #d62839); color: #fff; box-shadow: 0 18px 40px -14px rgba(179,18,42,.7);
      font: 600 14px/1.3 Manrope, system-ui, sans-serif; text-decoration: none;
      animation: xmIn .8s cubic-bezier(.2,.8,.2,1) 1.2s both; }
    .xm-card svg { flex: none; width: 46px; height: 46px; border-radius: 50%; background: #fbe3cf; }
    .xm-card small { display: block; font-weight: 500; font-size: 12px; opacity: .85; }
    .xm-card b { font-family: Fraunces, serif; font-weight: 500; font-size: 17px; letter-spacing: -.01em; }
    .xm-close { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); width: 26px; height: 26px; border: 0; border-radius: 50%;
      background: rgba(255,255,255,.18); color: #fff; font-size: 16px; line-height: 1; cursor: pointer; }
    .xm-close:hover { background: rgba(255,255,255,.32); }
    @keyframes xmIn { from { opacity: 0; transform: translateY(30px) scale(.9) } }
    @media (max-width: 767px) { .xm-card { left: 12px; bottom: 16px; font-size: 13px; } .xm-card b { font-size: 15px; } .xm-card svg { width: 40px; height: 40px; } }
    @media (prefers-reduced-motion: reduce) { .xm-card { animation: none; } }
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

  /* ---------- Santa's sleigh flying across the top ---------- */
  if (!reduce) {
    const s = add(h('div', 'xm-sleigh', `
      <svg viewBox="0 0 400 140" aria-hidden="true">
        <g fill="none" stroke="#f2d27a" stroke-width="2.2" stroke-dasharray="1 7" stroke-linecap="round" opacity=".8">
          <path d="M8 96 C 30 92, 46 100, 66 94"/><path d="M0 112 C 24 108, 44 116, 70 108"/>
        </g>
        <!-- reindeer -->
        <g>
          <g class="xm-legs" stroke="#6b4329" stroke-width="5.5" stroke-linecap="round">
            <path d="M352 72 l12 15"/><path d="M342 74 l4 18"/><path d="M308 72 l-15 10"/><path d="M318 75 l-6 17"/>
          </g>
          <ellipse cx="330" cy="64" rx="33" ry="14" fill="#8b5a3c"/>
          <ellipse cx="327" cy="69" rx="22" ry="7" fill="#c89670"/>
          <path d="M297 58 q-10 -6 -12 2" stroke="#8b5a3c" stroke-width="5" stroke-linecap="round" fill="none"/>
          <path d="M354 58 l15 -20" stroke="#8b5a3c" stroke-width="11" stroke-linecap="round"/>
          <ellipse cx="376" cy="35" rx="13" ry="9" fill="#8b5a3c"/>
          <path d="M364 28 l-6 -5" stroke="#8b5a3c" stroke-width="5" stroke-linecap="round"/>
          <g stroke="#5c3a22" stroke-width="2.6" stroke-linecap="round" fill="none">
            <path d="M370 27 l-5 -16 M367 18 l-8 -5 M366 13 l-2 -7"/><path d="M378 26 l4 -15 M380 18 l8 -5 M381 13 l5 -6"/>
          </g>
          <circle cx="377" cy="32" r="1.8" fill="#1c1c1c"/>
          <circle cx="389" cy="37" r="4.6" fill="#e63946"/><circle cx="388" cy="35.6" r="1.4" fill="#fff" opacity=".8"/>
          <path d="M352 52 q4 8 0 16" stroke="#c1121f" stroke-width="5" fill="none"/>
          <circle cx="354" cy="60" r="3" fill="#f2c14e"/>
        </g>
        <!-- reins -->
        <path d="M206 64 Q 262 84 300 60" stroke="#f2c14e" stroke-width="2.2" fill="none"/>
        <path d="M188 52 Q 250 40 352 60" stroke="#7a1010" stroke-width="1.6" fill="none"/>
        <!-- gift sack + presents -->
        <path d="M84 70 q-6 -34 22 -38 q30 2 22 38 z" fill="#7b4a2a"/>
        <path d="M100 33 q6 -6 12 0" stroke="#5a341c" stroke-width="3" fill="none"/>
        <rect x="118" y="44" width="20" height="18" rx="2" fill="#2a9d8f"/><rect x="126" y="44" width="4" height="18" fill="#f2c14e"/>
        <rect x="96" y="50" width="16" height="14" rx="2" fill="#f2c14e"/><rect x="102" y="50" width="4" height="14" fill="#c1121f"/>
        <!-- Santa -->
        <g>
          <path d="M138 70 q0 -36 26 -36 q26 0 26 36 z" fill="#d62828"/>
          <rect x="140" y="58" width="48" height="6" fill="#1d1d1d"/><rect x="159" y="57" width="9" height="8" rx="1.5" fill="#f2c14e"/>
          <g class="xm-wave"><path d="M184 46 l16 -18" stroke="#d62828" stroke-width="8" stroke-linecap="round"/><circle cx="202" cy="26" r="5" fill="#fff"/></g>
          <circle cx="164" cy="27" r="11" fill="#f6cba5"/>
          <path d="M152 28 q12 26 24 0 q-6 5 -12 4 q-6 1 -12 -4z" fill="#fff"/>
          <path d="M158 31 q6 4 12 0" stroke="#e9e9e9" stroke-width="2" fill="none"/>
          <circle cx="160" cy="25" r="1.5" fill="#222"/><circle cx="168" cy="25" r="1.5" fill="#222"/>
          <circle cx="164" cy="29" r="2.2" fill="#e8907a"/>
          <path d="M152 19 q10 -22 28 -10 q6 6 6 16 l-6 -6 z" fill="#d62828"/>
          <circle cx="186" cy="26" r="4" fill="#fff"/>
          <rect x="150" y="16" width="28" height="6" rx="3" fill="#fff"/>
        </g>
        <!-- sleigh -->
        <path d="M72 66 h128 q16 0 20 -24 q12 2 10 16 q-4 38 -48 38 h-96 q-18 0 -18 -14 z" fill="#c1121f"/>
        <path d="M80 74 h120" stroke="#f2c14e" stroke-width="3" stroke-linecap="round"/>
        <path d="M86 96 v14 M176 96 v14" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/>
        <path d="M60 112 h150 q22 0 30 -18" stroke="#f2c14e" stroke-width="5" fill="none" stroke-linecap="round"/>
      </svg>`));
    s.setAttribute('aria-hidden', 'true');
  }

  /* ---------- Santa hat on the logo ---------- */
  const logo = document.querySelector('.nav__logo');
  if (logo) {
    const hat = h('span', '', `<svg class="xm-hat" viewBox="0 0 40 34" aria-hidden="true">
      <path d="M4 26 Q 10 2 30 6 Q 36 12 35 22 L 28 16 Z" fill="#d62828"/>
      <circle cx="35" cy="23" r="4" fill="#fff"/><rect x="1" y="23" width="30" height="8" rx="4" fill="#fff"/></svg>`).firstElementChild;
    add(hat, logo);
  }

  /* ---------- greeting card (closeable, stays closed for this visit) ---------- */
  let closed = false;
  try { closed = sessionStorage.getItem('xm-closed') === '1'; } catch (e) { /* private mode */ }
  if (!closed) {
    const year = new Date().getFullYear() + 1;
    const card = add(h('div', 'xm-card', `
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M6 22 q8 -20 30 -14 q6 6 6 14 z" fill="#d62828"/><circle cx="42" cy="22" r="4" fill="#fff"/>
        <rect x="5" y="19" width="34" height="7" rx="3.5" fill="#fff"/>
        <circle cx="18" cy="31" r="1.8" fill="#222"/><circle cx="28" cy="31" r="1.8" fill="#222"/>
        <path d="M8 34 q16 22 32 0 q-8 6 -16 5 q-8 1 -16 -5z" fill="#fff"/><circle cx="23" cy="35" r="2.6" fill="#e8907a"/>
      </svg>
      <span><b>Merry Christmas!</b><small>&amp; a Happy ${year} from Aqua Leads</small></span>
      <button class="xm-close" type="button" aria-label="Close Christmas greeting">×</button>`));
    card.setAttribute('role', 'status');
    card.querySelector('.xm-close').addEventListener('click', () => {
      card.remove();
      try { sessionStorage.setItem('xm-closed', '1'); } catch (e) { /* ignore */ }
    });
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
