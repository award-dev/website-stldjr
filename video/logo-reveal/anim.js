/* STL Demolition & Junk Removal — logo reveal.
   One pure function of time: draw(t) paints frame t (seconds) on the canvas.
   Business facts come from facts.json (copied from config/business.json by the render script). */
(() => {
  const W = 1920, H = 1080, DURATION = 25;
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
  let facts = null, grain = null, skyline = null, truckSide = null, truckFront = null;

  const SIDE = { w: 1800, h: 728, wheels: [{ x: 381.6, y: 598.8, r: 82.8 }, { x: 1329.6, y: 550.8, r: 73.2 }], light: { x: 40, y: 440 } };
  const FRONT = { w: 1761, h: 1300, lights: [{ x: 782, y: 928 }, { x: 78, y: 875 }] };

  // warm the daylight photos toward the sunset so they sit in the scene
  function grade(im, w, h) {
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d');
    x.drawImage(im, 0, 0, w, h);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(255,140,60,0.16)'; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(10,6,12,0.10)'); g.addColorStop(0.7, 'rgba(10,6,12,0.22)'); g.addColorStop(1, 'rgba(10,6,12,0.5)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    return c;
  }

  function buildSkyline() {
    // 3840 wide tile so it can scroll; silhouettes only
    const c = new OffscreenCanvas(3840, 220), x = c.getContext('2d');
    x.fillStyle = '#120a0b';
    let px = 0, i = 0;
    while (px < 3840) {
      const w = 22 + rnd(i) * 60, h = 8 + Math.pow(rnd(i + 50), 2.6) * 62;
      x.fillRect(px, 220 - h, w + 1, h);
      if (rnd(i + 90) > 0.72) x.fillRect(px + w * 0.4, 220 - h - 10, 3, 10);
      px += w; i++;
    }
    // the Arch, twice so the tile wraps
    x.strokeStyle = '#120a0b'; x.lineWidth = 7; x.lineCap = 'butt';
    for (const ax of [900, 2820]) {
      x.beginPath();
      for (let k = 0; k <= 40; k++) {
        const u = k / 40 * 2 - 1, y = 220 - 128 * (1 - (Math.cosh(u * 1.6) - 1) / (Math.cosh(1.6) - 1));
        k ? x.lineTo(ax + u * 66, y) : x.moveTo(ax + u * 66, y);
      }
      x.stroke();
    }
    return c;
  }

  function buildGrain() {
    const c = new OffscreenCanvas(480, 270), x = c.getContext('2d'), d = x.createImageData(480, 270);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i * 0.37) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  }

  function text(str, x, y, { size = 60, weight = 700, font = DISPLAY, color = FG, align = 'left', ls = 0, alpha = 1, base = 'alphabetic' } = {}) {
    ctx.save();
    ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
    ctx.letterSpacing = ls + 'px'; ctx.globalAlpha *= alpha;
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

  // ---------- sky ----------
  function sky(hy, sunX, a = 1, scroll = 0) {
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, '#0b0a09'); g.addColorStop(0.28, '#1c0f17'); g.addColorStop(0.55, '#4a1c1c');
    g.addColorStop(0.78, '#a8431a'); g.addColorStop(0.96, '#ee8a2e'); g.addColorStop(1, '#ffc56e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy + 2);
    // cloud bands
    for (let i = 0; i < 9; i++) {
      const y = hy - 60 - rnd(i + 3) * hy * 0.55, w = 500 + rnd(i + 7) * 900, x = ((rnd(i + 11) * 2600 + scroll * (0.2 + rnd(i) * 0.2)) % 2900) - 500;
      const cg = ctx.createRadialGradient(x, y, 0, x, y, w / 2);
      cg.addColorStop(0, `rgba(${y > hy - 200 ? '255,150,80' : '60,30,50'},0.20)`); cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(0, y); ctx.scale(1, 0.09); ctx.translate(0, -y); ctx.fillStyle = cg; ctx.fillRect(x - w / 2, y - w / 2, w, w); ctx.restore();
    }
    glow(sunX, hy, 620, 'rgba(255,170,80,0.55)');
    glow(sunX, hy - 4, 150, 'rgba(255,240,200,0.95)');
    ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(sunX, hy + 6, 30, Math.PI, 0); ctx.fill();
    // skyline
    const sx = ((scroll % 1920) + 1920) % 1920;
    ctx.drawImage(skyline, 1920 - sx, 0, 1920, 220, 0, hy - 219, W, 220);
    ctx.restore();
  }

  // ---------- scene A: chase-camera road, truck driving at us ----------
  const HY = 560, VX = 1120, F = 520, XS = 900;
  const proj = (X, z) => [VX + X * XS / z, HY + F / z];
  function quad(X1, X2, z1, z2, fill) {
    const a = proj(X1, z1), b = proj(X2, z1), c = proj(X2, z2), d = proj(X1, z2);
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath(); ctx.fill();
  }
  function roadPOV(t, speed = 9) {
    // ground
    const g = ctx.createLinearGradient(0, HY, 0, H);
    g.addColorStop(0, '#2a1410'); g.addColorStop(0.08, '#17100e'); g.addColorStop(1, '#090807');
    ctx.fillStyle = g; ctx.fillRect(0, HY, W, H - HY);
    // asphalt
    const L = -2.25, R = 1.0;
    const rg = ctx.createLinearGradient(0, HY, 0, H);
    rg.addColorStop(0, '#3a2018'); rg.addColorStop(0.12, '#1d1614'); rg.addColorStop(1, '#131110');
    quad(L, R, 0.42, 400, rg);
    // sun streak on the road
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createLinearGradient(0, HY, 0, HY + 330);
    sg.addColorStop(0, 'rgba(255,170,90,0.55)'); sg.addColorStop(1, 'rgba(255,120,50,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(VX - 14, HY); ctx.lineTo(VX + 14, HY); ctx.lineTo(VX + 170, HY + 330); ctx.lineTo(VX - 170, HY + 330); ctx.fill();
    ctx.restore();
    // edge lines
    for (const X of [L + 0.1, R - 0.1]) quad(X - 0.022, X + 0.022, 0.42, 400, 'rgba(244,239,232,0.75)');
    // lane dashes flowing away from the camera
    const off = (t * speed) % 4;
    for (const X of [-1.15, -0.05]) {
      for (let i = -1; i < 26; i++) {
        const z1 = 0.45 + i * 4 + off, z2 = z1 + 1.5;
        if (z2 < 0.45) continue;
        const a = clamp(1.2 - z1 / 80);
        quad(X - 0.026, X + 0.026, Math.max(0.45, z1), z2, `rgba(244,239,232,${0.85 * a})`);
      }
    }
    // reflector posts on the right shoulder
    for (let i = 0; i < 14; i++) {
      const z = 0.5 + i * 6 + ((t * speed) % 6), [x, y] = proj(R + 0.28, z), h = 150 / z;
      ctx.fillStyle = '#0d0a09'; ctx.fillRect(x - 6 / z, y - h, 12 / z, h);
      ctx.fillStyle = 'rgba(255,170,70,0.9)'; ctx.fillRect(x - 7 / z, y - h, 14 / z, 22 / z);
    }
  }
  function frontTruck(t, z, alpha = 1) {
    const s = 0.86 / z, [gx, gy] = proj(-0.6, z);
    const bob = Math.sin(t * 11) * 2.2 * s + Math.sin(t * 5.3) * 1.5 * s;
    const w = FRONT.w * s, h = FRONT.h * s, x = gx - w * 0.47, y = gy - h * 0.955 + bob;
    ctx.save(); ctx.globalAlpha = alpha;
    // contact shadow
    ctx.save(); ctx.translate(gx + w * 0.08, gy - h * 0.02); ctx.scale(1, 0.16);
    const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.6);
    sh.addColorStop(0, 'rgba(0,0,0,0.85)'); sh.addColorStop(0.7, 'rgba(0,0,0,0.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.fillRect(-w, -w, w * 2, w * 2); ctx.restore();
    ctx.drawImage(truckFront, x, y, w, h);
    // headlights + pools on the road
    const flick = 0.92 + 0.08 * Math.sin(t * 23);
    for (const l of FRONT.lights) {
      const lx = x + l.x * s, ly = y + l.y * s;
      glow(lx, ly, 330 * s * 1.6, 'rgba(255,236,190,0.55)', flick);
      glow(lx, ly, 70 * s * 1.6, 'rgba(255,255,245,1)', flick);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(lx, ly); ctx.scale(1, 0.035);
      const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, 900 * s);
      fg.addColorStop(0, 'rgba(255,240,200,0.8)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg; ctx.fillRect(-900 * s, -900 * s, 1800 * s, 1800 * s); ctx.restore();
    }
    ctx.restore();
  }

  // ---------- scene B: side tracking shot ----------
  const GY = 962; // where the tires meet the road
  function roadSide(t, speed = 1) {
    const hy = 600;
    sky(hy, 420, 1, t * 26 * speed);
    // far field
    const g = ctx.createLinearGradient(0, hy, 0, 760);
    g.addColorStop(0, '#2c1610'); g.addColorStop(1, '#100c0b');
    ctx.fillStyle = g; ctx.fillRect(0, hy, W, 170);
    // far treeline blur streaks
    for (let i = 0; i < 26; i++) {
      const w = 300 + rnd(i) * 500, x = ((rnd(i + 20) * 2800 + t * 520 * speed) % 2800) - 500, y = hy - 6 + rnd(i + 40) * 26, hh = 20 + rnd(i + 60) * 46;
      const tg = ctx.createLinearGradient(x, 0, x + w, 0);
      tg.addColorStop(0, 'rgba(14,9,9,0)'); tg.addColorStop(0.5, 'rgba(14,9,9,0.95)'); tg.addColorStop(1, 'rgba(14,9,9,0)');
      ctx.fillStyle = tg; ctx.fillRect(x, y - hh, w, hh + 30);
    }
    // guardrail
    ctx.fillStyle = '#1d1512'; ctx.fillRect(0, 716, W, 16);
    ctx.fillStyle = 'rgba(255,170,90,0.35)'; ctx.fillRect(0, 716, W, 2);
    for (let i = 0; i < 12; i++) {
      const x = ((i * 190 + t * 1500 * speed) % 2280) - 180;
      const pg = ctx.createLinearGradient(x, 0, x + 110, 0);
      pg.addColorStop(0, 'rgba(20,14,12,0)'); pg.addColorStop(0.5, 'rgba(20,14,12,1)'); pg.addColorStop(1, 'rgba(20,14,12,0)');
      ctx.fillStyle = pg; ctx.fillRect(x, 730, 110, 34);
    }
    // road
    const rg = ctx.createLinearGradient(0, 760, 0, H);
    rg.addColorStop(0, '#1a1513'); rg.addColorStop(0.5, '#151211'); rg.addColorStop(1, '#0c0b0a');
    ctx.fillStyle = rg; ctx.fillRect(0, 760, W, H - 760);
    ctx.fillStyle = 'rgba(244,239,232,0.55)'; ctx.fillRect(0, 778, W, 5);
    // asphalt speed streaks
    for (let i = 0; i < 70; i++) {
      const y = 790 + rnd(i + 5) * 290, sp = 2200 + (y - 790) * 9, w = 160 + rnd(i + 9) * 520;
      const x = ((rnd(i + 13) * 3000 + t * sp * speed) % 3000) - 600;
      ctx.fillStyle = `rgba(${rnd(i) > 0.5 ? '255,235,215' : '0,0,0'},${0.03 + rnd(i + 2) * 0.06})`;
      ctx.fillRect(x, y, w, 2 + rnd(i + 30) * 3);
    }
    // near lane dashes, long and blurred by speed
    for (let i = 0; i < 5; i++) {
      const x = ((i * 760 + t * 4200 * speed) % 3800) - 900;
      const dg = ctx.createLinearGradient(x, 0, x + 560, 0);
      dg.addColorStop(0, 'rgba(244,239,232,0)'); dg.addColorStop(0.3, 'rgba(244,239,232,0.8)'); dg.addColorStop(0.7, 'rgba(244,239,232,0.8)'); dg.addColorStop(1, 'rgba(244,239,232,0)');
      ctx.fillStyle = dg; ctx.fillRect(x, 1030, 560, 13);
    }
  }
  function sideTruck(t, x, s = 0.84) {
    const w = SIDE.w * s, h = SIDE.h * s;
    const bob = Math.sin(t * 13) * 1.6 + Math.sin(t * 7.1) * 1.2, y = GY - h + 2 + bob;
    // shadow
    ctx.save(); ctx.translate(x + w * 0.5, GY + 4); ctx.scale(1, 0.05);
    const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.62);
    sh.addColorStop(0, 'rgba(0,0,0,0.9)'); sh.addColorStop(0.75, 'rgba(0,0,0,0.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.fillRect(-w, -w, 2 * w, 2 * w); ctx.restore();
    // headlight beam
    const lx = x + SIDE.light.x * s, ly = y + SIDE.light.y * s;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(14px)';
    const bg = ctx.createLinearGradient(lx, 0, lx - 760, 0);
    bg.addColorStop(0, 'rgba(255,236,190,0.42)'); bg.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(lx, ly - 8); ctx.lineTo(lx - 760, ly - 40); ctx.lineTo(lx - 760, GY + 40); ctx.lineTo(lx, ly + 16); ctx.fill();
    ctx.restore();
    ctx.drawImage(truckSide, x, y, w, h);
    // spinning wheels (wheels stay planted while the body bobs)
    SIDE.wheels.forEach((wh, i) => {
      const r = wh.r * s;
      ctx.save(); ctx.translate(x + wh.x * s, y + wh.y * s); ctx.rotate(-t * 21 - i);
      ctx.drawImage(img['wheel' + i], -r, -r, r * 2, r * 2); ctx.restore();
    });
    glow(lx, ly, 150, 'rgba(255,240,200,0.9)');
    glow(lx, ly, 44, 'rgba(255,255,250,1)');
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
    ctx.drawImage(grain, -rnd(f) * 200, -rnd(f + 1) * 120, W + 240, H + 140); ctx.restore();
  }

  // ---------- scenes ----------
  function sceneLogo(t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W / 2, 500, 0, W / 2, 500, 900);
    rg.addColorStop(0, '#1b1612'); rg.addColorStop(1, 'rgba(11,10,9,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    glow(W / 2, 560, 700, 'rgba(63,203,92,0.10)', p(t, 0.2, 2));

    const s = lerp(1.22, 1.3, p(t, 0, 4));
    const cx0 = W / 2, cy = 520;
    const wipe = inOut(p(t, 0.35, 1.5));
    const dk = p(t, 1.45, 1.95), bedDrop = (1 - outBack(dk)) * -260, bedAlpha = p(t, 1.45, 1.6);
    // launch: lean back, then go
    const antic = inOut(p(t, 2.75, 3.2)) * (1 - p(t, 3.2, 3.3));
    const go = inCubic(p(t, 3.2, 3.95));
    const cx = cx0 - antic * 46 + go * 2700;
    const skew = antic * 0.07 - go * 0.5;
    const shake = t > 1.93 && t < 2.2 ? Math.sin(t * 90) * 7 * (1 - p(t, 1.93, 2.2)) : 0;

    // ground line the logo truck sits on, becomes a lane line
    const gl = outExpo(p(t, 0.2, 1.3));
    const gy = cy + LH * s * 0.215;
    const lg = ctx.createLinearGradient(W / 2 - 800 * gl, 0, W / 2 + 800 * gl, 0);
    lg.addColorStop(0, 'rgba(63,203,92,0)'); lg.addColorStop(0.5, 'rgba(63,203,92,0.55)'); lg.addColorStop(1, 'rgba(63,203,92,0)');
    ctx.fillStyle = lg; ctx.fillRect(W / 2 - 800 * gl, gy, 1600 * gl, 3);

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

  function scenePOV(t) { // local t
    sky(HY, VX, 1, 0);
    roadPOV(t, 9);
    const z = lerp(7.5, 1.5, outCubic(p(t, 0.2, 4.2))) / (1 + inCubic(p(t, 4.25, 4.95)) * 3.2);
    frontTruck(t, z, p(t, 0.1, 0.7));
    // slogan, right side
    const words = facts.slogan.toUpperCase().split(' ');
    const lines = [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
    const out = 1 - p(t, 4.1, 4.5);
    lines.forEach((ln, i) => {
      const k = outExpo(p(t, 1.3 + i * 0.22, 2.3 + i * 0.22));
      ctx.save(); ctx.beginPath(); ctx.rect(1200, 84 + i * 104, 720, 112); ctx.clip();
      text(ln, 1250, 176 + i * 104 + (1 - k) * 120, { size: 104, weight: 800, ls: -4, alpha: out, color: i ? GREEN : FG });
      ctx.restore();
    });
    const k2 = p(t, 2.1, 2.6) * out;
    ctx.fillStyle = GREEN; ctx.globalAlpha = k2; ctx.fillRect(1254, 66, 64 * outExpo(p(t, 2.1, 2.8)), 5); ctx.globalAlpha = 1;
    text('ST. LOUIS  ·  DEMOLITION & JUNK REMOVAL', 1254, 338, { size: 22, weight: 600, font: SANS, ls: 4, color: FG, alpha: k2 * 0.9 });
    vignette(0.5);
  }

  const CALLOUTS = () => [
    ['01', 'Priced by the load.'],
    ['02', 'Price confirmed before we load a thing.'],
    ['03', `Licensed and insured. ${facts.trust.insuranceDetails}.`],
    ['04', `${facts.trust.completedJobs} jobs since ${facts.trust.foundedYear}.`],
  ];
  function sceneSide(t) { // local t, 6.6s
    const sp = lerp(0.75, 1, p(t, 0, 1));
    roadSide(t, sp);
    const enter = outCubic(p(t, 0, 1.5)), exit = inCubic(p(t, 5.85, 6.55));
    const x = lerp(1980, 300, enter) + Math.sin(t * 0.9) * 18 - exit * 2300;
    sideTruck(t, x);
    // callouts
    const cs = CALLOUTS(), dur = 1.18, t0 = 0.95;
    cs.forEach(([n, line], i) => {
      const a = t0 + i * dur, lt = t - a;
      if (lt < 0 || lt > dur + 0.05) return;
      const kin = outExpo(p(lt, 0, 0.5)), kout = i === cs.length - 1 ? 1 - p(t, 5.75, 6.0) : 1 - p(lt, dur - 0.2, dur);
      ctx.save(); ctx.globalAlpha = kout;
      text(n, 122, 150, { size: 26, weight: 600, font: SANS, color: GREEN, ls: 4, alpha: kin });
      ctx.fillStyle = GREEN; ctx.fillRect(176, 139, 90 * kin, 3);
      ctx.save(); ctx.beginPath(); ctx.rect(100, 165, 1800, 130); ctx.clip();
      const wd = text(line, 120, 262 + (1 - kin) * 120, { size: 92, weight: 750, ls: -2.5 });
      ctx.restore();
      ctx.restore();
    });
    vignette(0.5);
  }

  const SERVICES = [['junk', 'Junk Removal'], ['cleanout', 'Cleanouts'], ['demo', 'Demolition'], ['debris', 'Construction Debris Removal']];
  function sceneServices(t) { // local t, 4.4s
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    glow(W / 2, 1150, 1100, 'rgba(238,138,46,0.20)');
    glow(300, -100, 800, 'rgba(63,203,92,0.10)');
    const out = 1 - p(t, 4.0, 4.4);
    const k = outExpo(p(t, 0.05, 0.9));
    ctx.save(); ctx.globalAlpha = out;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 70, W, 140); ctx.clip();
    text('Hauling and demolition.', 110, 178 + (1 - k) * 130, { size: 96, weight: 800, ls: -3 });
    const w1 = (() => { ctx.font = `800 96px ${DISPLAY}`; ctx.letterSpacing = '-3px'; const m = ctx.measureText('Hauling and demolition. ').width; ctx.letterSpacing = '0px'; return m; })();
    text('One crew.', 110 + w1, 178 + (1 - outExpo(p(t, 0.3, 1.15))) * 130, { size: 96, weight: 800, ls: -3, color: GREEN });
    ctx.restore();
    const cw = 398, ch = 560, gap = 36, x0 = (W - (cw * 4 + gap * 3)) / 2, y0 = 262;
    SERVICES.forEach(([key, label], i) => {
      const kk = outExpo(p(t, 0.35 + i * 0.16, 1.35 + i * 0.16));
      const x = x0 + i * (cw + gap), y = y0 + (1 - kk) * 900, rot = (1 - kk) * (i % 2 ? 0.09 : -0.09);
      ctx.save(); ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate(rot); ctx.translate(-cw / 2, -ch / 2);
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 24;
      ctx.beginPath(); ctx.roundRect(0, 0, cw, ch, 26); ctx.fillStyle = '#191613'; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.save(); ctx.clip();
      const zoom = 1.04 + 0.07 * p(t, 0.3, 4.4), im = img[key], iw = cw * zoom, ih = iw * im.height / im.width;
      ctx.drawImage(im, (cw - iw) / 2, (ch - ih) / 2, iw, ih);
      const g = ctx.createLinearGradient(0, ch * 0.5, 0, ch);
      g.addColorStop(0, 'rgba(11,10,9,0)'); g.addColorStop(1, 'rgba(11,10,9,0.92)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.stroke();
      const la = p(t, 1.0 + i * 0.16, 1.5 + i * 0.16);
      text('0' + (i + 1), 28, ch - 74, { size: 20, weight: 600, font: SANS, color: GREEN, ls: 3, alpha: la });
      const parts = label.length > 16 ? [label.slice(0, label.lastIndexOf(' ')), label.slice(label.lastIndexOf(' ') + 1)] : [label];
      if (parts.length === 2) { text('0' + (i + 1), 0, 0, { alpha: 0 }); }
      parts.forEach((pt, j) => text(pt, 28, ch - 32 - (parts.length - 1 - j) * 40, { size: 36, weight: 750, ls: -0.8, alpha: la }));
      ctx.restore();
    });
    text('Real jobs. Our crew, our trucks.', 110, 912, { size: 30, weight: 500, font: SANS, color: MUTED, alpha: p(t, 1.8, 2.4) });
    ctx.restore();
    vignette(0.45);
  }

  function sceneEnd(t) { // local t, 5s
    const hy = 760;
    sky(hy, W / 2, 1, 500 + t * 6);
    const g = ctx.createLinearGradient(0, hy, 0, H);
    g.addColorStop(0, '#2a1410'); g.addColorStop(0.15, '#120d0c'); g.addColorStop(1, '#090807');
    ctx.fillStyle = g; ctx.fillRect(0, hy, W, H - hy);
    // road to the horizon
    const savedProj = [HY, VX];
    const pr = (X, z) => [W / 2 + X * 900 / z, hy + 330 / z];
    const q = (X1, X2, z1, z2, fill) => { const a = pr(X1, z1), b = pr(X2, z1), c = pr(X2, z2), d = pr(X1, z2); ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.fill(); };
    q(-1.3, 1.3, 0.9, 400, '#17110f');
    for (const X of [-1.18, 1.18]) q(X - 0.02, X + 0.02, 0.9, 400, 'rgba(244,239,232,0.6)');
    const off = (t * 5) % 4;
    for (let i = -1; i < 24; i++) { const z1 = 0.9 + i * 4 + off; if (z1 + 1.5 > 0.9) q(-0.026, 0.026, Math.max(0.9, z1), z1 + 1.5, `rgba(244,239,232,${0.8 * clamp(1.2 - z1 / 70)})`); }
    // darken for legibility
    const dg = ctx.createLinearGradient(0, 0, 0, H);
    dg.addColorStop(0, 'rgba(11,10,9,0.72)'); dg.addColorStop(0.62, 'rgba(11,10,9,0.42)'); dg.addColorStop(1, 'rgba(11,10,9,0.25)');
    ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);

    const k = outExpo(p(t, 0.15, 1.3)), s = lerp(1.25, 0.95, k), cy = 318;
    ctx.save(); ctx.filter = 'blur(30px)'; ctx.globalAlpha = 0.5 * k; ctx.drawImage(img.logo, W / 2 - LW * s / 2, cy - LH * s / 2, LW * s, LH * s); ctx.restore();
    ctx.save(); ctx.globalAlpha = p(t, 0.15, 0.7); ctx.drawImage(img.logo, W / 2 - LW * s / 2, cy - LH * s / 2, LW * s, LH * s); ctx.restore();

    const tk = outExpo(p(t, 0.9, 1.9));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 560, W, 100); ctx.clip();
    text(facts.tagline, W / 2, 632 + (1 - tk) * 90, { size: 64, weight: 750, ls: -1.5, align: 'center' });
    ctx.restore();
    const pk = outExpo(p(t, 1.5, 2.4));
    ctx.save(); ctx.globalAlpha = p(t, 1.5, 2.0);
    const pw = 520, phx = W / 2 - pw / 2, phy = 700 + (1 - pk) * 30;
    ctx.shadowColor = 'rgba(63,203,92,0.55)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 12;
    ctx.beginPath(); ctx.roundRect(phx, phy, pw, 104, 52); ctx.fillStyle = GREEN; ctx.fill();
    ctx.shadowColor = 'transparent';
    text(facts.phoneDisplay, W / 2, phy + 70, { size: 54, weight: 800, color: '#160a03', align: 'center', ls: -0.5 });
    ctx.restore();
    text(facts.siteUrl.replace(/^https?:\/\//, ''), W / 2, 872, { size: 34, weight: 600, font: SANS, align: 'center', ls: 1.5, alpha: p(t, 2.0, 2.6) });
    vignette(0.5);
    // fade out at the very end
    ctx.fillStyle = `rgba(11,10,9,${p(t, 4.55, 5)})`; ctx.fillRect(0, 0, W, H);
  }

  // ---------- timeline ----------
  const T = { pov: 3.75, side: 8.75, services: 15.35, end: 19.75 };
  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    if (t < T.pov + 0.35) {
      if (t >= T.pov) { scenePOV(t - T.pov); ctx.save(); ctx.globalAlpha = 1 - p(t, T.pov, T.pov + 0.35); sceneLogo(t); ctx.restore(); }
      else sceneLogo(t);
    } else if (t < T.side) {
      scenePOV(t - T.pov);
      const f = p(t, T.side - 0.22, T.side); if (f > 0) { ctx.fillStyle = `rgba(255,236,200,${f})`; ctx.fillRect(0, 0, W, H); }
    } else if (t < T.services) {
      sceneSide(t - T.side);
      const f = 1 - p(t, T.side, T.side + 0.3); if (f > 0) { ctx.fillStyle = `rgba(255,236,200,${f})`; ctx.fillRect(0, 0, W, H); }
      const o = p(t, T.services - 0.25, T.services); if (o > 0) { ctx.fillStyle = `rgba(11,10,9,${o})`; ctx.fillRect(0, 0, W, H); }
    } else if (t < T.end) {
      sceneServices(t - T.services);
    } else {
      sceneEnd(t - T.end);
      const f = 1 - p(t, T.end, T.end + 0.5); if (f > 0) { ctx.fillStyle = `rgba(11,10,9,${f})`; ctx.fillRect(0, 0, W, H); }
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
      load('side', 'assets/truck-side.png'), load('front', 'assets/truck-front.png'), load('wheel0', 'assets/wheel0.png'), load('wheel1', 'assets/wheel1.png'),
      ...SERVICES.map(([k]) => load(k, `assets/${k}.jpg`)),
    ]);
    truckSide = grade(img.side, SIDE.w, SIDE.h); truckFront = grade(img.front, FRONT.w, FRONT.h);
    skyline = buildSkyline(); grain = buildGrain();
  })();

  window.STL = { ready, draw, DURATION, FPS: 30 };

  // live preview: plays on a loop unless the renderer is driving (?render)
  if (!location.search.includes('render')) {
    ready.then(() => {
      const t0 = performance.now();
      const tick = now => { draw(((now - t0) / 1000) % DURATION); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
})();
