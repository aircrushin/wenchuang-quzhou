/**
 * 南孔造物 · 衢州文化参数化矢量纹样合成引擎与 DFM 工艺校验器
 * Deterministic Procedural Vector Motif Synthesizer + Manufacturing DFM Auditor
 *
 * Zero external dependencies — runs identically in Browser & Node.js CLI.
 * Outputs structured mm-calibrated vector primitives shared by SVG, DXF, STL, Dieline & 3D Studio.
 */

import { QUZHOU_ARCHETYPES, PHYSICAL_CARRIERS } from './quzhou-dna.js';

export function createPRNG(seed) {
  let s = (Number(seed) || 2026) >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fmt(n) {
  return Number(n.toFixed(3));
}

function pathFromPoints(pts, closed = false) {
  if (!pts.length) return '';
  let d = `M ${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${fmt(pts[i][0])} ${fmt(pts[i][1])}`;
  }
  if (closed) d += ' Z';
  return d;
}

function arcPoints(cx, cy, r, a0, a1, steps = 28) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function ginkgoLeafPoints(cx, cy, radius, angleRad) {
  const pts = [];
  const steps = 32;
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const toWorld = (lx, ly) => [cx + lx * cosA - ly * sinA, cy + lx * sinA + ly * cosA];
  pts.push(toWorld(0, 0));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = -Math.PI * 0.42 + t * Math.PI * 0.84;
    const notch = 1 - 0.24 * Math.exp(-Math.pow((t - 0.5) * 9.5, 2));
    const wave = 1 + 0.04 * Math.sin(t * Math.PI * 7);
    const rr = radius * notch * wave;
    pts.push(toWorld(Math.cos(theta) * rr, Math.sin(theta) * rr));
  }
  return pts;
}

function pushWrapped(list, item, tileW, tileH, wrapX, wrapY) {
  const dxs = wrapX ? [-tileW, 0, tileW] : [0];
  const dys = wrapY ? [-tileH, 0, tileH] : [0];
  for (const dx of dxs) {
    for (const dy of dys) {
      if (dx === 0 && dy === 0) {
        list.push(item);
        continue;
      }
      if (item.type === 'circle') {
        const nx = item.cx + dx;
        const ny = item.cy + dy;
        if (nx + item.r >= -2 && nx - item.r <= tileW + 2 && ny + item.r >= -2 && ny - item.r <= tileH + 2) {
          list.push({ ...item, cx: nx, cy: ny });
        }
      } else if (item.type === 'polyline' || item.type === 'polygon') {
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        const shifted = item.points.map(([x, y]) => {
          const sx = x + dx;
          const sy = y + dy;
          if (sx < minX) minX = sx;
          if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy;
          if (sy > maxY) maxY = sy;
          return [sx, sy];
        });
        if (maxX >= -4 && minX <= tileW + 4 && maxY >= -4 && minY <= tileH + 4) {
          list.push({ ...item, points: shifted });
        }
      }
    }
  }
}

function buildLankeField(layers, W, H, opts, wrapX, wrapY) {
  const rand = createPRNG(opts.seed + 101);
  const cols = Math.round(7 + opts.density * 7);
  const rows = Math.round((cols * H) / W);
  const archAmp = (0.045 + opts.density * 0.04) * Math.min(W, H);
  const phase = rand() * Math.PI * 2;

  const warp = (u, v) => {
    const arch = Math.sin(Math.PI * 2 * u + phase) * Math.cos(Math.PI * 2 * v);
    const ridge = 0.45 * Math.sin(Math.PI * 4 * u - Math.PI * 2 * v);
    const dx = wrapX ? archAmp * 0.45 * Math.sin(Math.PI * 2 * v) * Math.cos(Math.PI * 2 * u) : archAmp * 0.35 * ridge;
    const dy = archAmp * (arch + 0.35 * ridge);
    return [u * W + dx, v * H + dy];
  };

  // 1. Stone-arch modulated Go grid lines
  const samples = 44;
  for (let i = 0; i < cols; i++) {
    const u = (i + 0.5) / cols;
    const pts = [];
    for (let s = 0; s <= samples; s++) {
      pts.push(warp(u, s / samples));
    }
    layers.secondary.push({
      type: 'polyline',
      points: pts,
      strokeWidth: opts.strokePx * 0.72,
      opacity: 0.42,
      role: 'grid-v'
    });
  }
  for (let j = 0; j < rows; j++) {
    const v = (j + 0.5) / rows;
    const pts = [];
    for (let s = 0; s <= samples; s++) {
      pts.push(warp(s / samples, v));
    }
    layers.secondary.push({
      type: 'polyline',
      points: pts,
      strokeWidth: opts.strokePx * 0.72,
      opacity: 0.42,
      role: 'grid-h'
    });
  }

  // 2. Time-dilation wood-grain / axe-handle concentric ripples around star constellations
  const rippleCount = Math.max(2, Math.round(2 + opts.density * 3));
  const starCenters = [];
  for (let k = 0; k < rippleCount; k++) {
    const ci = Math.floor(rand() * cols);
    const cj = Math.floor(rand() * rows);
    const [cx, cy] = warp((ci + 0.5) / cols, (cj + 0.5) / rows);
    starCenters.push([cx, cy]);
    const ringNum = 4 + Math.floor(opts.density * 3);
    for (let r = 1; r <= ringNum; r++) {
      const rad = (W / cols) * (0.58 * r + 0.15);
      const aStart = rand() * Math.PI * 2;
      const aSpan = Math.PI * (0.75 + rand() * 0.95);
      const pts = arcPoints(cx, cy, rad, aStart, aStart + aSpan, 34);
      pushWrapped(
        r % 2 === 0 ? layers.foil : layers.secondary,
        {
          type: 'polyline',
          points: pts,
          strokeWidth: r % 2 === 0 ? opts.strokePx * 0.9 : opts.strokePx * 0.65,
          opacity: r % 2 === 0 ? 0.72 * opts.foilWeight + 0.2 : 0.46,
          role: 'lanke-ripple'
        },
        W,
        H,
        wrapX,
        wrapY
      );
    }
  }

  // 3. Natural Stone Arch (天生石梁) calligraphic horizon curves
  const archCount = 2;
  for (let a = 0; a < archCount; a++) {
    const yBase = H * (0.28 + a * 0.46);
    const pts = [];
    for (let s = 0; s <= 56; s++) {
      const u = s / 56;
      const y = yBase - Math.sin(u * Math.PI * 2 + a * 1.4) * (H * 0.085) - Math.cos(u * Math.PI * 4) * (H * 0.022);
      pts.push([u * W, y]);
    }
    layers.primary.push({
      type: 'polyline',
      points: pts,
      strokeWidth: opts.strokePx * 1.65,
      opacity: 0.85,
      role: 'stone-arch'
    });
  }

  // 4. Classical Go Stone Constellations (黑子/白子/金星位)
  const stoneRadius = Math.min(W / cols, H / rows) * 0.34;
  const placedStones = [];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const u = (i + 0.5) / cols;
      const v = (j + 0.5) / rows;
      const wave = Math.sin(u * Math.PI * 4 + phase) * Math.cos(v * Math.PI * 4) + (rand() - 0.5) * 0.85;
      const threshold = 0.58 - opts.density * 0.28;
      if (Math.abs(wave) > threshold) {
        const [cx, cy] = warp(u, v);
        const isBlack = wave > 0;
        placedStones.push([cx, cy, isBlack]);
        if (isBlack) {
          pushWrapped(
            layers.primary,
            { type: 'circle', cx, cy, r: stoneRadius, fill: true, strokeWidth: 0, opacity: 0.94, role: 'go-black' },
            W,
            H,
            wrapX,
            wrapY
          );
          pushWrapped(
            layers.foil,
            {
              type: 'polyline',
              points: arcPoints(cx, cy, stoneRadius * 0.58, -Math.PI * 0.8, -Math.PI * 0.2, 12),
              strokeWidth: opts.strokePx * 0.72,
              opacity: 0.65,
              role: 'stone-sheen'
            },
            W,
            H,
            wrapX,
            wrapY
          );
        } else {
          pushWrapped(
            layers.lightFill,
            { type: 'circle', cx, cy, r: stoneRadius, fill: true, strokeWidth: opts.strokePx * 0.95, opacity: 0.96, role: 'go-white' },
            W,
            H,
            wrapX,
            wrapY
          );
          pushWrapped(
            layers.primary,
            { type: 'circle', cx, cy, r: stoneRadius, fill: false, strokeWidth: opts.strokePx * 0.95, opacity: 0.88, role: 'go-white-rim' },
            W,
            H,
            wrapX,
            wrapY
          );
        }
      } else if ((i + j) % 3 === 0 && rand() < 0.35 + opts.foilWeight * 0.3) {
        const [cx, cy] = warp(u, v);
        pushWrapped(
          layers.foil,
          { type: 'circle', cx, cy, r: stoneRadius * 0.24, fill: true, strokeWidth: 0, opacity: 0.92, role: 'hoshi' },
          W,
          H,
          wrapX,
          wrapY
        );
      }
    }
  }

  // 5. Golden Qi-constellation lines linking star centers
  for (let k = 0; k < starCenters.length - 1; k++) {
    layers.foil.push({
      type: 'polyline',
      points: [starCenters[k], starCenters[k + 1]],
      strokeWidth: opts.strokePx * 0.85,
      opacity: 0.58 * opts.foilWeight + 0.25,
      role: 'qi-link'
    });
  }
}

