// Canvas geometry and scene animations adapted from the supplied wireframes.
type Point2 = readonly [x: number, y: number];
type Point3 = readonly [x: number, y: number, z: number];
type RGB = readonly [red: number, green: number, blue: number];

type LineStyle = {
  stroke?: string | null;
  fill?: string | null;
  lw?: number;
  alpha?: number;
  dash?: number[] | null;
};
type PolygonStyle = LineStyle & { tint?: string | null; close?: boolean };
type BoxStyle = LineStyle & { topTint?: string | null; leftTint?: string | null; rightTint?: string | null };
type ExtrusionStyle = LineStyle & { topTint?: string | null; sideTint?: string | null };
type TileStyle = Pick<LineStyle, "fill" | "alpha" | "dash"> & { accentRGB?: RGB; brightRGB?: RGB };
type TrayStyle = { leftSlotAccent?: number; rightSlotAccent?: number; rightSlotWarning?: number; rimAccent?: number };
type TrayLayer = "left" | "right" | "above";

export type SettlementStage = "approvals" | "escrow" | "settlement" | "missing";

type Scene = {
  render: (renderer: IsoCanvas, animation: { p: number; phase: number }, dt: number) => void;
  setState?: (stage: SettlementStage, instant: boolean) => void;
};

const COS30 = Math.cos(Math.PI / 6); // 0.86602540378
const SIN30 = 0.5;

type Palette = {
  recess: string;
  face: string;
  outline: RGB;
  dim: RGB;
  faint: RGB;
  green: RGB;
  brightGreen: RGB;
  deepGreen: RGB;
};

const lightPalette: Palette = {
  recess: "#fff",
  face: "#edf2ea",
  outline: [66, 99, 82],
  dim: [92, 119, 103],
  faint: [123, 145, 130],
  green: [48, 127, 82],
  brightGreen: [35, 118, 73],
  deepGreen: [40, 94, 67],
};

const darkPalette: Palette = {
  recess: "#19372c",
  face: "#224b3b",
  outline: [151, 183, 164],
  dim: [117, 155, 135],
  faint: [88, 126, 108],
  green: [59, 156, 100],
  brightGreen: [124, 205, 153],
  deepGreen: [95, 163, 124],
};

