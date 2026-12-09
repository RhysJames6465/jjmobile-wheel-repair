{
  const RM = new URLSearchParams(location.search).get('reducedMotion') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- Before / after pairs (photos from JJ's own site, uniform 4:5 crop) ----
  const PAIRS = [
    { b: 'job01', a: 'job02', note: 'Gloss black, kerb rash' },
    { b: 'job03', a: 'job04', note: 'Black multi-spoke' },
    { b: 'job05', a: 'job06', note: 'Gunmetal, red callipers' },
    { b: 'job07', a: 'job08', note: 'Satin black 4x4 alloy' },
    { b: 'job09', a: 'job10', note: 'Machine face, black two-tone' },
    { b: 'job11', a: 'job12', note: 'Silver painted' },
  ];
  const pairsEl = document.getElementById('pairs');
  pairsEl.innerHTML = PAIRS.map((p, i) => `
    <figure class="pair plx" data-depth="${[-.03, -.07][i % 2]}">
      <div class="frame2">
        <div class="ph b"><span class="tag">Before</span><img src="img/${p.b}.webp" alt="${esc(p.note)}, before repair" loading="lazy" width="960" height="1200"></div>
        <div class="ph a"><span class="tag is-after">After</span><img src="img/${p.a}.webp" alt="${esc(p.note)}, after repair" loading="lazy" width="960" height="1200"></div>
      </div>
      <figcaption><span>${esc(p.note)}</span>
        <span class="seg" role="group" aria-label="Show before or after"><button type="button" data-v="before" aria-pressed="false">Before</button><button type="button" data-v="after" aria-pressed="true">After</button></span>
      </figcaption>
    </figure>`).join('');
  const setPair = (fig, v) => {
    fig.classList.toggle('show-before', v === 'before');
    fig.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  };
  pairsEl.addEventListener('click', (e) => {
    const fig = e.target.closest('.pair'); if (!fig) return;
    const btn = e.target.closest('.seg button');
    if (btn) setPair(fig, btn.dataset.v);
    else if (e.target.closest('.frame2') && matchMedia('(max-width: 760px)').matches) setPair(fig, fig.classList.contains('show-before') ? 'after' : 'before');
  });
  // Phones: each pair shows its "before" briefly the first time it scrolls into view, then settles on "after"
  if (!RM && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting || !matchMedia('(max-width: 760px)').matches) return;
      const fig = en.target; io.unobserve(fig);
      setPair(fig, 'before'); setTimeout(() => setPair(fig, 'after'), 1300);
    }), { threshold: .6 });
    pairsEl.querySelectorAll('.pair').forEach((f) => io.observe(f));
  }

  // ---- Facebook strip: buttons + arrow keys ----
  const strip = document.getElementById('fb-strip');
  const step = () => (strip.firstElementChild?.getBoundingClientRect().width || 240) + 12;
  document.querySelectorAll('[data-scroll]').forEach((b) => b.addEventListener('click', () => strip.scrollBy({ left: step() * Number(b.dataset.scroll), behavior: RM ? 'auto' : 'smooth' })));
  strip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); strip.scrollBy({ left: step() * (e.key === 'ArrowRight' ? 1 : -1), behavior: RM ? 'auto' : 'smooth' }); }
  });

  // ---- Service-area map (approximate coordinates, projected to the 800x600 box) ----
  const P = (lat, lon) => [((lon - 150.60) / 0.75) * 800, ((-33.55 - lat) / 0.60) * 600];
  const COAST = [[-33.57, 151.33], [-33.60, 151.325], [-33.677, 151.312], [-33.75, 151.30], [-33.80, 151.29], [-33.835, 151.285], [-33.89, 151.278], [-33.95, 151.262], [-33.99, 151.235], [-34.005, 151.215], [-34.03, 151.19], [-34.055, 151.16], [-34.09, 151.13], [-34.15, 151.09]];
  const ZONE = [[-33.60, 150.752], [-33.62, 150.95], [-33.677, 151.303], [-33.835, 151.285], [-33.89, 151.275], [-34.055, 151.152], [-34.09, 150.95], [-34.065, 150.814], [-33.90, 150.70], [-33.751, 150.694]];
  const PLACES = [
    ['Mona Vale', -33.677, 151.303, 'l'], ['Cronulla', -34.055, 151.152, 'r'], ['Richmond', -33.600, 150.752, 'r'],
    ['Penrith', -33.751, 150.694, 'r'], ['Campbelltown', -34.065, 150.814, 'r'], ['Parramatta', -33.815, 151.003, 'l'],
    ['Bondi', -33.891, 151.262, 'l'], ['North Ryde', -33.797, 151.124, 'r'], ['Blacktown', -33.771, 150.906, 'l'],
    ['Rouse Hill', -33.682, 150.915, 'r'], ['Galston', -33.655, 151.073, 'r'], ['Sydney CBD', -33.868, 151.209, 'l'],
  ];
  const base = P(-33.7729, 150.9050);
  const pts = (arr) => arr.map(([la, lo]) => P(la, lo).map((v) => v.toFixed(1)).join(',')).join(' ');
  const coastD = 'M' + COAST.map(([la, lo]) => P(la, lo).map((v) => v.toFixed(1)).join(',')).join(' L');
  const sea = coastD + ' L800,600 L800,0 Z';
  document.getElementById('map').innerHTML = `
    <defs><radialGradient id="g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#E4823C" stop-opacity=".9"/><stop offset="1" stop-color="#E4823C" stop-opacity="0"/></radialGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#1C2128" stroke-width="1"/></pattern></defs>
    <rect width="800" height="600" fill="#0F1216"/><rect width="800" height="600" fill="url(#grid)"/>
    <path d="${sea}" fill="#0A1A26"/>
    <path d="${coastD}" fill="none" stroke="#2E4A5E" stroke-width="2"/>
    <polygon points="${pts(ZONE)}" fill="#E4823C" fill-opacity=".10" stroke="#E4823C" stroke-width="2" stroke-dasharray="6 6" stroke-linejoin="round"/>
    <text x="720" y="470" fill="#4F7A96" font-family="Barlow, sans-serif" font-size="19" font-style="italic" text-anchor="middle">Tasman Sea</text>
    ${PLACES.map(([n, la, lo, side]) => { const [x, y] = P(la, lo); const dx = side === 'l' ? -13 : 13; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#EDEFF2"/><text x="${(x + dx).toFixed(1)}" y="${(y + 7).toFixed(1)}" fill="#C3C9D1" font-family="Barlow, sans-serif" font-size="20" font-weight="500" text-anchor="${side === 'l' ? 'end' : 'start'}"${['North Ryde', 'Galston', 'Sydney CBD'].includes(n) ? ' class="minor"' : ''}>${esc(n)}</text>`; }).join('')}
    <circle cx="${base[0].toFixed(1)}" cy="${base[1].toFixed(1)}" r="46" fill="url(#g)" opacity=".55"><animate attributeName="r" values="30;56;30" dur="3.2s" repeatCount="indefinite"/></circle>
    <circle cx="${base[0].toFixed(1)}" cy="${base[1].toFixed(1)}" r="9" fill="#E4823C" stroke="#0D0F12" stroke-width="3"/>`;
  if (RM) document.querySelectorAll('#map animate').forEach((a) => a.remove());

  // ---- How it works: the logo wheel rolls along the rail and lights each step ----
  const how = document.getElementById('how');
  const rail = how.querySelector('.rail'), fill = how.querySelector('.fill'), roller = how.querySelector('.roller');
  const steps = [...how.querySelectorAll('.step')];
  function rollFrame() {
    const r = how.querySelector('.steps2').getBoundingClientRect(), vh = innerHeight;
    const t = RM ? 1 : Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height * .75 + vh * .25)));
    const vertical = innerWidth <= 760;
    const size = roller.offsetWidth;
    const len = (vertical ? rail.offsetHeight : rail.offsetWidth) - size;
    const d = t * Math.max(0, len);
    const deg = (d / (Math.PI * size)) * 360;
    if (vertical) { fill.style.height = (t * 100) + '%'; fill.style.width = ''; roller.style.transform = `translate(0, ${d}px) rotate(${deg}deg)`; }
    else { fill.style.width = (t * 100) + '%'; fill.style.height = ''; roller.style.transform = `translate(${d}px, 0) rotate(${deg}deg)`; }
    steps.forEach((s, i) => s.classList.toggle('on', RM || t >= (i / steps.length) * .92 + .02));
  }

  // ---- Menu ----
  document.querySelectorAll('[data-close]').forEach((a) => a.addEventListener('click', () => { const m = document.getElementById('menu'); if (m.open) m.close(); }));

  // ---- Section parallax: same depth language as the story (back layers drift, front layers lead) ----
  const items = [...document.querySelectorAll('.sec .plx')];
  let raf = 0;
  function frame() {
    raf = 0;
    rollFrame();
    if (RM) return;
    const vh = innerHeight, small = innerWidth < 760 ? .55 : 1;
    for (const n of items) {
      const sec = n.closest('.sec'); const r = sec.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const mid = r.top + r.height / 2 - vh / 2;
      n.style.transform = `translate3d(0, ${(mid * Number(n.dataset.depth) * small).toFixed(1)}px, 0)`;
    }
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); req();

  // QA hook: ?section=<id> scrolls straight to a section
  const sq = new URLSearchParams(location.search).get('section');
  if (sq) { const t = document.getElementById(sq); if (t) addEventListener('load', () => { t.scrollIntoView(); req(); }); }
}