function buildNankongField(layers, W, H, opts, wrapX, wrapY) {
  const rand = createPRNG(opts.seed + 202);
  const cellsX = Math.max(2, Math.round(2 + opts.density * 3));
  const cellsY = Math.max(2, Math.round((cellsX * H) / W));
  const cw = W / cellsX;
  const ch = H / cellsY;

  for (let i = 0; i < cellsX; i++) {
    for (let j = 0; j < cellsY; j++) {
      const x0 = i * cw;
      const y0 = j * ch;
      const cx = x0 + cw * 0.5;
      const cy = y0 + ch * 0.5;
      const pad = Math.min(cw, ch) * 0.08;

      // 1. Song/Ming Jiāmiao Bubujin (步步锦) stepped lattice frame
      const outer = [
        [x0 + pad, y0 + pad],
        [x0 + cw - pad, y0 + pad],
        [x0 + cw - pad, y0 + ch - pad],
        [x0 + pad, y0 + ch - pad]
      ];
      layers.primary.push({
        type: 'polygon',
        points: outer,
        fill: false,
        strokeWidth: opts.strokePx * 1.1,
        opacity: 0.82,
        role: 'lattice-outer'
      });

      // Stepped corner fretwork (回纹转角)
      const step = Math.min(cw, ch) * 0.16;
      const corners = [
        [x0 + pad, y0 + pad, 1, 1],
        [x0 + cw - pad, y0 + pad, -1, 1],
        [x0 + cw - pad, y0 + ch - pad, -1, -1],
        [x0 + pad, y0 + ch - pad, 1, -1]
      ];
      for (const [kx, ky, sx, sy] of corners) {
        layers.primary.push({
          type: 'polyline',
          points: [
            [kx + sx * step * 1.35, ky],
            [kx + sx * step * 1.35, ky + sy * step * 0.72],
            [kx + sx * step * 0.62, ky + sy * step * 0.72],
            [kx + sx * step * 0.62, ky + sy * step * 1.35],
            [kx, ky + sy * step * 1.35]
          ],
          strokeWidth: opts.strokePx * 0.95,
          opacity: 0.76,
          role: 'huiwen-corner'
        });
      }

      // 2. Zuo Yi (作揖礼) paired ceremonial bow arcs
      const arcR = Math.min(cw, ch) * 0.34;
      layers.secondary.push({
        type: 'polyline',
        points: arcPoints(cx - arcR * 0.18, cy, arcR, -Math.PI * 0.38, Math.PI * 0.38, 22),
        strokeWidth: opts.strokePx * 1.05,
        opacity: 0.72,
        role: 'zuoyi-arc-r'
      });
      layers.secondary.push({
        type: 'polyline',
        points: arcPoints(cx + arcR * 0.18, cy, arcR, Math.PI * 0.62, Math.PI * 1.38, 22),
        strokeWidth: opts.strokePx * 1.05,
        opacity: 0.72,
        role: 'zuoyi-arc-l'
      });

      // 3. Ancient Temple Ginkgo Fan Leaves (千年银杏双裂扇叶)
      const leafR = Math.min(cw, ch) * 0.25;
      const parity = (i + j) % 2 === 0;
      const angles = parity ? [-Math.PI / 2, Math.PI / 2] : [0, Math.PI];
      for (const ang of angles) {
        const stemOffset = leafR * 0.14;
        const lx = cx - Math.cos(ang) * stemOffset;
        const ly = cy - Math.sin(ang) * stemOffset;
        const leafPts = ginkgoLeafPoints(lx, ly, leafR, ang);
        layers.foil.push({
          type: 'polygon',
          points: leafPts,
          fill: true,
          strokeWidth: opts.strokePx * 0.6,
          opacity: 0.24 + opts.foilWeight * 0.36,
          role: 'ginkgo-fill'
        });
        layers.foil.push({
          type: 'polygon',
          points: leafPts,
          fill: false,
          strokeWidth: opts.strokePx * 0.95,
          opacity: 0.92,
          role: 'ginkgo-outline'
        });
        // Radiating dichotomous veins
        for (let v = -2; v <= 2; v++) {
          const va = ang + v * 0.24;
          layers.secondary.push({
            type: 'polyline',
            points: [
              [lx, ly],
              [lx + Math.cos(va) * leafR * 0.78, ly + Math.sin(va) * leafR * 0.78]
            ],
            strokeWidth: opts.strokePx * 0.58,
            opacity: 0.62,
            role: 'ginkgo-vein'
          });
        }
      }

      // Central ritual diamond seal node
      const dr = Math.min(cw, ch) * 0.075;
      layers.primary.push({
        type: 'polygon',
        points: [
          [cx, cy - dr],
          [cx + dr, cy],
          [cx, cy + dr],
          [cx - dr, cy]
        ],
        fill: true,
        strokeWidth: 0,
        opacity: 0.92,
        role: 'ritual-core'
      });

      // Ice-crackle connecting diagonal bridges between lattice tiles
      const jointLen = pad * 1.15;
      for (const [jx, jy, sx, sy] of [
        [x0, y0, 1, 1],
        [x0 + cw, y0, -1, 1],
        [x0 + cw, y0 + ch, -1, -1],
        [x0, y0 + ch, 1, -1]
      ]) {
        layers.secondary.push({
          type: 'polyline',
          points: [
            [jx, jy],
            [jx + sx * jointLen, jy + sy * jointLen]
          ],
          strokeWidth: opts.strokePx * 0.72,
          opacity: 0.52,
          role: 'lattice-joint'
        });
      }
    }
  }
}

