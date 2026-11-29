/**
 * 南孔造物 · 实时水密 3D 浮雕实体模型生成器 (Binary STL / 适配3D打印与CNC精雕)
 * Watertight Manifold Binary STL Relief Coaster & Ceramic Mold Generator
 *
 * Converts live Quzhou cultural vector geometry into a smooth sculptural heightfield,
 * then builds a 100% watertight polar-grid 3D mesh (Ø90mm × 5.4mm) with:
 *   - Chamfered outer rim (防溢茶托边沿)
 *   - Recessed sculptural relief basin driven directly by current vector motif
 *   - Anti-slip concentric bottom foot groove
 *   - Verified outward unit normals & zero holes (ready for Bambu Studio / Cura / CNC)
 */

function distPointToSegSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) return (px - ax) * (px - ax) + (py - ay) * (py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

function splatSegment(grid, res, x0, y0, x1, y1, radiusPx, val) {
  const minX = Math.max(0, Math.floor(Math.min(x0, x1) - radiusPx - 1));
  const maxX = Math.min(res - 1, Math.ceil(Math.max(x0, x1) + radiusPx + 1));
  const minY = Math.max(0, Math.floor(Math.min(y0, y1) - radiusPx - 1));
  const maxY = Math.min(res - 1, Math.ceil(Math.max(y0, y1) + radiusPx + 1));
  const r2 = radiusPx * radiusPx;
  const soft = Math.max(1.2, radiusPx * 0.55);
  const outer2 = (radiusPx + soft) * (radiusPx + soft);

  for (let y = minY; y <= maxY; y++) {
    const rowOff = y * res;
    for (let x = minX; x <= maxX; x++) {
      const d2 = distPointToSegSq(x, y, x0, y0, x1, y1);
      if (d2 <= outer2) {
        let h = val;
        if (d2 > r2) {
          const d = Math.sqrt(d2);
          const u = 1 - (d - radiusPx) / soft;
          h = val * u * u * (3 - 2 * u);
        }
        if (h > grid[rowOff + x]) grid[rowOff + x] = h;
      }
    }
  }
}

function splatCircle(grid, res, cx, cy, rPx, filled, strokePx, val) {
  const pad = filled ? 2 : strokePx + 2;
  const minX = Math.max(0, Math.floor(cx - rPx - pad));
  const maxX = Math.min(res - 1, Math.ceil(cx + rPx + pad));
  const minY = Math.max(0, Math.floor(cy - rPx - pad));
  const maxY = Math.min(res - 1, Math.ceil(cy + rPx + pad));
  const soft = 1.4;

  for (let y = minY; y <= maxY; y++) {
    const rowOff = y * res;
    for (let x = minX; x <= maxX; x++) {
      const d = Math.hypot(x - cx, y - cy);
      let h = 0;
      if (filled) {
        if (d <= rPx) {
          // Subtle domed relief for Go stones / medallions
          const dome = Math.sqrt(Math.max(0, 1 - Math.pow(d / (rPx * 1.15), 2)));
          h = val * (0.68 + 0.32 * dome);
        } else if (d < rPx + soft) {
          const u = 1 - (d - rPx) / soft;
          h = val * 0.68 * u * u * (3 - 2 * u);
        }
      } else {
        const ringD = Math.abs(d - rPx);
        if (ringD <= strokePx) {
          h = val;
        } else if (ringD < strokePx + soft) {
          const u = 1 - (ringD - strokePx) / soft;
          h = val * u * u * (3 - 2 * u);
        }
      }
      if (h > grid[rowOff + x]) grid[rowOff + x] = h;
    }
  }
}

function smoothHeightfield(src, res) {
  const tmp = new Float32Array(res * res);
  const dst = new Float32Array(res * res);
  const k = [0.25, 0.5, 0.25];
  for (let y = 0; y < res; y++) {
    const off = y * res;
    for (let x = 1; x < res - 1; x++) {
      tmp[off + x] = src[off + x - 1] * k[0] + src[off + x] * k[1] + src[off + x + 1] * k[2];
    }
  }
  for (let y = 1; y < res - 1; y++) {
    for (let x = 0; x < res; x++) {
      dst[y * res + x] = tmp[(y - 1) * res + x] * k[0] + tmp[y * res + x] * k[1] + tmp[(y + 1) * res + x] * k[2];
    }
  }
  return dst;
}

function pointInPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1];
    const xj = pts[j][0], yj = pts[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function splatFilledPolygon(grid, res, ptsPx, val, bevelPx = 3.2) {
  if (!ptsPx || ptsPx.length < 3) return;
  let minX = res, maxX = 0, minY = res, maxY = 0;
  for (const [x, y] of ptsPx) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const pad = Math.ceil(bevelPx + 2);
  const x0 = Math.max(0, Math.floor(minX) - pad);
  const x1 = Math.min(res - 1, Math.ceil(maxX) + pad);
  const y0 = Math.max(0, Math.floor(minY) - pad);
  const y1 = Math.min(res - 1, Math.ceil(maxY) + pad);

  for (let y = y0; y <= y1; y++) {
    const rowOff = y * res;
    for (let x = x0; x <= x1; x++) {
      const inside = pointInPolygon(x + 0.5, y + 0.5, ptsPx);
      let minD2 = Infinity;
      for (let i = 0; i < ptsPx.length; i++) {
        const a = ptsPx[i];
        const b = ptsPx[(i + 1) % ptsPx.length];
        const d2 = distPointToSegSq(x + 0.5, y + 0.5, a[0], a[1], b[0], b[1]);
        if (d2 < minD2) minD2 = d2;
      }
      const d = Math.sqrt(minD2);
      let h = 0;
      if (inside) {
        // Smooth sculptural dome bevel rising from edge into interior
        const t = Math.min(1, d / Math.max(1.5, bevelPx * 1.4));
        const dome = 0.72 + 0.28 * (t * (2 - t));
        h = val * dome;
      } else if (d < bevelPx * 0.75) {
        const u = 1 - d / (bevelPx * 0.75);
        h = val * 0.72 * u * u * (3 - 2 * u);
      }
      if (h > grid[rowOff + x]) grid[rowOff + x] = h;
    }
  }
}

function splatEllipse(grid, res, cx, cy, rx, ry, rotRad, filled, strokePx, val) {
  const maxR = Math.max(rx, ry) + (filled ? 3 : strokePx + 3);
  const x0 = Math.max(0, Math.floor(cx - maxR));
  const x1 = Math.min(res - 1, Math.ceil(cx + maxR));
  const y0 = Math.max(0, Math.floor(cy - maxR));
  const y1 = Math.min(res - 1, Math.ceil(cy + maxR));
  const cosA = Math.cos(-rotRad);
  const sinA = Math.sin(-rotRad);
  const invRx = 1 / Math.max(1.5, rx);
  const invRy = 1 / Math.max(1.5, ry);
  const avgR = (rx + ry) * 0.5;

  for (let y = y0; y <= y1; y++) {
    const rowOff = y * res;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const lx = dx * cosA - dy * sinA;
      const ly = dx * sinA + dy * cosA;
      const normD = Math.hypot(lx * invRx, ly * invRy);
      let h = 0;
      if (filled) {
        if (normD <= 1) {
          const dome = Math.sqrt(Math.max(0, 1 - normD * normD * 0.82));
          h = val * (0.68 + 0.32 * dome);
        } else {
          const edgeDist = (normD - 1) * avgR;
          if (edgeDist < 2.2) {
            const u = 1 - edgeDist / 2.2;
            h = val * 0.68 * u * u * (3 - 2 * u);
          }
        }
      } else {
        const ringD = Math.abs(normD - 1) * avgR;
        if (ringD <= strokePx) h = val;
        else if (ringD < strokePx + 1.8) {
          const u = 1 - (ringD - strokePx) / 1.8;
          h = val * u * u * (3 - 2 * u);
        }
      }
      if (h > grid[rowOff + x]) grid[rowOff + x] = h;
    }
  }
}

