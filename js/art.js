/* ═══════════════════════════════════════════════════════════════
   BUMPY: THE LAST FROG — swamp artwork
   Everything is painted procedurally on canvas: no sprites, no
   external images. Logical resolution is 1280 × 720.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const W = 1280;
  const H = 720;
  const HORIZON = 414;
  const MOON = { x: 1000, y: 146, r: 86 };
  const TAU = Math.PI * 2;
  const FONT_DISPLAY = '"Baloo 2", "Trebuchet MS", sans-serif';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ─────────────────────────── Palettes ─────────────────────────── */

  const PALETTES = {
    dusk: {
      sky: ["#06192a", "#0d3848", "#276168", "#b87f63", "#f0a25e"],
      moonTop: "#fff3cf", moonBottom: "#ffd486", moonGlow: "255, 208, 128",
      star: "255, 242, 214", treeFar: "#17454a", treeMid: "#0d2f34", treeNear: "#071f22",
      waterTop: "#2e6963", waterMid: "#164449", waterBottom: "#071b21",
      shimmer: "#ffd48a", mist: "210, 235, 220", firefly: "190, 245, 105",
      podA: "#b5ef70", podB: "#2b8a5e", podGlow: "185, 242, 91",
      cloud: "255, 196, 150", seed: 11, moonY: 146, moonR: 86
    },
    ember: {
      sky: ["#0f102e", "#2a2356", "#57386c", "#a95274", "#e48267"],
      moonTop: "#ffe2cf", moonBottom: "#ffb898", moonGlow: "255, 170, 160",
      star: "255, 232, 244", treeFar: "#2a2558", treeMid: "#181a40", treeNear: "#0d1029",
      waterTop: "#3d4474", waterMid: "#232a58", waterBottom: "#0a0f25",
      shimmer: "#ffb9a0", mist: "226, 205, 240", firefly: "204, 244, 120",
      podA: "#c0f276", podB: "#357c78", podGlow: "194, 242, 120",
      cloud: "255, 170, 170", seed: 29, moonY: 140, moonR: 92
    },
    blood: {
      sky: ["#12081d", "#331034", "#68193d", "#a63249", "#de6054"],
      moonTop: "#ffd0bd", moonBottom: "#ff8c7c", moonGlow: "255, 100, 98",
      star: "255, 220, 210", treeFar: "#3a1538", treeMid: "#210c25", treeNear: "#110716",
      waterTop: "#502446", waterMid: "#2c1232", waterBottom: "#0c0611",
      shimmer: "#ff9c8c", mist: "255, 190, 190", firefly: "255, 212, 112",
      podA: "#d7f57d", podB: "#6a6a3e", podGlow: "215, 245, 125",
      cloud: "255, 120, 130", seed: 53, moonY: 152, moonR: 98
    },
    dawn: {
      sky: ["#1c3658", "#405a83", "#a17f96", "#f1a481", "#ffd493"],
      moonTop: "#fff7dc", moonBottom: "#ffe0a0", moonGlow: "255, 214, 150",
      star: "255, 246, 228", treeFar: "#4a5a73", treeMid: "#2c4350", treeNear: "#152f33",
      waterTop: "#799d9c", waterMid: "#3e6d72", waterBottom: "#102c32",
      shimmer: "#ffe7b2", mist: "255, 238, 220", firefly: "255, 230, 130",
      podA: "#c8f28a", podB: "#3d8a66", podGlow: "200, 242, 138",
      cloud: "255, 210, 170", seed: 71, moonY: 160, moonR: 82
    }
  };

  /* ─────────────────────────── Static layers ─────────────────────────── */

  const bgCache = new Map();
  const fgCache = new Map();

  function drawStaticPad(g, x, y, rx, ry, rot, flower) {
    g.save();
    g.translate(x, y);
    g.rotate(rot || 0);
    // shadow in water
    g.fillStyle = "rgba(1, 12, 14, 0.35)";
    g.beginPath();
    g.ellipse(0, ry * 0.55, rx * 1.04, ry * 0.7, 0, 0, TAU);
    g.fill();
    // pad with a Pac-Man notch
    const notch = 0.3;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, notch, TAU - notch);
    g.lineTo(0, 0);
    g.closePath();
    const grad = g.createLinearGradient(0, -ry, 0, ry);
    grad.addColorStop(0, "#4fab5a");
    grad.addColorStop(0.55, "#2c844d");
    grad.addColorStop(1, "#175b42");
    g.fillStyle = grad;
    g.fill();
    g.strokeStyle = "rgba(4, 34, 28, 0.55)";
    g.lineWidth = 2.5;
    g.stroke();
    // veins
    g.strokeStyle = "rgba(150, 223, 122, 0.25)";
    g.lineWidth = 1.4;
    for (let a = -2.5; a <= 2.7; a += 0.55) {
      if (Math.abs(a) < 0.45) continue;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * rx * 0.86, Math.sin(a) * ry * 0.86);
      g.stroke();
    }
    // rim light
    g.strokeStyle = "rgba(196, 245, 150, 0.35)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, -0.8, rx * 0.93, ry * 0.85, 0, -2.6, -1.15);
    g.stroke();
    if (flower) drawLotus(g, rx * 0.62, -ry * 0.35, rx * 0.24);
    g.restore();
  }

  function drawLotus(g, x, y, size) {
    g.save();
    g.translate(x, y);
    g.scale(size / 14, size / 14);
    const petals = [-1.15, -0.75, -0.38, 0, 0.38, 0.75, 1.15];
    for (const a of petals) {
      g.save();
      g.rotate(a * 0.62);
      const grad = g.createLinearGradient(0, 0, 0, -18);
      grad.addColorStop(0, "#ff9fb4");
      grad.addColorStop(0.6, "#ffd6dd");
      grad.addColorStop(1, "#fff6e8");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-6, -7, -5, -15, 0, -19);
      g.bezierCurveTo(5, -15, 6, -7, 0, 0);
      g.fill();
      g.strokeStyle = "rgba(120, 45, 65, 0.28)";
      g.lineWidth = 1;
      g.stroke();
      g.restore();
    }
    g.fillStyle = "#ffd05a";
    g.beginPath();
    g.arc(0, -4, 3.5, 0, TAU);
    g.fill();
    g.restore();
  }

  function buildBackground(name) {
    const p = PALETTES[name] || PALETTES.dusk;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const rng = mulberry32(p.seed || 11);
    const moon = { x: MOON.x, y: p.moonY, r: p.moonR };

    // sky
    let grad = g.createLinearGradient(0, 0, 0, HORIZON);
    const stops = [0, 0.34, 0.62, 0.84, 1];
    p.sky.forEach((col, i) => grad.addColorStop(stops[i], col));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, HORIZON + 2);

    // stars
    for (let i = 0; i < 105; i++) {
      const sx = rng() * W;
      const sy = rng() * 320 + 8;
      const sr = 0.7 + rng() * 1.7;
      const sa = 0.22 + rng() * 0.6;
      const dz = Math.hypot(sx - moon.x, sy - moon.y);
      if (dz < moon.r * 2.1) continue;
      g.fillStyle = `rgba(${p.star}, ${sa})`;
      g.beginPath();
      g.arc(sx, sy, sr, 0, TAU);
      g.fill();
      if (sr > 2.0) {
        g.strokeStyle = `rgba(${p.star}, ${sa * 0.55})`;
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(sx - 5, sy); g.lineTo(sx + 5, sy);
        g.moveTo(sx, sy - 5); g.lineTo(sx, sy + 5);
        g.stroke();
      }
    }

    // high wispy clouds
    for (let i = 0; i < 7; i++) {
      const cx = rng() * W;
      const cy = 70 + rng() * 190;
      const cw = 130 + rng() * 250;
      const ch = 14 + rng() * 22;
      const cg = g.createRadialGradient(cx, cy, 0, cx, cy, cw);
      cg.addColorStop(0, `rgba(${p.cloud}, 0.15)`);
      cg.addColorStop(1, `rgba(${p.cloud}, 0)`);
      g.save();
      g.translate(cx, cy);
      g.scale(1, ch / cw);
      g.fillStyle = cg;
      g.beginPath();
      g.arc(0, 0, cw, 0, TAU);
      g.fill();
      g.restore();
    }

    // moon glow
    const glow = g.createRadialGradient(moon.x, moon.y, moon.r * 0.45, moon.x, moon.y, moon.r * 3.5);
    glow.addColorStop(0, `rgba(${p.moonGlow}, 0.46)`);
    glow.addColorStop(0.32, `rgba(${p.moonGlow}, 0.2)`);
    glow.addColorStop(0.7, `rgba(${p.moonGlow}, 0.055)`);
    glow.addColorStop(1, `rgba(${p.moonGlow}, 0)`);
    g.fillStyle = glow;
    g.fillRect(moon.x - moon.r * 3.6, moon.y - moon.r * 3.6, moon.r * 7.2, moon.r * 7.2);

    // moon disc
    const mg = g.createLinearGradient(moon.x - moon.r, moon.y - moon.r, moon.x + moon.r * 0.6, moon.y + moon.r);
    mg.addColorStop(0, p.moonTop);
    mg.addColorStop(1, p.moonBottom);
    g.fillStyle = mg;
    g.beginPath();
    g.arc(moon.x, moon.y, moon.r, 0, TAU);
    g.fill();
    // moon craters
    g.save();
    g.beginPath();
    g.arc(moon.x, moon.y, moon.r, 0, TAU);
    g.clip();
    const craters = [[-0.32, -0.22, 0.22], [0.22, 0.12, 0.15], [-0.12, 0.38, 0.12], [0.38, -0.38, 0.09], [-0.48, 0.26, 0.08]];
    for (const [cx, cy, cr] of craters) {
      g.fillStyle = "rgba(120, 80, 50, 0.11)";
      g.beginPath();
      g.arc(moon.x + cx * moon.r, moon.y + cy * moon.r, cr * moon.r, 0, TAU);
      g.fill();
    }
    g.fillStyle = "rgba(255, 255, 255, 0.14)";
    g.beginPath();
    g.arc(moon.x - moon.r * 0.28, moon.y - moon.r * 0.32, moon.r * 0.52, 0, TAU);
    g.fill();
    g.restore();

    // far tree line — soft rolling silhouettes
    g.fillStyle = p.treeFar;
    g.beginPath();
    g.moveTo(0, HORIZON + 4);
    const step = 26;
    for (let x = -30; x <= W + 30; x += step) {
      const edge = Math.pow(Math.abs(x - W / 2) / (W / 2), 1.45);
      const y = HORIZON - 34 - edge * 46 - rng() * 28;
      g.quadraticCurveTo(x - step * 0.5, y - 26 * rng(), x, y);
    }
    g.lineTo(W, HORIZON + 4);
    g.closePath();
    g.fill();

    // mid canopy silhouettes
    g.fillStyle = p.treeMid;
    g.beginPath();
    g.moveTo(0, HORIZON + 4);
    for (let x = -20; x <= W + 40; x += 36) {
      const edge = Math.pow(Math.abs(x - W / 2) / (W / 2), 1.25);
      const top = HORIZON - 22 - edge * 108 - rng() * 44;
      const r = 24 + rng() * 22;
      g.lineTo(x - r * 0.8, HORIZON - 6 - edge * 50);
      g.quadraticCurveTo(x - r * 0.55, top + r * 0.2, x, top);
      g.quadraticCurveTo(x + r * 0.6, top + r * 0.25, x + r * 0.8, HORIZON - 8 - edge * 50);
    }
    g.lineTo(W, HORIZON + 4);
    g.closePath();
    g.fill();

    // tiny distant fireflies / village-less glow specks at tree line
    for (let i = 0; i < 20; i++) {
      const fx = 60 + rng() * (W - 120);
      const fy = HORIZON - 24 - rng() * 84;
      g.fillStyle = `rgba(${p.moonGlow}, ${0.1 + rng() * 0.16})`;
      g.beginPath();
      g.arc(fx, fy, 1 + rng() * 1.5, 0, TAU);
      g.fill();
    }

    // horizon glow band
    const hb = g.createLinearGradient(0, HORIZON - 44, 0, HORIZON + 6);
    hb.addColorStop(0, `rgba(${p.moonGlow}, 0)`);
    hb.addColorStop(0.7, `rgba(${p.moonGlow}, 0.15)`);
    hb.addColorStop(1, `rgba(${p.moonGlow}, 0.05)`);
    g.fillStyle = hb;
    g.fillRect(0, HORIZON - 44, W, 50);

    // water base
    grad = g.createLinearGradient(0, HORIZON, 0, H);
    grad.addColorStop(0, p.waterTop);
    grad.addColorStop(0.32, p.waterMid);
    grad.addColorStop(1, p.waterBottom);
    g.fillStyle = grad;
    g.fillRect(0, HORIZON, W, H - HORIZON);

    // distant bank line
    g.fillStyle = "rgba(2, 12, 16, 0.5)";
    g.fillRect(0, HORIZON, W, 5);
    g.fillStyle = "rgba(255, 244, 217, 0.08)";
    g.fillRect(0, HORIZON + 5, W, 1.5);

    // moon reflection on water
    for (let i = 0; i < 24; i++) {
      const y = HORIZON + 10 + i * 11.5;
      const w = 96 - i * 1.8 + Math.sin(i * 1.7) * 22;
      const x = moon.x + Math.sin(i * 2.3) * 20;
      const a = 0.2 - i * 0.006;
      const rg = g.createLinearGradient(x - w, y, x + w, y);
      rg.addColorStop(0, `rgba(${p.moonGlow}, 0)`);
      rg.addColorStop(0.5, `rgba(${p.moonGlow}, ${Math.max(0.03, a)})`);
      rg.addColorStop(1, `rgba(${p.moonGlow}, 0)`);
      g.fillStyle = rg;
      g.beginPath();
      g.ellipse(x, y, w, 2.6 + (i % 3), 0, 0, TAU);
      g.fill();
    }

    // dark water ripples and reflections of the tree line
    for (let i = 0; i < 34; i++) {
      const y = HORIZON + 14 + rng() * 250;
      const x = rng() * W;
      const w = 26 + rng() * 95;
      g.strokeStyle = `rgba(4, 18, 24, ${0.1 + rng() * 0.18})`;
      g.lineWidth = 1.2 + rng() * 1.4;
      g.beginPath();
      g.moveTo(x - w, y);
      g.quadraticCurveTo(x, y + 2.5, x + w, y);
      g.stroke();
      if (rng() > 0.5) {
        g.strokeStyle = `rgba(${p.shimmer}, ${0.05 + rng() * 0.07})`;
        g.beginPath();
        g.moveTo(x - w * 0.5, y - 2);
        g.quadraticCurveTo(x, y - 0.5, x + w * 0.5, y - 2);
        g.stroke();
      }
    }

    // far bank reeds in ones and twos
    g.strokeStyle = p.treeNear;
    g.lineCap = "round";
    for (let i = 0; i < 28; i++) {
      const rx = rng() * W;
      const h = 20 + rng() * 42;
      g.lineWidth = 2 + rng() * 2;
      g.beginPath();
      g.moveTo(rx, HORIZON + 4);
      g.quadraticCurveTo(rx + (rng() - 0.5) * 16, HORIZON - h * 0.5, rx + (rng() - 0.5) * 26, HORIZON - h);
      g.stroke();
    }

    // static lily pads (mid + far)
    const pads = [
      [168, 478, 38, 10, -0.06, false], [306, 512, 54, 14, 0.05, false],
      [1088, 482, 44, 12, 0.04, false], [1170, 560, 68, 17, -0.05, true],
      [250, 578, 76, 19, 0.04, false], [1010, 632, 86, 22, -0.05, false],
      [126, 662, 72, 18, -0.08, true], [884, 694, 74, 18, 0.03, false]
    ];
    for (const [x, y, rx, ry, rot, flower] of pads) drawStaticPad(g, x, y, rx, ry, rot, flower);

    // gentle darkening of the bottom for foreground readability
    const bottom = g.createLinearGradient(0, H - 160, 0, H);
    bottom.addColorStop(0, "rgba(2, 12, 14, 0)");
    bottom.addColorStop(1, "rgba(2, 10, 12, 0.42)");
    g.fillStyle = bottom;
    g.fillRect(0, H - 160, W, 160);

    void easeOutCubic;
    return c;
  }

  function buildForeground(name) {
    const p = PALETTES[name] || PALETTES.dusk;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const rng = mulberry32((p.seed || 11) * 7 + 3);
    const dark = p.treeNear;

    // left reed colony
    g.save();
    g.lineCap = "round";
    for (let i = 0; i < 20; i++) {
      const baseX = -6 + rng() * 96;
      const baseY = H + 10;
      const height = 170 + rng() * 270;
      const bend = -40 + rng() * 110 + (baseX * 0.5);
      const tipX = baseX + bend;
      const tipY = baseY - height;
      g.strokeStyle = dark;
      g.lineWidth = 5 + rng() * 5;
      g.beginPath();
      g.moveTo(baseX, baseY);
      g.quadraticCurveTo(baseX + bend * 0.15, baseY - height * 0.55, tipX, tipY);
      g.stroke();
      if (i % 3 === 0) {
        // cattail
        g.save();
        g.translate(tipX, tipY + 26);
        g.rotate(Math.atan2(tipY - (baseY - height * 0.55), tipX - (baseX + bend * 0.15)) - Math.PI / 2);
        g.fillStyle = "#2a1b1f";
        g.beginPath();
        g.ellipse(0, 0, 8, 25, 0, 0, TAU);
        g.fill();
        g.fillStyle = "rgba(255, 220, 190, 0.12)";
        g.beginPath();
        g.ellipse(-2.5, -4, 2.4, 17, 0, 0, TAU);
        g.fill();
        g.restore();
      } else if (i % 3 === 1) {
        // long blade leaf
        g.strokeStyle = dark;
        g.lineWidth = 8 + rng() * 5;
        g.beginPath();
        g.moveTo(baseX, baseY - height * 0.45);
        g.quadraticCurveTo(baseX + 35, baseY - height * 0.75, baseX + 88, baseY - height * 0.62);
        g.stroke();
      }
    }
    // right reed colony
    for (let i = 0; i < 22; i++) {
      const baseX = W + 8 - rng() * 118;
      const baseY = H + 10;
      const height = 150 + rng() * 285;
      const bend = -100 + rng() * 90 - ((W - baseX) * 0.4);
      const tipX = baseX + bend;
      const tipY = baseY - height;
      g.strokeStyle = dark;
      g.lineWidth = 5 + rng() * 6;
      g.beginPath();
      g.moveTo(baseX, baseY);
      g.quadraticCurveTo(baseX + bend * 0.12, baseY - height * 0.55, tipX, tipY);
      g.stroke();
      if (i % 3 === 0) {
        g.save();
        g.translate(tipX, tipY + 28);
        g.rotate(Math.atan2(tipY - (baseY - height * 0.55), tipX - (baseX + bend * 0.12)) - Math.PI / 2);
        g.fillStyle = "#2a1b1f";
        g.beginPath();
        g.ellipse(0, 0, 8, 26, 0, 0, TAU);
        g.fill();
        g.restore();
      } else if (i % 3 === 2) {
        g.strokeStyle = dark;
        g.lineWidth = 9 + rng() * 5;
        g.beginPath();
        g.moveTo(baseX, baseY - height * 0.4);
        g.quadraticCurveTo(baseX - 42, baseY - height * 0.78, baseX - 102, baseY - height * 0.58);
        g.stroke();
      }
    }
    // low grassy fringe across bottom corners
    for (let i = 0; i < 46; i++) {
      const side = rng() > 0.5;
      const gx = side ? rng() * 190 : W - rng() * 190;
      const gh = 26 + rng() * 80;
      g.strokeStyle = dark;
      g.lineWidth = 4 + rng() * 5;
      g.beginPath();
      g.moveTo(gx, H + 4);
      g.quadraticCurveTo(gx + (side ? 1 : -1) * 18, H - gh * 0.5, gx + (side ? 1 : -1) * (18 + rng() * 38), H - gh);
      g.stroke();
    }
    g.restore();
    return c;
  }

  function background(name) {
    if (!bgCache.has(name)) bgCache.set(name, buildBackground(name));
    return bgCache.get(name);
  }
  function foreground(name) {
    if (!fgCache.has(name)) fgCache.set(name, buildForeground(name));
    return fgCache.get(name);
  }

  /* ─────────────────────────── Atmosphere ─────────────────────────── */

  const FIREFLY_SEEDS = (() => {
    const r = mulberry32(204);
    return Array.from({ length: 20 }, () => ({
      x: r() * W, y: 340 + r() * 360, rx: 14 + r() * 40, ry: 7 + r() * 22,
      sx: 0.25 + r() * 0.5, sy: 0.35 + r() * 0.6, ph: r() * TAU, sz: 1.4 + r() * 1.8, warm: r() > 0.62
    }));
  })();

  function drawAtmosphere(ctx, name, t) {
    const p = PALETTES[name] || PALETTES.dusk;
    const moon = { x: MOON.x, y: p.moonY, r: p.moonR };

    // moving moon-glitter on the water
    ctx.save();
    for (let i = 0; i < 15; i++) {
      const y = HORIZON + 18 + i * 17.5;
      const w = 24 + ((i * 37) % 72) + Math.sin(t * 0.9 + i * 1.4) * 18;
      const x = moon.x + Math.sin(t * 0.42 + i * 1.9) * 28 + ((i % 2) ? 14 : -10);
      ctx.fillStyle = `rgba(${p.moonGlow}, ${0.1 + (i % 3) * 0.035})`;
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(8, w), 2.2, 0, 0, TAU);
      ctx.fill();
    }
    // slow drifting mist bands over the horizon
    for (let i = 0; i < 5; i++) {
      const mx = ((t * (5 + i * 2.5) + i * 330) % (W + 520)) - 260;
      const my = 386 + i * 19;
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, 290);
      mg.addColorStop(0, `rgba(${p.mist}, 0.075)`);
      mg.addColorStop(1, `rgba(${p.mist}, 0)`);
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1, 0.16);
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, 0, 290, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // fireflies
    for (const f of FIREFLY_SEEDS) {
      const fx = f.x + Math.sin(t * f.sx + f.ph) * f.rx;
      const fy = f.y + Math.cos(t * f.sy + f.ph * 1.7) * f.ry;
      const pulse = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.7 + f.ph * 3), 2.2);
      const col = f.warm ? "255, 214, 120" : p.firefly;
      const gg = ctx.createRadialGradient(fx, fy, 0, fx, fy, f.sz * 7);
      gg.addColorStop(0, `rgba(${col}, ${0.5 * pulse})`);
      gg.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(fx, fy, f.sz * 7, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(${col}, ${0.35 + 0.6 * pulse})`;
      ctx.beginPath();
      ctx.arc(fx, fy, f.sz, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBackdrop(ctx, name) {
    ctx.drawImage(background(name), 0, 0, W, H);
  }
  function drawForeground(ctx, name) {
    ctx.drawImage(foreground(name), 0, 0, W, H);
  }

  /* ─────────────────────────── Bumpy ─────────────────────────── */

  function bumpyScale(heft) { return 1 + heft * 0.055; }
  function bumpyMouth(f) {
    const s = bumpyScale(f.heft || 0);
    return { x: f.x, y: (f.baseY || 612) + (f.bob || 0) - 93 * s };
  }

  function drawPad(ctx, x, y, rx, ry, t, opts) {
    opts = opts || {};
    ctx.save();
    ctx.translate(x, y);
    // soft shadow
    ctx.fillStyle = "rgba(1, 12, 14, 0.38)";
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.55, rx * 1.04, ry * 0.7, 0, 0, TAU);
    ctx.fill();
    // bobbing rotation
    ctx.rotate((opts.rot || -0.04) + Math.sin(t * 1.2 + (opts.phase || 0)) * 0.008);
    const bob = Math.sin(t * 1.55 + (opts.phase || 0)) * 1.6;
    ctx.translate(0, bob);
    const notch = 0.26 + Math.sin(t * 0.8 + (opts.phase || 0)) * 0.02;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, notch, TAU - notch);
    ctx.lineTo(0, 0);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, -ry, 0, ry);
    grad.addColorStop(0, "#62ba66");
    grad.addColorStop(0.48, "#2f8a50");
    grad.addColorStop(1, "#155a42");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "rgba(5, 34, 26, 0.72)";
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // veins
    ctx.strokeStyle = "rgba(174, 236, 140, 0.3)";
    ctx.lineWidth = 1.6;
    for (let a = -2.55; a <= 2.65; a += 0.5) {
      if (Math.abs(a) < 0.42) continue;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * rx * 0.86, Math.sin(a) * ry * 0.86);
      ctx.stroke();
    }
    // rim light
    ctx.strokeStyle = "rgba(212, 250, 166, 0.5)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -1, rx * 0.93, ry * 0.84, 0, -2.7, -1.2);
    ctx.stroke();
    // tiny water beads
    ctx.fillStyle = "rgba(220, 250, 235, 0.35)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.42, -ry * 0.28, 5, 2.2, -0.2, 0, TAU);
    ctx.fill();
    if (opts.flower) drawLotus(ctx, -rx * 0.64, ry * 0.1, rx * 0.2);
    ctx.restore();
  }

  function drawStar(ctx, x, y, r, color, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 === 0 ? r : r * 0.42;
      const a = (i / 8) * TAU - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawBumpy(ctx, f, t) {
    const s = bumpyScale(f.heft || 0);
    const bob = f.bob != null ? f.bob : Math.sin(t * 2.0) * 1.8;
    const open = clamp(f.mouthOpen || 0, 0, 1);
    const breath = 1 + Math.sin(t * 2.0) * 0.008;
    const lean = clamp((f.aimX - f.x) / 700, -1, 1) * 5;
    const clampY = clamp((f.baseY - f.aimY) / 380, 0, 1) * 3;

    ctx.save();
    ctx.translate(f.x, f.baseY + bob);
    if (f.stun > 0) {
      ctx.translate(Math.sin(t * 38) * 3.2, 0);
      ctx.rotate(Math.sin(t * 27) * 0.022);
    }
    ctx.scale(s, s * breath);

    // ground shadow
    ctx.fillStyle = "rgba(1, 16, 12, 0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 3, 76, 14, 0, 0, TAU);
    ctx.fill();

    // rear feet peeking out
    ctx.fillStyle = "#3f9636";
    ctx.strokeStyle = "#123a24";
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 73, -3, 27, 11, side * 0.12, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // haunches
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 48, -28);
      ctx.rotate(side * 0.22);
      const hg = ctx.createLinearGradient(0, -30, 0, 28);
      hg.addColorStop(0, "#8ee04c");
      hg.addColorStop(0.55, "#56b53e");
      hg.addColorStop(1, "#2f7e32");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 31, 28, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // body
    const bg = ctx.createLinearGradient(0, -124, 0, 2);
    bg.addColorStop(0, "#a6e956");
    bg.addColorStop(0.5, "#6cc743");
    bg.addColorStop(1, "#348534");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, -62, 62, 61, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#133a25";
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // back spots
    ctx.fillStyle = "rgba(24, 92, 42, 0.42)";
    for (const [sx, sy, sr] of [[-41, -76, 8], [44, -60, 7.5], [47, -84, 5], [-48, -44, 4.5]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
    }

    // cream belly
    const bellyGrad = ctx.createLinearGradient(0, -96, 0, -4);
    bellyGrad.addColorStop(0, "#fff2bd");
    bellyGrad.addColorStop(0.55, "#f2e29c");
    bellyGrad.addColorStop(1, "#c6d47a");
    ctx.fillStyle = bellyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -48, 41, 42, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(28, 82, 38, 0.24)";
    ctx.lineWidth = 2;
    ctx.stroke();
    // belly soft highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    ctx.beginPath();
    ctx.ellipse(-13, -58, 16, 22, -0.25, 0, TAU);
    ctx.fill();

    // throat sac
    const throatPulse = 1 + Math.sin(t * 2.4) * 0.06 + open * 0.1;
    ctx.save();
    ctx.translate(0, -73);
    ctx.scale(throatPulse, throatPulse);
    const tg = ctx.createRadialGradient(-5, -5, 2, 0, 0, 29);
    tg.addColorStop(0, "#e8f5a4");
    tg.addColorStop(0.7, "#b3da68");
    tg.addColorStop(1, "#84bd4d");
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 19, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(20, 72, 35, 0.32)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // front arms
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.strokeStyle = "#133a25";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(side * 45, -44);
      ctx.quadraticCurveTo(side * 62, -32, side * 60, -8);
      ctx.stroke();
      ctx.strokeStyle = "#64bd3e";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(side * 45, -44);
      ctx.quadraticCurveTo(side * 62, -32, side * 60, -8);
      ctx.stroke();
      // toes
      ctx.fillStyle = "#5cb93b";
      for (const toe of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.ellipse(side * 60 + toe, -4, 5.5, 4, 0, 0, TAU);
        ctx.fill();
      }
    }

    // head
    const headShift = lean * 0.7;
    ctx.save();
    ctx.translate(headShift, 0);
    const hg = ctx.createLinearGradient(0, -142, 0, -66);
    hg.addColorStop(0, "#c1f567");
    hg.addColorStop(0.55, "#7bd347");
    hg.addColorStop(1, "#4fa637");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(0, -104, 61, 39, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#133a25";
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // little freckles
    ctx.fillStyle = "rgba(25, 92, 42, 0.34)";
    ctx.beginPath(); ctx.arc(-22, -124, 3.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-10, -131, 2.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(24, -123, 2.8, 0, TAU); ctx.fill();

    // cheek blush
    ctx.fillStyle = "rgba(255, 146, 92, 0.27)";
    ctx.beginPath(); ctx.ellipse(-42, -92, 10, 5.5, -0.15, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(42, -92, 10, 5.5, 0.15, 0, TAU); ctx.fill();

    // nostrils
    ctx.fillStyle = "rgba(16, 55, 31, 0.78)";
    ctx.beginPath(); ctx.ellipse(-10, -114, 2.4, 3.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, -114, 2.4, 3.2, 0, 0, TAU); ctx.fill();

    // mouth
    if (open > 0.04) {
      const mx = 15 + open * 18;
      const my = 4 + open * 15;
      ctx.fillStyle = "#4a1429";
      ctx.beginPath();
      ctx.ellipse(0, -92, mx, my, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#123a24";
      ctx.lineWidth = 3.6;
      ctx.stroke();
      // tongue base
      ctx.fillStyle = "#ff6f9e";
      ctx.beginPath();
      ctx.ellipse(0, -92 + my * 0.36, mx * 0.6, my * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
      ctx.beginPath();
      ctx.ellipse(-mx * 0.35, -92 - my * 0.2, mx * 0.16, my * 0.16, -0.4, 0, TAU);
      ctx.fill();
    } else {
      ctx.strokeStyle = "#102f1f";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-35, -97);
      ctx.quadraticCurveTo(0, -81, 35, -97);
      ctx.stroke();
      ctx.strokeStyle = "rgba(16, 47, 31, 0.5)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-42, -100); ctx.lineTo(-35, -97);
      ctx.moveTo(42, -100); ctx.lineTo(35, -97);
      ctx.stroke();
    }

    // eye bumps
    const eyeY = -136;
    const aimAng = Math.atan2(f.aimY - (f.baseY - 136 * s), f.aimX - f.x - headShift);
    const lookX = Math.cos(aimAng) * 6.2;
    const lookY = Math.sin(aimAng) * 5.2 - clampY * 0.5;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 37, eyeY);
      const eg = ctx.createRadialGradient(-6, -9, 2, 0, 0, 27);
      eg.addColorStop(0, "#d7ff86");
      eg.addColorStop(0.6, "#92e04c");
      eg.addColorStop(1, "#5fb23b");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, 0, 24.5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#133a25";
      ctx.lineWidth = 4.2;
      ctx.stroke();

      const closed = (f.blink || 0) > 0.5;
      if (closed || f.stun > 0) {
        // closed / dizzy eye
        ctx.fillStyle = "#74c843";
        ctx.beginPath();
        ctx.arc(0, 0, 17.5, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#123622";
        ctx.lineWidth = 3.6;
        ctx.lineCap = "round";
        if (f.stun > 0) {
          ctx.beginPath();
          ctx.moveTo(-7, -7); ctx.lineTo(7, 7);
          ctx.moveTo(7, -7); ctx.lineTo(-7, 7);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 2, 10, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
      } else {
        // sclera
        ctx.fillStyle = "#fff9e8";
        ctx.beginPath();
        ctx.arc(0, 0, 17.5, 0, TAU);
        ctx.fill();
        // warm shadow at top of eye
        const sg = ctx.createLinearGradient(0, -17, 0, 15);
        sg.addColorStop(0, "rgba(134, 96, 40, 0.24)");
        sg.addColorStop(0.45, "rgba(134, 96, 40, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, 17.2, 0, TAU);
        ctx.fill();
        // pupil
        const px = clamp(lookX + side * 0.6, -7, 7);
        const py = clamp(lookY, -7, 6);
        ctx.fillStyle = "#10261a";
        ctx.beginPath();
        ctx.ellipse(px, py, 8.2, 9.2, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.beginPath();
        ctx.arc(px - 3, py - 3.2, 2.7, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
        ctx.beginPath();
        ctx.arc(px + 3, py + 3, 1.4, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore(); // head

    // dizzy stars
    if (f.stun > 0) {
      for (let i = 0; i < 3; i++) {
        const a = t * 5 + i * (TAU / 3);
        drawStar(ctx, Math.cos(a) * 47, -170 + Math.sin(a) * 12, 9, i === 1 ? "#fff1b8" : "#ffc857", a * 0.8);
      }
    }

    ctx.restore();
  }

  /* ─────────────────────────── Tongue & reticle ─────────────────────────── */

  function drawTongue(ctx, mouth, tip, attached, t, stunned) {
    const dx = tip.x - mouth.x;
    const dy = tip.y - mouth.y;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const nx = -dy / len;
    const ny = dx / len;
    // gentle sag and ripple while extending
    const sag = Math.sin(Math.min(1, len / 340) * Math.PI * 0.5) * 10 + Math.sin(t * 24) * 1.6;
    const cx = (mouth.x + tip.x) / 2 + nx * sag * 0.35;
    const cy = (mouth.y + tip.y) / 2 + ny * sag * 0.35 + sag * 0.65;

    ctx.save();
    ctx.lineCap = "round";
    // outline
    ctx.strokeStyle = "rgba(72, 16, 45, 0.85)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(mouth.x, mouth.y);
    ctx.quadraticCurveTo(cx, cy, tip.x, tip.y);
    ctx.stroke();
    // main pink
    const tg = ctx.createLinearGradient(mouth.x, mouth.y, tip.x, tip.y);
    tg.addColorStop(0, stunned ? "#d5a4b5" : "#ff8eb4");
    tg.addColorStop(0.6, stunned ? "#c68ca0" : "#ff699c");
    tg.addColorStop(1, stunned ? "#b57a90" : "#ff508a");
    ctx.strokeStyle = tg;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(mouth.x, mouth.y);
    ctx.quadraticCurveTo(cx, cy, tip.x, tip.y);
    ctx.stroke();
    // highlight
    ctx.strokeStyle = "rgba(255, 220, 232, 0.55)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(mouth.x + nx * 2.5, mouth.y + ny * 2.5);
    ctx.quadraticCurveTo(cx + nx * 2.5, cy + ny * 2.5, tip.x + nx * 2, tip.y + ny * 2);
    ctx.stroke();
    // tip bulb
    const rg = ctx.createRadialGradient(tip.x - 3, tip.y - 3, 1, tip.x, tip.y, 13);
    rg.addColorStop(0, attached ? "#ffd0df" : "#ffb3ce");
    rg.addColorStop(0.6, "#ff699c");
    rg.addColorStop(1, "#d83b74");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 11.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(72, 16, 45, 0.7)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  function drawReticle(ctx, x, y, t, ready, danger, hidden) {
    if (hidden) return;
    ctx.save();
    ctx.translate(x, y);
    const col = danger ? "#ff8a70" : (ready ? "#fff4d9" : "rgba(255, 244, 217, 0.55)");
    ctx.rotate(t * 0.35);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = ready ? 0.95 : 0.55;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.arc(0, 0, 19 + (ready ? Math.sin(t * 3 + i) * 0.8 : 0), -0.44, 0.44);
      ctx.stroke();
    }
    ctx.rotate(-t * 0.35);
    ctx.fillStyle = danger ? "#ff8a70" : (ready ? "#b9f25b" : "rgba(255,244,217,0.5)");
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* ─────────────────────────── Flies ─────────────────────────── */

  const FLY_STYLES = {
    drone: { body: "#ffc857", bodyHi: "#ffe7a6", dark: "#8a4f14", eye: "#ff6b57", wing: "rgba(255, 244, 214, 0.6)", glow: "255, 200, 87" },
    dart: { body: "#61e2ff", bodyHi: "#d2fbff", dark: "#155f8c", eye: "#ff4f73", wing: "rgba(200, 246, 255, 0.6)", glow: "97, 226, 255" },
    bait: { body: "#ff9166", bodyHi: "#ffd4c0", dark: "#8e372c", eye: "#ffe66d", wing: "rgba(255, 224, 208, 0.58)", glow: "255, 145, 102" },
    guard: { body: "#e05a55", bodyHi: "#ffb3a6", dark: "#541a29", eye: "#ffe66d", wing: "rgba(255, 214, 204, 0.46)", glow: "224, 90, 85" }
  };
  const FLY_RADIUS = { drone: 22, dart: 19, bait: 21, guard: 26 };

  function drawFly(ctx, fly, t) {
    const type = fly.type || "drone";
    const st = FLY_STYLES[type] || FLY_STYLES.drone;
    const big = type === "guard" ? 1.22 : 1;
    const alpha = fly.alpha != null ? fly.alpha : 1;
    const scale = (fly.scale != null ? fly.scale : 1) * big;
    if (alpha <= 0.01 || scale <= 0.01) return;
    const angle = fly.angle != null ? fly.angle : Math.atan2(fly.vy || 0, fly.vx || 1);
    const flap = Math.sin((fly.age || 0) * (type === "dart" ? 58 : 46) + (fly.phase || 0));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(fly.x, fly.y);
    // soft aura, makes flies glow against the dusk
    const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, (type === "guard" ? 36 : 30) * scale);
    gr.addColorStop(0, `rgba(${st.glow}, 0.24)`);
    gr.addColorStop(1, `rgba(${st.glow}, 0)`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, 38 * scale, 0, TAU);
    ctx.fill();

    ctx.rotate(angle);
    ctx.scale(scale, scale);

    if (type === "dart") {
      // speed streak
      const sg = ctx.createLinearGradient(-38, 0, -8, 0);
      sg.addColorStop(0, "rgba(97, 226, 255, 0)");
      sg.addColorStop(1, "rgba(97, 226, 255, 0.38)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.lineTo(-40, 0);
      ctx.lineTo(-8, 5);
      ctx.closePath();
      ctx.fill();
    }

    // wings (behind)
    ctx.fillStyle = st.wing;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 1;
    for (const [wy, rot, rx, ry] of [[-8, -0.5 + flap * 0.3, 13, 5.8], [-4, -0.05 - flap * 0.24, 10.5, 4.4]]) {
      ctx.save();
      ctx.translate(-2, wy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(-rx * 0.68, 0, rx, ry, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // legs
    ctx.strokeStyle = st.dark;
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    for (const lx of [-2, 3, 7]) {
      ctx.beginPath();
      ctx.moveTo(lx, 2);
      ctx.quadraticCurveTo(lx - 1, 9, lx - 4, 12);
      ctx.stroke();
    }

    // abdomen
    const ag = ctx.createLinearGradient(-18, -9, -2, 9);
    ag.addColorStop(0, st.bodyHi);
    ag.addColorStop(0.45, st.body);
    ag.addColorStop(1, st.dark);
    ctx.fillStyle = ag;
    ctx.strokeStyle = "rgba(24, 18, 14, 0.72)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-7, 0, 12.5, 9.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // abdomen stripes
    ctx.strokeStyle = "rgba(44, 24, 10, 0.42)";
    ctx.lineWidth = 2;
    for (const sx of [-12, -7.5, -3]) {
      ctx.beginPath();
      ctx.moveTo(sx, -8.2);
      ctx.quadraticCurveTo(sx - 2.5, 0, sx, 8.2);
      ctx.stroke();
    }
    // glossy back
    ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
    ctx.beginPath();
    ctx.ellipse(-10, -4.2, 5.5, 2.2, -0.2, 0, TAU);
    ctx.fill();

    // thorax + head
    ctx.fillStyle = st.dark;
    ctx.beginPath();
    ctx.arc(4, -1, 6.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = st.body;
    ctx.strokeStyle = "rgba(24, 18, 14, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(11, -1, 6, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // eyes
    ctx.fillStyle = st.eye;
    ctx.beginPath(); ctx.arc(13.3, -3.6, 3.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(13.3, 1.8, 3.0, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.beginPath(); ctx.arc(14.2, -4.5, 1.0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(14.2, 0.9, 0.9, 0, TAU); ctx.fill();

    if (type === "bait") {
      // lantern abdomen — the bait glows brightest
      const lg = ctx.createRadialGradient(-11, 1, 0, -11, 1, 10);
      lg.addColorStop(0, "rgba(255, 250, 200, 0.95)");
      lg.addColorStop(0.45, "rgba(255, 220, 100, 0.6)");
      lg.addColorStop(1, "rgba(255, 200, 90, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(-11, 1, 10, 0, TAU);
      ctx.fill();
    }

    if (type === "guard") {
      const armored = fly.armor !== 0;
      ctx.strokeStyle = armored ? "#341320" : "rgba(52, 19, 32, 0.55)";
      ctx.lineWidth = armored ? 3.4 : 2.2;
      // carapace around abdomen
      ctx.beginPath();
      ctx.ellipse(-7, 0, 15.4, 12, 0, 0.4, Math.PI * 1.4);
      ctx.stroke();
      if (armored) {
        ctx.strokeStyle = "rgba(255, 196, 170, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(-7, 0, 14.4, 11, 0, Math.PI * 1.05, Math.PI * 1.45);
        ctx.stroke();
        // visor
        ctx.fillStyle = "#3a1626";
        ctx.beginPath();
        ctx.ellipse(13, -0.8, 5.2, 6.8, 0.12, 0.2, Math.PI * 1.8);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 220, 190, 0.35)";
        ctx.beginPath();
        ctx.arc(12.4, -3.4, 1.3, 0, TAU);
        ctx.fill();
      } else {
        // cracked armor
        ctx.strokeStyle = "#ffe08a";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-14, -5); ctx.lineTo(-9, -1); ctx.lineTo(-12, 3); ctx.lineTo(-6, 6);
        ctx.moveTo(-2, -6); ctx.lineTo(1, 0); ctx.lineTo(-2, 5);
        ctx.stroke();
      }
      // little shoulder spikes
      ctx.fillStyle = "#341320";
      ctx.beginPath(); ctx.moveTo(-2, -7); ctx.lineTo(2, -13); ctx.lineTo(5, -7); ctx.closePath(); ctx.fill();
    }

    if (fly.hitFlash > 0) {
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = `rgba(255, 255, 255, ${clamp(fly.hitFlash, 0, 1) * 0.65})`;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ─────────────────────────── Eggs, pods, hazards ─────────────────────────── */

  function drawEgg(ctx, egg, t) {
    const remain = clamp(egg.timer / egg.maxTimer, 0, 1);
    const urgent = remain < 0.36;
    const shake = urgent ? Math.sin(t * 34 + egg.phase) * (1 - remain) * 4 : 0;
    const bob = Math.sin(t * 2.2 + egg.phase) * 2.2;
    ctx.save();
    ctx.translate(egg.x + shake, egg.y + bob);
    // glow
    const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    gr.addColorStop(0, urgent ? "rgba(255, 150, 105, 0.32)" : "rgba(255, 224, 140, 0.24)");
    gr.addColorStop(1, "rgba(255, 210, 100, 0)");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, TAU);
    ctx.fill();
    // leaf cradle
    ctx.fillStyle = "#2d7a4d";
    ctx.strokeStyle = "rgba(5, 34, 26, 0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 9, 29, 11, -0.08, 0.1, Math.PI - 0.1);
    ctx.quadraticCurveTo(0, 22, 0, 9);
    ctx.fill();
    ctx.stroke();
    // roe cluster
    const roes = [[-9, -3, 7.2], [3, -6, 7.8], [11, 2, 6.4], [-2, 5, 8.2], [-12, 6, 5.2]];
    for (const [rx, ry, rr] of roes) {
      const rg = ctx.createRadialGradient(rx - rr * 0.35, ry - rr * 0.4, 0.5, rx, ry, rr);
      rg.addColorStop(0, "#fffbe8");
      rg.addColorStop(0.45, "#ffe9a8");
      rg.addColorStop(1, urgent ? "#ff9d6b" : "#f2b247");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(104, 62, 20, 0.7)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 148, 88, 0.65)";
      ctx.beginPath();
      ctx.arc(rx + 1.8, ry + 0.3, rr * 0.2, 0, TAU);
      ctx.fill();
    }
    // hatch timer ring
    ctx.strokeStyle = "rgba(255, 244, 217, 0.18)";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 27.5, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = urgent ? "#ff8266" : "#ffd166";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 27.5, -Math.PI / 2, -Math.PI / 2 + TAU * remain);
    ctx.stroke();
    ctx.restore();
  }

  function drawPod(ctx, pod, t) {
    if (!pod.active) return;
    const p = pod.palette || {};
    const scale = pod.scale != null ? pod.scale : 1;
    const ph = pod.phase || 0;
    const bob = Math.sin(t * 1.55 + ph) * 6;
    const dangerPulse = 0.5 + 0.5 * Math.sin(t * 2.1 + ph);
    ctx.save();
    ctx.translate(pod.x, pod.y + bob);
    ctx.scale(scale, scale);

    // warning halo
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 64);
    glow.addColorStop(0, `rgba(${p.podGlow || "185, 242, 91"}, ${0.12 + dangerPulse * 0.06})`);
    glow.addColorStop(1, `rgba(${p.podGlow || "185, 242, 91"}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, TAU);
    ctx.fill();

    // little "do not lick" dashed ring
    ctx.strokeStyle = "rgba(255, 244, 217, 0.2)";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 9]);
    ctx.lineDashOffset = -t * 7;
    ctx.beginPath();
    ctx.arc(0, 0, 40 + dangerPulse * 2.5, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // leaves on top
    ctx.fillStyle = p.podB || "#2b8a5e";
    ctx.strokeStyle = "rgba(5, 36, 26, 0.55)";
    ctx.lineWidth = 2.2;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 10, -24);
      ctx.rotate(side * 0.55);
      ctx.beginPath();
      ctx.ellipse(0, -9, 8, 16, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // curly tendril
    ctx.strokeStyle = "rgba(170, 230, 130, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.bezierCurveTo(8, -42, -10, -48, -2, -58);
    ctx.stroke();

    // pod body
    const pg = ctx.createRadialGradient(-9, -11, 2, 0, 2, 31);
    pg.addColorStop(0, p.podA || "#b5ef70");
    pg.addColorStop(0.58, p.podB || "#2b8a5e");
    pg.addColorStop(1, "#123f3c");
    ctx.fillStyle = pg;
    ctx.strokeStyle = "rgba(6, 36, 28, 0.8)";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // ribs
    ctx.strokeStyle = "rgba(9, 48, 38, 0.32)";
    ctx.lineWidth = 2;
    for (const off of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.ellipse(off * 0.55, 0, 20, 26, 0.1, -1.05, 1.05);
      ctx.stroke();
    }
    // glowing spores
    const spots = [[-9, -5, 4.2], [6, -10, 3.4], [8, 5, 4.6], [-5, 10, 3.4]];
    for (const [sx, sy, sr] of spots) {
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 2.2);
      sg.addColorStop(0, "rgba(255, 252, 214, 0.98)");
      sg.addColorStop(0.45, "rgba(255, 220, 100, 0.85)");
      sg.addColorStop(1, "rgba(255, 210, 90, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 2.2, 0, TAU);
      ctx.fill();
    }
    // shine
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.beginPath();
    ctx.ellipse(-10, -12, 7, 3.5, -0.65, 0, TAU);
    ctx.fill();

    // orbiting motes
    for (let i = 0; i < 3; i++) {
      const a = t * 1.1 + i * (TAU / 3) + ph;
      ctx.fillStyle = `rgba(255, 236, 140, ${0.35 + 0.3 * Math.sin(a * 2)})`;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 34, Math.sin(a) * 30, 2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCloud(ctx, cloud, t) {
    const life = clamp(cloud.life / cloud.maxLife, 0, 1);
    const grow = easeOutCubic(clamp((1 - life) * 3.5 + 0.35, 0.35, 1));
    const r = cloud.r * grow;
    const alpha = Math.min(1, life * 1.8);
    ctx.save();
    ctx.translate(cloud.x, cloud.y);
    const gr = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r);
    gr.addColorStop(0, `rgba(196, 245, 112, ${0.34 * alpha})`);
    gr.addColorStop(0.55, `rgba(120, 200, 96, ${0.22 * alpha})`);
    gr.addColorStop(1, "rgba(90, 150, 90, 0)");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    // billowing blobs
    const blobs = [[-0.34, 0.1, 0.34], [0.25, -0.18, 0.38], [0.34, 0.22, 0.28], [-0.1, -0.34, 0.3], [0, 0.12, 0.42]];
    for (let i = 0; i < blobs.length; i++) {
      const [bx, by, br] = blobs[i];
      const wob = Math.sin(t * 1.8 + i * 2.1) * 0.05;
      const bg = ctx.createRadialGradient(bx * r, by * r - r * 0.1, 2, bx * r, by * r, br * r * 1.3);
      bg.addColorStop(0, `rgba(212, 250, 140, ${0.2 * alpha})`);
      bg.addColorStop(0.65, `rgba(128, 208, 104, ${0.14 * alpha})`);
      bg.addColorStop(1, "rgba(110, 180, 100, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc((bx + wob) * r, by * r, br * r * 1.3, 0, TAU);
      ctx.fill();
    }
    // crackling bubbles
    for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + i * 1.7 + (cloud.seed || 0);
      const rr = r * (0.28 + (i % 3) * 0.2);
      ctx.strokeStyle = `rgba(235, 255, 180, ${0.28 * alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a * 1.3) * rr * 0.72, 2.2 + (i % 2) * 1.4, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWarning(ctx, x, y, progress, radius, t) {
    const pr = clamp(progress, 0, 1);
    ctx.save();
    ctx.translate(x, y);
    const rr = radius * (1.14 - pr * 0.14);
    const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, rr);
    gr.addColorStop(0, `rgba(255, 118, 87, ${0.08 + pr * 0.16})`);
    gr.addColorStop(0.7, `rgba(255, 118, 87, ${0.04 + pr * 0.08})`);
    gr.addColorStop(1, "rgba(255, 118, 87, 0)");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(0, 0, rr, rr * 0.38, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 138, 112, ${0.35 + pr * 0.5})`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -t * 30;
    ctx.beginPath();
    ctx.ellipse(0, 0, rr, rr * 0.38, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawBomb(ctx, bomb, t) {
    ctx.save();
    ctx.translate(bomb.x, bomb.y);
    ctx.rotate(bomb.rot || 0);
    const r = bomb.r || 10;
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r * 1.9);
    gr.addColorStop(0, "rgba(230, 255, 160, 0.5)");
    gr.addColorStop(0.5, "rgba(160, 235, 100, 0.2)");
    gr.addColorStop(1, "rgba(120, 200, 90, 0)");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, TAU);
    ctx.fill();
    const bg = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 1, 0, 0, r);
    bg.addColorStop(0, "#f2ffc4");
    bg.addColorStop(0.5, "#b9ee6c");
    bg.addColorStop(1, "#4c9a55");
    ctx.fillStyle = bg;
    ctx.strokeStyle = "rgba(20, 66, 44, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.34, r * 0.24, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* ─────────────────────────── The Queen ─────────────────────────── */

  function drawQueen(ctx, q, t) {
    const spent = q.state === "spent" || q.state === "swallow";
    const enraged = !!q.enraged && !spent;
    const alpha = q.alpha != null ? q.alpha : 1;
    const sc = (q.scale != null ? q.scale : 1) * (spent ? 0.96 : 1);
    if (alpha <= 0.01) return;
    const pulse = 1 + Math.sin(t * (enraged ? 6.5 : 3.4)) * 0.045;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(q.x, q.y);
    ctx.scale(sc, sc);

    // ominous aura
    const aura = ctx.createRadialGradient(0, 0, 30, 0, 12, 190 * pulse);
    if (spent) {
      aura.addColorStop(0, "rgba(255, 205, 120, 0.2)");
      aura.addColorStop(0.55, "rgba(255, 170, 90, 0.08)");
      aura.addColorStop(1, "rgba(255, 170, 90, 0)");
    } else if (enraged) {
      aura.addColorStop(0, "rgba(255, 86, 112, 0.3)");
      aura.addColorStop(0.55, "rgba(255, 70, 90, 0.12)");
      aura.addColorStop(1, "rgba(255, 70, 90, 0)");
    } else {
      aura.addColorStop(0, "rgba(255, 96, 176, 0.24)");
      aura.addColorStop(0.55, "rgba(210, 76, 190, 0.1)");
      aura.addColorStop(1, "rgba(180, 70, 200, 0)");
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 12, 196 * pulse, 0, TAU);
    ctx.fill();

    // wings — four long translucent sails
    const wingStops = spent ? ["rgba(255, 222, 200, 0.32)", "rgba(255, 188, 160, 0.1)"] : enraged
      ? ["rgba(255, 180, 190, 0.42)", "rgba(255, 100, 130, 0.1)"]
      : ["rgba(255, 188, 230, 0.36)", "rgba(170, 120, 255, 0.09)"];
    const flapAmt = spent ? 0.05 : (enraged ? 0.2 : 0.13);
    const flap = Math.sin(t * (enraged ? 36 : 23)) * flapAmt;
    for (const side of [-1, 1]) {
      for (const k of [0, 1]) {
        ctx.save();
        ctx.translate(side * 14, -20);
        ctx.scale(side, 1);
        ctx.rotate((k === 0 ? -0.13 : 0.34) + flap * (k === 0 ? 1 : 0.72) + (spent ? (k === 0 ? 0.28 : 0.42) : 0));
        const len = k === 0 ? 128 : 108;
        const wd = k === 0 ? 42 : 34;
        const wg = ctx.createLinearGradient(0, 0, len, 0);
        wg.addColorStop(0, wingStops[0]);
        wg.addColorStop(1, wingStops[1]);
        ctx.fillStyle = wg;
        ctx.strokeStyle = "rgba(255, 232, 244, 0.45)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(len * 0.3, -wd * 1.25, len * 0.8, -wd * 1.12, len, -wd * 0.14);
        ctx.bezierCurveTo(len * 0.78, wd * 0.5, len * 0.3, wd * 0.52, 0, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // wing veins
        ctx.strokeStyle = "rgba(255, 236, 248, 0.28)";
        ctx.lineWidth = 1.7;
        for (const vy of [-0.34, -0.06, 0.2]) {
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.quadraticCurveTo(len * 0.5, vy * wd * 1.4, len * 0.9, vy * wd);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // legs
    ctx.strokeStyle = "#3a1236";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      for (const [ox, oy, ex, ey] of [[20, -14, 38, 12], [23, -4, 44, 28], [19, 6, 36, 46]]) {
        ctx.beginPath();
        ctx.moveTo(side * ox, oy);
        ctx.quadraticCurveTo(side * (ox + 15), (oy + ey) / 2 - 4, side * ex, ey);
        ctx.stroke();
      }
    }

    // abdomen
    const ab = ctx.createLinearGradient(0, -12, 0, 80);
    ab.addColorStop(0, enraged ? "#e2478c" : "#c23a83");
    ab.addColorStop(0.5, "#82205f");
    ab.addColorStop(1, "#42123f");
    ctx.fillStyle = ab;
    ctx.strokeStyle = "#250b25";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.bezierCurveTo(46, -20, 47, 42, 36, 60);
    ctx.bezierCurveTo(26, 78, 10, 85, 0, 88);
    ctx.bezierCurveTo(-10, 85, -26, 78, -36, 60);
    ctx.bezierCurveTo(-47, 42, -46, -20, 0, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // abdomen stripes
    ctx.strokeStyle = "rgba(42, 10, 42, 0.62)";
    ctx.lineWidth = 4.5;
    for (const [yy, ww] of [[8, 41], [25, 38], [42, 31], [58, 22]]) {
      ctx.beginPath();
      ctx.ellipse(0, yy, ww, 9.5, 0, 0.12, Math.PI - 0.12);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255, 160, 214, 0.3)";
    ctx.lineWidth = 2.2;
    for (const [yy, ww] of [[7, 41], [24, 38], [41, 31]]) {
      ctx.beginPath();
      ctx.ellipse(0, yy - 1, ww, 9.5, 0, 0.28, Math.PI - 0.42);
      ctx.stroke();
    }

    // brood glow on the abdomen
    if (!spent) {
      const broodPulse = 0.72 + 0.28 * Math.sin(t * (enraged ? 9 : 4.6));
      const bgGlow = ctx.createRadialGradient(0, 60, 2, 0, 60, 36 * broodPulse);
      bgGlow.addColorStop(0, "rgba(255, 240, 170, 0.8)");
      bgGlow.addColorStop(0.45, `rgba(255, 180, 95, ${0.45 * broodPulse})`);
      bgGlow.addColorStop(1, "rgba(255, 150, 80, 0)");
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(0, 60, 36, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const bx = (i - 1) * 11;
        const by = 61 + Math.sin(t * 4 + i * 2) * 2;
        ctx.fillStyle = `rgba(255, 244, 196, ${0.6 + 0.3 * Math.sin(t * 5 + i)})`;
        ctx.beginPath();
        ctx.ellipse(bx, by, 4.5, 6.2, 0, 0, TAU);
        ctx.fill();
      }
    } else {
      // spent: the golden weak point
      const wpx = 0, wpy = 50;
      const ring = 1 + Math.sin(t * 6) * 0.13;
      const wg = ctx.createRadialGradient(wpx, wpy, 2, wpx, wpy, 36 * ring);
      wg.addColorStop(0, "rgba(255, 250, 200, 0.95)");
      wg.addColorStop(0.4, "rgba(255, 205, 110, 0.55)");
      wg.addColorStop(1, "rgba(255, 190, 90, 0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(wpx, wpy, 36 * ring, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 236, 170, 0.7)";
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = t * 14;
      ctx.beginPath();
      ctx.arc(wpx, wpy, 27 * ring, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      drawStar(ctx, wpx, wpy, 12, "#fff3bd", Math.sin(t * 2) * 0.3);
    }

    // fuzzy thorax
    const th = ctx.createRadialGradient(-8, -20, 3, 0, -14, 38);
    th.addColorStop(0, "#a43277");
    th.addColorStop(0.62, "#6d1d58");
    th.addColorStop(1, "#3c113e");
    ctx.fillStyle = th;
    ctx.strokeStyle = "#250b25";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -13, 31, 29, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // fuzz tufts
    ctx.strokeStyle = "rgba(255, 170, 210, 0.22)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 24, -13 + Math.sin(a) * 22);
      ctx.lineTo(Math.cos(a) * 36, -13 + Math.sin(a) * 32);
      ctx.stroke();
    }

    // head
    const hd = ctx.createRadialGradient(-8, -60, 2, 0, -54, 34);
    hd.addColorStop(0, "#b33a82");
    hd.addColorStop(0.6, "#792364");
    hd.addColorStop(1, "#46133f");
    ctx.fillStyle = hd;
    ctx.strokeStyle = "#250b25";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -53, 27, 25, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // antennae
    ctx.strokeStyle = "#2d0d2f";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 9, -73);
      ctx.quadraticCurveTo(side * (spent ? 36 : 18), -102, side * (spent ? 20 : 36), -108 + (spent ? 22 : 0));
      ctx.stroke();
      ctx.fillStyle = spent ? "#a98a5d" : "#ffd166";
      ctx.beginPath();
      ctx.arc(side * (spent ? 20 : 36), -108 + (spent ? 22 : 0), 4.4, 0, TAU);
      ctx.fill();
    }

    // eyes — four of them
    const eyeCol = spent ? "#d9b98a" : (enraged ? "#ff7f86" : "#ffdb7c");
    const eyePos = [[-11, -57, 7.2], [11, -57, 7.2], [-19, -45, 4.2], [19, -45, 4.2]];
    for (const [ex, ey, er] of eyePos) {
      ctx.fillStyle = "#220b24";
      ctx.beginPath();
      ctx.ellipse(ex, ey, er + 1.8, er + 1.8, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = eyeCol;
      ctx.beginPath();
      ctx.ellipse(ex, ey, er, spent ? er * 0.55 : er, 0, 0, TAU);
      ctx.fill();
      if (!spent) {
        ctx.fillStyle = "#2a0c24";
        ctx.beginPath();
        ctx.ellipse(ex + Math.sin(t * 1.4 + ex) * 1.4, ey + 0.5, er * 0.28, er * 0.74, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(ex - er * 0.3, ey - er * 0.34, er * 0.25, 0, TAU);
        ctx.fill();
      } else {
        // tired lids
        ctx.strokeStyle = "#3f1438";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ex - er, ey - 1);
        ctx.quadraticCurveTo(ex, ey + 3.5, ex + er, ey - 1);
        ctx.stroke();
      }
    }
    // mandibles
    ctx.strokeStyle = "#2d0d2f";
    ctx.lineWidth = 4;
    if (spent) {
      ctx.beginPath(); ctx.moveTo(-10, -33); ctx.lineTo(-15, -21); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -33); ctx.lineTo(15, -21); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-9, -34); ctx.quadraticCurveTo(-18, -27, -5, -24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, -34); ctx.quadraticCurveTo(18, -27, 5, -24); ctx.stroke();
    }

    // crown
    ctx.save();
    ctx.translate(0, -77);
    if (spent) ctx.rotate(0.22 + Math.sin(t * 2.1) * 0.03);
    else ctx.rotate(-0.05 + Math.sin(t * 2.4) * 0.025);
    const cg = ctx.createLinearGradient(0, -24, 0, 10);
    cg.addColorStop(0, spent ? "#dcb878" : "#fff0a8");
    cg.addColorStop(0.5, spent ? "#b58d54" : "#ffc857");
    cg.addColorStop(1, spent ? "#8b673a" : "#e0912e");
    ctx.fillStyle = cg;
    ctx.strokeStyle = "#5c330c";
    ctx.lineWidth = 3.4;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-29, 8);
    ctx.lineTo(-33, -15);
    ctx.lineTo(-16, -5);
    ctx.lineTo(-10, -25);
    ctx.lineTo(0, -10);
    ctx.lineTo(10, -25);
    ctx.lineTo(16, -5);
    ctx.lineTo(33, -15);
    ctx.lineTo(29, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spent ? "#6f7f7b" : "#ff5f7e";
    ctx.beginPath(); ctx.arc(0, 1, 4.4, 0, TAU); ctx.fill();
    ctx.fillStyle = spent ? "#8a7a6a" : "#b9f25b";
    ctx.beginPath(); ctx.arc(-18, 2, 3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(18, 2, 3, 0, TAU); ctx.fill();
    ctx.restore();

    // hit flash
    if (q.hitFlash > 0) {
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = `rgba(255, 255, 255, ${clamp(q.hitFlash, 0, 1) * 0.55})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 58, 108, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  window.BumpyArt = {
    W, H, HORIZON, FONT_DISPLAY, PALETTES, TAU, FLY_RADIUS,
    drawBackdrop, drawAtmosphere, drawForeground,
    drawPad, drawBumpy, bumpyMouth, bumpyScale, drawTongue, drawReticle,
    drawStar, drawLotus, drawFly, drawEgg, drawPod, drawCloud, drawWarning, drawBomb, drawQueen,
    easeOutCubic, clamp, lerp, mulberry32
  };
})();