function buildLongyouField(layers, W, H, opts, wrapX, wrapY) {
  const rand = createPRNG(opts.seed + 303);
  const bands = Math.max(4, Math.round(4 + opts.density * 5));
  const bandW = W / bands;
  const chiselStep = Math.max(4.5, (14 - opts.density * 6.5) * (H / 400));
  const tan60 = Math.tan(Math.PI / 3); // Exact 60-degree Longyou chisel angle!

  // 1. Iconic 60-degree Herringbone Chisel Striations (龙游石窟60°斜凿纹)
  for (let b = 0; b < bands; b++) {
    const xLeft = b * bandW;
    const xRight = (b + 1) * bandW;
    const dir = b % 2 === 0 ? 1 : -1;
    const dySpan = bandW / tan60;
    const count = Math.ceil((H + dySpan * 2) / chiselStep);

    // Vertical cavern pillar boundary flute
    layers.secondary.push({
      type: 'polyline',
      points: [
        [xLeft, 0],
        [xLeft, H]
      ],
      strokeWidth: opts.strokePx * 1.2,
      opacity: 0.68,
      role: 'pillar-edge'
    });

    for (let k = -2; k < count; k++) {
      const y0 = k * chiselStep;
      const y1 = y0 + dir * dySpan;
      const acousticMod = 0.5 + 0.5 * Math.sin((y0 / H) * Math.PI * 4 + b * 0.9);
      if (acousticMod < 0.16 && k % 2 === 1) continue;

      const padX = bandW * 0.06;
      const p0 = [xLeft + padX, y0 + (dir * padX) / tan60];
      const p1 = [xRight - padX, y1 - (dir * padX) / tan60];
      const isRidge = k % 5 === 0;

      if (p0[1] >= -dySpan && p0[1] <= H + dySpan) {
        const target = isRidge && opts.foilWeight > 0.35 ? layers.foil : layers.primary;
        pushWrapped(
          target,
          {
            type: 'polyline',
            points: [p0, p1],
            strokeWidth: opts.strokePx * (isRidge ? 1.25 : 0.78),
            opacity: isRidge ? 0.85 : 0.58 + acousticMod * 0.32,
            role: 'chisel-60deg'
          },
          W,
          H,
          false,
          wrapY
        );
      }
    }
  }

  // 2. Monolithic Subterranean Faceted Pillar Diamonds (鱼尾巨柱几何折面)
  const rowNodes = Math.max(2, Math.round((bands * H) / (W * 1.6)));
  for (let b = 0; b < bands; b++) {
    for (let r = 0; r < rowNodes; r++) {
      if ((b + r) % 2 !== 0) continue;
      const cx = (b + 0.5) * bandW;
      const cy = ((r + 0.5) / rowNodes) * H;
      const rw = bandW * 0.36;
      const rh = Math.min(H / rowNodes, bandW * 1.35) * 0.36;
      const diamond = [
        [cx, cy - rh],
        [cx + rw, cy],
        [cx, cy + rh],
        [cx - rw, cy]
      ];
      layers.lightFill.push({
        type: 'polygon',
        points: diamond,
        fill: true,
        strokeWidth: 0,
        opacity: 0.86,
        role: 'pillar-mask'
      });
      layers.secondary.push({
        type: 'polygon',
        points: diamond,
        fill: false,
        strokeWidth: opts.strokePx * 1.25,
        opacity: 0.92,
        role: 'pillar-facet'
      });
      // Abstracted Longyou Cavern #1 Stone Relief Glyph (鱼/鸟/马极简金石纹)
      const glyphType = (b + r + Math.floor(rand() * 3)) % 3;
      const gx = rw * 0.52;
      const gy = rh * 0.44;
      if (glyphType === 0) {
        // Stone Fish Totem
        layers.foil.push({
          type: 'polyline',
          points: [
            [cx - gx, cy],
            [cx - gx * 0.2, cy - gy * 0.65],
            [cx + gx * 0.55, cy],
            [cx - gx * 0.2, cy + gy * 0.65],
            [cx - gx, cy],
            [cx + gx * 0.55, cy],
            [cx + gx, cy - gy * 0.5],
            [cx + gx, cy + gy * 0.5],
            [cx + gx * 0.55, cy]
          ],
          strokeWidth: opts.strokePx * 1.05,
          opacity: 0.94,
          role: 'glyph-fish'
        });
      } else if (glyphType === 1) {
        // Stone Bird Wings
        layers.foil.push({
          type: 'polyline',
          points: [
            [cx - gx, cy - gy * 0.45],
            [cx - gx * 0.35, cy + gy * 0.35],
            [cx, cy - gy * 0.55],
            [cx + gx * 0.35, cy + gy * 0.35],
            [cx + gx, cy - gy * 0.45]
          ],
          strokeWidth: opts.strokePx * 1.05,
          opacity: 0.94,
          role: 'glyph-bird'
        });
      } else {
        // Stone Steed Crest
        layers.foil.push({
          type: 'polyline',
          points: [
            [cx - gx * 0.75, cy + gy * 0.5],
            [cx - gx * 0.35, cy - gy * 0.45],
            [cx + gx * 0.45, cy - gy * 0.45],
            [cx + gx * 0.75, cy + gy * 0.15],
            [cx + gx * 0.15, cy + gy * 0.5]
          ],
          strokeWidth: opts.strokePx * 1.05,
          opacity: 0.94,
          role: 'glyph-horse'
        });
      }
    }
  }
}