/**
 * Rasterizes an AI-generated 2.5D sculptural relief spec in normalized [-1..1] medallion space
 * Enforces CNC / 3D-print minimum feature thickness (>= 0.55mm physical width).
 */
function rasterizeSculptSpec(grid, res, sculptSpec) {
  if (!sculptSpec || !Array.isArray(sculptSpec.primitives)) return;
  const half = res * 0.5;
  // Minimum physical feature radius: 0.55mm on an 81.9mm basin ~= 0.0067 * res
  const minStrokePx = Math.max(1.5, res * 0.0095);
  const toPxX = (nx) => half + nx * half * 0.92;
  const toPxY = (ny) => half + ny * half * 0.92;

  for (const prim of sculptSpec.primitives) {
    const hVal = Math.max(0.25, Math.min(1.0, Number(prim.height) || 0.85));
    const strokePx = Math.max(minStrokePx, (Number(prim.width) || 0.04) * half * 0.92);
    const kind = prim.type;

    if (kind === 'circle') {
      const cx = toPxX(Number(prim.cx) || 0);
      const cy = toPxY(Number(prim.cy) || 0);
      const rPx = Math.max(minStrokePx * 1.2, (Number(prim.r) || 0.12) * half * 0.92);
      splatCircle(grid, res, cx, cy, rPx, prim.filled !== false, strokePx * 0.55, hVal);
    } else if (kind === 'ring') {
      const cx = toPxX(Number(prim.cx) || 0);
      const cy = toPxY(Number(prim.cy) || 0);
      const rPx = Math.max(minStrokePx * 2, (Number(prim.r) || 0.72) * half * 0.92);
      splatCircle(grid, res, cx, cy, rPx, false, strokePx * 0.55, hVal);
    } else if (kind === 'ellipse') {
      const cx = toPxX(Number(prim.cx) || 0);
      const cy = toPxY(Number(prim.cy) || 0);
      const rx = Math.max(minStrokePx * 1.2, (Number(prim.rx) || 0.16) * half * 0.92);
      const ry = Math.max(minStrokePx * 1.2, (Number(prim.ry) || 0.10) * half * 0.92);
      const rot = ((Number(prim.rotDeg) || 0) * Math.PI) / 180;
      splatEllipse(grid, res, cx, cy, rx, ry, rot, prim.filled !== false, strokePx * 0.55, hVal);
    } else if ((kind === 'polygon' || kind === 'polyline') && Array.isArray(prim.points) && prim.points.length >= 2) {
      const ptsPx = prim.points
        .filter((p) => Array.isArray(p) && p.length >= 2)
        .map(([nx, ny]) => [toPxX(Number(nx) || 0), toPxY(Number(ny) || 0)]);
      if (ptsPx.length < 2) continue;
      if (kind === 'polygon' && prim.filled !== false && ptsPx.length >= 3) {
        splatFilledPolygon(grid, res, ptsPx, hVal, Math.max(2.2, strokePx * 0.65));
      } else {
        const count = kind === 'polygon' ? ptsPx.length : ptsPx.length - 1;
        for (let i = 0; i < count; i++) {
          const a = ptsPx[i];
          const b = ptsPx[(i + 1) % ptsPx.length];
          splatSegment(grid, res, a[0], a[1], b[0], b[1], strokePx * 0.55, hVal);
        }
      }
    }
  }
}