const AMBER: RGB = [201, 138, 62];

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function easeOutCubic(t: number) {
  t = clamp(t, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number) {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number) {
  t = clamp(t, 0, 1);
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function mixRGB(c1: RGB, c2: RGB, t: number, alpha = 1) {
  t = clamp(t, 0, 1);
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return alpha >= 1
    ? `rgb(${r},${g},${b})`
    : `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

function rgba(rgb: RGB, a: number) {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(a, 0, 1).toFixed(3)})`;
}

// True 30-degree Isometric Renderer with Opaque Face Occlusion
export class IsoCanvas {
  readonly ox: number;
  readonly oy: number;
  readonly scale: number;
  readonly palette: Palette;

  constructor(readonly ctx: CanvasRenderingContext2D, width: number, height: number, dark: boolean) {
    this.palette = dark ? darkPalette : lightPalette;
    this.ox = width * 0.5;
    this.oy = height * 0.54;
    this.scale = Math.min(width / 230, height / 172);
  }

  iso(x: number, y: number, z: number) {
    return {
      x: this.ox + (x - y) * COS30 * this.scale,
      y: this.oy + (x + y) * SIN30 * this.scale - z * this.scale
    };
  }

  /**
   * Draw a 3D polygon with opaque base fill, optional translucent accent tint, and crisp stroke.
   */
  poly(pts: readonly Point3[], opts: PolygonStyle = {}) {
    const {
      fill = this.palette.recess,
      tint = null,
      stroke = null,
      lw = 1.1,
      alpha = 1,
      dash = null,
      close = true
    } = opts;

    if (alpha <= 0.002 || pts.length < 2) return;
    const ctx = this.ctx;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha *= alpha;

    ctx.beginPath();
    const p0 = this.iso(pts[0][0], pts[0][1], pts[0][2]);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < pts.length; i++) {
      const p = this.iso(pts[i][0], pts[i][1], pts[i][2]);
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

  /**
   * Draw a crisp 3D line segment.
   */
  line(a: Point3, b: Point3, stroke: string, lw = 1.05, alpha = 1, dash: number[] | null = null) {
    if (alpha <= 0.002) return;
    const ctx = this.ctx;
    const p1 = this.iso(a[0], a[1], a[2]);
    const p2 = this.iso(b[0], b[1], b[2]);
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

  /**
   * Draw an axis-aligned 3D isometric box with hidden-line-removed opaque faces.
   */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, opts: BoxStyle = {}) {
    const {
      stroke = mixRGB(this.palette.outline, this.palette.outline, 0),
      fill = this.palette.face,
      topTint = null,
      leftTint = null,
      rightTint = null,
      lw = 1.1,
      alpha = 1,
      dash = null
    } = opts;

    if (alpha <= 0.002) return;

    // Front-left face (y = y1)
    this.poly(
      [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]],
      { fill, tint: leftTint, stroke, lw, alpha, dash }
    );

    // Front-right face (x = x1)
    this.poly(
      [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]],
      { fill, tint: rightTint, stroke, lw, alpha, dash }
    );

    // Top face (z = z1)
    this.poly(
      [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
      { fill, tint: topTint, stroke, lw, alpha, dash }
    );
  }

  /**
   * Draw an extruded arbitrary 2D polygon (CCW in standard XY) from z0 to z1.
   * Ideal for seamless concave puzzle blocks with zero internal box seams.
   */
  extrudedPoly(pts2D: readonly Point2[], z0: number, z1: number, opts: ExtrusionStyle = {}) {
    const {
      stroke = mixRGB(this.palette.outline, this.palette.outline, 0),
      fill = this.palette.face,
      topTint = null,
      sideTint = null,
      lw = 1.1,
      alpha = 1
    } = opts;

    if (alpha <= 0.002) return;

    // Compute signed area to determine winding order
    let area = 0;
    const n = pts2D.length;
    for (let i = 0; i < n; i++) {
      const a = pts2D[i];
      const b = pts2D[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const sign = area >= 0 ? 1 : -1;

    // Collect visible vertical side faces (outward normal dotted with view (1, 1) > 0)
    const sides: { quad: Point3[]; depth: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = pts2D[i];
      const b = pts2D[(i + 1) % n];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      // For CCW (sign > 0), outward normal is (dy, -dx)
      const nx = sign * dy;
      const ny = -sign * dx;
      if (nx + ny > 0.001) {
        const mx = (a[0] + b[0]) * 0.5;
        const my = (a[1] + b[1]) * 0.5;
        sides.push({
          quad: [
            [a[0], a[1], z0],
            [b[0], b[1], z0],
            [b[0], b[1], z1],
            [a[0], a[1], z1]
          ],
          depth: mx + my
        });
      }
    }

    // Painter's sort side faces back-to-front
    sides.sort((s1, s2) => s1.depth - s2.depth);
    for (const s of sides) {
      this.poly(s.quad, { fill, tint: sideTint, stroke, lw, alpha });
    }

    // Top face
    const topPts = pts2D.map<Point3>((pt) => [pt[0], pt[1], z1]);
    this.poly(topPts, { fill, tint: topTint, stroke, lw, alpha });
  }

  /**
   * Draw a 3D Bond Tile centered at (cx, cy) with base at z0.
   * Features subtle certificate horizontal etch lines on top face.
   */
  bondTile(cx: number, cy: number, z0: number, size = 24, h = 8.5, activeT = 0, opts: TileStyle = {}) {
    const {
      accentRGB = this.palette.green,
      brightRGB = this.palette.brightGreen,
      alpha = 1,
      dash = null,
      fill = this.palette.face
    } = opts;

    const hs = size * 0.5;
    const stroke = mixRGB(this.palette.outline, activeT > 0.5 ? brightRGB : accentRGB, activeT);
    const topTint = activeT > 0.01 ? rgba(brightRGB, activeT * 0.16) : null;
    const sideTint = activeT > 0.01 ? rgba(accentRGB, activeT * 0.10) : null;

    this.box(cx - hs, cy - hs, z0, cx + hs, cy + hs, z0 + h, {
      stroke,
      fill,
      topTint,
      leftTint: sideTint,
      rightTint: sideTint,
      lw: 1.15,
      alpha,
      dash
    });

    // Certificate etch lines on top face
    const detailStroke = mixRGB(this.palette.dim, brightRGB, activeT * 0.85);
    const zTop = z0 + h + 0.05;
    const pad = hs * 0.62;
    // Three crisp horizontal certificate lines
    this.line([cx - pad, cy - pad * 0.62, zTop], [cx + pad * 0.55, cy - pad * 0.62, zTop], detailStroke, 0.95, alpha, dash);
    this.line([cx - pad, cy, zTop], [cx + pad, cy, zTop], detailStroke, 0.9, alpha, dash);
    this.line([cx - pad, cy + pad * 0.62, zTop], [cx + pad * 0.35, cy + pad * 0.62, zTop], detailStroke, 0.9, alpha, dash);
  }

  /**
   * Draw a 3D Payment Tile centered at (cx, cy) with base at z0.
   * Features an isometric coin/currency ring mark on top face.
   */
  paymentTile(cx: number, cy: number, z0: number, size = 24, h = 8.5, activeT = 0, opts: TileStyle = {}) {
    const {
      accentRGB = this.palette.green,
      brightRGB = this.palette.brightGreen,
      alpha = 1,
      dash = null,
      fill = this.palette.face
    } = opts;

    const hs = size * 0.5;
    const stroke = mixRGB(this.palette.outline, activeT > 0.5 ? brightRGB : accentRGB, activeT);
    const topTint = activeT > 0.01 ? rgba(brightRGB, activeT * 0.16) : null;
    const sideTint = activeT > 0.01 ? rgba(accentRGB, activeT * 0.10) : null;

    this.box(cx - hs, cy - hs, z0, cx + hs, cy + hs, z0 + h, {
      stroke,
      fill,
      topTint,
      leftTint: sideTint,
      rightTint: sideTint,
      lw: 1.15,
      alpha,
      dash
    });

    // Isometric coin/currency emblem on top face
    const detailStroke = mixRGB(this.palette.dim, brightRGB, activeT * 0.9);
    const zTop = z0 + h + 0.05;
    const rOuter = hs * 0.56;
    const circlePts: Point3[] = [];
    const segs = 18;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      circlePts.push([cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter, zTop]);
    }
    this.poly(circlePts, { fill: null, stroke: detailStroke, lw: 0.95, alpha, dash });

    // Inner currency slash/bar
    const rIn = rOuter * 0.52;
    this.line([cx - rIn * 0.5, cy - rIn * 0.5, zTop], [cx + rIn * 0.5, cy + rIn * 0.5, zTop], detailStroke, 0.95, alpha, dash);
  }

  /**
   * Draw a recessed two-slot isometric escrow tray with true front-wall occlusion.
   * Pass a callback `drawContents()` which renders tiles/elements inside the tray
   * AFTER the back walls & floor, and BEFORE the front enclosing rim walls.
   */
  recessedEscrowTray(opts: TrayStyle, drawContents: (layer: TrayLayer) => void) {
    const {
      leftSlotAccent = 0,
      rightSlotAccent = 0,
      rightSlotWarning = 0,
      rimAccent = 0
    } = opts;

    const baseStroke = mixRGB(this.palette.outline, this.palette.deepGreen, rimAccent * 0.6);
    const leftRimStroke = mixRGB(this.palette.outline, this.palette.green, leftSlotAccent);
    const rightRimStroke = rightSlotWarning > 0.05
      ? mixRGB(this.palette.outline, AMBER, rightSlotWarning)
      : mixRGB(this.palette.outline, this.palette.green, rightSlotAccent);

    const xMin = -54, xMax = 54;
    const yMin = -27, yMax = 27;
    const wallT = 6;
    const zFloor = 4;
    const zRim = 13.5;

    // 1. Base tray floor slab
    this.box(xMin, yMin, 0, xMax, yMax, zFloor, {
      stroke: baseStroke,
      fill: this.palette.face
    });

    // 2. Recessed slot floor outlines (left: x in [-46, -6], right: x in [6, 46])
    const leftSlotTint = leftSlotAccent > 0.02 ? rgba(this.palette.green, leftSlotAccent * 0.14) : null;
    this.poly(
      [[-46, -19, zFloor + 0.1], [-6, -19, zFloor + 0.1], [-6, 19, zFloor + 0.1], [-46, 19, zFloor + 0.1]],
      { fill: this.palette.recess, tint: leftSlotTint, stroke: mixRGB(this.palette.faint, this.palette.green, leftSlotAccent), lw: 0.95 }
    );

    const rightSlotTint = rightSlotWarning > 0.05
      ? rgba(AMBER, rightSlotWarning * 0.10)
      : rightSlotAccent > 0.02
        ? rgba(this.palette.green, rightSlotAccent * 0.14)
        : null;
    const rightDash = rightSlotWarning > 0.25 ? [3.5, 3] : null;
    this.poly(
      [[6, -19, zFloor + 0.1], [46, -19, zFloor + 0.1], [46, 19, zFloor + 0.1], [6, 19, zFloor + 0.1]],
      {
        fill: this.palette.recess,
        tint: rightSlotTint,
        stroke: rightSlotWarning > 0.05
          ? mixRGB(this.palette.faint, AMBER, rightSlotWarning)
          : mixRGB(this.palette.faint, this.palette.green, rightSlotAccent),
        lw: 1.0,
        dash: rightDash
      }
    );

    // 3. Back-left outer wall (x from xMin to xMin+wallT) & Back-right outer wall (y from yMin to yMin+wallT)
    this.box(xMin, yMin, zFloor, xMin + wallT, yMax - wallT, zRim, {
      stroke: leftRimStroke,
      fill: this.palette.face,
      topTint: leftSlotAccent > 0.02 ? rgba(this.palette.green, leftSlotAccent * 0.08) : null
    });
    this.box(xMin + wallT, yMin, zFloor, xMax, yMin + wallT, zRim, {
      stroke: baseStroke,
      fill: this.palette.face
    });

    // 4. Render left slot contents, center divider, right slot contents in painter's order
    if (drawContents) {
      drawContents('left');
    }

    // Center divider wall between left and right slots (x from -4 to 4)
    this.box(-4, yMin + wallT, zFloor, 4, yMax - wallT, zRim - 1, {
      stroke: mixRGB(this.palette.outline, this.palette.green, Math.max(leftSlotAccent, rightSlotAccent) * 0.7),
      fill: this.palette.face
    });

    if (drawContents) {
      drawContents('right');
    }

    // 5. Front-left rim wall (y from yMax - wallT to yMax) & Front-right rim wall (x from xMax - wallT to xMax)
    // Drawn LAST so seated tiles are cleanly occluded by the tray rim!
    this.box(xMin, yMax - wallT, zFloor, xMax - wallT, yMax, zRim, {
      stroke: baseStroke,
      fill: this.palette.face
    });
    this.box(xMax - wallT, yMin + wallT, zFloor, xMax, yMax, zRim, {
      stroke: rightRimStroke,
      fill: this.palette.face,
      topTint: rightSlotWarning > 0.05
        ? rgba(AMBER, rightSlotWarning * 0.08)
        : rightSlotAccent > 0.02
          ? rgba(this.palette.green, rightSlotAccent * 0.08)
          : null
    });

    // Render any overlay items above the tray (floating tiles, locks, rings)
    if (drawContents) {
      drawContents('above');
    }
  }
}

// Tilted 3D Sheet Helper (for 02 terms & 06 seal)
// Maps local 2D sheet coords (u, v, w) into 3D world space with pitch/roll.
function createTiltedTransform(cx: number, cy: number, cz: number, pitchRad: number, yawRad = 0) {
  const cp = Math.cos(pitchRad), sp = Math.sin(pitchRad);
  const cyw = Math.cos(yawRad), syw = Math.sin(yawRad);

  return function map(u: number, v: number, w = 0): Point3 {
    // Pitch around local U axis (tilts -v upward in +z)
    const v1 = v * cp - w * sp;
    const w1 = v * sp + w * cp;
    // Yaw around Z axis
    const x = cx + u * cyw - v1 * syw;
    const y = cy + u * syw + v1 * cyw;
    const z = cz + w1;
    return [x, y, z];
  };
}

// 01: exchange — "Bonds and payment move together"
function createExchange(): Scene {
  return {
    render(r, st) {
      const p = easeInOutCubic(st.p);
      const active = st.p;
      const pulse = st.phase;

      const platStroke = mixRGB(r.palette.outline, r.palette.deepGreen, active * 0.85);
      const platTint = active > 0.01 ? rgba(r.palette.green, active * 0.08) : null;

      // Swap arrow helper along quadratic 3D Bezier
      const evalBez = (a: Point3, c: Point3, b: Point3, t: number): Point3 => {
        const u = 1 - t;
        return [
          u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
          u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
          u * u * a[2] + 2 * u * t * c[2] + t * t * b[2]
        ];
      };

      const drawSwapArc = (p0: Point3, ctrl: Point3, p1: Point3, phaseOffset: number) => {
        const steps = 22;
        const pts: Point3[] = [];
        for (let i = 0; i <= steps; i++) {
          pts.push(evalBez(p0, ctrl, p1, i / steps));
        }
        const arcStroke = mixRGB(r.palette.dim, r.palette.green, active);
        r.poly(pts, { fill: null, stroke: arcStroke, lw: 1.05, close: false });

        // Traveling forest-green directional pulse along the arc when hovered
        if (active > 0.04) {
          const head = (pulse * 0.55 + phaseOffset) % 1;
          const segPts = [];
          for (let s = 0; s <= 6; s++) {
            const tt = clamp(head - 0.18 + (s / 6) * 0.18, 0, 1);
            segPts.push(evalBez(p0, ctrl, p1, tt));
          }
          r.poly(segPts, {
            fill: null,
            stroke: rgba(r.palette.brightGreen, active * 0.95),
            lw: 1.6,
            close: false
          });
        }

        // Crisp arrowhead at p1
        const prev = evalBez(p0, ctrl, p1, 0.91);
        const tip = p1;
        const dx = tip[0] - prev[0];
        const dy = tip[1] - prev[1];
        const dz = tip[2] - prev[2];
        const len = Math.hypot(dx, dy, dz) || 1;
        const ux = dx / len, uy = dy / len, uz = dz / len;
        // Perpendicular vector in XY
        const px = -uy, py = ux;
        const headLen = 5.5;
        const headW = 3.2;
        const wing1: Point3 = [tip[0] - ux * headLen + px * headW, tip[1] - uy * headLen + py * headW, tip[2] - uz * headLen];
        const wing2: Point3 = [tip[0] - ux * headLen - px * headW, tip[1] - uy * headLen - py * headW, tip[2] - uz * headLen];
        const headStroke = mixRGB(r.palette.dim, r.palette.brightGreen, active);
        r.line(wing1, tip, headStroke, 1.15);
        r.line(wing2, tip, headStroke, 1.15);
      };

      // 1. Back swap arrow (Left -> Right)
      drawSwapArc([-30, -18, 18], [0, -38, 44], [30, -18, 18], 0);

      // 2. Left & Right Platforms
      r.box(-64, -20, 0, -22, 20, 6, { stroke: platStroke, fill: r.palette.face, topTint: platTint });
      r.box(22, -20, 0, 64, 20, 6, { stroke: platStroke, fill: r.palette.face, topTint: platTint });

      // 3. Compute curved swap positions for Bond & Payment tiles
      const lift = Math.sin(p * Math.PI) * 18;
      const hoverFloat = active * Math.sin(pulse * 2.2) * 1.6;

      // Bond moves along back curve (-43, 0) -> (+43, 0)
      const bondX = lerp(-43, 43, p);
      const bondY = -Math.sin(p * Math.PI) * 20;
      const bondZ = 6 + lift + hoverFloat;

      // Payment moves along front curve (+43, 0) -> (-43, 0)
      const payX = lerp(43, -43, p);
      const payY = Math.sin(p * Math.PI) * 20;
      const payZ = 6 + lift - hoverFloat * 0.5;

      // Painter's depth sort for the two tiles
      const tiles = [
        { type: 'bond', x: bondX, y: bondY, z: bondZ, depth: bondX + bondY },
        { type: 'pay', x: payX, y: payY, z: payZ, depth: payX + payY }
      ].sort((a, b) => a.depth - b.depth);

      for (const t of tiles) {
        if (t.type === 'bond') {
          r.bondTile(t.x, t.y, t.z, 24, 9, active);
        } else {
          r.paymentTile(t.x, t.y, t.z, 24, 9, active);
        }
      }

      // 4. Front swap arrow (Right -> Left)
      drawSwapArc([30, 18, 18], [0, 38, 36], [-30, 18, 18], 0.5);
    }
  };
}

// 02: terms — "Agree on the terms"
function createTerms(): Scene {
  return {
    render(r, st) {
      const p = easeOutCubic(st.p);
      const floatZ = p * 9 + st.p * Math.sin(st.phase * 2.0) * 1.2;
      const pitch = lerp(-0.46, -0.28, p); // Tilted at rest, slightly more level on hover
      const map = createTiltedTransform(0, 2, 16 + floatZ, pitch, 0.08);

      const hw = 34; // half width (68 total)
      const hh = 42; // half height (84 total)
      const thick = 3.6;

      const sheetStroke = mixRGB(r.palette.outline, r.palette.green, p * 0.65);
      const sheetTint = p > 0.01 ? rgba(r.palette.green, p * 0.06) : null;

      // Visible bottom-front and right-front thickness edges of the tilted slab
      // Front edge (v = +hh)
      r.poly(
        [map(-hw, hh, 0), map(hw, hh, 0), map(hw, hh, thick), map(-hw, hh, thick)],
        { fill: r.palette.face, tint: sheetTint, stroke: sheetStroke, lw: 1.1 }
      );
      // Right edge (u = +hw)
      r.poly(
        [map(hw, -hh, 0), map(hw, hh, 0), map(hw, hh, thick), map(hw, -hh, thick)],
        { fill: r.palette.face, tint: sheetTint, stroke: sheetStroke, lw: 1.1 }
      );

      // Top surface of the agreement sheet
      r.poly(
        [map(-hw, -hh, thick), map(hw, -hh, thick), map(hw, hh, thick), map(-hw, hh, thick)],
        { fill: r.palette.face, tint: sheetTint, stroke: sheetStroke, lw: 1.15 }
      );

      // Header lines at top of sheet
      const hdrStroke = mixRGB(r.palette.dim, r.palette.deepGreen, p * 0.8);
      r.line(map(-24, -31, thick + 0.1), map(6, -31, thick + 0.1), hdrStroke, 1.2);
      r.line(map(-24, -25, thick + 0.1), map(22, -25, thick + 0.1), mixRGB(r.palette.faint, r.palette.deepGreen, p * 0.6), 0.9);

      // Three clause rows with sequential checkmarks
      const rowYs = [-10, 8, 26];
      const rowStarts = [0.06, 0.30, 0.56];

      for (let i = 0; i < 3; i++) {
        const ry = rowYs[i];
        const rowT = easeOutCubic(clamp((st.p - rowStarts[i]) / 0.34, 0, 1));
        const boxStroke = mixRGB(r.palette.outline, r.palette.green, rowT);
        const boxTint = rowT > 0.02 ? rgba(r.palette.green, rowT * 0.16) : null;

        // Small isometric square checkbox on the left
        const bx = -20;
        const bs = 4.6;
        r.poly(
          [
            map(bx - bs, ry - bs, thick + 0.15),
            map(bx + bs, ry - bs, thick + 0.15),
            map(bx + bs, ry + bs, thick + 0.15),
            map(bx - bs, ry + bs, thick + 0.15)
          ],
          { fill: r.palette.recess, tint: boxTint, stroke: boxStroke, lw: 1.0 }
        );

        // Sequential stroke-by-stroke checkmark inside checkbox
        if (rowT > 0.02) {
          const c0 = map(bx - 2.6, ry + 0.2, thick + 0.25);
          const c1 = map(bx - 0.5, ry + 2.5, thick + 0.25);
          const c2 = map(bx + 3.2, ry - 2.6, thick + 0.25);

          const seg1 = clamp(rowT / 0.42, 0, 1);
          const seg2 = clamp((rowT - 0.42) / 0.58, 0, 1);
          const checkColor = mixRGB(r.palette.green, r.palette.brightGreen, rowT);

          if (seg1 > 0) {
            const mid: Point3 = [lerp(c0[0], c1[0], seg1), lerp(c0[1], c1[1], seg1), lerp(c0[2], c1[2], seg1)];
            r.line(c0, mid, checkColor, 1.45);
          }
          if (seg2 > 0) {
            const end: Point3 = [lerp(c1[0], c2[0], seg2), lerp(c1[1], c2[1], seg2), lerp(c1[2], c2[2], seg2)];
            r.line(c1, end, checkColor, 1.45);
          }
        }

        // Clause text lines to the right of checkbox
        const lineStroke = mixRGB(r.palette.dim, r.palette.green, rowT * 0.9);
        const subStroke = mixRGB(r.palette.faint, r.palette.deepGreen, rowT * 0.85);
        r.line(map(-10, ry - 1.5, thick + 0.15), map(24, ry - 1.5, thick + 0.15), lineStroke, 1.05);
        r.line(map(-10, ry + 3.0, thick + 0.15), map(i === 2 ? 12 : 18, ry + 3.0, thick + 0.15), subStroke, 0.9);
      }
    }
  };
}

// 03: tray — "Deposit both assets"
function createTray(): Scene {
  return {
    render(r, st) {
      // Slight stagger between Bond (left) and Payment (right) descending into slots
      const tLeft = easeOutCubic(clamp(st.p / 0.82, 0, 1));
      const tRight = easeOutCubic(clamp((st.p - 0.14) / 0.86, 0, 1));

      const zRest = 36;
      const zSeated = 4.4;
      const zLeft = lerp(zRest, zSeated, tLeft);
      const zRight = lerp(zRest, zSeated, tRight);

      // Illumination kicks in cleanly as each tile seats into its slot
      const leftSeatGlow = easeOutCubic(clamp((tLeft - 0.55) / 0.45, 0, 1));
      const rightSeatGlow = easeOutCubic(clamp((tRight - 0.55) / 0.45, 0, 1));

      r.recessedEscrowTray(
        {
          leftSlotAccent: leftSeatGlow,
          rightSlotAccent: rightSeatGlow,
          rimAccent: (leftSeatGlow + rightSeatGlow) * 0.5
        },
        (layer) => {
          if (layer === 'left') {
            // Subtle vertical guide lines while descending
            const guideL = Math.sin(tLeft * Math.PI) * 0.7;
            if (guideL > 0.02) {
              const gc = rgba(r.palette.green, guideL * 0.55);
              r.line([-38, -12, zSeated], [-38, -12, zLeft], gc, 0.8, 1, [2.5, 2.5]);
              r.line([-14, 12, zSeated], [-14, 12, zLeft], gc, 0.8, 1, [2.5, 2.5]);
            }
            if (zLeft <= 18) {
              r.bondTile(-26, 0, zLeft, 24, 9.5, leftSeatGlow);
            }
          } else if (layer === 'right') {
            const guideR = Math.sin(tRight * Math.PI) * 0.7;
            if (guideR > 0.02) {
              const gc = rgba(r.palette.green, guideR * 0.55);
              r.line([14, -12, zSeated], [14, -12, zRight], gc, 0.8, 1, [2.5, 2.5]);
              r.line([38, 12, zSeated], [38, 12, zRight], gc, 0.8, 1, [2.5, 2.5]);
            }
            if (zRight <= 18) {
              r.paymentTile(26, 0, zRight, 24, 9.5, rightSeatGlow);
            }
          } else if (layer === 'above') {
            // When hovering high above the tray, draw in front of rim walls
            if (zLeft > 18) {
              r.bondTile(-26, 0, zLeft, 24, 9.5, leftSeatGlow);
            }
            if (zRight > 18) {
              r.paymentTile(26, 0, zRight, 24, 9.5, rightSeatGlow);
            }
          }
        }
      );
    }
  };
}

// 04: interlock — "Settle the trade"
function createInterlock(): Scene {
  // Left puzzle block with protruding dovetail/tenon tab (CCW in XY)
  const leftShape: Point2[] = [
    [-38, -22],
    [-6, -22],
    [-6, -9],
    [8, -9],
    [8, 9],
    [-6, 9],
    [-6, 22],
    [-38, 22]
  ];

  // Right puzzle block with matching recessed mortise notch (CCW in XY)
  const rightShape: Point2[] = [
    [-6, -22],
    [38, -22],
    [38, 22],
    [-6, 22],
    [-6, 9],
    [8, 9],
    [8, -9],
    [-6, -9]
  ];

  return {
    render(r, st) {
      const p = easeInOutCubic(st.p);
      const gap = lerp(15, 0, p);
      const lockGlow = easeOutCubic(clamp((p - 0.55) / 0.45, 0, 1));
      const bodyGlow = easeOutCubic(clamp((p - 0.20) / 0.80, 0, 1));

      const stroke = mixRGB(r.palette.outline, r.palette.green, bodyGlow);
      const topTint = bodyGlow > 0.01 ? rgba(r.palette.green, bodyGlow * 0.14) : null;
      const sideTint = bodyGlow > 0.01 ? rgba(r.palette.deepGreen, bodyGlow * 0.12) : null;

      const z0 = 0;
      const z1 = 22;

      const shiftPts = (pts: Point2[], dx: number) => pts.map<Point2>((pt) => [pt[0] + dx, pt[1]]);

      // Draw Left block (-gap) first (back in -X), then Right block (+gap) (front in +X)
      r.extrudedPoly(shiftPts(leftShape, -gap), z0, z1, {
        stroke,
        fill: r.palette.face,
        topTint,
        sideTint,
        lw: 1.15
      });

      r.extrudedPoly(shiftPts(rightShape, gap), z0, z1, {
        stroke,
        fill: r.palette.face,
        topTint,
        sideTint,
        lw: 1.15
      });

      // Glowing interlocking seam when blocks unite
      if (lockGlow > 0.01) {
        const seamColor = mixRGB(r.palette.green, r.palette.brightGreen, lockGlow);
        const seamPts: Point3[] = [
          [-6, -22, z1 + 0.15],
          [-6, -9, z1 + 0.15],
          [8, -9, z1 + 0.15],
          [8, 9, z1 + 0.15],
          [-6, 9, z1 + 0.15],
          [-6, 22, z1 + 0.15]
        ];
        r.poly(seamPts, {
          fill: null,
          stroke: seamColor,
          lw: 1.8,
          alpha: lockGlow,
          close: false
        });
        // Vertical front seam line descending down the front-left face
        r.line([-6, 22, z0], [-6, 22, z1], seamColor, 1.6, lockGlow);
      }
    }
  };
}

// 05: escrow — "One trade. Both sides settle." (4 Interactive States)
// States: 'approvals' | 'escrow' | 'settlement' | 'missing'
function createEscrow(): Scene {
  const anim = {
    state: 'approvals' as SettlementStage,
    // Smoothly damped state weights
    wApprovals: 1,
    wEscrow: 0,
    wSettlement: 0,
    wMissing: 0
  };

  return {
    setState(next, instant) {
      anim.state = next;
      if (instant) {
        anim.wApprovals = Number(next === 'approvals');
        anim.wEscrow = Number(next === 'escrow');
        anim.wSettlement = Number(next === 'settlement');
        anim.wMissing = Number(next === 'missing');
      }
    },
    render(r, st, dt) {
      const hoverBoost = st.p;

      // Smoothly damp all 4 state weights
      anim.wApprovals = damp(anim.wApprovals, anim.state === 'approvals' ? 1 : 0, 7.5, dt);
      anim.wEscrow = damp(anim.wEscrow, anim.state === 'escrow' ? 1 : 0, 7.5, dt);
      anim.wSettlement = damp(anim.wSettlement, anim.state === 'settlement' ? 1 : 0, 7.5, dt);
      anim.wMissing = damp(anim.wMissing, anim.state === 'missing' ? 1 : 0, 7.5, dt);

      const wA = anim.wApprovals;
      const wE = anim.wEscrow;
      const wS = anim.wSettlement;
      const wM = anim.wMissing;

      // Gentle lift-out cycle for Bond tile in "Payment missing" state (safe return)
      const returnCycle = (Math.sin(st.phase * 2.1) * 0.5 + 0.5);
      const missingBondZ = lerp(4.6, 23, easeInOutCubic(returnCycle));

      // Compute blended Bond tile position
      const bondX = -26 * (wA + wE + wM) + 46 * wS;
      const bondY = 0 * (wA + wE + wM) - 24 * wS;
      const bondZ = 28 * wA + 4.5 * wE + 24 * wS + missingBondZ * wM + hoverBoost * 2.5 * (1 - wE);

      // Compute blended Payment tile position
      const payX = 26 * (wA + wE + wM) - 46 * wS;
      const payY = 0 * (wA + wE + wM) + 24 * wS;
      const payZ = 28 * wA + 4.5 * wE + 24 * wS + 26 * wM + hoverBoost * 2.5 * (1 - wE);

      // Tile color intensity (vibrant forest green in active states, slightly brighter on hover)
      const bondAccent = clamp(0.75 + hoverBoost * 0.25 - wM * 0.25, 0, 1);
      const payAccent = clamp(0.75 + hoverBoost * 0.25, 0, 1);
      const paySolidAlpha = clamp(1 - wM, 0, 1);

      const leftSlotAccent = clamp(wE * 0.9 + wA * 0.35 + wM * 0.45 + hoverBoost * 0.15, 0, 1);
      const rightSlotAccent = clamp(wE * 0.9 + wA * 0.35 + hoverBoost * 0.15, 0, 1);

      r.recessedEscrowTray(
        {
          leftSlotAccent,
          rightSlotAccent: rightSlotAccent * (1 - wM),
          rightSlotWarning: wM,
          rimAccent: clamp((wE + wA + wS) * 0.5 + hoverBoost * 0.2, 0, 1)
        },
        (layer) => {
          // Seated tiles inside slots (when low enough to be occluded by front rim)
          if (layer === 'left' && bondZ <= 15 && wS < 0.3) {
            r.bondTile(bondX, bondY, bondZ, 24, 9, bondAccent);
          }
          if (layer === 'right' && payZ <= 15 && paySolidAlpha > 0.05 && wS < 0.3) {
            r.paymentTile(payX, payY, payZ, 24, 9, payAccent, { alpha: paySolidAlpha });
          }

          if (layer === 'above') {
            // 1. Settlement directional curved trails from slots to swapped outer positions
            if (wS > 0.03) {
              const drawTrail = (p0: Point3, ctrl: Point3, p1: Point3) => {
                const pts: Point3[] = [];
                for (let i = 0; i <= 16; i++) {
                  const t = i / 16;
                  const u = 1 - t;
                  pts.push([
                    u * u * p0[0] + 2 * u * t * ctrl[0] + t * t * p1[0],
                    u * u * p0[1] + 2 * u * t * ctrl[1] + t * t * p1[1],
                    u * u * p0[2] + 2 * u * t * ctrl[2] + t * t * p1[2]
                  ]);
                }
                r.poly(pts, {
                  fill: null,
                  stroke: rgba(r.palette.brightGreen, wS * (0.65 + hoverBoost * 0.25)),
                  lw: 1.15,
                  dash: [3, 3],
                  close: false
                });
              };
              drawTrail([-26, 0, 10], [8, -28, 36], [bondX, bondY, bondZ]);
              drawTrail([26, 0, 10], [-8, 28, 36], [payX, payY, payZ]);
            }

            // 2. Escrow lock / bridge bar spanning securely across middle of tray
            if (wE > 0.02) {
              const barZ = lerp(24, 13.8, easeOutCubic(wE));
              const barAlpha = wE;
              const barStroke = mixRGB(r.palette.green, r.palette.brightGreen, 0.4 + hoverBoost * 0.5);
              r.box(-32, -5.5, barZ, 32, 5.5, barZ + 4.5, {
                stroke: barStroke,
                fill: r.palette.face,
                topTint: rgba(r.palette.brightGreen, 0.20 * barAlpha),
                leftTint: rgba(r.palette.green, 0.14 * barAlpha),
                rightTint: rgba(r.palette.green, 0.14 * barAlpha),
                lw: 1.2,
                alpha: barAlpha
              });
              // Center lock clasp block on top of bridge bar
              r.box(-6.5, -7.5, barZ + 1, 6.5, 7.5, barZ + 7.5, {
                stroke: mixRGB(r.palette.green, r.palette.brightGreen, 0.8),
                fill: r.palette.face,
                topTint: rgba(r.palette.brightGreen, 0.24 * barAlpha),
                lw: 1.2,
                alpha: barAlpha
              });
            }

            // 3. Floating/moving tiles above the tray rim
            const floating = [];
            if (bondZ > 15 || wS >= 0.3) {
              floating.push({ type: 'bond', x: bondX, y: bondY, z: bondZ, depth: bondX + bondY });
            }
            if ((payZ > 15 || wS >= 0.3) && paySolidAlpha > 0.05) {
              floating.push({ type: 'pay', x: payX, y: payY, z: payZ, depth: payX + payY });
            }
            floating.sort((a, b) => a.depth - b.depth);
            for (const item of floating) {
              if (item.type === 'bond') {
                r.bondTile(item.x, item.y, item.z, 24, 9, bondAccent);
              } else {
                r.paymentTile(item.x, item.y, item.z, 24, 9, payAccent, { alpha: paySolidAlpha });
              }
            }

            // 4. Approvals state: two forest-green isometric check/approval rings pulsing above tiles
            if (wA > 0.03) {
              const pulse = 0.85 + 0.15 * Math.sin(st.phase * 3.0);
              const ringR = 11.5 * (0.94 + 0.06 * Math.sin(st.phase * 3.0));
              const drawApprovalRing = (cx: number, cy: number, cz: number) => {
                const pts: Point3[] = [];
                for (let i = 0; i < 20; i++) {
                  const a = (i / 20) * Math.PI * 2;
                  pts.push([cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR, cz]);
                }
                r.poly(pts, {
                  fill: null,
                  tint: rgba(r.palette.green, 0.10 * wA),
                  stroke: rgba(r.palette.brightGreen, wA * pulse),
                  lw: 1.2
                });
                // Small isometric checkmark inside ring
                r.line([cx - 4.2, cy + 0.5, cz], [cx - 0.8, cy + 3.8, cz], rgba(r.palette.brightGreen, wA), 1.35);
                r.line([cx - 0.8, cy + 3.8, cz], [cx + 4.8, cy - 3.2, cz], rgba(r.palette.brightGreen, wA), 1.35);
              };

              drawApprovalRing(bondX, bondY, bondZ + 17);
              drawApprovalRing(payX, payY, payZ + 17);
            }

            // 5. Payment missing state: pulsing dashed amber ghost tile hovering over empty right slot
            if (wM > 0.03) {
              const ghostPulse = 0.45 + 0.35 * Math.sin(st.phase * 3.2);
              const ghostZ = 24 + Math.sin(st.phase * 2.4) * 2.5;
              r.paymentTile(26, 0, ghostZ, 24, 9, 1, {
                accentRGB: AMBER,
                brightRGB: AMBER,
                alpha: wM * ghostPulse,
                dash: [3, 3],
                fill: null
              });
              // Subtle upward return indicator beside the Bond tile
              const arrowAlpha = wM * (0.4 + 0.4 * returnCycle);
              r.line([-42, 0, 14], [-42, 0, 28], rgba(r.palette.green, arrowAlpha), 1.0, 1, [2, 2]);
              r.line([-44, 0, 25], [-42, 0, 28], rgba(r.palette.green, arrowAlpha), 1.0);
              r.line([-40, 0, 25], [-42, 0, 28], rgba(r.palette.green, arrowAlpha), 1.0);
            }
          }
        }
      );
    }
  };
}

// 06: seal — "Two transfers. One receipt."
function createSeal(): Scene {
  return {
    render(r, st) {
      const p = st.p;
      const press = easeOutCubic(clamp(p / 0.72, 0, 1));
      const impact = easeOutCubic(clamp((p - 0.48) / 0.52, 0, 1));

      const pitch = -0.44;
      const map = createTiltedTransform(-2, 4, 15, pitch, 0.07);

      const hw = 33;
      const hh = 42;
      const thick = 3.2;
      const sheetStroke = mixRGB(r.palette.outline, r.palette.deepGreen, impact * 0.85);
      const sheetTint = impact > 0.02 ? rgba(r.palette.green, impact * 0.05) : null;

      // Build notched bottom edge along v = +hh
      const teeth = 7;
      const bottomNotch = [];
      for (let i = 0; i <= teeth * 2; i++) {
        const u = lerp(-hw, hw, i / (teeth * 2));
        const v = i % 2 === 1 ? hh - 3.2 : hh;
        bottomNotch.push([u, v]);
      }

      // Right thickness edge
      r.poly(
        [map(hw, -hh, 0), map(hw, hh, 0), map(hw, hh, thick), map(hw, -hh, thick)],
        { fill: r.palette.face, stroke: sheetStroke, lw: 1.05 }
      );

      // Top receipt face with notched bottom edge
      const topPoly = [map(-hw, -hh, thick), map(hw, -hh, thick)];
      for (let i = bottomNotch.length - 1; i >= 0; i--) {
        topPoly.push(map(bottomNotch[i][0], bottomNotch[i][1], thick));
      }
      r.poly(topPoly, { fill: r.palette.face, tint: sheetTint, stroke: sheetStroke, lw: 1.15 });

      // Header bar
      r.line(map(-23, -32, thick + 0.1), map(4, -32, thick + 0.1), mixRGB(r.palette.dim, r.palette.green, impact * 0.5), 1.2);
      r.line(map(-23, -26, thick + 0.1), map(23, -26, thick + 0.1), mixRGB(r.palette.faint, r.palette.deepGreen, impact * 0.5), 0.85);

      // Two transfer line-item blocks
      const tLineStroke = mixRGB(r.palette.dim, r.palette.green, impact * 0.85);
      const tSubStroke = mixRGB(r.palette.faint, r.palette.deepGreen, impact * 0.8);

      // Transfer 1 (Bond)
      r.line(map(-23, -15, thick + 0.1), map(-2, -15, thick + 0.1), tLineStroke, 1.1);
      r.line(map(11, -15, thick + 0.1), map(23, -15, thick + 0.1), tLineStroke, 1.1);
      r.line(map(-23, -9.5, thick + 0.1), map(6, -9.5, thick + 0.1), tSubStroke, 0.85);

      // Transfer 2 (Payment)
      r.line(map(-23, 0, thick + 0.1), map(-4, 0, thick + 0.1), tLineStroke, 1.1);
      r.line(map(9, 0, thick + 0.1), map(23, 0, thick + 0.1), tLineStroke, 1.1);
      r.line(map(-23, 5.5, thick + 0.1), map(4, 5.5, thick + 0.1), tSubStroke, 0.85);

      // Divider rule above seal area
      r.line(map(-23, 14, thick + 0.1), map(23, 14, thick + 0.1), mixRGB(r.palette.faint, r.palette.deepGreen, impact * 0.6), 0.85, 1, [2.5, 2.5]);

      // Subtle expanding isometric ring ripple across receipt face on stamp impact
      const sealU = 10;
      const sealV = 25;
      if (impact > 0.02 && impact < 0.99) {
        const ripR = lerp(11, 24, impact);
        const ripAlpha = (1 - impact) * 0.7;
        const ripPts = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          ripPts.push(map(sealU + Math.cos(a) * ripR, sealV + Math.sin(a) * ripR, thick + 0.15));
        }
        r.poly(ripPts, { fill: null, stroke: rgba(r.palette.brightGreen, ripAlpha), lw: 1.0 });
      }

      // 3D Circular Checkmark Stamp / Seal hovering above lower-right face and pressing down
      const sealLift = lerp(18, 0.25, press);
      const sealH = 3.2;
      const sealR = 11.5;
      const segs = 24;

      const sealStroke = mixRGB(r.palette.outline, r.palette.brightGreen, impact);
      const sealTopTint = impact > 0.01 ? rgba(r.palette.green, impact * 0.18) : null;
      const sealSideTint = impact > 0.01 ? rgba(r.palette.deepGreen, impact * 0.15) : null;

      // Draw front skirt of the 3D circular stamp disc
      const frontArc = [];
      for (let i = 0; i <= 12; i++) {
        const a = lerp(-0.15 * Math.PI, 0.85 * Math.PI, i / 12);
        frontArc.push([sealU + Math.cos(a) * sealR, sealV + Math.sin(a) * sealR]);
      }
      const skirtPts = [];
      for (const pt of frontArc) skirtPts.push(map(pt[0], pt[1], thick + sealLift));
      for (let i = frontArc.length - 1; i >= 0; i--) skirtPts.push(map(frontArc[i][0], frontArc[i][1], thick + sealLift + sealH));
      r.poly(skirtPts, { fill: r.palette.face, tint: sealSideTint, stroke: sealStroke, lw: 1.05 });

      // Top circular face of the stamp
      const discTop = [];
      const innerRing = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        discTop.push(map(sealU + Math.cos(a) * sealR, sealV + Math.sin(a) * sealR, thick + sealLift + sealH));
        innerRing.push(map(sealU + Math.cos(a) * (sealR - 2.3), sealV + Math.sin(a) * (sealR - 2.3), thick + sealLift + sealH + 0.1));
      }
      r.poly(discTop, { fill: r.palette.face, tint: sealTopTint, stroke: sealStroke, lw: 1.2 });
      r.poly(innerRing, { fill: null, stroke: mixRGB(r.palette.dim, r.palette.green, impact), lw: 0.85 });

      // Crisp checkmark inside the circular seal
      const chkStroke = mixRGB(r.palette.outline, r.palette.brightGreen, impact);
      const wz = thick + sealLift + sealH + 0.15;
      r.line(map(sealU - 4.4, sealV + 0.4, wz), map(sealU - 1.0, sealV + 3.8, wz), chkStroke, 1.5);
      r.line(map(sealU - 1.0, sealV + 3.8, wz), map(sealU + 4.8, sealV - 3.6, wz), chkStroke, 1.5);
    }
  };
}

// 07: next — "Try your first bond trade."
function createNext(): Scene {
  return {
    render(r, st) {
      const p = easeOutCubic(st.p);
      const phase = st.phase;

      const platStroke = mixRGB(r.palette.outline, r.palette.deepGreen, p * 0.85);
      const platTint = p > 0.01 ? rgba(r.palette.green, p * 0.07) : null;

      // 1. Left & Right separated platforms
      r.box(-70, -19, 0, -32, 19, 6, { stroke: platStroke, fill: r.palette.face, topTint: platTint });
      r.box(32, -19, 0, 70, 19, 6, { stroke: platStroke, fill: r.palette.face, topTint: platTint });

      // 2. Subtle forest-green alignment lines connecting central diamond to both platforms
      const diamondZ = lerp(24, 34, p) + p * Math.sin(phase * 2.2) * 2.2;
      const tileRise = p * 7;

      if (p > 0.02) {
        const lineCol = rgba(r.palette.green, p * 0.65);
        r.line([-32, 0, 12 + tileRise * 0.4], [-14, 0, diamondZ], lineCol, 0.95, 1, [3, 3]);
        r.line([32, 0, 12 + tileRise * 0.4], [14, 0, diamondZ], lineCol, 0.95, 1, [3, 3]);

        // Subtle traveling pulse dots along alignment lines
        const u = (phase * 0.7) % 1;
        const dL = [lerp(-32, -15, u), 0, lerp(12 + tileRise * 0.4, diamondZ, u)];
        const dR = [lerp(32, 15, u), 0, lerp(12 + tileRise * 0.4, diamondZ, u)];
        const pL = r.iso(dL[0], dL[1], dL[2]);
        const pR = r.iso(dR[0], dR[1], dR[2]);
        const ctx = r.ctx;
        ctx.save();
        ctx.fillStyle = rgba(r.palette.brightGreen, p * 0.9);
        ctx.beginPath();
        ctx.arc(pL.x, pL.y, 1.8 * r.scale, 0, Math.PI * 2);
        ctx.arc(pR.x, pR.y, 1.8 * r.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Left Bond tile (back in -X)
      r.bondTile(-51, 0, 6 + tileRise, 22, 8.5, p * 0.85);

      // 4. Central faceted 3D isometric diamond (octahedron) rotating around Z-axis
      const rot = phase * 0.85;
      const rad = 14.5;
      const halfH = 21;
      const topV: Point3 = [0, 0, diamondZ + halfH];
      const botV: Point3 = [0, 0, diamondZ - halfH];
      const eq: Point3[] = [];
      for (let i = 0; i < 4; i++) {
        const a = rot + (i * Math.PI) / 2 + Math.PI / 4;
        eq.push([Math.cos(a) * rad, Math.sin(a) * rad, diamondZ]);
      }

      // Build all 8 triangular faces of the octahedron & cull backfaces
      const faces: { verts: [Point3, Point3, Point3]; upper: boolean }[] = [];
      for (let i = 0; i < 4; i++) {
        const a = eq[i];
        const b = eq[(i + 1) % 4];
        // Upper face (topV, a, b)
        faces.push({ verts: [topV, a, b], upper: true });
        // Lower face (botV, b, a)
        faces.push({ verts: [botV, b, a], upper: false });
      }

      // Compute outward normal & view dot product with isometric camera direction (1, 1, 1)
      const visibleFaces = [];
      for (const f of faces) {
        const [v0, v1, v2] = f.verts;
        const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
        const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
        const nx = e1[1] * e2[2] - e1[2] * e2[1];
        const ny = e1[2] * e2[0] - e1[0] * e2[2];
        const nz = e1[0] * e2[1] - e1[1] * e2[0];
        const nLen = Math.hypot(nx, ny, nz) || 1;
        // Isometric view direction from origin toward camera is (+1, +1, +1)
        const viewDot = (nx + ny + nz) / (nLen * Math.sqrt(3));
        if (viewDot > -0.02) {
          const depth = (v0[0] + v1[0] + v2[0] + v0[1] + v1[1] + v2[1]) / 3;
          visibleFaces.push({ verts: f.verts, upper: f.upper, viewDot, depth });
        }
      }

      visibleFaces.sort((a, b) => a.depth - b.depth);

      const diaStroke = mixRGB(r.palette.outline, r.palette.brightGreen, p);
      for (const vf of visibleFaces) {
        const shade = clamp(vf.viewDot, 0, 1);
        const tintAlpha = p > 0.01
          ? p * (vf.upper ? 0.12 + shade * 0.12 : 0.06 + shade * 0.08)
          : 0;
        r.poly(vf.verts, {
          fill: r.palette.face,
          tint: tintAlpha > 0.005 ? rgba(vf.upper ? r.palette.brightGreen : r.palette.green, tintAlpha) : null,
          stroke: diaStroke,
          lw: 1.15
        });
      }

      // 5. Right Payment tile (front in +X)
      r.paymentTile(51, 0, 6 + tileRise, 22, 8.5, p * 0.85);
    }
  };
}

export const createScene = {
  exchange: createExchange,
  terms: createTerms,
  tray: createTray,
  interlock: createInterlock,
  escrow: createEscrow,
  seal: createSeal,
  next: createNext,
};

export type IllustrationKind = keyof typeof createScene;