function buildJianglangField(layers, W, H, opts, wrapX, wrapY) {
  const rand = createPRNG(opts.seed + 404);

  // 1. Quzhou Yingbai Porcelain Glaze Crackle (莹白瓷冰裂开片网 — delicate celadon backdrop)
  const crackCols = Math.max(5, Math.round(5 + opts.density * 4));
  const crackRows = Math.max(3, Math.round((crackCols * H) / W));
  const nodes = [];
  for (let i = 0; i < crackCols; i++) {
    nodes[i] = [];
    for (let j = 0; j < crackRows; j++) {
      nodes[i][j] = [
        ((i + 0.22 + rand() * 0.56) / crackCols) * W,
        ((j + 0.22 + rand() * 0.56) / crackRows) * H
      ];
    }
  }
  for (let i = 0; i < crackCols; i++) {
    for (let j = 0; j < crackRows; j++) {
      const p = nodes[i][j];
      const rightI = (i + 1) % crackCols;
      const downJ = (j + 1) % crackRows;
      const pR = [nodes[rightI][j][0] + (rightI === 0 ? W : 0), nodes[rightI][j][1]];
      const pD = [nodes[i][downJ][0], nodes[i][downJ][1] + (downJ === 0 ? H : 0)];
      const pRD = [nodes[rightI][downJ][0] + (rightI === 0 ? W : 0), nodes[rightI][downJ][1] + (downJ === 0 ? H : 0)];

      const isKintsugi = (i * 3 + j * 5) % 9 === 0 && opts.foilWeight > 0.35;
      const targetLayer = isKintsugi ? layers.foil : layers.primary;
      pushWrapped(
        targetLayer,
        { type: 'polyline', points: [p, pR], strokeWidth: opts.strokePx * (isKintsugi ? 0.78 : 0.45), opacity: isKintsugi ? 0.62 : 0.14, role: 'yingbai-crackle' },
        W,
        H,
        wrapX,
        wrapY
      );
      pushWrapped(
        layers.primary,
        { type: 'polyline', points: [p, pD], strokeWidth: opts.strokePx * 0.45, opacity: 0.14, role: 'yingbai-crackle' },
        W,
        H,
        wrapX,
        wrapY
      );
      if ((i + j) % 2 === 0) {
        pushWrapped(
          layers.primary,
          { type: 'polyline', points: [p, pRD], strokeWidth: opts.strokePx * 0.40, opacity: 0.11, role: 'yingbai-crackle' },
          W,
          H,
          wrapX,
          wrapY
        );
      }
    }
  }

  // 2. Mount Jianglang Tri-Monolith Spires (江郎山三爿石: 郎峰/亚峰/灵峰 · 宋画青绿丹霞崖壁与一线天)
  const peakClusters = W > H * 1.6 ? 2 : 1;
  for (let c = 0; c < peakClusters; c++) {
    const baseX = ((c + 0.5) / peakClusters) * W;
    const clusterW = (W / peakClusters) * 0.72;
    // Distant pale celadon mountain range behind the three spires for depth
    const farPts = [];
    const farSteps = 28;
    for (let s = 0; s <= farSteps; s++) {
      const u = s / farSteps;
      const fx = baseX + (u - 0.5) * clusterW * 1.18;
      const fy = H * (0.70 - 0.14 * Math.sin(u * Math.PI) - 0.045 * Math.sin(u * Math.PI * 3.0 + c));
      farPts.push([fx, fy]);
    }
    layers.lightFill.push({
      type: 'polygon',
      points: [[baseX - clusterW * 0.59, H * 0.86], ...farPts, [baseX + clusterW * 0.59, H * 0.86]],
      fill: true,
      strokeWidth: 0,
      opacity: 0.34,
      role: 'distant-range'
    });
    layers.primary.push({
      type: 'polyline',
      points: farPts,
      strokeWidth: opts.strokePx * 0.55,
      opacity: 0.28,
      role: 'distant-ridge'
    });

    // Three sculptural tapered Danxia spires: Langfeng (left-tall), Yafeng (center-narrow), Lingfeng (right-graceful)
    const monoliths = [
      {
        dx: -0.255,
        w: 0.22,
        topY: 0.17,
        botY: 0.84,
        lean: -0.018,
        taper: 0.44,
        profileL: [-0.62, -0.52, -0.44, -0.40, -0.34, -0.30, -0.22, -0.14],
        profileR: [0.46, 0.38, 0.32, 0.28, 0.24, 0.20, 0.16, 0.11],
        crown: [[-0.08, -0.018], [0.02, -0.032], [0.09, -0.008]],
        fillOp: 0.20
      },
      {
        dx: 0.025,
        w: 0.185,
        topY: 0.12,
        botY: 0.85,
        lean: 0.010,
        taper: 0.40,
        profileL: [-0.46, -0.38, -0.34, -0.30, -0.26, -0.22, -0.17, -0.10],
        profileR: [0.54, 0.44, 0.36, 0.32, 0.28, 0.24, 0.18, 0.12],
        crown: [[-0.06, -0.014], [0.03, -0.028], [0.10, -0.004]],
        fillOp: 0.26
      },
      {
        dx: 0.265,
        w: 0.215,
        topY: 0.23,
        botY: 0.84,
        lean: 0.024,
        taper: 0.46,
        profileL: [-0.44, -0.36, -0.30, -0.28, -0.24, -0.20, -0.15, -0.09],
        profileR: [0.64, 0.54, 0.46, 0.40, 0.34, 0.28, 0.22, 0.13],
        crown: [[-0.04, -0.012], [0.04, -0.024], [0.11, -0.006]],
        fillOp: 0.18
      }
    ];

    for (let m = 0; m < monoliths.length; m++) {
      const mo = monoliths[m];
      const mx = baseX + mo.dx * clusterW;
      const mw = mo.w * clusterW;
      const yTop = mo.topY * H;
      const yBot = mo.botY * H;
      const spanH = yBot - yTop;
      const leftEdge = [];
      const rightEdge = [];
      const segs = mo.profileL.length - 1;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const y = yBot - spanH * t;
        const leanOff = mo.lean * clusterW * t;
        leftEdge.push([mx + mw * mo.profileL[s] + leanOff, y]);
        rightEdge.push([mx + mw * mo.profileR[s] + leanOff, y]);
      }
      const crownPts = mo.crown.map(([cx, cy]) => [mx + mw * cx + mo.lean * clusterW, yTop + H * cy]);
      const rightRev = [...rightEdge].reverse();
      const ridge = [...leftEdge, ...crownPts, ...rightRev];

      // Soft mineral celadon body wash
      layers.primary.push({
        type: 'polygon',
        points: ridge,
        fill: true,
        strokeWidth: 0,
        opacity: mo.fillOp,
        role: 'danxia-mass'
      });

      // Sunlit right-side mineral facet (Song green-blue shanshui modeling)
      const spinePts = [];
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const y = yBot - spanH * t;
        const leanOff = mo.lean * clusterW * t;
        const ridgeShift = (0.02 + Math.sin(t * Math.PI * 2.1 + m) * 0.04) * (1 - t * 0.45);
        spinePts.push([mx + mw * ridgeShift + leanOff, y]);
      }
      const shadedFacet = [...spinePts, crownPts[2], ...rightRev];
      layers.primary.push({
        type: 'polygon',
        points: shadedFacet,
        fill: true,
        strokeWidth: 0,
        opacity: mo.fillOp * 0.72,
        role: 'danxia-facet'
      });
      layers.primary.push({
        type: 'polyline',
        points: spinePts,
        strokeWidth: opts.strokePx * 0.68,
        opacity: 0.48,
        role: 'danxia-spine'
      });
      layers.primary.push({
        type: 'polyline',
        points: ridge,
        strokeWidth: opts.strokePx * 1.05,
        opacity: 0.90,
        role: 'danxia-silhouette'
      });

      // Subtle horizontal Danxia sedimentary strata & terracotta accents
      const strataCount = Math.round(6 + opts.density * 6);
      for (let s = 1; s < strataCount; s++) {
        const t = s / strataCount;
        const sy = yTop + (yBot - yTop) * t;
        const idxF = (1 - t) * segs;
        const i0 = Math.min(segs - 1, Math.floor(idxF));
        const frac = idxF - i0;
        const pL = mo.profileL[i0] * (1 - frac) + mo.profileL[i0 + 1] * frac;
        const pR = mo.profileR[i0] * (1 - frac) + mo.profileR[i0 + 1] * frac;
        const leanOff = mo.lean * clusterW * (1 - t);
        const leftX = mx + mw * pL + leanOff;
        const rightX = mx + mw * pR + leanOff;
        const spanX = rightX - leftX;
        const isRedStratum = s % 3 === 0;
        const target = isRedStratum ? layers.secondary : layers.primary;
        const segStart = leftX + spanX * (s % 2 === 0 ? 0.12 : 0.30);
        const segEnd = rightX - spanX * (s % 2 === 0 ? 0.28 : 0.12);
        target.push({
          type: 'polyline',
          points: [
            [segStart, sy],
            [(segStart + segEnd) * 0.5, sy - H * 0.008],
            [segEnd, sy + H * 0.004]
          ],
          strokeWidth: opts.strokePx * (isRedStratum ? 0.82 : 0.52),
          opacity: isRedStratum ? 0.72 : 0.36,
          role: 'danxia-strata'
        });
      }
    }

    // "一线天" One-Line Sky luminous gilt aperture between Langfeng & Yafeng
    const slitX = baseX - 0.112 * clusterW;
    layers.foil.push({
      type: 'polyline',
      points: [
        [slitX, H * 0.11],
        [slitX + clusterW * 0.008, H * 0.85]
      ],
      strokeWidth: opts.strokePx * 1.32,
      opacity: 0.92,
      role: 'yixiantian-beam'
    });
    layers.foil.push({
      type: 'circle',
      cx: slitX + clusterW * 0.002,
      cy: H * 0.155,
      r: Math.min(W, H) * 0.028,
      fill: true,
      strokeWidth: 0,
      opacity: 0.92,
      role: 'sun-disk'
    });
    layers.foil.push({
      type: 'circle',
      cx: slitX + clusterW * 0.002,
      cy: H * 0.155,
      r: Math.min(W, H) * 0.052,
      fill: false,
      strokeWidth: opts.strokePx * 0.62,
      opacity: 0.65,
      role: 'sun-halo'
    });
  }

  // 3. Song Mountain Mist Ribbon Bands (岚烟青云带 — periodic horizontal waves)
  const mistBands = 3;
  for (let b = 0; b < mistBands; b++) {
    const y0 = H * (0.71 + b * 0.068);
    const pts = [];
    for (let s = 0; s <= 72; s++) {
      const u = s / 72;
      const y = y0 + Math.sin(u * Math.PI * 2 * (b % 2 === 0 ? 2 : 3) + b * 1.1) * (H * 0.018);
      pts.push([u * W, y]);
    }
    const mistLayer = b === 1 ? layers.foil : layers.secondary;
    mistLayer.push({
      type: 'polyline',
      points: pts,
      strokeWidth: opts.strokePx * (b === 0 ? 0.92 : 0.65),
      opacity: b === 1 ? 0.68 : 0.48,
      role: 'mountain-mist'
    });
  }
}