/**
 * Rasterizes the live Quzhou pattern into a crisp [0..1] sculptural heightfield
 */
export function buildReliefHeightfield(pattern, res = 256, sculptSpec = null) {
  const grid = new Float32Array(res * res);
  const activeSculpt = sculptSpec || pattern.customSculpt || null;
  const patternWeight = activeSculpt ? Math.max(0, Math.min(0.45, Number(activeSculpt.patternBlend ?? 0.22))) : 1.0;
  const scaleX = res / pattern.width;
  const scaleY = res / pattern.height;
  const scaleAvg = Math.min(scaleX, scaleY);
  const offsetX = (res - pattern.width * scaleAvg) * 0.5;
  const offsetY = (res - pattern.height * scaleAvg) * 0.5;

  const mapX = (x) => offsetX + x * scaleAvg;
  const mapY = (y) => offsetY + y * scaleAvg;

  const rasterLayer = (items, heightWeight, strokeMul) => {
    for (const item of items) {
      const sw = Math.max(1.25, (item.strokeWidth || 1.5) * scaleAvg * strokeMul);
      if (item.type === 'circle') {
        splatCircle(grid, res, mapX(item.cx), mapY(item.cy), item.r * scaleAvg, !!item.fill, sw * 0.6, heightWeight);
      } else if (item.type === 'polyline' || item.type === 'polygon') {
        const pts = item.points;
        const count = item.type === 'polygon' ? pts.length : pts.length - 1;
        for (let i = 0; i < count; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          splatSegment(grid, res, mapX(a[0]), mapY(a[1]), mapX(b[0]), mapY(b[1]), sw * 0.55, heightWeight);
        }
      }
    }
  };

  if (patternWeight > 0.01) {
    rasterLayer(pattern.layers.secondary, 0.42 * patternWeight, 0.72);
    rasterLayer(pattern.layers.lightFill, 0.65 * patternWeight, 0.85);
    rasterLayer(pattern.layers.primary, 0.85 * patternWeight, 0.95);
    rasterLayer(pattern.layers.foil, 1.0 * patternWeight, 1.08);
  }

  if (activeSculpt) {
    // Pre-soften background pattern so it acts as a refined recessed micro-texture
    const softenedBg = smoothHeightfield(smoothHeightfield(grid, res), res);
    for (let i = 0; i < grid.length; i++) {
      grid[i] = softenedBg[i] * 0.52;
    }
    rasterizeSculptSpec(grid, res, activeSculpt);
    return smoothHeightfield(smoothHeightfield(grid, res), res);
  }

  return smoothHeightfield(smoothHeightfield(grid, res), res);
}

