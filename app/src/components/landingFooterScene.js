// Panoramic settlement artwork adapted from the supplied footer.
export function mountFooterScene(stageEl, canvas, onPhaseChange) {
  const COS30 = Math.cos(Math.PI / 6); // 0.86602540378
  const SIN30 = 0.5;

  const BG_HEX = '#ffffff';
  const FACE_BG = '#ffffff'; // Pure opaque white face occlusion

  // Resting Technical Graphite / Slate Greys (calibrated for #ffffff)
  const GREY_PRIMARY = [154, 165, 160];   // #9aa5a0 — primary structures
  const GREY_SECONDARY = [196, 205, 200]; // #c4cdc8 — secondary details & rails
  const GREY_ETCH = [178, 188, 183];      // #b2bcb7 — subtle tile etchings
  const GREY_GRID = [232, 237, 234];      // #e8edea — architectural floor grid & ticks
  const GREY_TICK = [212, 220, 216];      // #d4dcd8 — technical crosshair ticks

  // Rich Forest Green Active Accents (high contrast on pure white)
  const FOREST_PRIMARY = [26, 107, 64];   // #1a6b40 — primary active stroke
  const FOREST_BRIGHT = [37, 138, 84];    // #258a54 — bright accent / pulse stroke
  const FOREST_DEEP = [19, 82, 48];       // #135230 — deep architectural emphasis

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    t = clamp(t, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function mixRGB(c1, c2, t, alpha = 1) {
    t = clamp(t, 0, 1);
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return alpha >= 1
      ? `rgb(${r},${g},${b})`
      : `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
  }

  function rgba(rgb, alpha) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(alpha, 0, 1).toFixed(3)})`;
  }

  // Panoramic Corridor Geometry (Stepped 90° Isometric Axis-Aligned Routing)
  // Left Vault (-9.2, +4.0) -> Center Hub (0, 0) -> Right Treasury (+9.2, -4.0)
  const RAIL_D = 0.85;
  const RAIL_Z_TOP = 0.78;
  const RAIL_Z_BOT = 0.50;

  const UPPER_WAYPOINTS = [
    [-8.6, 4.0 - RAIL_D],
    [-4.4 - RAIL_D, 4.0 - RAIL_D],
    [-4.4 - RAIL_D, -RAIL_D],
    [4.4 - RAIL_D, -RAIL_D],
    [4.4 - RAIL_D, -4.0 - RAIL_D],
    [8.6, -4.0 - RAIL_D]
  ];

  const LOWER_WAYPOINTS = [
    [8.6, -4.0 + RAIL_D],
    [4.4 + RAIL_D, -4.0 + RAIL_D],
    [4.4 + RAIL_D, RAIL_D],
    [-4.4 + RAIL_D, RAIL_D],
    [-4.4 + RAIL_D, 4.0 + RAIL_D],
    [-8.6, 4.0 + RAIL_D]
  ];

  function buildPath(pts) {
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dy = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dy);
      segs.push({ a: pts[i], b: pts[i + 1], start: total, len, end: total + len });
      total += len;
    }
    return {
      pts,
      segs,
      total,
      sample(u) {
        const dist = clamp(u, 0, 1) * total;
        for (let i = 0; i < segs.length; i++) {
          const s = segs[i];
          if (dist <= s.end || i === segs.length - 1) {
            const lt = s.len > 0 ? clamp((dist - s.start) / s.len, 0, 1) : 0;
            return [lerp(s.a[0], s.b[0], lt), lerp(s.a[1], s.b[1], lt)];
          }
        }
        return pts[0];
      }
    };
  }

  const upperPath = buildPath(UPPER_WAYPOINTS);
  const lowerPath = buildPath(LOWER_WAYPOINTS);

  // Subterranean data conduits running beneath the floor grid between the 3 wings
  const CONDUIT_PATHS = [
    buildPath([[-12, 4.0], [-4.4, 4.0], [-4.4, 0], [4.4, 0], [4.4, -4.0], [12, -4.0]]),
    buildPath([[11, -6.5], [4.4, -6.5], [4.4, -2.6], [-2.6, -2.6], [-2.6, 2.6], [-11, 2.6]]),
    buildPath([[-11, 6.2], [-2.2, 6.2], [-2.2, 2.6], [2.6, 2.6], [2.6, -2.6], [11, -2.6]]),
    buildPath([[-7.5, -1.5], [0, -1.5], [0, 1.5], [7.5, 1.5]])
  ];

  // Sensor pylons along the stepped rails
  const SENSOR_PYLONS = [
    { x: -6.5, y: 4.0 - RAIL_D - 0.55 },
    { x: -4.4 - RAIL_D - 0.55, y: 1.6 },
    { x: 4.4 - RAIL_D - 0.55, y: -1.6 },
    { x: 6.5, y: -4.0 - RAIL_D - 0.55 },
    { x: 6.5, y: -4.0 + RAIL_D + 0.55 },
    { x: 4.4 + RAIL_D + 0.55, y: -1.6 },
    { x: -4.4 + RAIL_D + 0.55, y: 1.6 },
    { x: -6.5, y: 4.0 + RAIL_D + 0.55 }
  ];

  // True 30° Isometric Renderer with Opaque #ffffff Face Occlusion
  class IsoWorld {
    constructor(ctx, width, height) {
      this.ctx = ctx;
      this.w = width;
      this.h = height;
      this.ox = width * 0.5;
      this.oy = height * 0.56;

      // Responsive framing based on viewport width and aspect ratio
      const aspect = width / Math.max(1, height);
      if (width < 640) {
        this.scale = Math.min(width / 13.8, height / 7.8);
      } else if (width < 1024) {
        this.scale = Math.min(width / 19.6, height / 8.2);
      } else if (aspect > 4.2) {
        this.scale = Math.min(width / 26.5, height / 8.0);
      } else {
        this.scale = Math.min(width / 24.4, height / 8.4);
      }
      this.scale = clamp(this.scale, 18, 52);

      this.queue = [];
    }

    project(x, y, z = 0) {
      return {
        x: this.ox + (x - y) * COS30 * this.scale,
        y: this.oy + (x + y) * SIN30 * this.scale - z * this.scale
      };
    }

    unprojectFloor(sx, sy) {
      const dx = (sx - this.ox) / (COS30 * this.scale);
      const dy = (sy - this.oy) / (SIN30 * this.scale);
      return {
        x: (dx + dy) * 0.5,
        y: (dy - dx) * 0.5
      };
    }

    drawPolyNow(pts, opts = {}) {
      const {
        fill = FACE_BG,
        tint = null,
        stroke = null,
        lw = 1.05,
        alpha = 1,
        dash = null,
        close = true
      } = opts;

      if (alpha <= 0.002 || pts.length < 2) return;
      const ctx = this.ctx;
      ctx.save();
      if (alpha < 1) ctx.globalAlpha *= alpha;

      ctx.beginPath();
      const p0 = this.project(pts[0][0], pts[0][1], pts[0][2]);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < pts.length; i++) {
        const p = this.project(pts[i][0], pts[i][1], pts[i][2]);
        ctx.lineTo(p.x, p.y);
      }
      if (close) ctx.closePath();

      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (tint) {
        ctx.fillStyle = tint;
        ctx.fill();
      }
      if (stroke) {
        if (dash) ctx.setLineDash(dash);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    drawLineNow(a, b, stroke, lw = 1.0, alpha = 1, dash = null) {
      if (alpha <= 0.002) return;
      const ctx = this.ctx;
      const p1 = this.project(a[0], a[1], a[2]);
      const p2 = this.project(b[0], b[1], b[2]);
      ctx.save();
      if (alpha < 1) ctx.globalAlpha *= alpha;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    push(depth, drawFn) {
      this.queue.push({ depth, drawFn });
    }

    // Queue an axis-aligned 3D isometric box with opaque #ffffff occlusion
    box(x0, y0, z0, x1, y1, z1, opts = {}) {
      const {
        stroke = mixRGB(GREY_PRIMARY, GREY_PRIMARY, 0),
        fill = FACE_BG,
        topTint = null,
        leftTint = null,
        rightTint = null,
        lw = 1.05,
        alpha = 1,
        depthBias = 0
      } = opts;

      if (alpha <= 0.002) return;
      const cx = (x0 + x1) * 0.5;
      const cy = (y0 + y1) * 0.5;
      const cz = (z0 + z1) * 0.5;
      const depth = cx + cy + cz * 0.06 + depthBias;

      this.push(depth, () => {
        // Front-left face (y = y1)
        this.drawPolyNow(
          [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]],
          { fill, tint: leftTint, stroke, lw, alpha }
        );
        // Front-right face (x = x1)
        this.drawPolyNow(
          [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]],
          { fill, tint: rightTint, stroke, lw, alpha }
        );
        // Top face (z = z1)
        this.drawPolyNow(
          [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
          { fill, tint: topTint, stroke, lw, alpha }
        );
      });
    }

    // Tall beveled Bond tile with certificate etch lines
    bondTile(cx, cy, z0, accent = 0, alpha = 1, depthBias = 0.15) {
      const hx = 0.42;
      const hy = 0.42;
      const h = 0.58;
      const stroke = mixRGB(GREY_PRIMARY, accent > 0.6 ? FOREST_BRIGHT : FOREST_PRIMARY, accent);
      const topTint = accent > 0.02 ? rgba(FOREST_PRIMARY, 0.07 + accent * 0.09) : null;
      const sideTint = accent > 0.02 ? rgba(FOREST_PRIMARY, 0.04 + accent * 0.06) : null;
      const depth = cx + cy + (z0 + h * 0.5) * 0.06 + depthBias;

      this.push(depth, () => {
        const x0 = cx - hx, x1 = cx + hx;
        const y0 = cy - hy, y1 = cy + hy;
        const z1 = z0 + h;
        this.drawPolyNow([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], {
          fill: FACE_BG, tint: sideTint, stroke, lw: 1.15, alpha
        });
        this.drawPolyNow([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], {
          fill: FACE_BG, tint: sideTint, stroke, lw: 1.15, alpha
        });
        this.drawPolyNow([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], {
          fill: FACE_BG, tint: topTint, stroke, lw: 1.15, alpha
        });

        // Certificate etch lines on top face
        const etch = mixRGB(GREY_ETCH, FOREST_PRIMARY, accent * 0.9);
        this.drawLineNow([cx - 0.24, cy - 0.16, z1 + 0.01], [cx + 0.16, cy - 0.16, z1 + 0.01], etch, 0.95, alpha);
        this.drawLineNow([cx - 0.24, cy, z1 + 0.01], [cx + 0.24, cy, z1 + 0.01], etch, 0.95, alpha);
        this.drawLineNow([cx - 0.24, cy + 0.16, z1 + 0.01], [cx + 0.08, cy + 0.16, z1 + 0.01], etch, 0.95, alpha);
      });
    }

    // Flatter Payment tile with isometric currency emblem
    paymentTile(cx, cy, z0, accent = 0, alpha = 1, depthBias = 0.15) {
      const hx = 0.48;
      const hy = 0.48;
      const h = 0.30;
      const stroke = mixRGB(GREY_PRIMARY, accent > 0.6 ? FOREST_BRIGHT : FOREST_PRIMARY, accent);
      const topTint = accent > 0.02 ? rgba(FOREST_PRIMARY, 0.07 + accent * 0.09) : null;
      const sideTint = accent > 0.02 ? rgba(FOREST_PRIMARY, 0.04 + accent * 0.06) : null;
      const depth = cx + cy + (z0 + h * 0.5) * 0.06 + depthBias;

      this.push(depth, () => {
        const x0 = cx - hx, x1 = cx + hx;
        const y0 = cy - hy, y1 = cy + hy;
        const z1 = z0 + h;
        this.drawPolyNow([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], {
          fill: FACE_BG, tint: sideTint, stroke, lw: 1.15, alpha
        });
        this.drawPolyNow([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], {
          fill: FACE_BG, tint: sideTint, stroke, lw: 1.15, alpha
        });
        this.drawPolyNow([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], {
          fill: FACE_BG, tint: topTint, stroke, lw: 1.15, alpha
        });

        // Isometric currency ring on top face
        const etch = mixRGB(GREY_ETCH, FOREST_PRIMARY, accent * 0.9);
        const ringPts = [];
        const r = 0.25;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          ringPts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z1 + 0.01]);
        }
        this.drawPolyNow(ringPts, { fill: null, stroke: etch, lw: 0.95, alpha });
        this.drawLineNow([cx - 0.09, cy - 0.09, z1 + 0.01], [cx + 0.09, cy + 0.09, z1 + 0.01], etch, 0.95, alpha);
      });
    }

    flush() {
      this.queue.sort((a, b) => a.depth - b.depth);
      for (let i = 0; i < this.queue.length; i++) {
        this.queue[i].drawFn();
      }
      this.queue.length = 0;
    }
  }

  // Scene State, Particles, Shockwaves & Interactive Pointer Tracking
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  let prefersReducedMotion = reducedMotionQuery.matches;
  let visible = false;
  let frameId = 0;
  let lastTime = 0;

  function schedule() {
    if (!frameId) frameId = requestAnimationFrame(animate);
  }

  function onMotionChange(event) {
    prefersReducedMotion = event.matches;
    pointer.active = false;
    pointer.strength = 0;
    particles.length = 0;
    shockwaves.length = 0;
    schedule();
  }

  const pointer = {
    active: false,
    sx: 0,
    sy: 0,
    ix: 0,
    iy: 0,
    strength: 0
  };

  const particles = [];
  const shockwaves = [];
  const CYCLE_DURATION = 6.8;

  const sim = {
    time: 0,
    cycleTime: 0.9,
    diamondAngle: 0.4,
    prevCycleIndex: -1,
    lockShockEmitted: false,
    arrivalBurstEmitted: false,
    receiptFlash: 0,
    conduitReceiptProgress: -1
  };

  function spawnParticles(cx, cy, cz, count, spread = 0.85, bright = true) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: cx + (Math.random() - 0.5) * spread,
        y: cy + (Math.random() - 0.5) * spread,
        z: cz + Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        vz: 0.75 + Math.random() * 1.15,
        size: 1.6 + Math.random() * 1.8,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.85,
        bright
      });
    }
  }

  function emitShockwave(maxRadius = 11.5, speed = 7.2, strength = 1.0) {
    shockwaves.push({
      radius: 0.6,
      maxRadius,
      speed,
      strength
    });
  }

  function onPointerMove(event) {
    if (prefersReducedMotion || !hoverQuery.matches || event.pointerType === "touch") return;
    const rect = stageEl.getBoundingClientRect();
    pointer.sx = event.clientX - rect.left;
    pointer.sy = event.clientY - rect.top;
    pointer.active = true;
  }

  function onPointerLeave() {
    pointer.active = false;
  }

  function onClick() {
    if (prefersReducedMotion) return;
    emitShockwave(13.5, 8.8, 1.15);
    spawnParticles(0, 0, 1.6, 10, 1.4, true);
    schedule();
  }

  // Responsive HiDPI Sizing via ResizeObserver (devicePixelRatio capped at 2)
  let viewW = 1;
  let viewH = 1;
  let dpr = 1;

  function updateSize() {
    const rect = stageEl.getBoundingClientRect();
    viewW = Math.max(1, Math.round(rect.width));
    viewH = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    schedule();
  }

  function pointerProximity(x, y, radius = 3.2) {
    if (pointer.strength <= 0.01) return 0;
    const d = Math.hypot(x - pointer.ix, y - pointer.iy);
    if (d >= radius) return 0;
    return (1 - d / radius) * (1 - d / radius) * pointer.strength;
  }

  // Layer 0: Architectural Ground Grid, Subterranean Conduits & Shockwaves
  function drawGroundPlane(w) {
    const edgeFade = (x, y) => {
      const u = (x - y) * 0.5;
      const v = (x + y) * 0.5;
      const fx = 1 - smoothstep(7.5, 13.5, Math.abs(u));
      const fy = 1 - smoothstep(2.8, 6.2, Math.abs(v));
      return fx * fy;
    };

    // 1. Wide isometric floor grid (#e8edea) with interactive forest-green proximity
    const range = 16;
    for (let g = -range; g <= range; g++) {
      for (let x = -range; x < range; x += 2) {
        const mx = x + 1;
        const my = g;
        const fade = edgeFade(mx, my);
        if (fade <= 0.02) continue;

        const prox = pointerProximity(mx, my, 3.4);
        let waveBoost = 0;
        const dist0 = Math.max(Math.abs(mx), Math.abs(my));
        for (const sw of shockwaves) {
          const delta = Math.abs(dist0 - sw.radius);
          if (delta < 1.15) {
            waveBoost = Math.max(waveBoost, (1 - delta / 1.15) * sw.strength * (1 - sw.radius / sw.maxRadius));
          }
        }

        const boost = clamp(prox * 0.78 + waveBoost * 0.85, 0, 1);
        const col = boost > 0.02
          ? mixRGB(GREY_GRID, FOREST_BRIGHT, boost, fade * (0.75 + boost * 0.25))
          : rgba(GREY_GRID, fade * 0.92);
        w.drawLineNow([x, g, 0], [x + 2, g, 0], col, boost > 0.1 ? 1.05 : 0.85);
      }

      for (let y = -range; y < range; y += 2) {
        const mx = g;
        const my = y + 1;
        const fade = edgeFade(mx, my);
        if (fade <= 0.02) continue;

        const prox = pointerProximity(mx, my, 3.4);
        let waveBoost = 0;
        const dist0 = Math.max(Math.abs(mx), Math.abs(my));
        for (const sw of shockwaves) {
          const delta = Math.abs(dist0 - sw.radius);
          if (delta < 1.15) {
            waveBoost = Math.max(waveBoost, (1 - delta / 1.15) * sw.strength * (1 - sw.radius / sw.maxRadius));
          }
        }

        const boost = clamp(prox * 0.78 + waveBoost * 0.85, 0, 1);
        const col = boost > 0.02
          ? mixRGB(GREY_GRID, FOREST_BRIGHT, boost, fade * (0.75 + boost * 0.25))
          : rgba(GREY_GRID, fade * 0.92);
        w.drawLineNow([g, y, 0], [g, y + 2, 0], col, boost > 0.1 ? 1.05 : 0.85);
      }
    }

    // 2. Technical crosshair tick marks at major grid intersections
    for (let gx = -14; gx <= 14; gx += 2) {
      for (let gy = -8; gy <= 8; gy += 2) {
        const fade = edgeFade(gx, gy);
        if (fade <= 0.08) continue;
        const prox = pointerProximity(gx, gy, 3.1);
        const tick = 0.13;
        const col = prox > 0.04
          ? mixRGB(GREY_TICK, FOREST_PRIMARY, prox, fade * (0.7 + prox * 0.3))
          : rgba(GREY_TICK, fade * 0.85);
        w.drawLineNow([gx - tick, gy, 0], [gx + tick, gy, 0], col, 0.9);
        w.drawLineNow([gx, gy - tick, 0], [gx, gy + tick, 0], col, 0.9);
      }
    }

    // 3. Recessed subterranean data conduits & gliding forest-green data packets
    CONDUIT_PATHS.forEach((path, idx) => {
      for (const seg of path.segs) {
        const mx = (seg.a[0] + seg.b[0]) * 0.5;
        const my = (seg.a[1] + seg.b[1]) * 0.5;
        const fade = clamp(edgeFade(mx, my) * 1.25, 0, 1);
        if (fade <= 0.02) continue;
        w.drawLineNow([seg.a[0], seg.a[1], 0.01], [seg.b[0], seg.b[1], 0.01], rgba(GREY_SECONDARY, fade * 0.8), 1.0, 1, [3, 4]);
      }

      const packetCount = idx === 0 ? 2 : 1;
      for (let k = 0; k < packetCount; k++) {
        const speed = 0.11 + idx * 0.025;
        const u = prefersReducedMotion
          ? (0.28 + idx * 0.18 + k * 0.45) % 1
          : (sim.time * speed + idx * 0.27 + k * 0.5) % 1;
        const head = path.sample(u);
        const tail = path.sample(Math.max(0, u - 0.055));
        const fade = edgeFade(head[0], head[1]);
        if (fade > 0.04) {
          w.drawLineNow([tail[0], tail[1], 0.02], [head[0], head[1], 0.02], rgba(FOREST_BRIGHT, fade * 0.88), 1.65);
          const hp = w.project(head[0], head[1], 0.02);
          ctx.save();
          ctx.fillStyle = rgba(FOREST_PRIMARY, fade * 0.95);
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, 1.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    });

    // High-visibility receipt pulse racing along primary conduit upon settlement finality
    if (sim.conduitReceiptProgress >= 0 && sim.conduitReceiptProgress <= 1) {
      const p = sim.conduitReceiptProgress;
      const head = CONDUIT_PATHS[0].sample(p);
      const tail = CONDUIT_PATHS[0].sample(Math.max(0, p - 0.09));
      const fade = clamp(edgeFade(head[0], head[1]) * 1.3, 0, 1);
      w.drawLineNow([tail[0], tail[1], 0.03], [head[0], head[1], 0.03], rgba(FOREST_PRIMARY, fade), 2.1);
    }

    // 4. Crisp expanding isometric shockwave rings radiating from (0, 0)
    for (const sw of shockwaves) {
      const life = 1 - sw.radius / sw.maxRadius;
      if (life <= 0.01) continue;
      const r = sw.radius;
      const alpha = life * life * 0.78 * sw.strength;
      w.drawPolyNow(
        [[r, 0, 0.03], [0, r, 0.03], [-r, 0, 0.03], [0, -r, 0.03]],
        { fill: null, stroke: rgba(FOREST_BRIGHT, alpha), lw: 1.4 }
      );
      if (r > 1.2) {
        const r2 = r - 0.55;
        w.drawPolyNow(
          [[r2, 0, 0.03], [0, r2, 0.03], [-r2, 0, 0.03], [0, -r2, 0.03]],
          { fill: null, stroke: rgba(FOREST_BRIGHT, alpha * 0.36), lw: 0.95 }
        );
      }
    }

    // 5. Tactile cursor diamond highlight on the isometric floor plane
    if (pointer.strength > 0.02) {
      const r = 0.55;
      const a = pointer.strength * 0.55;
      w.drawPolyNow(
        [
          [pointer.ix + r, pointer.iy, 0.03],
          [pointer.ix, pointer.iy + r, 0.03],
          [pointer.ix - r, pointer.iy, 0.03],
          [pointer.ix, pointer.iy - r, 0.03]
        ],
        { fill: null, tint: rgba(FOREST_PRIMARY, a * 0.14), stroke: rgba(FOREST_BRIGHT, a * 0.9), lw: 1.05 }
      );
    }
  }

  // Layer 1A: Dual Parallel Elevated Clearing Rails & Sensor Pylons
  function queueRails(w, bondPos, payPos) {
    const beamW = 0.24;

    function buildRailPath(path) {
      for (const seg of path.segs) {
        const isX = Math.abs(seg.b[0] - seg.a[0]) > 0.01;
        const steps = Math.max(1, Math.round(seg.len / 1.4));
        for (let i = 0; i < steps; i++) {
          const t0 = i / steps;
          const t1 = (i + 1) / steps;
          const ax = lerp(seg.a[0], seg.b[0], t0);
          const ay = lerp(seg.a[1], seg.b[1], t0);
          const bx = lerp(seg.a[0], seg.b[0], t1);
          const by = lerp(seg.a[1], seg.b[1], t1);
          const mx = (ax + bx) * 0.5;
          const my = (ay + by) * 0.5;

          if (Math.abs(mx) < 1.9 && Math.abs(my) < 1.9) continue;

          const prox = pointerProximity(mx, my, 2.8);
          const dBond = Math.hypot(mx - bondPos[0], my - bondPos[1]);
          const dPay = Math.hypot(mx - payPos[0], my - payPos[1]);
          const tileGlow = Math.max(
            dBond < 1.6 ? (1 - dBond / 1.6) * 0.8 : 0,
            dPay < 1.6 ? (1 - dPay / 1.6) * 0.8 : 0
          );
          const accent = clamp(Math.max(prox * 0.75, tileGlow), 0, 1);
          const stroke = mixRGB(GREY_SECONDARY, FOREST_PRIMARY, accent);
          const topTint = accent > 0.03 ? rgba(FOREST_PRIMARY, 0.05 + accent * 0.08) : null;

          if (isX) {
            const xMin = Math.min(ax, bx) - (i === 0 ? beamW * 0.5 : 0);
            const xMax = Math.max(ax, bx) + (i === steps - 1 ? beamW * 0.5 : 0);
            w.box(xMin, ay - beamW, RAIL_Z_BOT, xMax, ay + beamW, RAIL_Z_TOP, {
              stroke, topTint, lw: 0.95
            });
          } else {
            const yMin = Math.min(ay, by) - (i === 0 ? beamW * 0.5 : 0);
            const yMax = Math.max(ay, by) + (i === steps - 1 ? beamW * 0.5 : 0);
            w.box(ax - beamW, yMin, RAIL_Z_BOT, ax + beamW, yMax, RAIL_Z_TOP, {
              stroke, topTint, lw: 0.95
            });
          }

          // Support pillars
          if (i % 2 === 0 && (Math.abs(ax) > 2.4 || Math.abs(ay) > 2.4)) {
            w.box(ax - 0.11, ay - 0.11, 0, ax + 0.11, ay + 0.11, RAIL_Z_BOT, {
              stroke: mixRGB(GREY_SECONDARY, FOREST_PRIMARY, accent * 0.75),
              lw: 0.85,
              depthBias: -0.05
            });
          }
        }
      }
    }

    buildRailPath(upperPath);
    buildRailPath(lowerPath);

    // Sensor pylons along the rails
    for (const p of SENSOR_PYLONS) {
      const dBond = Math.hypot(p.x - bondPos[0], p.y - bondPos[1]);
      const dPay = Math.hypot(p.x - payPos[0], p.y - payPos[1]);
      const nearTile = Math.max(
        dBond < 1.65 ? 1 - dBond / 1.65 : 0,
        dPay < 1.65 ? 1 - dPay / 1.65 : 0
      );
      const prox = pointerProximity(p.x, p.y, 2.6);
      const glow = clamp(Math.max(nearTile, prox * 0.8), 0, 1);

      w.box(p.x - 0.14, p.y - 0.14, 0, p.x + 0.14, p.y + 0.14, 0.25, {
        stroke: mixRGB(GREY_SECONDARY, FOREST_PRIMARY, glow * 0.8),
        lw: 0.9
      });
      w.box(p.x - 0.08, p.y - 0.08, 0.25, p.x + 0.08, p.y + 0.08, 1.05, {
        stroke: mixRGB(GREY_PRIMARY, FOREST_BRIGHT, glow),
        topTint: glow > 0.04 ? rgba(FOREST_BRIGHT, glow * 0.28) : null,
        lw: 0.95
      });
    }
  }

  // Layer 1B: Left Wing — Bond Issuance Vault & Articulated Loading Gantry
  function queueLeftVault(w, cycleU, arrivalGlow) {
    const vx = -9.6;
    const vy = 4.0;
    const prox = pointerProximity(vx, vy, 4.2);
    const dispatchGlow = smoothstep(0.0, 0.08, cycleU) * (1 - smoothstep(0.10, 0.24, cycleU));
    const wingAccent = clamp(Math.max(prox * 0.75, dispatchGlow * 0.85, arrivalGlow * 0.9), 0, 1);

    const baseStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, wingAccent * 0.72);
    const accentStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, wingAccent);

    // Stepped vault terrace
    w.box(vx - 1.9, vy - 2.2, 0, vx + 1.5, vy + 2.2, 0.35, {
      stroke: baseStroke,
      topTint: wingAccent > 0.04 ? rgba(FOREST_PRIMARY, wingAccent * 0.07) : null
    });
    w.box(vx - 1.6, vy - 1.85, 0.35, vx + 0.4, vy + 1.85, 0.65, {
      stroke: baseStroke
    });

    // Stepped isometric vault columns
    const cols = [
      { x: vx - 1.15, y: vy - 1.3, h: 2.35, r: 0.38 },
      { x: vx - 1.15, y: vy - 0.35, h: 1.85, r: 0.38 },
      { x: vx - 0.25, y: vy - 1.3, h: 1.55, r: 0.35 }
    ];
    cols.forEach((c, idx) => {
      const glow = clamp(wingAccent * (0.7 + idx * 0.12), 0, 1);
      w.box(c.x - c.r, c.y - c.r, 0.65, c.x + c.r, c.y + c.r, 0.65 + c.h, {
        stroke: mixRGB(GREY_PRIMARY, FOREST_PRIMARY, glow),
        topTint: glow > 0.04 ? rgba(FOREST_PRIMARY, 0.06 + glow * 0.09) : null,
        leftTint: glow > 0.04 ? rgba(FOREST_PRIMARY, glow * 0.07) : null
      });
    });

    // Stacked Bond Ledger Slabs
    for (let s = 0; s < 3; s++) {
      const z0 = 0.65 + s * 0.32;
      const slabGlow = clamp(arrivalGlow * (0.5 + s * 0.25) + prox * 0.4, 0, 1);
      w.box(vx - 1.35, vy + 0.45, z0, vx - 0.2, vy + 1.5, z0 + 0.22, {
        stroke: mixRGB(GREY_PRIMARY, FOREST_PRIMARY, slabGlow),
        topTint: slabGlow > 0.05 ? rgba(FOREST_PRIMARY, 0.07 + slabGlow * 0.09) : null
      });
    }

    // Articulated Loading Gantry spanning the Upper Rail dispatch bay
    const gx = vx + 0.95;
    const gy = vy - RAIL_D;
    const gantryH = 2.15;
    const gStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, Math.max(dispatchGlow, prox * 0.6));

    w.box(gx - 0.12, gy - 0.72, 0.35, gx + 0.12, gy - 0.52, gantryH, { stroke: gStroke });
    w.box(gx - 0.12, gy + 0.52, 0.35, gx + 0.12, gy + 0.72, gantryH, { stroke: gStroke, depthBias: 0.35 });
    w.box(gx - 0.14, gy - 0.72, gantryH, gx + 0.14, gy + 0.72, gantryH + 0.2, {
      stroke: gStroke,
      topTint: dispatchGlow > 0.05 ? rgba(FOREST_PRIMARY, dispatchGlow * 0.14) : null,
      depthBias: 0.55
    });

    // Hydraulic lift piston & gripper lowering Bond tile
    const pistonDrop = Math.sin(clamp(cycleU / 0.14, 0, 1) * Math.PI) * 0.62;
    const clawZ = gantryH - 0.32 - pistonDrop;
    w.box(gx - 0.06, gy - 0.06, clawZ, gx + 0.06, gy + 0.06, gantryH, {
      stroke: mixRGB(GREY_PRIMARY, FOREST_BRIGHT, dispatchGlow),
      depthBias: 0.45
    });
    w.box(gx - 0.22, gy - 0.22, clawZ - 0.12, gx + 0.22, gy + 0.22, clawZ, {
      stroke: mixRGB(GREY_PRIMARY, FOREST_BRIGHT, dispatchGlow),
      topTint: dispatchGlow > 0.05 ? rgba(FOREST_PRIMARY, dispatchGlow * 0.16) : null,
      depthBias: 0.48
    });

    // Corner status beacon
    w.box(vx + 0.85, vy + 1.55, 0.35, vx + 1.15, vy + 1.85, 1.05, {
      stroke: accentStroke,
      topTint: arrivalGlow > 0.05 ? rgba(FOREST_BRIGHT, arrivalGlow * 0.22) : null
    });
  }

  // Layer 1C: Right Wing — Liquidity Treasury Array & Receipt Stack
  function queueRightTreasury(w, cycleU, arrivalGlow) {
    const tx = 9.6;
    const ty = -4.0;
    const prox = pointerProximity(tx, ty, 4.2);
    const dispatchGlow = smoothstep(0.0, 0.08, cycleU) * (1 - smoothstep(0.10, 0.24, cycleU));
    const receiptGlow = clamp(Math.max(sim.receiptFlash, arrivalGlow), 0, 1);
    const wingAccent = clamp(Math.max(prox * 0.75, dispatchGlow * 0.8, receiptGlow), 0, 1);

    const baseStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, wingAccent * 0.72);

    // Stepped treasury platform
    w.box(tx - 1.5, ty - 2.2, 0, tx + 1.9, ty + 2.2, 0.35, {
      stroke: baseStroke,
      topTint: wingAccent > 0.04 ? rgba(FOREST_PRIMARY, wingAccent * 0.07) : null
    });
    w.box(tx - 0.35, ty - 1.85, 0.35, tx + 1.6, ty + 1.85, 0.65, {
      stroke: baseStroke
    });

    // Stacked Treasury Reserve Modules
    const modules = [
      { x0: tx + 0.1, y0: ty + 0.35, x1: tx + 1.35, y1: ty + 1.55, layers: 4 },
      { x0: tx + 0.2, y0: ty - 1.55, x1: tx + 1.35, y1: ty - 0.45, layers: 3 }
    ];
    modules.forEach((m, mIdx) => {
      for (let l = 0; l < m.layers; l++) {
        const z0 = 0.65 + l * 0.34;
        const lGlow = clamp(
          (mIdx === 0 ? dispatchGlow : receiptGlow) * (0.45 + l * 0.18) + prox * 0.45,
          0,
          1
        );
        w.box(m.x0, m.y0, z0, m.x1, m.y1, z0 + 0.24, {
          stroke: mixRGB(GREY_PRIMARY, mIdx === 1 ? FOREST_BRIGHT : FOREST_PRIMARY, lGlow),
          topTint: lGlow > 0.05 ? rgba(FOREST_PRIMARY, 0.07 + lGlow * 0.09) : null,
          rightTint: lGlow > 0.05 ? rgba(FOREST_PRIMARY, lGlow * 0.07) : null
        });
      }
    });

    // Settled Receipt Stack (illuminates in forest green upon settlement finality)
    const rx = tx - 0.85;
    const ry = ty - RAIL_D - 0.85;
    for (let i = 0; i < 4; i++) {
      const z0 = 0.35 + i * 0.26;
      const lift = receiptGlow * i * 0.06;
      const sGlow = clamp(receiptGlow * (0.55 + i * 0.15) + prox * 0.4, 0, 1);
      w.box(rx - 0.42, ry - 0.36, z0 + lift, rx + 0.42, ry + 0.36, z0 + lift + 0.16, {
        stroke: mixRGB(GREY_PRIMARY, FOREST_PRIMARY, sGlow),
        topTint: sGlow > 0.05 ? rgba(FOREST_PRIMARY, 0.08 + sGlow * 0.10) : null
      });
    }

    // Payment Dispatch Gate Frame on Lower Rail exit
    const dx = tx - 0.95;
    const dy = ty + RAIL_D;
    const dStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, Math.max(dispatchGlow, prox * 0.6));
    w.box(dx - 0.12, dy - 0.65, 0.35, dx + 0.12, dy - 0.48, 1.55, { stroke: dStroke });
    w.box(dx - 0.12, dy + 0.48, 0.35, dx + 0.12, dy + 0.65, 1.55, { stroke: dStroke, depthBias: 0.35 });
    w.box(dx - 0.12, dy - 0.65, 1.55, dx + 0.12, dy + 0.65, 1.72, {
      stroke: dStroke,
      topTint: dispatchGlow > 0.05 ? rgba(FOREST_PRIMARY, dispatchGlow * 0.14) : null,
      depthBias: 0.55
    });
  }

  // Layer 1D: Central Hub — Atomic Escrow Core, Gates, Bridge & Diamond
  function queueCentralHub(w, gateScan, lockAmt, diamondGlow) {
    const prox = pointerProximity(0, 0, 3.8);
    const hubGlow = clamp(Math.max(lockAmt, prox * 0.65), 0, 1);

    const baseStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, hubGlow * 0.8);

    // Outer platform slab
    w.box(-2.45, -2.25, 0, 2.45, 2.25, 0.30, {
      stroke: baseStroke,
      topTint: hubGlow > 0.04 ? rgba(FOREST_PRIMARY, hubGlow * 0.07) : null,
      depthBias: -2.0
    });

    // Recessed inner clearing chamber & central isometric inlay
    w.push(-1.2, () => {
      w.drawPolyNow(
        [[-1.85, -1.65, 0.31], [1.85, -1.65, 0.31], [1.85, 1.65, 0.31], [-1.85, 1.65, 0.31]],
        {
          fill: BG_HEX,
          tint: hubGlow > 0.03 ? rgba(FOREST_PRIMARY, hubGlow * 0.09) : null,
          stroke: mixRGB(GREY_SECONDARY, FOREST_PRIMARY, hubGlow),
          lw: 1.0
        }
      );
      const er = 0.92;
      w.drawPolyNow(
        [[er, 0, 0.32], [0, er, 0.32], [-er, 0, 0.32], [0, -er, 0.32]],
        {
          fill: null,
          tint: diamondGlow > 0.03 ? rgba(FOREST_PRIMARY, diamondGlow * 0.12) : null,
          stroke: mixRGB(GREY_SECONDARY, FOREST_BRIGHT, clamp(diamondGlow + prox * 0.5, 0, 1)),
          lw: 1.05
        }
      );
    });

    // Interlocking bridge bars sliding shut during Atomic Lock
    const bridgeClose = easeInOutCubic(lockAmt);
    const gap = lerp(0.55, 0.02, bridgeClose);
    const bridgeStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, bridgeClose);
    const bridgeTint = bridgeClose > 0.04 ? rgba(FOREST_PRIMARY, 0.07 + bridgeClose * 0.09) : null;

    [-RAIL_D, RAIL_D].forEach((ry) => {
      w.box(-1.85, ry - 0.24, RAIL_Z_BOT, -gap, ry + 0.24, RAIL_Z_TOP, {
        stroke: bridgeStroke, topTint: bridgeTint, lw: 1.0
      });
      w.box(gap, ry - 0.24, RAIL_Z_BOT, 1.85, ry + 0.24, RAIL_Z_TOP, {
        stroke: bridgeStroke, topTint: bridgeTint, lw: 1.0
      });
    });

    const crossGap = lerp(0.55, 0.02, bridgeClose);
    [-1.15, 1.15].forEach((cx) => {
      w.box(cx - 0.14, -RAIL_D + 0.24, RAIL_Z_BOT + 0.05, cx + 0.14, -crossGap, RAIL_Z_TOP - 0.02, {
        stroke: bridgeStroke, topTint: bridgeTint, lw: 0.95
      });
      w.box(cx - 0.14, crossGap, RAIL_Z_BOT + 0.05, cx + 0.14, RAIL_D - 0.24, RAIL_Z_TOP - 0.02, {
        stroke: bridgeStroke, topTint: bridgeTint, lw: 0.95
      });
    });

    // Four Corner Verification Monoliths
    const corners = [
      [-2.15, -1.95],
      [2.15, -1.95],
      [-2.15, 1.95],
      [2.15, 1.95]
    ];
    for (const [cx, cy] of corners) {
      const cProx = pointerProximity(cx, cy, 2.8);
      const cGlow = clamp(Math.max(lockAmt, cProx * 0.85), 0, 1);
      const h = 1.65 + cGlow * 0.16;
      w.box(cx - 0.24, cy - 0.24, 0.30, cx + 0.24, cy + 0.24, 0.30 + h, {
        stroke: mixRGB(GREY_PRIMARY, FOREST_PRIMARY, cGlow),
        topTint: cGlow > 0.04 ? rgba(FOREST_PRIMARY, 0.07 + cGlow * 0.09) : null,
        leftTint: cGlow > 0.04 ? rgba(FOREST_PRIMARY, cGlow * 0.07) : null,
        rightTint: cGlow > 0.04 ? rgba(FOREST_PRIMARY, cGlow * 0.07) : null,
        lw: 1.05
      });
      w.box(cx - 0.15, cy - 0.15, 0.30 + h, cx + 0.15, cy + 0.15, 0.44 + h, {
        stroke: mixRGB(GREY_PRIMARY, FOREST_BRIGHT, cGlow),
        topTint: cGlow > 0.04 ? rgba(FOREST_BRIGHT, cGlow * 0.22) : null,
        lw: 0.95
      });
    }

    // Two Arched Scanner Gates with vertical forest-green scan curtains
    const gatePositions = [-2.35, 2.35];
    for (const gx of gatePositions) {
      const gProx = pointerProximity(gx, 0, 2.8);
      const gGlow = clamp(Math.max(gateScan, gProx * 0.75), 0, 1);
      const gStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, gGlow);
      const gTint = gGlow > 0.03 ? rgba(FOREST_PRIMARY, 0.06 + gGlow * 0.09) : null;
      const gateH = 2.05;

      // Back pillar
      w.box(gx - 0.16, -1.56, 0.30, gx + 0.16, -1.32, gateH, {
        stroke: gStroke, topTint: gTint, leftTint: gTint, rightTint: gTint, lw: 1.1
      });

      // Translucent vertical forest-green scan curtain
      if (gateScan > 0.02) {
        w.push(gx + 0.05, () => {
          w.drawPolyNow(
            [[gx, -1.32, RAIL_Z_TOP], [gx, 1.32, RAIL_Z_TOP], [gx, 1.32, gateH - 0.12], [gx, -1.32, gateH - 0.12]],
            {
              fill: null,
              tint: rgba(FOREST_BRIGHT, gateScan * 0.14),
              stroke: rgba(FOREST_BRIGHT, gateScan * 0.55),
              lw: 0.95
            }
          );
          for (let s = -1.0; s <= 1.0; s += 0.5) {
            w.drawLineNow([gx, s, RAIL_Z_TOP], [gx, s, gateH - 0.12], rgba(FOREST_PRIMARY, gateScan * 0.65), 0.9);
          }
        });
      }

      // Front pillar & overhead lintel
      w.box(gx - 0.16, 1.32, 0.30, gx + 0.16, 1.56, gateH, {
        stroke: gStroke, topTint: gTint, leftTint: gTint, rightTint: gTint, lw: 1.1, depthBias: 0.25
      });
      w.box(gx - 0.18, -1.56, gateH, gx + 0.18, 1.56, gateH + 0.22, {
        stroke: gStroke, topTint: gTint, leftTint: gTint, rightTint: gTint, lw: 1.15, depthBias: 1.2
      });
    }

    // Levitating, Rotating Faceted 3D Diamond floating above the Central Escrow Core
    const hoverFloat = prefersReducedMotion ? 0 : Math.sin(sim.time * 2.1) * 0.14;
    const diaZ = 1.95 + lockAmt * 0.28 + prox * 0.16 + hoverFloat;
    const rad = 0.68 + lockAmt * 0.06;
    const halfH = 0.96 + lockAmt * 0.08;
    const rot = sim.diamondAngle;

    const dGlow = clamp(Math.max(0.42, diamondGlow, prox * 0.95), 0, 1);

    w.push(1.85, () => {
      const topV = [0, 0, diaZ + halfH];
      const botV = [0, 0, diaZ - halfH];
      const eq = [];
      for (let i = 0; i < 4; i++) {
        const a = rot + (i * Math.PI) / 2 + Math.PI / 4;
        eq.push([Math.cos(a) * rad, Math.sin(a) * rad, diaZ]);
      }

      const visibleFaces = [];
      for (let i = 0; i < 4; i++) {
        const a = eq[i];
        const b = eq[(i + 1) % 4];
        const tris = [
          { verts: [topV, a, b], upper: true },
          { verts: [botV, b, a], upper: false }
        ];
        for (const f of tris) {
          const [v0, v1, v2] = f.verts;
          const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
          const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
          const nx = e1[1] * e2[2] - e1[2] * e2[1];
          const ny = e1[2] * e2[0] - e1[0] * e2[2];
          const nz = e1[0] * e2[1] - e1[1] * e2[0];
          const len = Math.hypot(nx, ny, nz) || 1;
          const viewDot = (nx + ny + nz) / (len * Math.sqrt(3));
          if (viewDot > -0.02) {
            const depth = (v0[0] + v1[0] + v2[0] + v0[1] + v1[1] + v2[1]) / 3;
            visibleFaces.push({ verts: f.verts, upper: f.upper, viewDot, depth });
          }
        }
      }

      visibleFaces.sort((a, b) => a.depth - b.depth);
      const diaStroke = mixRGB(GREY_PRIMARY, FOREST_PRIMARY, dGlow);

      for (const vf of visibleFaces) {
        const shade = clamp(vf.viewDot, 0, 1);
        const tintA = dGlow * (vf.upper ? 0.07 + shade * 0.09 : 0.04 + shade * 0.06);
        w.drawPolyNow(vf.verts, {
          fill: FACE_BG,
          tint: rgba(FOREST_PRIMARY, tintA),
          stroke: diaStroke,
          lw: 1.2
        });
      }

      // Subtle dashed equatorial halo ring during lock or hover
      if (dGlow > 0.45) {
        const haloR = rad * 1.48;
        const haloPts = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          haloPts.push([Math.cos(a) * haloR, Math.sin(a) * haloR, diaZ]);
        }
        w.drawPolyNow(haloPts, {
          fill: null,
          stroke: rgba(FOREST_BRIGHT, (dGlow - 0.35) * 0.65),
          lw: 0.95,
          dash: [2.5, 3]
        });
      }
    });
  }

  // Layer 2: Rising Isometric Pixel Particles
  function drawParticles(w) {
    for (const pt of particles) {
      const ratio = pt.life / pt.maxLife;
      const alpha = Math.sin(Math.min(1, ratio * 3.5) * Math.PI * 0.5) * (1 - ratio);
      if (alpha <= 0.01) continue;
      const proj = w.project(pt.x, pt.y, pt.z);
      const s = pt.size * (1 - ratio * 0.3);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.bright ? '#1a6b40' : '#258a54';
      ctx.beginPath();
      ctx.moveTo(proj.x, proj.y - s * 0.6);
      ctx.lineTo(proj.x + s, proj.y);
      ctx.lineTo(proj.x, proj.y + s * 0.6);
      ctx.lineTo(proj.x - s, proj.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 6.8-Second Synchronized Delivery-versus-Payment (DvP) Choreography
  function computeCycleKinematics(u) {
    let bondPos = upperPath.sample(0);
    let payPos = lowerPath.sample(0);
    let bondZ = RAIL_Z_TOP;
    let payZ = RAIL_Z_TOP;
    let bondAccent = 0.25;
    let payAccent = 0.25;
    let bondAlpha = 1;
    let payAlpha = 1;
    let gateScan = 0;
    let lockAmt = 0;
    let diamondGlow = 0.4;
    let arrivalGlow = 0;
    let phaseLabel = 'CLEARING · T+0 ATOMIC';

    if (u < 0.08) {
      // 1. Dispatch from Left Vault gantry & Right Treasury
      const t = easeOutCubic(u / 0.08);
      bondPos = upperPath.sample(0);
      payPos = lowerPath.sample(0);
      bondZ = lerp(RAIL_Z_TOP + 0.85, RAIL_Z_TOP, t);
      payZ = RAIL_Z_TOP;
      bondAlpha = clamp(t * 1.4, 0, 1);
      payAlpha = clamp(t * 1.4, 0, 1);
      bondAccent = 0.45 * t;
      payAccent = 0.45 * t;
      phaseLabel = 'DISPATCH · VAULT & TREASURY';
    } else if (u < 0.36) {
      // 2. Transit In & Arched Gate Scan
      const t = easeInOutCubic((u - 0.08) / 0.28);
      const pathU = lerp(0, 0.46, t);
      bondPos = upperPath.sample(pathU);
      payPos = lowerPath.sample(pathU);

      const dGate = Math.abs(pathU - 0.39);
      gateScan = dGate < 0.07 ? (1 - dGate / 0.07) : 0;
      bondAccent = 0.35 + gateScan * 0.65;
      payAccent = 0.35 + gateScan * 0.65;
      diamondGlow = 0.42 + gateScan * 0.3;
      phaseLabel = gateScan > 0.2 ? 'GATE SCAN · VERIFYING ASSETS' : 'IN TRANSIT · PARALLEL RAILS';
    } else if (u < 0.62) {
      // 3. Atomic Lock & Synchronized Swap inside Central Escrow Core
      const local = (u - 0.36) / 0.26;
      const lockSin = Math.sin(clamp(local, 0, 1) * Math.PI);
      const lockPlateau = smoothstep(0.0, 0.22, local) * (1 - smoothstep(0.78, 1.0, local));
      lockAmt = Math.max(lockSin, lockPlateau);

      const swapT = easeInOutCubic(clamp((local - 0.20) / 0.60, 0, 1));
      const lift = Math.sin(swapT * Math.PI) * 0.68;

      const bx0 = upperPath.sample(0.46)[0];
      const bx1 = upperPath.sample(0.54)[0];
      const px0 = lowerPath.sample(0.46)[0];
      const px1 = lowerPath.sample(0.54)[0];

      bondPos = [lerp(bx0, bx1, swapT), -RAIL_D - Math.sin(swapT * Math.PI) * 0.38];
      payPos = [lerp(px0, px1, swapT), RAIL_D + Math.sin(swapT * Math.PI) * 0.38];
      bondZ = RAIL_Z_TOP + lift;
      payZ = RAIL_Z_TOP + lift;

      bondAccent = 0.85 + lockAmt * 0.15;
      payAccent = 0.85 + lockAmt * 0.15;
      diamondGlow = 0.55 + lockAmt * 0.45;
      phaseLabel = 'ATOMIC LOCK · DvP SWAP';
    } else if (u < 0.90) {
      // 4. Finality Transit Out & Receipt Stack Ignition
      const t = easeInOutCubic((u - 0.62) / 0.28);
      const pathU = lerp(0.54, 1.0, t);
      bondPos = upperPath.sample(pathU);
      payPos = lowerPath.sample(pathU);

      const dGate = Math.abs(pathU - 0.61);
      gateScan = dGate < 0.07 ? (1 - dGate / 0.07) * 0.7 : 0;

      bondAccent = lerp(0.95, 0.55, t);
      payAccent = lerp(0.95, 0.55, t);
      diamondGlow = lerp(0.72, 0.4, t);

      if (t > 0.82) {
        arrivalGlow = smoothstep(0.82, 1.0, t);
      }
      phaseLabel = t > 0.8 ? 'SETTLED · RECEIPT ISSUED' : 'FINALITY · DELIVERING ASSETS';
    } else {
      // 5. Smooth settle & cycle reset
      const t = (u - 0.90) / 0.10;
      bondPos = upperPath.sample(1.0);
      payPos = lowerPath.sample(1.0);
      bondAlpha = 1 - smoothstep(0.15, 0.85, t);
      payAlpha = 1 - smoothstep(0.15, 0.85, t);
      bondAccent = 0.8;
      payAccent = 0.8;
      arrivalGlow = 1 - t;
      phaseLabel = 'SETTLED · RECEIPT ISSUED';
    }

    return {
      bondPos,
      payPos,
      bondZ,
      payZ,
      bondAccent,
      payAccent,
      bondAlpha,
      payAlpha,
      gateScan,
      lockAmt,
      diamondGlow,
      arrivalGlow,
      phaseLabel
    };
  }

  // Main 60fps Animation Loop
  let lastLabel = '';

  function animate(now) {
    frameId = 0;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
    lastTime = now;

    const targetPtr = pointer.active ? 1 : 0;
    pointer.strength += (targetPtr - pointer.strength) * (1 - Math.exp(-8 * dt));

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG_HEX;
    ctx.fillRect(0, 0, viewW, viewH);

    const world = new IsoWorld(ctx, viewW, viewH);

    if (pointer.active) {
      const fl = world.unprojectFloor(pointer.sx, pointer.sy);
      pointer.ix = fl.x;
      pointer.iy = fl.y;
      if (!prefersReducedMotion && Math.random() < dt * 7.5) {
        spawnParticles(pointer.ix, pointer.iy, 0.15, 1, 0.6, false);
      }
    }

    if (!prefersReducedMotion) {
      sim.time += dt;
      sim.cycleTime += dt;
    }

    const cycleIdx = Math.floor(sim.cycleTime / CYCLE_DURATION);
    if (cycleIdx !== sim.prevCycleIndex) {
      sim.prevCycleIndex = cycleIdx;
      sim.lockShockEmitted = false;
      sim.arrivalBurstEmitted = false;
    }

    // In reduced-motion mode, freeze cleanly on the crisp balanced Atomic Lock composition
    const u = prefersReducedMotion ? 0.48 : (sim.cycleTime % CYCLE_DURATION) / CYCLE_DURATION;
    const kin = computeCycleKinematics(u);

    if (!prefersReducedMotion && u >= 0.45 && !sim.lockShockEmitted) {
      sim.lockShockEmitted = true;
      emitShockwave(10.5, 6.4, 0.95);
    }

    if (!prefersReducedMotion && u >= 0.87 && !sim.arrivalBurstEmitted) {
      sim.arrivalBurstEmitted = true;
      spawnParticles(8.9, -4.0 - RAIL_D, 1.0, 9, 1.0, true);
      spawnParticles(-8.9, 4.0 + RAIL_D, 1.0, 8, 1.0, false);
      sim.receiptFlash = 1.0;
      sim.conduitReceiptProgress = 0;
    }

    if (sim.receiptFlash > 0) {
      sim.receiptFlash = Math.max(0, sim.receiptFlash - dt * 0.75);
    }
    if (sim.conduitReceiptProgress >= 0) {
      sim.conduitReceiptProgress += dt * 0.65;
      if (sim.conduitReceiptProgress > 1.1) {
        sim.conduitReceiptProgress = -1;
      }
    }

    if (!prefersReducedMotion) {
      const hubProx = pointerProximity(0, 0, 3.6);
      const rotSpeed = 0.55 + kin.lockAmt * 2.1 + hubProx * 1.1;
      sim.diamondAngle += dt * rotSpeed;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.radius += sw.speed * dt;
      if (sw.radius >= sw.maxRadius) {
        shockwaves.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
    }

    const displayLabel = prefersReducedMotion ? 'CLEARING · T+0 ATOMIC' : kin.phaseLabel;
    if (displayLabel !== lastLabel) {
      lastLabel = displayLabel;
      onPhaseChange(displayLabel);
    }

    // --- RENDER PIPELINE ---
    drawGroundPlane(world);

    queueRails(world, kin.bondPos, kin.payPos);
    queueLeftVault(world, u, kin.arrivalGlow);
    queueRightTreasury(world, u, kin.arrivalGlow);
    queueCentralHub(world, kin.gateScan, kin.lockAmt, kin.diamondGlow);

    if (kin.bondAlpha > 0.01) {
      world.bondTile(kin.bondPos[0], kin.bondPos[1], kin.bondZ, kin.bondAccent, kin.bondAlpha);
    }
    if (kin.payAlpha > 0.01) {
      world.paymentTile(kin.payPos[0], kin.payPos[1], kin.payZ, kin.payAccent, kin.payAlpha);
    }

    world.flush();
    drawParticles(world);

    ctx.restore();
    if (visible && !prefersReducedMotion) schedule();
    else lastTime = 0;
  }

  const resizeObserver = new ResizeObserver(updateSize);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else {
      cancelAnimationFrame(frameId);
      frameId = 0;
      lastTime = 0;
      pointer.active = false;
    }
  });
  resizeObserver.observe(stageEl);
  visibilityObserver.observe(stageEl);
  reducedMotionQuery.addEventListener("change", onMotionChange);
  stageEl.addEventListener("pointermove", onPointerMove);
  stageEl.addEventListener("pointerleave", onPointerLeave);
  stageEl.addEventListener("click", onClick);
  updateSize();

  return () => {
    cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    reducedMotionQuery.removeEventListener("change", onMotionChange);
    stageEl.removeEventListener("pointermove", onPointerMove);
    stageEl.removeEventListener("pointerleave", onPointerLeave);
    stageEl.removeEventListener("click", onClick);
  };
}