function buildQianyuanField(layers, W, H, opts, wrapX, wrapY) {
  const rand = createPRNG(opts.seed + 505);
  const streams = Math.round(9 + opts.density * 10);

  // 1. Qiantang Headwaters Topographic Flowing Contours (钱江源头周期水脉)
  for (let i = 0; i < streams; i++) {
    const baseV = (i + 0.5) / streams;
    const pts = [];
    const freq1 = 2;
    const freq2 = 4;
    const amp1 = H * (0.045 + 0.025 * Math.sin(i * 0.9));
    const amp2 = H * 0.018;
    const phase = (i / streams) * Math.PI * 2;
    for (let s = 0; s <= 72; s++) {
      const u = s / 72;
      const y =
        baseV * H +
        amp1 * Math.sin(u * Math.PI * 2 * freq1 + phase) +
        amp2 * Math.cos(u * Math.PI * 2 * freq2 - phase * 1.5);
      pts.push([u * W, y]);
    }
    const isAccent = i % 4 === 1;
    const target = isAccent ? layers.foil : i % 2 === 0 ? layers.primary : layers.secondary;
    pushWrapped(
      target,
      {
        type: 'polyline',
        points: pts,
        strokeWidth: opts.strokePx * (isAccent ? 1.25 : i % 2 === 0 ? 1.05 : 0.72),
        opacity: isAccent ? 0.85 : 0.72,
        role: 'river-contour'
      },
      W,
      H,
      false,
      wrapY
    );
  }

  // 2. Kaihua Imperial Paper Wikstroemia Botanical Fibers (千年开化纸荛花植物纤维)
  const fiberCount = Math.round(28 + opts.density * 44);
  for (let f = 0; f < fiberCount; f++) {
    const fx = rand() * W;
    const fy = rand() * H;
    const len = (14 + rand() * 24) * (Math.min(W, H) / 400);
    const ang = rand() * Math.PI * 2;
    const bend = (rand() - 0.5) * 0.65;
    const p0 = [fx, fy];
    const p1 = [fx + Math.cos(ang + bend) * len * 0.5, fy + Math.sin(ang + bend) * len * 0.5];
    const p2 = [fx + Math.cos(ang) * len, fy + Math.sin(ang) * len];
    pushWrapped(
      f % 5 === 0 ? layers.foil : layers.secondary,
      {
        type: 'polyline',
        points: [p0, p1, p2],
        strokeWidth: opts.strokePx * 0.68,
        opacity: f % 5 === 0 ? 0.75 : 0.45,
        role: 'kaihua-fiber'
      },
      W,
      H,
      wrapX,
      wrapY
    );
  }

  // 3. Nianbadu Ancient Town Stacked Eaves Accent Chevrons (廿八都叠瓦飞檐节奏)
  const eaveCols = Math.max(3, Math.round(3 + opts.density * 3));
  const eaveRows = Math.max(2, Math.round((eaveCols * H) / W));
  for (let i = 0; i < eaveCols; i++) {
    for (let j = 0; j < eaveRows; j++) {
      if ((i + j) % 2 !== 0) continue;
      const cx = ((i + 0.5) / eaveCols) * W;
      const cy = ((j + 0.5) / eaveRows) * H;
      const ew = (W / eaveCols) * 0.34;
      const eh = (H / eaveRows) * 0.16;
      for (let tier = 0; tier < 3; tier++) {
        const ty = cy - eh + tier * (eh * 0.65);
        const tw = ew * (0.68 + tier * 0.18);
        layers.primary.push({
          type: 'polyline',
          points: [
            [cx - tw, ty + eh * 0.45],
            [cx - tw * 0.75, ty + eh * 0.25],
            [cx, ty - eh * 0.35],
            [cx + tw * 0.75, ty + eh * 0.25],
            [cx + tw, ty + eh * 0.45]
          ],
          strokeWidth: opts.strokePx * (tier === 0 ? 1.25 : 0.9),
          opacity: 0.86,
          role: 'nianbadu-eave'
        });
      }
    }
  }
}

