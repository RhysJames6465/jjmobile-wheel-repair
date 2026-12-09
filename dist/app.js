(() => {
  const qs = new URLSearchParams(location.search);
  const SHOT = qs.has('screenshot');
  const RM = qs.get('reducedMotion') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches && !RM;
  const $ = (s) => document.querySelector(s);

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  const el = {
    frame: $('#frame'), chrome: $('#chrome'), loader: $('#stage-loader'),
    s0: $('#s0'), s1: $('#s1'), s2: $('#s2'), s3: $('#s3'), s4: $('#s4'),
    s0scene: $('#s0-scene'), s0mid: $('#s0-mid'), s0near: $('#s0-near'), title: $('#cover-title'),
    s1scene: $('#s1-scene'), s1near: $('#s1-near'), s2scene: $('#s2-scene'), door: $('#w-door'),
    s3scene: $('#s3-scene'), s3mid: $('#s3-mid'), s3near: $('#s3-near'), s4scene: $('#s4-scene'), s4near: $('#s4-near'),
    c: [0, 1, 2, 3, 4, 5].map((i) => $('#c' + i)),
  };

  // Copy windows: [fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd]
  const COPY = [[-1, 0, .07, .11], [.18, .22, .30, .33], [.40, .44, .50, .53], [.62, .66, .72, .75], [.83, .87, 2, 3], [.85, .89, 2, 3]];
  // Focal x per beat (fraction of frame) for portrait panning
  const FOCAL = [[0, .60], [.18, .66], [.38, .5], [.58, .72], [.78, .62]];
  const HUB = { x: 62, y: 47 };

  let target = 0, p = 0, px = 0, py = 0, tpx = 0, tpy = 0;
  const story = document.getElementById('story');
  const maxScroll = () => Math.max(1, story.offsetHeight - innerHeight);
  const storyTop = () => story.getBoundingClientRect().top + scrollY;
  const readScroll = () => { target = clamp((scrollY - storyTop()) / maxScroll()); };
  const jumpTo = (q) => scrollTo({ top: storyTop() + q * maxScroll(), behavior: RM ? 'auto' : 'smooth' });

  function focalAt(p) {
    let f = FOCAL[0][1];
    for (let i = 1; i < FOCAL.length; i++) {
      const [a] = FOCAL[i], prev = FOCAL[i - 1][1];
      f = p < a ? f : lerp(prev, FOCAL[i][1], ease(seg(p, a, a + .06)));
    }
    return f;
  }

  function show(node, on) {
    const v = on ? 'visible' : 'hidden';
    if (node.style.visibility !== v) node.style.visibility = v;
    if (!on) { node.style.willChange = 'auto'; } else { node.style.willChange = ''; }
  }

  function render() {
    const W = el.frame.offsetWidth, vw = innerWidth;
    // Pan the shared 16:9 frame so each beat's focal point stays on narrow screens
    const spare = Math.max(0, (W - vw) / 2);
    const pan = clamp((.5 - focalAt(p)) * W, -spare, spare);
    el.frame.style.transform = `translate(calc(-50% + ${pan}px), -50%)`;

    // Cover title lives inside the frame (between plate and mid layer) but is placed in viewport terms
    const H = el.frame.offsetHeight, vh = innerHeight;
    const padL = Math.max(20, Math.min(56, vw * .04));
    const frameLeft = (vw - W) / 2 + pan, frameTop = (vh - H) / 2;
    const tTop = Math.max(92, vh * (vw < 760 ? .13 : .16));
    el.title.style.left = (padL - frameLeft) + 'px';
    el.title.style.top = (tTop - frameTop) + 'px';
    if (vw >= 760) el.c[0].style.top = (tTop + el.title.offsetHeight + 18) + 'px';

    const ox = px * 12, oy = py * 8; // pointer parallax (px)

    const set = (n, tf) => { n.style.transform = tf; };
    const dimM = vw < 760 ? .62 : 1;

    // Beat 0 (0-.10) -> T1 (.10-.20): push into the wheel, iris opens from the hub
    const t1 = ease(seg(p, .10, .20)), b0 = seg(p, 0, .20);
    show(el.s0, p < .205);
    el.s0scene.style.transformOrigin = `${HUB.x}% ${HUB.y}%`;
    set(el.s0scene, `translate(${-ox * .4}px, ${-oy * .4}px) scale(${1.04 + b0 * .1 + t1 * .55})`);
    set(el.s0mid, `translate(${ox * 1.1}px, ${b0 * 34}%) scale(${1.04 + t1 * .2})`);
    set(el.s0near, `translate(${ox * 2.2 + b0 * 18}%, ${b0 * 40}%) scale(1.06)`);
    const tt = seg(p, .03, .12);
    el.title.style.opacity = String(1 - tt);
    el.title.style.transform = `translate(${-ox * .7}px, ${-tt * 16}vh)`;

    // Beat 1 (.20-.32) -> T2 (.32-.40): zoom forward past the defocusing macro into the finishes
    const t2 = ease(seg(p, .32, .40)), b1 = seg(p, .10, .40);
    show(el.s1, p > .10 && p < .405);
    el.s1.style.clipPath = p < .20 ? `circle(${t1 * 130}% at ${HUB.x}% ${HUB.y}%)` : 'none';
    set(el.s1scene, `translate(calc(${vw >= 760 ? 5 : 0}% + ${-ox * .5}px), ${-oy * .5}px) scale(${1.3 - t1 * .2 - b1 * .05 + t2 * .9})`);
    el.s1scene.style.filter = t2 < .01 && dimM === 1 ? 'none' : `blur(${t2 * 16}px) brightness(${dimM})`;
    el.s1.style.opacity = String(1 - ease(seg(p, .35, .40)));
    set(el.s1near, `translate(${ox * 2 - b1 * 10 - t2 * 40}%, ${b1 * 8 + t2 * 30}%) scale(1.06)`);
    el.s1near.style.filter = t2 > .01 ? `blur(${t2 * 10}px)` : 'none';

    // Beat 2 (.40-.52) -> T3 (.52-.62): the van door tracks across the lens, beat 3 revealed behind its spine
    const t3 = ease(seg(p, .52, .62)), b2 = seg(p, .32, .62);
    show(el.s2, p > .32 && p < .625);
    el.s2scene.style.filter = dimM === 1 ? 'none' : `brightness(${dimM})`;
    set(el.s2scene, `translate(${-ox * .5 - t3 * 6}%, calc(${vw >= 760 ? 15 : 4}% + ${-oy * .5}px)) scale(${1.12 - b2 * .06})`);
    const doorTx = 4 - t3 * 112;
    show(el.door, p > .36 && p < .625);
    set(el.door, `translate(${doorTx + ox * .25}%, 0) scale(1.02)`);
    show(el.s3, p > .52 && p < .825);
    const seam = Math.max(0, 80 + doorTx + 9);
    el.s3.style.clipPath = p < .62 ? `inset(0 0 0 ${seam}%)` : 'none';

    // Beat 3 (.62-.74) -> T4 (.74-.82): keep tracking left, beat 4 slides in from the right edge
    const t4 = ease(seg(p, .74, .82)), b3 = seg(p, .52, .82);
    el.s3scene.style.filter = vw < 760 ? 'brightness(.62)' : 'none';
    set(el.s3scene, `translate(${-ox * .5 + 6 - b3 * 8 - t4 * 10}%, ${-oy * .5}px) scale(1.12)`);
    set(el.s3mid, `translate(${ox * 1.2 + 10 - b3 * 16 - t4 * 30}%, ${b3 * 4}%) scale(1.05)`);
    set(el.s3near, `translate(${ox * 2 + 18 - b3 * 30 - t4 * 50}%, ${-b3 * 6}%) scale(1.06)`);
    show(el.s4, p > .74);
    el.s4.style.clipPath = p < .82 ? `inset(0 0 0 ${(1 - t4) * 100 + 1}%)` : 'none';
    el.s4scene.style.filter = vw < 760 ? 'brightness(.6)' : 'none';
    const b4 = seg(p, .74, 1);
    el.s4scene.style.transformOrigin = '72% 72%';
    set(el.s4scene, `translate(${-ox * .5 + (1 - t4) * 8}%, ${-oy * .5}px) scale(${1.14 - b4 * .1}) translateY(${b4 * 3}%)`);
    // The finale's gum trunk leads the wipe, so the seam always sits behind its solid spine
    show(el.s4near, p > .74);
    set(el.s4near, `translate(${(1 - t4) * 100 + ox * (t4 > .99 ? 1.4 : 0)}%, ${oy * .4}px)`);

    // Copy beats
    el.c.forEach((node, i) => {
      const [a, b, c, d] = COPY[i];
      const o = Math.min(seg(p, a, b), 1 - seg(p, c, d));
      const on = o > .01;
      node.style.visibility = on ? 'visible' : 'hidden';
      node.style.opacity = String(o);
      node.style.transform = `translateY(${(1 - o) * (p < (b + c) / 2 ? 24 : -24)}px)`;
      node.inert = !on || o < .5;
    });

    // Static header: always on; solid backing once past the cover
    el.chrome.classList.add('on');
    el.chrome.classList.toggle('solid', scrollY > 40);
  }

  function tick() {
    if (scrollY > storyTop() + story.offsetHeight + 50 && Math.abs(p - target) < .0002) { requestAnimationFrame(tick); return; }
    const k = SHOT || RM ? 1 : .14;
    p = lerp(p, target, k);
    if (Math.abs(p - target) < .0002) p = target;
    px = lerp(px, tpx, .08); py = lerp(py, tpy, .08);
    render();
    requestAnimationFrame(tick);
  }

  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', () => { readScroll(); render(); });
  if (FINE) addEventListener('pointermove', (e) => {
    tpx = (e.clientX / innerWidth - .5) * 2; tpy = (e.clientY / innerHeight - .5) * 2;
  });

  // Buttons: scroll jumps and dialogs
  document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    const m = document.getElementById('menu'); if (m && m.open) m.close();
    jumpTo(Number(b.dataset.jump));
  }));
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const d = document.getElementById(b.dataset.open); if (d && !d.open) d.showModal();
  }));

  // Boot: gate on beat-0 layers only
  const boot = [el.s0scene, el.s0mid, el.s0near];
  const ready = (img) => new Promise((res) => {
    if (img.complete && img.naturalWidth > 0) return res();
    img.addEventListener('load', res, { once: true });
    img.addEventListener('error', res, { once: true });
    setTimeout(res, 8000);
  });

  function collectBoxes() {
    const out = [];
    document.querySelectorAll('h1 span, .copy h2, .copy h3, .copy p, #c5, .btn, .wordmark').forEach((n) => {
      const cs = getComputedStyle(n), r = n.getBoundingClientRect();
      let vis = cs.visibility === 'visible' && r.width > 0 && r.height > 0, a = n;
      while (vis && a && a !== document.body) { if (parseFloat(getComputedStyle(a).opacity) < .95) vis = false; a = a.parentElement; }
      if (!vis || r.bottom < 0 || r.top > innerHeight) return;
      if (n.classList.contains('btn')) return; // solid fills audited separately
      out.push({ label: (n.textContent || '').trim().slice(0, 40), color: cs.color, fontSize: parseFloat(cs.fontSize), fontWeight: cs.fontWeight,
        x0: Math.round(r.left), y0: Math.round(r.top), x1: Math.round(r.right), y1: Math.round(r.bottom) });
    });
    return out;
  }

  Promise.all(boot.map(ready)).then(async () => {
    if (qs.has('p')) { const want = clamp(parseFloat(qs.get('p')) || 0); scrollTo(0, storyTop() + want * maxScroll()); target = p = want; }
    else readScroll(), p = target;
    render();
    if (SHOT) {
      el.loader.style.display = 'none';
      await document.fonts.ready;
      const vis = [...document.querySelectorAll('.scene img')].filter((i) => i.closest('.scene').style.visibility === 'visible');
      await Promise.all(vis.map(ready));
      requestAnimationFrame(() => requestAnimationFrame(() => {
        window.__QA_TEXT_BOXES__ = collectBoxes();
        document.body.id = 'screenshot-ready';
      }));
    } else {
      el.loader.classList.add('gone');
      requestAnimationFrame(tick);
      // Warm-decode later layers
      [el.s1scene, el.s1near, el.s2scene, el.door, el.s3scene, el.s3mid, el.s3near, el.s4scene, el.s4near].forEach((i) => i.decode && i.decode().catch(() => {}));
    }
  });
})();