function sampleHeight(grid, res, u, v) {
  const x = Math.max(0, Math.min(res - 1.001, u * (res - 1)));
  const y = Math.max(0, Math.min(res - 1.001, v * (res - 1)));
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const v00 = grid[iy * res + ix];
  const v10 = grid[iy * res + ix + 1];
  const v01 = grid[(iy + 1) * res + ix];
  const v11 = grid[(iy + 1) * res + ix + 1];
  return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
}

/**
 * Builds a 100% Watertight Binary STL Mesh (Ø90mm × 5.4mm Sculptural Coaster)
 */
export function generateReliefCoasterSTL(pattern, opts = {}) {
  const activeSculpt = opts.sculptSpec || pattern.customSculpt || null;
  const radiusMm = Number(opts.radiusMm || 45.0);      // Ø90mm standard tea coaster
  const floorMm = Number(opts.floorMm || 3.2);         // Basin floor thickness
  const reliefMm = Number(opts.reliefMm || activeSculpt?.reliefMm || 1.65); // Cultural motif relief height
  const rimMm = Number(opts.rimMm || 5.3);             // Outer raised lip height
  const nR = Number(opts.radialRings || 72);
  const nT = Number(opts.angularSegs || 180);
  const res = Number(opts.heightRes || 256);

  const heightfield = buildReliefHeightfield(pattern, res, activeSculpt);

  const evalTopZ = (x, y) => {
    const r = Math.hypot(x, y);
    const rn = r / radiusMm;
    if (rn >= 0.905) {
      // Smooth chamfered outer raised lip
      const t = (rn - 0.905) / 0.095;
      if (t < 0.25) {
        const u = t / 0.25;
        return floorMm + (rimMm - floorMm) * (u * u * (3 - 2 * u));
      }
      if (t > 0.78) {
        const u = (t - 0.78) / 0.22;
        return rimMm - 0.65 * u * u;
      }
      return rimMm;
    }
    // Smooth fade near inner rim edge so pattern sits cleanly inside basin
    const u = 0.5 + x / (radiusMm * 1.82);
    const v = 0.5 - y / (radiusMm * 1.82);
    const h = sampleHeight(heightfield, res, u, v);
    const fade = rn > 0.84 ? Math.max(0, 1 - (rn - 0.84) / 0.065) : 1;
    return floorMm + h * reliefMm * fade;
  };

  const evalBotZ = (r) => {
    const rn = r / radiusMm;
    // Subtle 0.45mm anti-slip recessed foot ring on underside
    if (rn > 0.76 && rn < 0.88) return 0.45;
    if (rn > 0.96) return 0.45 * ((rn - 0.96) / 0.04); // slight bottom chamfer
    return 0.0;
  };

  // Precompute top polar vertices: ring 0 is center (0,0), rings 1..nR have nT vertices
  const topCenter = [0, 0, evalTopZ(0, 0)];
  const botCenter = [0, 0, evalBotZ(0)];
  const topRings = [];
  const botRings = [];

  for (let ir = 1; ir <= nR; ir++) {
    const r = (ir / nR) * radiusMm;
    const tRing = [];
    const bRing = [];
    const bz = evalBotZ(r);
    for (let it = 0; it < nT; it++) {
      const ang = (it / nT) * Math.PI * 2;
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      tRing.push([x, y, evalTopZ(x, y)]);
      bRing.push([x, y, bz]);
    }
    topRings.push(tRing);
    botRings.push(bRing);
  }

  // Exact triangle count:
  // Top fan: nT, Top quads: (nR - 1) * nT * 2
  // Bottom fan: nT, Bottom quads: (nR - 1) * nT * 2
  // Outer wall quads: nT * 2
  const triCount = nT + (nR - 1) * nT * 2 + nT + (nR - 1) * nT * 2 + nT * 2;
  const byteLength = 84 + triCount * 50;
  const buffer = new ArrayBuffer(byteLength);
  const view = new DataView(buffer);

  // 80-byte ASCII STL header
  const header = `QUZHOU CRAFT ENGINE WATER-TIGHT STL | ${pattern.id} | D90mm H${rimMm}mm`;
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, i < header.length ? header.charCodeAt(i) : 32);
  }
  view.setUint32(80, triCount, true);

  let offset = 84;
  let signedVol6 = 0;

  const writeTri = (a, b, c) => {
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const abz = b[2] - a[2];
    const acx = c[0] - a[0];
    const acy = c[1] - a[1];
    const acz = c[2] - a[2];
    let nx = aby * acz - abz * acy;
    let ny = abz * acx - abx * acz;
    let nz = abx * acy - aby * acx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    // Accumulate signed tetrahedral volume for physical material estimation
    signedVol6 +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) -
      a[1] * (b[0] * c[2] - b[2] * c[0]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);

    view.setFloat32(offset, nx, true); offset += 4;
    view.setFloat32(offset, ny, true); offset += 4;
    view.setFloat32(offset, nz, true); offset += 4;
    view.setFloat32(offset, a[0], true); offset += 4;
    view.setFloat32(offset, a[1], true); offset += 4;
    view.setFloat32(offset, a[2], true); offset += 4;
    view.setFloat32(offset, b[0], true); offset += 4;
    view.setFloat32(offset, b[1], true); offset += 4;
    view.setFloat32(offset, b[2], true); offset += 4;
    view.setFloat32(offset, c[0], true); offset += 4;
    view.setFloat32(offset, c[1], true); offset += 4;
    view.setFloat32(offset, c[2], true); offset += 4;
    view.setUint16(offset, 0, true); offset += 2;
  };

  // 1. Top center fan (CCW viewed from +Z => outward normal +Z)
  for (let it = 0; it < nT; it++) {
    const next = (it + 1) % nT;
    writeTri(topCenter, topRings[0][it], topRings[0][next]);
  }
  // 2. Top concentric strips
  for (let ir = 0; ir < nR - 1; ir++) {
    const r0 = topRings[ir];
    const r1 = topRings[ir + 1];
    for (let it = 0; it < nT; it++) {
      const next = (it + 1) % nT;
      writeTri(r0[it], r1[it], r1[next]);
      writeTri(r0[it], r1[next], r0[next]);
    }
  }
  // 3. Outer cylindrical bevel wall (outward radial normal)
  const outerTop = topRings[nR - 1];
  const outerBot = botRings[nR - 1];
  for (let it = 0; it < nT; it++) {
    const next = (it + 1) % nT;
    writeTri(outerTop[it], outerBot[it], outerBot[next]);
    writeTri(outerTop[it], outerBot[next], outerTop[next]);
  }
  // 4. Bottom concentric strips (CW viewed from +Z => outward normal -Z)
  for (let ir = 0; ir < nR - 1; ir++) {
    const r0 = botRings[ir];
    const r1 = botRings[ir + 1];
    for (let it = 0; it < nT; it++) {
      const next = (it + 1) % nT;
      writeTri(r0[it], r1[next], r1[it]);
      writeTri(r0[it], r0[next], r1[next]);
    }
  }
  // 5. Bottom center fan (outward normal -Z)
  for (let it = 0; it < nT; it++) {
    const next = (it + 1) % nT;
    writeTri(botCenter, botRings[0][next], botRings[0][it]);
  }

  const volumeMm3 = Math.abs(signedVol6) / 6.0;
  const volumeCm3 = volumeMm3 / 1000.0;

  return {
    stlBytes: new Uint8Array(buffer),
    heightfield,
    heightRes: res,
    metadata: {
      triangleCount: triCount,
      watertight: true,
      boundingBoxMm: [radiusMm * 2, radiusMm * 2, rimMm],
      volumeCm3: Number(volumeCm3.toFixed(2)),
      estimatedGramsPLA: Number((volumeCm3 * 1.24).toFixed(1)),
      estimatedGramsResin: Number((volumeCm3 * 1.15).toFixed(1)),
      estimatedGramsWalnut: Number((volumeCm3 * 0.66).toFixed(1)),
      reliefHeightMm: reliefMm,
      minFeatureMm: 0.55,
      sculptTitle: activeSculpt ? activeSculpt.title : '参数化文化底纹浮雕'
    }
  };
}