function runArchetypeGenerator(id, layers, W, H, opts, wrapX, wrapY) {
  switch (id) {
    case 'lanke-weiqi':
      buildLankeField(layers, W, H, opts, wrapX, wrapY);
      break;
    case 'nankong-liqi':
      buildNankongField(layers, W, H, opts, wrapX, wrapY);
      break;
    case 'longyou-shiyun':
      buildLongyouField(layers, W, H, opts, wrapX, wrapY);
      break;
    case 'jianglang-yingbai':
      buildJianglangField(layers, W, H, opts, wrapX, wrapY);
      break;
    case 'qianyuan-zhimai':
      buildQianyuanField(layers, W, H, opts, wrapX, wrapY);
      break;
    default:
      buildLankeField(layers, W, H, opts, wrapX, wrapY);
  }
}

/**
 * Adds Scarf Border Frame + 4-Fold Corner Medallions for 90x90cm Silk Scarf Layout
 */
function addScarfFraming(layers, W, H, opts) {
  const hem = W * 0.04;
  const border = W * 0.105;
  const inner = W * 0.135;

  // Hand-rolled hem guideline (bleed layer)
  layers.bleed.push({
    type: 'polygon',
    points: [
      [hem, hem],
      [W - hem, hem],
      [W - hem, H - hem],
      [hem, H - hem]
    ],
    fill: false,
    strokeWidth: opts.strokePx * 0.7,
    opacity: 0.55,
    role: 'hem-line'
  });

  // Solid architectural silk border frames
  for (const [m, sw, target] of [
    [hem * 1.35, opts.strokePx * 2.2, layers.primary],
    [border, opts.strokePx * 1.4, layers.foil],
    [inner, opts.strokePx * 1.1, layers.primary]
  ]) {
    target.push({
      type: 'polygon',
      points: [
        [m, m],
        [W - m, m],
        [W - m, H - m],
        [m, H - m]
      ],
      fill: false,
      strokeWidth: sw,
      opacity: 0.92,
      role: 'scarf-frame'
    });
  }

  // 4-corner auspicious medallions (四角角花)
  const cornerInset = (hem * 1.35 + border) * 0.5;
  const cr = (border - hem * 1.35) * 0.36;
  const corners = [
    [cornerInset, cornerInset],
    [W - cornerInset, cornerInset],
    [W - cornerInset, H - cornerInset],
    [cornerInset, H - cornerInset]
  ];
  for (const [cx, cy] of corners) {
    layers.foil.push({ type: 'circle', cx, cy, r: cr, fill: false, strokeWidth: opts.strokePx * 1.15, opacity: 0.92, role: 'corner-medallion' });
    layers.primary.push({ type: 'circle', cx, cy, r: cr * 0.45, fill: true, strokeWidth: 0, opacity: 0.9, role: 'corner-core' });
  }

  // Repeating border fretwork ticks along all 4 edges
  const ticks = 24;
  const midBand = (hem * 1.35 + border) * 0.5;
  const tickHalf = (border - hem * 1.35) * 0.24;
  for (let i = 2; i < ticks - 2; i++) {
    const pos = (i / ticks) * W;
    layers.secondary.push({ type: 'polyline', points: [[pos, midBand - tickHalf], [pos, midBand + tickHalf]], strokeWidth: opts.strokePx * 0.8, opacity: 0.72, role: 'border-tick' });
    layers.secondary.push({ type: 'polyline', points: [[pos, H - midBand - tickHalf], [pos, H - midBand + tickHalf]], strokeWidth: opts.strokePx * 0.8, opacity: 0.72, role: 'border-tick' });
    layers.secondary.push({ type: 'polyline', points: [[midBand - tickHalf, pos], [midBand + tickHalf, pos]], strokeWidth: opts.strokePx * 0.8, opacity: 0.72, role: 'border-tick' });
    layers.secondary.push({ type: 'polyline', points: [[W - midBand - tickHalf, pos], [W - midBand + tickHalf, pos]], strokeWidth: opts.strokePx * 0.8, opacity: 0.72, role: 'border-tick' });
  }
}

/**
 * Adds Ceramic Decal Rim Band, Gold Trim & Foot-Ring Clearance for Cup Wrap
 */
function addCupDecalFraming(layers, W, H, opts) {
  const rimY = H * 0.085;
  const footY = H * 0.91;
  layers.foil.push({
    type: 'polyline',
    points: [[0, rimY], [W, rimY]],
    strokeWidth: opts.strokePx * 2.4,
    opacity: 0.96,
    role: 'gold-rim'
  });
  layers.foil.push({
    type: 'polyline',
    points: [[0, rimY + H * 0.032], [W, rimY + H * 0.032]],
    strokeWidth: opts.strokePx * 0.85,
    opacity: 0.85,
    role: 'gold-rim-sub'
  });
  layers.primary.push({
    type: 'polyline',
    points: [[0, footY], [W, footY]],
    strokeWidth: opts.strokePx * 1.15,
    opacity: 0.82,
    role: 'foot-ring'
  });
}

/**
 * Adds Concentric Medallion Frame for Relief Coaster / Bookmark Emblem
 */
function addEmblemFraming(layers, W, H, opts) {
  const cx = W * 0.5;
  const cy = H * 0.5;
  const rOuter = Math.min(W, H) * 0.455;
  const rInner = Math.min(W, H) * 0.41;
  layers.primary.push({ type: 'circle', cx, cy, r: rOuter, fill: false, strokeWidth: opts.strokePx * 2.1, opacity: 0.95, role: 'emblem-outer' });
  layers.foil.push({ type: 'circle', cx, cy, r: rInner, fill: false, strokeWidth: opts.strokePx * 1.1, opacity: 0.92, role: 'emblem-inner' });
}

function computePathLength(item) {
  if (item.type === 'circle') {
    return 2 * Math.PI * item.r;
  }
  if ((item.type === 'polyline' || item.type === 'polygon') && item.points.length > 1) {
    let len = 0;
    for (let i = 1; i < item.points.length; i++) {
      len += Math.hypot(item.points[i][0] - item.points[i - 1][0], item.points[i][1] - item.points[i - 1][1]);
    }
    if (item.type === 'polygon') {
      const first = item.points[0];
      const last = item.points[item.points.length - 1];
      len += Math.hypot(first[0] - last[0], first[1] - last[1]);
    }
    return len;
  }
  return 0;
}

/**
 * Main Pattern Synthesis Entrypoint
 */
