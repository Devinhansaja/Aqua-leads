/* =========================================================
   Aqua Leads — live content from the Aqua Leads API
   (the same backend + admin panel the old site uses)
   ========================================================= */
(() => {
  const API = 'https://aqualeads-project.onrender.com';
  const WHATSAPP = '94762620828';

  /* ---------- helpers ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const qs = (obj) => new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'all')).toString();
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : null);

  // Resolve an image object/string into a URL. Cloudinary images get resized on the fly.
  function imgUrl(src, w = 900) {
    if (!src) return '';
    let p = typeof src === 'string' ? src : (src.path || (src.filename ? `/uploads/${src.filename}` : ''));
    if (!p) return '';
    if (p.startsWith('/')) p = API + p;
    else if (!/^https?:/i.test(p)) p = `${API}/uploads/${p}`;
    if (p.includes('res.cloudinary.com') && p.includes('/upload/') && !p.includes('/upload/c_')) {
      p = p.replace('/upload/', `/upload/c_limit,w_${w},q_auto,f_auto/`);
    }
    return p;
  }
  const firstImg = (item) => item.image || item.frontPic || (item.images && item.images[0]) || null;
  const allImgs = (item) => {
    const list = [];
    if (item.frontPic) list.push(item.frontPic);
    if (item.image) list.push(item.image);
    (item.images || []).forEach((i) => list.push(i));
    return list.filter((i) => imgUrl(i));
  };
  const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  const money = (n, cur = 'LKR') => `${cur} ${Number(n).toLocaleString('en-LK')}`;
  const nice = (s) => String(s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const date = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

  async function getJSON(path) {
    const res = await fetch(API + path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  const listOf = (j) => (Array.isArray(j) ? j : Array.isArray(j?.data) ? j.data : []);

  /* ---------- loading / empty / error states ---------- */
  function skeleton(grid, n = 8) {
    grid.innerHTML = Array.from({ length: n }, () => '<div class="sk"><div class="sk__img"></div><div class="sk__line"></div><div class="sk__line sk__line--short"></div></div>').join('');
  }
  // The API is on a free host that sleeps; tell visitors why the first load is slow.
  function wakeNotice(holder) {
    const t = setTimeout(() => {
      holder.insertAdjacentHTML('beforebegin', '<p class="wake" data-wake>Waking up the gallery server — the first visit can take up to a minute…</p>');
    }, 4000);
    return () => { clearTimeout(t); document.querySelectorAll('[data-wake]').forEach((n) => n.remove()); };
  }
  function emptyState(grid, msg) {
    grid.innerHTML = `<div class="state"><div class="state__icon">🐠</div><h3>${esc(msg || 'Nothing here yet')}</h3><p>New items are added often. Message us on WhatsApp and we'll tell you what's available right now.</p><a class="btn btn--primary" href="${waLink('Hi Aqua Leads, I would like to know what is available.')}" target="_blank" rel="noopener">Ask on WhatsApp</a></div>`;
  }
  function errorState(grid, retry) {
    grid.innerHTML = '<div class="state"><div class="state__icon">🌊</div><h3>Couldn\'t load this right now</h3><p>Please check your connection and try again.</p><button class="btn btn--primary" type="button">Try again</button></div>';
    $('button', grid).addEventListener('click', retry);
  }
  const pop = (el, i) => { el.classList.add('pop'); el.style.setProperty('--i', i % 12); };

  /* ---------- lightbox ---------- */
  const lb = (() => {
    let el, imgs = [], idx = 0, meta = {};
    function build() {
      el = document.createElement('div');
      el.className = 'lb';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.innerHTML = `
        <button class="lb__close" aria-label="Close">✕</button>
        <button class="lb__nav lb__nav--prev" aria-label="Previous image">‹</button>
        <figure class="lb__stage"><img alt="" /></figure>
        <button class="lb__nav lb__nav--next" aria-label="Next image">›</button>
        <aside class="lb__info">
          <span class="lb__tag"></span>
          <h3 class="lb__title"></h3>
          <p class="lb__desc"></p>
          <p class="lb__price"></p>
          <div class="lb__thumbs"></div>
          <a class="btn btn--primary lb__cta" target="_blank" rel="noopener">Enquire on WhatsApp</a>
        </aside>`;
      document.body.appendChild(el);
      el.addEventListener('click', (e) => { if (e.target === el) close(); });
      $('.lb__close', el).addEventListener('click', close);
      $('.lb__nav--prev', el).addEventListener('click', () => go(idx - 1));
      $('.lb__nav--next', el).addEventListener('click', () => go(idx + 1));
      document.addEventListener('keydown', (e) => {
        if (!el.classList.contains('is-open')) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowLeft') go(idx - 1);
        if (e.key === 'ArrowRight') go(idx + 1);
      });
      let x0 = null;
      $('.lb__stage', el).addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      $('.lb__stage', el).addEventListener('touchend', (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
        x0 = null;
      });
    }
    function go(i) {
      if (!imgs.length) return;
      idx = (i + imgs.length) % imgs.length;
      const im = $('.lb__stage img', el);
      im.classList.remove('is-in');
      im.onload = () => im.classList.add('is-in');
      im.src = imgUrl(imgs[idx], 1600);
      im.alt = meta.title || '';
      el.querySelectorAll('.lb__thumbs button').forEach((b, n) => b.classList.toggle('is-active', n === idx));
    }
    function open(item, opts = {}) {
      if (!el) build();
      imgs = allImgs(item);
      meta = { title: (item.title || item.name || '').trim() };
      $('.lb__tag', el).textContent = opts.tag || '';
      $('.lb__title', el).textContent = meta.title;
      $('.lb__desc', el).textContent = (item.description || item.shortDescription || '').trim();
      $('.lb__price', el).textContent = opts.price || '';
      $('.lb__thumbs', el).innerHTML = imgs.length > 1 ? imgs.map((i, n) => `<button aria-label="Image ${n + 1}"><img src="${esc(imgUrl(i, 200))}" alt="" loading="lazy" /></button>`).join('') : '';
      el.querySelectorAll('.lb__thumbs button').forEach((b, n) => b.addEventListener('click', () => go(n)));
      el.classList.toggle('lb--single', imgs.length < 2);
      $('.lb__cta', el).href = waLink(`Hi Aqua Leads, I'm interested in "${meta.title}".`);
      el.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      go(opts.start || 0);
      $('.lb__close', el).focus();
    }
    function close() {
      el.classList.remove('is-open');
      document.body.style.overflow = '';
    }
    return { open };
  })();

  /* ---------- chips ---------- */
  function chips(holder, options, active, onPick) {
    holder.innerHTML = options.map((o) => `<button type="button" class="chip${o.value === active ? ' is-active' : ''}" data-v="${esc(o.value)}">${esc(o.label)}${o.count != null ? ` <small>${o.count}</small>` : ''}</button>`).join('');
    holder.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
      holder.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === b));
      onPick(b.dataset.v);
    }));
  }

  // Header videos (files in /videos). vid('name') -> {720, 1080[, 2160]}
  const vid = (name, sizes = [720, 1080]) => Object.fromEntries(sizes.map((q) => [q, `videos/${name}-${q}.mp4`]));
  const VIDEO = {
    scenarium: vid('mossy-forest'), aquarium: vid('hero-aquascape', [720, 1080, 2160]), paludarium: vid('moss-frogs'),
    terrarium: vid('terrarium-planting'), vivarium: vid('frog-habitat', [720]), pond: vid('koi-pond'),
    landscape: vid('rock-waterfall', [720]), marine: vid('reef-aquarium'), biotope: vid('clear-stream', [720]),
    lowt: vid('plant-carpet'), hight: vid('rocks-plants', [720, 1080, 2160]), zero: vid('hero-aquascape', [720, 1080, 2160]),
    lowm: vid('catfish-plants'), highm: vid('driftwood-tank'),
    education: vid('terrarium-workshop'), conservation: vid('clear-stream', [720]),
  };
  const setHeroVideo = (key) => { if (window.AquaLeadsVideo && VIDEO[key]) window.AquaLeadsVideo($('.page-hero__bg'), VIDEO[key]); };

  /* =========================================================
     ARIUM COLLECTIONS  (collection.html?c=scenarium)
     ========================================================= */
  const COLLECTIONS = {
    scenarium:  { title: 'Scenariums',  eyebrow: 'Exclusive to Aqua Leads', q: { mainCategory: 'scenarium' },  intro: 'Our original concept: a carefully crafted living landscape inside a tank, where water, terrain and plant life come together to form a stunning natural scene.' },
    aquarium:   { title: 'Aquariums',   eyebrow: 'Ariums', q: { mainCategory: 'aquarium' },   intro: 'Marine and freshwater tanks of every size — from desk-top nano worlds to grand statement aquariums.', group: 'aquarium' },
    paludarium: { title: 'Paludariums', eyebrow: 'Ariums', q: { mainCategory: 'paludarium' }, intro: 'Half land, half water ecosystems — waterfalls, rivers and rainforest banks under glass.' },
    terrarium:  { title: 'Terrariums',  eyebrow: 'Ariums', q: { mainCategory: 'terrarium' },  intro: 'Enclosed glass gardens with plants — miniature green worlds for your desk, shelf or living room.' },
    vivarium:   { title: 'Vivariums',   eyebrow: 'Ariums', q: { mainCategory: 'vivarium' },   intro: 'Living habitats designed around the needs of small animals, from axolotls to amphibians.' },
    pond:       { title: 'Ponds',       eyebrow: 'Ariums', q: { mainCategory: 'pond' },       intro: 'Indoor and outdoor water features and complete pond systems.' },
    landscape:  { title: 'Landscaping', eyebrow: 'Ariums', q: { mainCategory: 'landscape' },  intro: 'Professional indoor and outdoor landscape design that brings water and greenery together.' },
    marine:     { title: 'Marine Tanks',       eyebrow: 'Aquariums', q: { subCategory: 'marine' },         group: 'aquarium', intro: 'Vibrant saltwater ecosystems — reef, fish-only and hardscape marine aquariums.' },
    biotope:    { title: 'Biotope Tanks',      eyebrow: 'Aquariums', q: { subSubCategory: 'biotope' },     group: 'aquarium', intro: 'Lifelike biotope worlds designed to replicate real ecosystems with stunning accuracy.' },
    lowt:       { title: 'Low-tech Aquascapes', eyebrow: 'Aquascaping', q: { subSubSubCategory: 'lowt' }, group: 'aquarium', intro: 'Simple, natural aquascapes without CO₂ systems — easy to keep, beautiful to live with.' },
    hight:      { title: 'High-tech Aquascapes', eyebrow: 'Aquascaping', q: { subSubSubCategory: 'hight' }, group: 'aquarium', intro: 'Lush, fast-growing planted layouts with CO₂, strong lighting and fertilisation.' },
    zero:       { title: 'Zero Maintenance Tanks', eyebrow: 'Invented at Aqua Leads', q: { subSubSubCategory: 'zero' }, group: 'aquarium', intro: 'Self-sustaining tanks: no filters, no air pumps, no water changes, no fish feeding. A natural living ecosystem.' },
    lowm:       { title: 'Low Maintenance Tanks',  eyebrow: 'Planted tanks', q: { subSubSubCategory: 'lowm' }, group: 'aquarium', intro: 'Beautiful, stable aquariums designed for effortless care and long-lasting balance.' },
    highm:      { title: 'High Maintenance Tanks', eyebrow: 'Planted tanks', q: { subSubSubCategory: 'highm' }, group: 'aquarium', intro: 'Advanced aquascapes built for vibrant, dynamic growth for the dedicated hobbyist.' },
  };
  const MAIN = ['scenarium', 'aquarium', 'paludarium', 'terrarium', 'vivarium', 'pond', 'landscape'];
  const AQUA = ['aquarium', 'marine', 'biotope', 'lowt', 'hight', 'zero', 'lowm', 'highm'];
  const AQUA_LABEL = { aquarium: 'All aquariums', marine: 'Marine', biotope: 'Biotope', lowt: 'Low-tech', hight: 'High-tech', zero: 'Zero maintenance', lowm: 'Low maintenance', highm: 'High maintenance' };
  const cache = new Map();
  const fetchCollection = (key) => {
    if (!cache.has(key)) cache.set(key, getJSON(`/api/ariums?${qs(COLLECTIONS[key].q)}`).then(listOf));
    return cache.get(key);
  };

  function projectCard(item, i) {
    const imgs = allImgs(item);
    const a = document.createElement('button');
    a.type = 'button';
    a.className = 'pcard';
    a.innerHTML = `
      <div class="pcard__img">${imgs[0] ? `<img src="${esc(imgUrl(imgs[0], 700))}" alt="${esc(item.title)}" loading="lazy" />` : ''}
        ${imgs.length > 1 ? `<span class="pcard__count">${imgs.length} photos</span>` : ''}</div>
      <div class="pcard__body"><span class="pcard__type">${esc(nice(item.type || 'Project'))}</span><h3>${esc((item.title || '').trim())}</h3></div>`;
    a.addEventListener('click', () => lb.open(item, { tag: nice(item.type || 'Project') }));
    pop(a, i);
    return a;
  }

  function mountCollection(root) {
    const params = new URLSearchParams(location.search);
    let key = COLLECTIONS[params.get('c')] ? params.get('c') : 'scenarium';
    const grid = $('[data-grid]', root);
    const mainChips = $('[data-main-chips]', root);
    const subChips = $('[data-sub-chips]', root);

    function header() {
      const c = COLLECTIONS[key];
      document.title = `${c.title} — Aqua Leads`;
      $('[data-title]').textContent = c.title;
      $('[data-eyebrow]').textContent = c.eyebrow;
      $('[data-intro]').textContent = c.intro;
      $('[data-crumb]').textContent = c.title;
      setHeroVideo(key);
      const mainKey = c.group === 'aquarium' ? 'aquarium' : key;
      chips(mainChips, MAIN.map((k) => ({ value: k, label: COLLECTIONS[k].title })), mainKey, (v) => switchTo(v));
      subChips.hidden = c.group !== 'aquarium';
      if (!subChips.hidden) chips(subChips, AQUA.map((k) => ({ value: k, label: AQUA_LABEL[k] })), key, (v) => switchTo(v));
    }
    async function load() {
      skeleton(grid);
      const done = wakeNotice(grid);
      try {
        const items = await fetchCollection(key);
        done();
        $('[data-count]').textContent = items.length ? `${items.length} ${items.length === 1 ? 'project' : 'projects'}` : '';
        if (!items.length) return emptyState(grid, 'No projects in this collection yet');
        grid.innerHTML = '';
        items.forEach((it, i) => grid.appendChild(projectCard(it, i)));
        const cover = allImgs(items[0])[0];
        if (cover) $('.page-hero__bg').style.backgroundImage = `url("${imgUrl(cover, 1800)}")`;
      } catch (e) { done(); errorState(grid, load); }
    }
    function switchTo(k) {
      key = k;
      history.replaceState(null, '', `?c=${k}`);
      header();
      load();
    }
    header();
    load();
  }

  // Ariums overview: fill counts + covers on cards marked data-collection
  function hydrateCollectionCards() {
    document.querySelectorAll('[data-collection]').forEach(async (card) => {
      const key = card.dataset.collection;
      if (!COLLECTIONS[key]) return;
      try {
        const items = await fetchCollection(key);
        const n = $('[data-n]', card);
        if (n) n.textContent = `${items.length} ${items.length === 1 ? 'project' : 'projects'}`;
        const holder = $('[data-cover]', card);
        const cover = items[0] && allImgs(items[0])[0];
        if (holder && cover) {
          const im = new Image();
          im.alt = '';
          im.loading = 'lazy';
          im.onload = () => im.classList.add('is-in');
          im.src = imgUrl(cover, 800);
          holder.appendChild(im);
        }
      } catch (e) { /* keep static fallback */ }
    });
  }

  /* =========================================================
     SHOP  (live stock, accessories, products, import/export)
     ========================================================= */
  const SHOPS = {
    livestock: {
      tabs: [
        { key: 'fish', label: 'Fish', paged: true, path: (s) => `/api/livestock?${qs({ itemType: 'fish', page: s.page, limit: 12, subType: s.filter })}`,
          filters: [['all', 'All stock'], ['planted_large_tank', 'Planted large tank fish'], ['marine', 'Marine fish'], ['algae_cleaners', 'Algae cleaners'], ['snails', 'Snails'], ['nano_fish', 'Nano fish'], ['shrimps', 'Shrimps'], ['crabs', 'Crabs'], ['bottom_cleaners', 'Bottom cleaners'], ['monster_fish', 'Monster fish'], ['export_only', 'Export only'], ['exotic_fish', 'Exotic fish'], ['other', 'Other']] },
        { key: 'plant', label: 'Plants', paged: true, path: (s) => `/api/livestock?${qs({ itemType: 'plant', page: s.page, limit: 12, subType: s.filter })}`,
          filters: [['all', 'All plants'], ['low_tech', 'Low tech'], ['high_tech', 'High tech'], ['paludarium', 'Paludarium'], ['other', 'Other']] },
      ],
      sub: (it) => nice(it.subType),
    },
    accessories: {
      tabs: [
        { key: 'hardscape', label: 'Hardscape', path: (s) => `/api/accessories?${qs({ category: 'hardscape', subCategory: s.filter })}`,
          filters: [['all', 'All hardscape'], ['full_hardscapes', 'Full hardscapes'], ['driftwoods', 'Driftwoods'], ['stones', 'Stones'], ['sand', 'Sand'], ['gravel', 'Gravel']] },
        { key: 'lights', label: 'Lights', path: () => '/api/accessories?category=lights' },
        { key: 'filters', label: 'Filters', path: (s) => `/api/accessories?${qs({ category: 'filters', subCategory: s.filter })}`,
          filters: [['all', 'All filters'], ['hangon_back', 'Hang-on back'], ['canister', 'Canister'], ['water_pumps', 'Water pumps'], ['power_filters', 'Power filters'], ['other_filters', 'Other']] },
        { key: 'equipments', label: 'Equipment', path: (s) => `/api/accessories?${qs({ category: 'equipments', subCategory: s.filter })}`,
          filters: [['all', 'All equipment'], ['heaters', 'Heaters'], ['air_pumps', 'Air pumps'], ['co2_systems', 'CO₂ systems'], ['test_kits', 'Test kits'], ['cleaning_tools', 'Cleaning tools'], ['other_equipment', 'Other']] },
      ],
      sub: (it) => nice(it.subCategory || it.category),
    },
    products: {
      tabs: [
        { key: 'all', label: 'All products', paged: true, path: (s) => `/api/products?${qs({ page: s.page, limit: 12, category: s.filter })}`,
          filters: [['all', 'All categories'], ['fertilizer', 'Fertilizer'], ['animal_food', 'Animal food'], ['equipment', 'Equipment'], ['medicine', 'Medicine'], ['terrarium', 'Terrarium products'], ['other', 'Other']] },
      ],
      sub: (it) => nice(it.category),
    },
    imex: {
      tabs: [
        { key: 'all', label: 'All posts', path: () => '/api/imex?page=1&limit=50' },
        { key: 'import', label: 'Imports', path: () => '/api/imex?page=1&limit=50', match: /import/i },
        { key: 'export', label: 'Exports', path: () => '/api/imex?page=1&limit=50', match: /export/i },
      ],
      sub: (it) => nice(it.type || it.category),
    },
  };

  function itemCard(item, shop, i) {
    const im = firstImg(item);
    const name = (item.name || item.title || '').trim();
    const price = Number(item.price) > 0 ? `${money(item.price, item.currency || 'LKR')}${item.unit ? ` <small>/ ${esc(item.unit)}</small>` : ''}` : '';
    const out = item.availability === false;
    const el = document.createElement('article');
    el.className = 'icard';
    el.innerHTML = `
      <button type="button" class="icard__img" aria-label="View ${esc(name)}">${im ? `<img src="${esc(imgUrl(im, 600))}" alt="${esc(name)}" loading="lazy" />` : ''}
        ${out ? '<span class="icard__badge icard__badge--out">Out of stock</span>' : item.availability === true ? '<span class="icard__badge">In stock</span>' : ''}</button>
      <div class="icard__body">
        <span class="icard__sub">${esc(shop.sub(item))}</span>
        <h3>${esc(name)}</h3>
        ${item.shortDescription && item.shortDescription.trim() !== name ? `<p>${esc(item.shortDescription)}</p>` : ''}
        <div class="icard__foot">
          ${price ? `<strong class="icard__price">${price}</strong>` : '<span class="icard__price icard__price--ask">Price on request</span>'}
          <a class="icard__wa" href="${waLink(`Hi Aqua Leads, is "${name}" available?`)}" target="_blank" rel="noopener" aria-label="Ask about ${esc(name)} on WhatsApp">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5A11.8 11.8 0 0 0 1.8 17.6L.5 23.5l6-1.6a11.8 11.8 0 0 0 5.6 1.4c6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.4-8zM12.1 21.3a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.6.9 1-3.5-.2-.4a9.8 9.8 0 1 1 8.2 4.6z"/></svg>
          </a>
        </div>
      </div>`;
    $('.icard__img', el).addEventListener('click', () => lb.open(item, { tag: shop.sub(item), price: price.replace(/<[^>]+>/g, '') }));
    pop(el, i);
    return el;
  }

  function mountShop(root) {
    const shop = SHOPS[root.dataset.shop];
    const tabsEl = $('[data-tabs]', root);
    const filtersEl = $('[data-filters]', root);
    const grid = $('[data-grid]', root);
    const more = $('[data-more]', root);
    const startTab = new URLSearchParams(location.search).get('tab');
    const state = { tab: shop.tabs.find((t) => t.key === startTab) || shop.tabs[0], filter: 'all', page: 1, hasNext: false };

    if (shop.tabs.length > 1) {
      chips(tabsEl, shop.tabs.map((t) => ({ value: t.key, label: t.label })), state.tab.key, (v) => {
        state.tab = shop.tabs.find((t) => t.key === v);
        state.filter = 'all';
        history.replaceState(null, '', `?tab=${v}`);
        renderFilters();
        load(true);
      });
    } else tabsEl.hidden = true;

    function renderFilters() {
      const f = state.tab.filters;
      filtersEl.hidden = !f;
      if (f) chips(filtersEl, f.map(([value, label]) => ({ value, label })), state.filter, (v) => { state.filter = v; load(true); });
    }

    let token = 0;
    async function load(reset) {
      const my = ++token;
      if (reset) { state.page = 1; skeleton(grid); }
      more.hidden = true;
      const done = wakeNotice(grid);
      try {
        const j = await getJSON(state.tab.path(state));
        if (my !== token) return;
        done();
        let items = listOf(j);
        if (state.tab.match) items = items.filter((it) => state.tab.match.test(`${it.type || ''} ${it.category || ''} ${it.title || ''}`));
        if (reset) grid.innerHTML = '';
        if (reset && !items.length) return emptyState(grid, 'Nothing listed here yet');
        const offset = grid.children.length;
        items.forEach((it, i) => grid.appendChild(itemCard(it, shop, offset + i)));
        state.hasNext = !!(state.tab.paged && j.pagination && j.pagination.hasNext);
        more.hidden = !state.hasNext;
        const total = j.pagination && j.pagination.total;
        $('[data-count]').textContent = total ? `${total} items` : (items.length ? `${grid.children.length} items` : '');
      } catch (e) { done(); if (my === token) errorState(grid, () => load(true)); }
    }
    more.addEventListener('click', () => { state.page += 1; more.disabled = true; load(false).finally(() => { more.disabled = false; }); });
    renderFilters();
    load(true);
  }

  /* =========================================================
     INTERIOR PROJECTS
     ========================================================= */
  function mountInterior(root) {
    const grid = $('[data-grid]', root);
    async function load() {
      skeleton(grid, 6);
      const done = wakeNotice(grid);
      try {
        const items = listOf(await getJSON('/api/interiors?page=1&limit=50'));
        done();
        if (!items.length) return emptyState(grid, 'Interior projects coming soon');
        grid.innerHTML = '';
        items.forEach((it, i) => {
          const card = projectCard(it, i);
          $('.pcard__type', card).textContent = it.location ? `📍 ${it.location}` : 'Interior project';
          grid.appendChild(card);
        });
      } catch (e) { done(); errorState(grid, load); }
    }
    load();
  }

  /* =========================================================
     ARTICLES (education / conservation)
     ========================================================= */
  function articleCard(a, cat, i) {
    const el = document.createElement('a');
    el.className = 'card acard';
    el.href = `article.html?id=${encodeURIComponent(a._id)}&cat=${cat}`;
    const im = firstImg(a);
    el.innerHTML = `
      <div class="card__img">${im ? `<img src="${esc(imgUrl(im, 700))}" alt="" loading="lazy" />` : ''}</div>
      <div class="card__body">
        <span class="card__meta">${esc(date(a.createdAt))}</span>
        <h3>${esc((a.title || '').trim())}</h3>
        ${a.shortDescription ? `<p>${esc(a.shortDescription.trim())}</p>` : ''}
        <span class="acard__more">Read more →</span>
      </div>`;
    pop(el, i);
    return el;
  }

  function mountArticles(root) {
    const cat = root.dataset.articles;
    const grid = $('[data-grid]', root);
    const more = $('[data-more]', root);
    let page = 1;
    async function load(reset) {
      if (reset) { page = 1; skeleton(grid, 6); }
      more.hidden = true;
      const done = wakeNotice(grid);
      try {
        const j = await getJSON(`/api/articles/${cat}?page=${page}&limit=9`);
        done();
        const items = listOf(j);
        if (reset) grid.innerHTML = '';
        if (reset && !items.length) return emptyState(grid, 'No articles yet');
        const offset = grid.children.length;
        items.forEach((a, i) => grid.appendChild(articleCard(a, cat, offset + i)));
        more.hidden = !(j.pagination && j.pagination.hasNext);
      } catch (e) { done(); errorState(grid, () => load(true)); }
    }
    more.addEventListener('click', () => { page += 1; load(false); });
    load(true);
  }

  function mountArticle(root) {
    const p = new URLSearchParams(location.search);
    const id = p.get('id');
    const cat = p.get('cat') === 'conservation' ? 'conservation' : 'education';
    const label = cat === 'conservation' ? 'Conservation' : 'Education';
    document.querySelectorAll('[data-back]').forEach((a) => { a.href = `${cat}.html`; });
    $('[data-crumb-cat]').textContent = label;
    $('[data-eyebrow]').textContent = `Aqua Leads ${label}`;
    setHeroVideo(cat);
    const body = $('[data-body]', root);
    async function load() {
      if (!id) { body.innerHTML = '<div class="state"><h3>Article not found</h3></div>'; return; }
      body.innerHTML = '<div class="sk sk--text"><div class="sk__line"></div><div class="sk__line"></div><div class="sk__line sk__line--short"></div></div>';
      const done = wakeNotice(body);
      try {
        const j = await getJSON(`/api/articles/single/${encodeURIComponent(id)}`);
        done();
        const a = j.data || j;
        const title = (a.title || '').trim();
        document.title = `${title} — Aqua Leads`;
        $('[data-title]').textContent = title;
        $('[data-crumb]').textContent = title.length > 40 ? `${title.slice(0, 40)}…` : title;
        $('[data-meta]').textContent = [date(a.createdAt), a.shortDescription && a.shortDescription.trim()].filter(Boolean).join('  ·  ');
        const cover = firstImg(a);
        if (cover) $('.page-hero__bg').style.backgroundImage = `url("${imgUrl(cover, 1800)}")`;
        const paras = String(a.mainDescription || '').split(/\r?\n\s*\r?\n|\r?\n/).map((s) => s.trim()).filter(Boolean);
        const gallery = (a.images || []).filter((i) => imgUrl(i));
        const links = (a.urls || []).filter((u) => safeUrl(u.link));
        body.innerHTML = `
          ${cover ? `<figure class="article__cover"><img src="${esc(imgUrl(cover, 1400))}" alt="" /></figure>` : ''}
          <div class="article__text">${paras.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
          ${gallery.length ? `<h2 class="article__h">Gallery</h2><div class="article__gallery">${gallery.map((g, n) => `<button type="button" data-n="${n}"><img src="${esc(imgUrl(g, 600))}" alt="" loading="lazy" /></button>`).join('')}</div>` : ''}
          ${links.length ? `<h2 class="article__h">Links</h2><ul class="article__links">${links.map((u) => `<li><a href="${esc(safeUrl(u.link))}" target="_blank" rel="noopener noreferrer">${esc(u.title || u.link)}</a>${u.description ? `<p>${esc(u.description)}</p>` : ''}</li>`).join('')}</ul>` : ''}`;
        body.querySelectorAll('.article__gallery button').forEach((b) => b.addEventListener('click', () => {
          lb.open({ title, images: gallery }, { tag: label, start: Number(b.dataset.n) });
        }));
      } catch (e) { done(); errorState(body, load); }
    }
    load();
  }

  /* ---------- boot ---------- */
  document.querySelectorAll('[data-page="collection"]').forEach(mountCollection);
  document.querySelectorAll('[data-shop]').forEach(mountShop);
  document.querySelectorAll('[data-page="interior"]').forEach(mountInterior);
  document.querySelectorAll('[data-articles]').forEach(mountArticles);
  document.querySelectorAll('[data-page="article"]').forEach(mountArticle);
  hydrateCollectionCards();
})();
