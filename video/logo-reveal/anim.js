/* STL Demolition & Junk Removal — logo reveal.
   draw(t) paints frame t (seconds) on a 1080x1920 canvas: coded logo and type over AI-generated highway clips.
   Business facts come from facts.json (copied from config/business.json by the render script). */
(() => {
  const W = 1080, H = 1920, DURATION = 24;
  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');

  const GREEN = '#3fcb5c', GREEN2 = '#56d170', BG = '#0b0a09', FG = '#f4efe8', MUTED = '#aaa197';
  const DISPLAY = '"Bricolage", system-ui, sans-serif', SANS = '"Geist", system-ui, sans-serif';

  // ---------- helpers ----------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const p = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const outCubic = k => 1 - Math.pow(1 - k, 3);
  const outExpo = k => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
  const inCubic = k => k * k * k;
  const inOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const outBack = k => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  const img = {};
  const load = (name, src) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { img[name] = im; res(); }; im.onerror = rej; im.src = src;
  });
  let facts = null, grain = null, clips = null;

  // AI-generated highway clips, pre-split into frames (clips/<name>/0001.jpg ...) by the render script
  const frameCache = new Map();
  function clipFrame(name, lt) {
    const c = clips[name], n = Math.min(c.frames, Math.max(1, Math.floor(lt * c.fps) + 1));
    const src = `clips/${name}/${String(n).padStart(4, '0')}.jpg`;
    if (!frameCache.has(src)) {
      if (frameCache.size > 12) frameCache.delete(frameCache.keys().next().value);
      frameCache.set(src, new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }));
    }
    return frameCache.get(src);
  }
  function cover(im, zoom = 1, oy = 0) {
    const s = Math.max(W / im.width, H / im.height) * zoom, w = im.width * s, h = im.height * s;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2 + oy, w, h);
  }
  function shade(top, bottom = 0) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(11,10,9,${top})`); g.addColorStop(0.42, 'rgba(11,10,9,0)'); g.addColorStop(0.75, 'rgba(11,10,9,0)'); g.addColorStop(1, `rgba(11,10,9,${bottom})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function buildGrain() {
    const c = new OffscreenCanvas(270, 480), x = c.getContext('2d'), d = x.createImageData(270, 480);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i * 0.37) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  }

  function text(str, x, y, { size = 60, weight = 700, font = DISPLAY, color = FG, align = 'left', ls = 0, alpha = 1, base = 'alphabetic', shadow = 0 } = {}) {
    ctx.save();
    ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
    ctx.letterSpacing = ls + 'px'; ctx.globalAlpha *= alpha;
    if (shadow) { ctx.shadowColor = `rgba(8,6,6,${shadow})`; ctx.shadowBlur = 28; ctx.shadowOffsetY = 4; }
    ctx.fillText(str, x, y);
    const w = ctx.measureText(str).width;
    ctx.restore(); return w;
  }
  function glow(x, y, r, color, a = 1) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }

  // ---------- logo ----------
  const LW = 816, LH = 437;
  function drawLogoParts(cx, cy, s, { wipe = 1, bedDrop = 0, bedAlpha = 1, skew = 0, alpha = 1 } = {}) {
    const w = LW * s, h = LH * s, x = cx - w / 2, y = cy - h / 2;
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.translate(cx, y + h * 0.72); ctx.transform(1, 0, skew, 1, 0, 0); ctx.translate(-cx, -(y + h * 0.72));
    if (wipe > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y - 20, (w + 40) * wipe, h + 40); ctx.clip();
      ctx.drawImage(img.base, x, y, w, h); ctx.restore();
    }
    if (bedAlpha > 0) { ctx.globalAlpha *= bedAlpha; ctx.drawImage(img.bed, x, y + bedDrop, w, h); }
    ctx.restore();
  }

  function vignette(a = 0.6) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function film(t) {
    const f = Math.floor(t * 30);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.globalCompositeOperation = 'overlay'; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(grain, -rnd(f) * 120, -rnd(f + 1) * 200, W + 140, H + 240); ctx.restore();
  }

  // ---------- scenes ----------
  function sceneLogo(t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W / 2, 860, 0, W / 2, 860, 900);
    rg.addColorStop(0, '#1b1612'); rg.addColorStop(1, 'rgba(11,10,9,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    glow(W / 2, 920, 700, 'rgba(63,203,92,0.10)', p(t, 0.2, 2));

    const s = lerp(1.08, 1.16, p(t, 0, 4));
    const cx0 = W / 2, cy = 860;
    const wipe = inOut(p(t, 0.35, 1.5));
    const dk = p(t, 1.45, 1.95), bedDrop = (1 - outBack(dk)) * -260, bedAlpha = p(t, 1.45, 1.6);
    // launch: lean back, then go
    const antic = inOut(p(t, 2.75, 3.2)) * (1 - p(t, 3.2, 3.3));
    const go = inCubic(p(t, 3.2, 3.95));
    const cx = cx0 - antic * 46 + go * 2000;
    const skew = antic * 0.07 - go * 0.5;
    const shake = t > 1.93 && t < 2.2 ? Math.sin(t * 90) * 7 * (1 - p(t, 1.93, 2.2)) : 0;

    // ground line the logo truck sits on, becomes a lane line
    const gl = outExpo(p(t, 0.2, 1.3));
    const gy = cy + LH * s * 0.215;
    const lg = ctx.createLinearGradient(W / 2 - 520 * gl, 0, W / 2 + 520 * gl, 0);
    lg.addColorStop(0, 'rgba(63,203,92,0)'); lg.addColorStop(0.5, 'rgba(63,203,92,0.55)'); lg.addColorStop(1, 'rgba(63,203,92,0)');
    ctx.fillStyle = lg; ctx.fillRect(W / 2 - 520 * gl, gy, 1040 * gl, 3);

    // speed streaks behind the launching logo
    if (go > 0) {
      for (let i = 0; i < 46; i++) {
        const y = cy - 250 + rnd(i) * 480, len = (300 + rnd(i + 3) * 1400) * Math.min(1, go * 3), x2 = cx - 380 + rnd(i + 5) * 500;
        const g = ctx.createLinearGradient(x2 - len, 0, x2, 0), green = rnd(i + 8) > 0.45;
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, green ? 'rgba(63,203,92,0.75)' : 'rgba(244,239,232,0.7)');
        ctx.fillStyle = g; ctx.fillRect(x2 - len, y, len, 2 + rnd(i + 2) * 5);
      }
    }
    ctx.save(); ctx.translate(0, shake);
    // soft glow under the logo
    ctx.save(); ctx.filter = 'blur(26px)'; ctx.globalAlpha = 0.45 * wipe;
    drawLogoParts(cx, cy, s, { wipe, bedDrop, bedAlpha, skew }); ctx.restore();
    drawLogoParts(cx, cy, s, { wipe, bedDrop, bedAlpha, skew });
    ctx.restore();
    // scan line at the wipe edge
    if (wipe > 0 && wipe < 1) {
      const x = cx - LW * s / 2 - 20 + (LW * s + 40) * wipe;
      glow(x, cy, 260, 'rgba(63,203,92,0.5)');
      ctx.fillStyle = GREEN2; ctx.fillRect(x - 2, cy - LH * s / 2 - 30, 4, LH * s + 60);
    }
    // impact flash when the bed lands
    const fl = 1 - p(t, 1.93, 2.35);
    if (t > 1.93 && fl > 0) glow(cx, cy - 60, 900, 'rgba(120,255,150,0.35)', fl);
    vignette(0.55);
  }

  async function sceneFront(t) { // local t, 5s — truck drives at the camera
    cover(await clipFrame('front', t), 1.02 + 0.03 * p(t, 0, 5));
    shade(0.62, 0.25);
    const words = facts.slogan.toUpperCase().split(' ');
    const lines = [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
    const out = 1 - p(t, 4.45, 4.8);
    lines.forEach((ln, i) => {
      const k = outExpo(p(t, 0.7 + i * 0.2, 1.7 + i * 0.2));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 175 + i * 130, W, 138); ctx.clip();
      text(ln, W / 2, 292 + i * 130 + (1 - k) * 150, { size: 128, weight: 800, ls: -4, alpha: out, color: i ? GREEN2 : FG, align: 'center', shadow: 0.6 });
      ctx.restore();
    });
    const k2 = p(t, 1.5, 2.0) * out;
    text('ST. LOUIS  ·  DEMOLITION & JUNK REMOVAL', W / 2, 150, { size: 25, weight: 600, font: SANS, ls: 4, alpha: k2, align: 'center', shadow: 0.7 });
    vignette(0.35);
  }

  const CALLOUTS = () => [
    ['Priced', 'by the load.'],
    ['Price confirmed', 'before we load a thing.'],
    ['Licensed and insured.', `${facts.trust.insuranceDetails}.`],
    [`${facts.trust.completedJobs} jobs`, `since ${facts.trust.foundedYear}.`],
  ];
  async function sceneSide(t) { // local t, 5.8s — side tracking shot
    cover(await clipFrame('side', t), 1.03);
    shade(0.66, 0.3);
    const cs = CALLOUTS(), dur = 1.3, t0 = 0.45;
    cs.forEach((lines, i) => {
      const lt = t - (t0 + i * dur);
      if (lt < 0 || lt > dur + 0.05) return;
      const kout = i === cs.length - 1 ? 1 - p(t, 5.5, 5.75) : 1 - p(lt, dur - 0.18, dur);
      ctx.save(); ctx.globalAlpha = kout;
      const k0 = outExpo(p(lt, 0, 0.5));
      text('0' + (i + 1), 72, 232, { size: 26, weight: 600, font: SANS, color: GREEN2, ls: 4, alpha: k0, shadow: 0.7 });
      ctx.fillStyle = GREEN2; ctx.fillRect(126, 220, 90 * k0, 4);
      lines.forEach((ln, j) => {
        const k = outExpo(p(lt, j * 0.1, 0.5 + j * 0.1));
        ctx.save(); ctx.beginPath(); ctx.rect(0, 262 + j * 104, W, 112); ctx.clip();
        text(ln, 70, 350 + j * 104 + (1 - k) * 120, { size: 88, weight: 780, ls: -2.5, shadow: 0.6 });
        ctx.restore();
      });
      ctx.restore();
    });
    vignette(0.35);
  }

  const SERVICES = [['junk', 'Junk Removal'], ['cleanout', 'Cleanouts'], ['demo', 'Demolition'], ['debris', 'Construction Debris Removal']];
  function sceneServices(t) { // local t, 4.2s — real job photos
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    glow(W / 2, 2050, 1100, 'rgba(238,138,46,0.20)');
    glow(200, -100, 800, 'rgba(63,203,92,0.10)');
    ctx.save(); ctx.globalAlpha = 1 - p(t, 3.85, 4.2);
    [['Hauling and demolition.', FG], ['One crew.', GREEN]].forEach(([ln, col], i) => {
      const k = outExpo(p(t, 0.05 + i * 0.18, 0.9 + i * 0.18));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 150 + i * 100, W, 108); ctx.clip();
      text(ln, 72, 236 + i * 100 + (1 - k) * 120, { size: 84, weight: 800, ls: -2.5, color: col });
      ctx.restore();
    });
    const cw = 450, ch = 590, gap = 36, x0 = (W - (cw * 2 + gap)) / 2, y0 = 420;
    SERVICES.forEach(([key, label], i) => {
      const kk = outExpo(p(t, 0.35 + i * 0.14, 1.3 + i * 0.14));
      const x = x0 + (i % 2) * (cw + gap), y = y0 + Math.floor(i / 2) * (ch + gap) + (1 - kk) * 1500, rot = (1 - kk) * (i % 2 ? 0.09 : -0.09);
      ctx.save(); ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate(rot); ctx.translate(-cw / 2, -ch / 2);
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 24;
      ctx.beginPath(); ctx.roundRect(0, 0, cw, ch, 28); ctx.fillStyle = '#191613'; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.save(); ctx.clip();
      const zoom = 1.04 + 0.07 * p(t, 0.3, 4.2), im = img[key], sc = Math.max(cw / im.width, ch / im.height) * zoom;
      ctx.drawImage(im, (cw - im.width * sc) / 2, (ch - im.height * sc) / 2, im.width * sc, im.height * sc);
      const g = ctx.createLinearGradient(0, ch * 0.5, 0, ch);
      g.addColorStop(0, 'rgba(11,10,9,0)'); g.addColorStop(1, 'rgba(11,10,9,0.92)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.stroke();
      const la = p(t, 0.95 + i * 0.14, 1.45 + i * 0.14);
      const parts = label.length > 16 ? [label.slice(0, label.lastIndexOf(' ')), label.slice(label.lastIndexOf(' ') + 1)] : [label];
      text('0' + (i + 1), 30, ch - 78 - (parts.length - 1) * 44, { size: 21, weight: 600, font: SANS, color: GREEN, ls: 3, alpha: la });
      parts.forEach((pt, j) => text(pt, 30, ch - 34 - (parts.length - 1 - j) * 44, { size: 39, weight: 750, ls: -0.8, alpha: la }));
      ctx.restore();
    });
    text('Real jobs. Our crew, our trucks.', 72, 1738, { size: 32, weight: 500, font: SANS, color: MUTED, alpha: p(t, 1.7, 2.3) });
    ctx.restore();
    vignette(0.45);
  }

  async function sceneEnd(t) { // local t, 5.6s — aerial toward the Arch, end card
    cover(await clipFrame('aerial', t + 0.6), 1.02);
    const dg = ctx.createLinearGradient(0, 0, 0, H);
    dg.addColorStop(0, 'rgba(11,10,9,0.8)'); dg.addColorStop(0.3, 'rgba(11,10,9,0.5)'); dg.addColorStop(0.39, 'rgba(11,10,9,0.05)'); dg.addColorStop(0.47, 'rgba(11,10,9,0.05)');
    dg.addColorStop(0.54, 'rgba(11,10,9,0.5)'); dg.addColorStop(0.64, 'rgba(11,10,9,0.4)'); dg.addColorStop(0.72, 'rgba(11,10,9,0.05)'); dg.addColorStop(1, 'rgba(11,10,9,0.3)');
    ctx.save(); ctx.globalAlpha = p(t, 0, 0.9); ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H); ctx.restore();

    const k = outExpo(p(t, 0.3, 1.5)), s = lerp(1.2, 0.86, k), cy = 290;
    ctx.save(); ctx.filter = 'blur(30px)'; ctx.globalAlpha = 0.5 * k; ctx.drawImage(img.logo, W / 2 - LW * s / 2, cy - LH * s / 2, LW * s, LH * s); ctx.restore();
    ctx.save(); ctx.globalAlpha = p(t, 0.3, 0.85); ctx.drawImage(img.logo, W / 2 - LW * s / 2, cy - LH * s / 2, LW * s, LH * s); ctx.restore();

    const tl = facts.tagline.match(/[^.!?]+[.!?]+/g).map(x => x.trim());
    tl.forEach((ln, i) => {
      const tk = outExpo(p(t, 1.0 + i * 0.18, 2.0 + i * 0.18));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 506 + i * 84, W, 90); ctx.clip();
      text(ln, W / 2, 576 + i * 84 + (1 - tk) * 100, { size: 68, weight: 780, ls: -2, align: 'center', shadow: 0.6 });
      ctx.restore();
    });
    const pk = outExpo(p(t, 1.7, 2.6));
    ctx.save(); ctx.globalAlpha = p(t, 1.7, 2.2);
    const pw = 640, ph = 124, phx = W / 2 - pw / 2, phy = 1010 + (1 - pk) * 30;
    ctx.shadowColor = 'rgba(63,203,92,0.55)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 12;
    ctx.beginPath(); ctx.roundRect(phx, phy, pw, ph, ph / 2); ctx.fillStyle = GREEN; ctx.fill();
    ctx.shadowColor = 'transparent';
    text(facts.phoneDisplay, W / 2, phy + 84, { size: 66, weight: 800, color: '#160a03', align: 'center', ls: -0.5 });
    ctx.restore();
    text(facts.siteUrl.replace(/^https?:\/\//, ''), W / 2, 1212, { size: 40, weight: 600, font: SANS, align: 'center', ls: 1.5, alpha: p(t, 2.2, 2.8), shadow: 0.8 });
    vignette(0.4);
    ctx.fillStyle = `rgba(11,10,9,${p(t, 5.15, 5.6)})`; ctx.fillRect(0, 0, W, H);
  }

  // ---------- timeline ----------
  const T = { front: 3.75, side: 8.6, services: 14.4, end: 18.4 };
  const wash = (color, a) => { if (a > 0) { ctx.fillStyle = `rgba(${color},${a})`; ctx.fillRect(0, 0, W, H); } };
  async function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    if (t < T.front) sceneLogo(t);
    else if (t < T.front + 0.35) {
      // the logo scene dissolves onto the first frames of the highway
      const im = await clipFrame('front', t - T.front);
      sceneLogo(t);
      ctx.save(); ctx.globalAlpha = p(t, T.front, T.front + 0.35); cover(im, 1.02); shade(0.62, 0.25); ctx.restore();
    } else if (t < T.side) {
      await sceneFront(t - T.front);
      wash('255,236,200', p(t, T.side - 0.2, T.side));
    } else if (t < T.services) {
      await sceneSide(t - T.side);
      wash('255,236,200', 1 - p(t, T.side, T.side + 0.3));
      wash('11,10,9', p(t, T.services - 0.25, T.services));
    } else if (t < T.end) {
      sceneServices(t - T.services);
    } else {
      await sceneEnd(t - T.end);
      wash('11,10,9', 1 - p(t, T.end, T.end + 0.5));
    }
    film(t);
  }

  // ---------- boot ----------
  const ready = (async () => {
    const fonts = [new FontFace('Bricolage', 'url(assets/bricolage.woff2)', { weight: '200 800' }), new FontFace('Geist', 'url(assets/geist.woff2)', { weight: '100 900' })];
    await Promise.all(fonts.map(async f => { await f.load(); document.fonts.add(f); }));
    facts = await (await fetch('facts.json')).json();
    await Promise.all([
      load('logo', 'assets/logo.png'), load('base', 'assets/intro-truck-base.png'), load('bed', 'assets/intro-truck-bed.png'),
      ...SERVICES.map(([k]) => load(k, `assets/${k}.jpg`)),
    ]);
    clips = await (await fetch('clips/manifest.json')).json();
    grain = buildGrain();
  })();

  window.STL = { ready, draw, DURATION, FPS: 30 };

  // live preview: plays on a loop unless the renderer is driving (?render)
  if (!location.search.includes('render')) {
    ready.then(() => {
      const t0 = performance.now();
      const tick = async now => { await draw(((now - t0) / 1000) % DURATION); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
})();