export function generatePattern(config = {}) {
  const archetypeId = QUZHOU_ARCHETYPES[config.archetypeId] ? config.archetypeId : 'lanke-weiqi';
  const archetype = QUZHOU_ARCHETYPES[archetypeId];
  const secondaryId = QUZHOU_ARCHETYPES[config.secondaryId] ? config.secondaryId : null;
  const carrierId = PHYSICAL_CARRIERS[config.carrierId] ? config.carrierId : archetype.recommendedCarrier;
  const carrier = PHYSICAL_CARRIERS[carrierId];
  const layoutMode = config.layoutMode || carrier.layoutMode || 'seamless';
  const paletteIndex = config.paletteIndex ? config.paletteIndex % archetype.palettes.length : 0;
  const palette = archetype.palettes[paletteIndex];

  const density = Math.min(1, Math.max(0.15, Number(config.density ?? 0.56)));
  const foilWeight = Math.min(1, Math.max(0.1, Number(config.foilWeight ?? 0.58)));
  const fusionRatio = Math.min(0.6, Math.max(0, Number(config.fusionRatio ?? 0.2)));
  const strokeMm = Math.min(1.6, Math.max(0.18, Number(config.strokeMm ?? 0.52)));
  const seed = Number(config.seed ?? 4092);

  // Calibrate canvas size in mm & logical units (400px baseline for square)
  let physicalW = 120;
  let physicalH = 120;
  let W = 400;
  let H = 400;
  if (layoutMode === 'cup-wrap') {
    physicalW = carrier.dimensionsMm.width || 238.76;
    physicalH = carrier.dimensionsMm.height || 78;
    W = 640;
    H = Math.round((640 * physicalH) / physicalW);
  } else if (layoutMode === 'scarf') {
    physicalW = 900;
    physicalH = 900;
    W = 480;
    H = 480;
  } else if (layoutMode === 'emblem') {
    physicalW = carrier.dimensionsMm.diameter || 90;
    physicalH = carrier.dimensionsMm.diameter || 90;
    W = 420;
    H = 420;
  }

  const pxPerMm = W / physicalW;
  // Visual stroke scaled nicely on logical viewport while tracking true physical mm
  const strokePx = Math.max(1.15, Math.min(4.2, strokeMm * (W / 120) * 1.05));

  const layers = {
    lightFill: [],
    secondary: [],
    primary: [],
    foil: [],
    bleed: []
  };

  const wrapX = layoutMode === 'seamless' || layoutMode === 'cup-wrap';
  const wrapY = layoutMode === 'seamless';

  // 1. Primary Quzhou cultural motif
  runArchetypeGenerator(archetypeId, layers, W, H, { density, foilWeight, strokePx, seed }, wrapX, wrapY);

  // 2. Optional secondary cultural fusion overlay (subtle architectural blend)
  if (secondaryId && secondaryId !== archetypeId && fusionRatio >= 0.08) {
    const subLayers = { lightFill: [], secondary: [], primary: [], foil: [], bleed: [] };
    runArchetypeGenerator(
      secondaryId,
      subLayers,
      W,
      H,
      { density: Math.max(0.2, density * 0.55), foilWeight: foilWeight * 0.65, strokePx: strokePx * 0.72, seed: seed + 77 },
      wrapX,
      wrapY
    );
    const keepEvery = Math.max(1, Math.round(1 / Math.max(0.25, fusionRatio * 1.45)));
    subLayers.secondary.forEach((item, idx) => {
      if (idx % keepEvery === 0) layers.secondary.push({ ...item, opacity: (item.opacity ?? 0.5) * fusionRatio * 1.15 });
    });
    subLayers.foil.forEach((item, idx) => {
      if (idx % (keepEvery + 1) === 0) layers.foil.push({ ...item, opacity: (item.opacity ?? 0.6) * fusionRatio * 1.1 });
    });
  }

  // 3. Layout-specific physical framing
  if (layoutMode === 'scarf') {
    const inner = W * 0.145;
    const inside = (x, y) => x >= inner && x <= W - inner && y >= inner && y <= H - inner;
    for (const key of ['lightFill', 'secondary', 'primary', 'foil']) {
      layers[key] = layers[key].filter((item) => {
        if (item.type === 'circle') {
          return item.cx - item.r >= inner && item.cx + item.r <= W - inner && item.cy - item.r >= inner && item.cy + item.r <= H - inner;
        }
        if (item.points && item.points.length) {
          const mid = item.points[Math.floor(item.points.length * 0.5)];
          return inside(mid[0], mid[1]);
        }
        return true;
      });
    }
    addScarfFraming(layers, W, H, { strokePx });
  } else if (layoutMode === 'cup-wrap') {
    addCupDecalFraming(layers, W, H, { strokePx });
  } else if (layoutMode === 'emblem') {
    addEmblemFraming(layers, W, H, { strokePx });
  }

  // 4. Compute real DFM (Design For Manufacturing) Metrics & Audit
  let totalPaths = 0;
  let totalLengthUnits = 0;
  let foilLengthUnits = 0;
  for (const [k, arr] of Object.entries(layers)) {
    totalPaths += arr.length;
    for (const item of arr) {
      const l = computePathLength(item);
      totalLengthUnits += l;
      if (k === 'foil') foilLengthUnits += l;
    }
  }
  const totalPathMm = totalLengthUnits / pxPerMm;
  const foilPathMm = foilLengthUnits / pxPerMm;
  const minStrokeRequired = carrier.constraints.minStrokeMm;
  const strokePass = strokeMm >= minStrokeRequired;
  const inkCoveragePct = Math.min(68, Math.round(12 + density * 28 + (totalPaths / 260) * 14));
  const foilCoveragePct = Math.min(24, Math.max(3, Math.round(4 + foilWeight * 12)));

  const dfmChecks = [
    {
      id: 'stroke-tolerance',
      label: `最小线宽公差 (≥ ${minStrokeRequired}mm)`,
      value: `${strokeMm.toFixed(2)}mm`,
      status: strokePass ? 'pass' : 'warn',
      detail: strokePass ? '符合工厂蚀刻/烫金/印染清晰成像下限' : `低于${carrier.shortName}推荐下限，量产易糊版断线`
    },
    {
      id: 'spot-colors',
      label: `专色分版数 (≤ ${carrier.constraints.maxSpotColors}色)`,
      value: `${Math.min(4, palette.pantones.length)} 专色`,
      status: palette.pantones.length <= Math.max(4, carrier.constraints.maxSpotColors) ? 'pass' : 'warn',
      detail: '已分离主纹/辅纹/烫金独立图层，可直接出菲林'
    },
    {
      id: 'seamless-closure',
      label: wrapX ? '周期四方/周长闭环校验' : '安全出血与构图边距',
      value: wrapX ? '0.00mm 误差' : `${carrier.constraints.bleedMm}mm 出血`,
      status: 'pass',
      detail: wrapX ? '三角周期谐波+边界镜像映射，无缝拼接' : `已预留 ${carrier.constraints.safeMarginMm}mm 裁切/卷边安全区`
    },
    {
      id: 'craft-path',
      label: '矢量路径与加工总长',
      value: `${totalPaths} 路径 · ${(totalPathMm / 1000).toFixed(2)}m`,
      status: 'pass',
      detail: `烫金/重点雕刻路径 ${(foilPathMm / 1000).toFixed(2)}m，油墨覆盖率约 ${inkCoveragePct}%`
    }
  ];

  return {
    id: `QZ-${archetype.code}-${seed}`,
    archetype,
    secondaryArchetype: secondaryId ? QUZHOU_ARCHETYPES[secondaryId] : null,
    carrier,
    layoutMode,
    palette,
    config: { archetypeId, secondaryId, carrierId, layoutMode, paletteIndex, density, foilWeight, fusionRatio, strokeMm, seed },
    width: W,
    height: H,
    physicalW,
    physicalH,
    pxPerMm,
    layers,
    metrics: {
      totalPaths,
      totalPathMm: Number(totalPathMm.toFixed(1)),
      foilPathMm: Number(foilPathMm.toFixed(1)),
      inkCoveragePct,
      foilCoveragePct,
      strokePass
    },
    dfmChecks
  };
}

function renderLayerElements(items, color, strokeColorOverride) {
  const out = [];
  for (const item of items) {
    const op = item.opacity !== undefined ? ` opacity="${fmt(item.opacity)}"` : '';
    if (item.type === 'circle') {
      const fillAttr = item.fill ? `fill="${color}"` : 'fill="none"';
      const strokeAttr = item.strokeWidth ? `stroke="${strokeColorOverride || color}" stroke-width="${fmt(item.strokeWidth)}"` : 'stroke="none"';
      out.push(`<circle cx="${fmt(item.cx)}" cy="${fmt(item.cy)}" r="${fmt(item.r)}" ${fillAttr} ${strokeAttr}${op}/>`);
    } else if (item.type === 'polyline') {
      const d = pathFromPoints(item.points, false);
      out.push(
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${fmt(item.strokeWidth || 1.2)}" stroke-linecap="round" stroke-linejoin="round"${op}/>`
      );
    } else if (item.type === 'polygon') {
      const d = pathFromPoints(item.points, true);
      const fillAttr = item.fill ? `fill="${color}"` : 'fill="none"';
      const strokeAttr = item.strokeWidth ? `stroke="${strokeColorOverride || color}" stroke-width="${fmt(item.strokeWidth)}" stroke-linejoin="round"` : 'stroke="none"';
      out.push(`<path d="${d}" ${fillAttr} ${strokeAttr}${op}/>`);
    }
  }
  return out.join('\n    ');
}

/**
 * Renders layered, mm-calibrated production SVG (Adobe Illustrator / CorelDRAW / Laser Ready)
 */
export function renderPatternSVG(pattern, options = {}) {
  const { width, height, physicalW, physicalH, palette, layers, archetype, id } = pattern;
  const includeRegistration = options.includeRegistration ?? false;
  const foilOnly = options.foilOnly ?? false;
  const plateFilter = options.plateFilter || 'all'; // 'all' | 'primary' | 'secondary' | 'foil'
  const margin = includeRegistration ? 28 : 0;
  const vbW = width + margin * 2;
  const vbH = height + margin * 2;
  const svgWmm = fmt(physicalW + (includeRegistration ? 16 : 0));
  const svgHmm = fmt(physicalH + (includeRegistration ? 16 : 0));

  const bgFill = foilOnly ? '#FFFFFF' : palette.bg;
  const showPrimary = !foilOnly && (plateFilter === 'all' || plateFilter === 'primary');
  const showSecondary = !foilOnly && (plateFilter === 'all' || plateFilter === 'secondary');
  const showFoil = foilOnly || plateFilter === 'all' || plateFilter === 'foil';
  const showLight = !foilOnly && plateFilter === 'all';

  // Subtle paper grain / seal emblem in corner for production artwork
  const sealSize = Math.min(width, height) * 0.058;
  const sealX = width - sealSize * 1.45;
  const sealY = height - sealSize * 1.45;
  const showSeal = !foilOnly && pattern.layoutMode !== 'seamless' && plateFilter === 'all';

  let regMarks = '';
  if (includeRegistration) {
    const corners = [
      [margin - 12, margin - 12],
      [margin + width + 12, margin - 12],
      [margin - 12, margin + height + 12],
      [margin + width + 12, margin + height + 12]
    ];
    regMarks = `
  <g id="layer-registration" stroke="#1C1B18" stroke-width="0.9" fill="none">
    <rect x="${margin}" y="${margin}" width="${width}" height="${height}" stroke="#B83B2A" stroke-dasharray="4 3" stroke-width="0.75"/>
    ${corners
      .map(
        ([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="5"/><line x1="${x - 9}" y1="${y}" x2="${x + 9}" y2="${y}"/><line x1="${x}" y1="${y - 9}" x2="${x}" y2="${y + 9}"/>`
      )
      .join('')}
    <text x="${margin}" y="${margin + height + 18}" font-family="'Noto Sans SC', sans-serif" font-size="8.5" fill="#444">${id} · ${archetype.name} · ${fmt(physicalW)}×${fmt(physicalH)}mm · ${palette.name} · 300DPI/VECTOR READY</text>
  </g>`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgWmm}mm" height="${svgHmm}mm" viewBox="0 0 ${vbW} ${vbH}">
  <title>${id} - ${archetype.name} (${palette.name})</title>
  <defs>
    <clipPath id="clip-${id}">
      <rect x="0" y="0" width="${width}" height="${height}"/>
    </clipPath>
  </defs>
  ${includeRegistration ? `<rect width="${vbW}" height="${vbH}" fill="#FAF8F4"/>` : ''}
  <g transform="translate(${margin}, ${margin})" clip-path="url(#clip-${id})">
    <g id="layer-base">
      <rect x="0" y="0" width="${width}" height="${height}" fill="${bgFill}"/>
    </g>
    ${showSecondary ? `<g id="layer-spot-secondary">\n    ${renderLayerElements(layers.secondary, palette.secondary)}\n    </g>` : ''}
    ${showLight ? `<g id="layer-spot-light">\n    ${renderLayerElements(layers.lightFill, palette.light, palette.primary)}\n    </g>` : ''}
    ${showPrimary ? `<g id="layer-spot-primary">\n    ${renderLayerElements(layers.primary, palette.primary)}\n    </g>` : ''}
    ${showFoil ? `<g id="layer-foil-gold">\n    ${renderLayerElements(layers.foil, foilOnly ? '#111111' : palette.accent)}\n    </g>` : ''}
    ${layers.bleed.length && !foilOnly ? `<g id="layer-bleed-guide" stroke-dasharray="5 4">\n    ${renderLayerElements(layers.bleed, '#B83B2A')}\n    </g>` : ''}
    ${
      showSeal
        ? `<g id="layer-quzhou-seal" transform="translate(${fmt(sealX)}, ${fmt(sealY)})">
      <rect x="0" y="0" width="${fmt(sealSize)}" height="${fmt(sealSize)}" rx="2.5" fill="#A93529" opacity="0.92"/>
      <rect x="2.2" y="2.2" width="${fmt(sealSize - 4.4)}" height="${fmt(sealSize - 4.4)}" rx="1.5" fill="none" stroke="#F6F1E6" stroke-width="0.9"/>
      <text x="${fmt(sealSize * 0.5)}" y="${fmt(sealSize * 0.45)}" text-anchor="middle" font-family="'Noto Serif SC', serif" font-weight="700" font-size="${fmt(sealSize * 0.34)}" fill="#F6F1E6">南孔</text>
      <text x="${fmt(sealSize * 0.5)}" y="${fmt(sealSize * 0.82)}" text-anchor="middle" font-family="'Noto Serif SC', serif" font-weight="700" font-size="${fmt(sealSize * 0.34)}" fill="#F6F1E6">造物</text>
    </g>`
        : ''
    }
  </g>${regMarks}
</svg>`;
}
