/**
 * 南孔造物 · 工业级 AutoCAD R12/R2000 ASCII DXF 导出引擎
 * Real millimeter-calibrated CAD DXF Exporter for Laser Cutters, CNC Routers & Die-Cutters
 *
 * Layers (ACI color indices):
 *   CUT     -> ACI 1 (Red)    - Laser through-cut / Die-cut knife
 *   CREASE  -> ACI 5 (Blue)   - Folding crease / Score line (DASHED)
 *   ENGRAVE -> ACI 3 (Green)  - Surface laser etching / Acid-etch
 *   FOIL    -> ACI 2 (Yellow) - Hot foil stamping / Gold inlay
 *   BLEED   -> ACI 8 (Gray)   - 3mm print bleed boundary
 */

function n(v) {
  return Number(v).toFixed(4);
}

export class DXFWriter {
  constructor() {
    this.entities = [];
    this.stats = { CUT: 0, CREASE: 0, ENGRAVE: 0, FOIL: 0, BLEED: 0 };
  }

  addLine(x1, y1, x2, y2, layer = 'ENGRAVE') {
    this.stats[layer] = (this.stats[layer] || 0) + 1;
    this.entities.push(
      `0\nLINE\n8\n${layer}\n10\n${n(x1)}\n20\n${n(y1)}\n30\n0.0\n11\n${n(x2)}\n21\n${n(y2)}\n31\n0.0`
    );
  }

  addCircle(cx, cy, r, layer = 'ENGRAVE') {
    if (r <= 0.05) return;
    this.stats[layer] = (this.stats[layer] || 0) + 1;
    this.entities.push(
      `0\nCIRCLE\n8\n${layer}\n10\n${n(cx)}\n20\n${n(cy)}\n30\n0.0\n40\n${n(r)}`
    );
  }

  addPolyline(points, closed = false, layer = 'ENGRAVE') {
    if (!points || points.length < 2) return;
    this.stats[layer] = (this.stats[layer] || 0) + 1;
    const lines = [
      '0', 'POLYLINE', '8', layer, '66', '1', '10', '0.0', '20', '0.0', '30', '0.0',
      '70', closed ? '1' : '0'
    ];
    for (const [x, y] of points) {
      lines.push('0', 'VERTEX', '8', layer, '10', n(x), '20', n(y), '30', '0.0');
    }
    lines.push('0', 'SEQEND');
    this.entities.push(lines.join('\n'));
  }

  addRect(x, y, w, h, layer = 'CUT') {
    this.addPolyline(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h]
      ],
      true,
      layer
    );
  }

  addArc(cx, cy, r, startDeg, endDeg, layer = 'CUT') {
    this.stats[layer] = (this.stats[layer] || 0) + 1;
    this.entities.push(
      `0\nARC\n8\n${layer}\n10\n${n(cx)}\n20\n${n(cy)}\n30\n0.0\n40\n${n(r)}\n50\n${n(startDeg)}\n51\n${n(endDeg)}`
    );
  }

  toString() {
    const layerDefs = [
      { name: 'CUT', color: 1, ltype: 'CONTINUOUS' },
      { name: 'CREASE', color: 5, ltype: 'DASHED' },
      { name: 'ENGRAVE', color: 3, ltype: 'CONTINUOUS' },
      { name: 'FOIL', color: 2, ltype: 'CONTINUOUS' },
      { name: 'BLEED', color: 8, ltype: 'DASHED' }
    ];

    const layerSection = layerDefs
      .map(
        (l) =>
          `0\nLAYER\n2\n${l.name}\n70\n0\n62\n${l.color}\n6\n${l.ltype}`
      )
      .join('\n');

    return [
      '0', 'SECTION', '2', 'HEADER',
      '9', '$ACADVER', '1', 'AC1009',
      '9', '$INSUNITS', '70', '4',
      '9', '$MEASUREMENT', '70', '1',
      '0', 'ENDSEC',
      '0', 'SECTION', '2', 'TABLES',
      '0', 'TABLE', '2', 'LTYPE', '70', '2',
      '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0',
      '0', 'LTYPE', '2', 'DASHED', '70', '0', '3', 'Dashed crease line', '72', '65', '73', '2', '40', '6.0', '49', '3.5', '49', '-2.5',
      '0', 'ENDTAB',
      '0', 'TABLE', '2', 'LAYER', '70', String(layerDefs.length),
      layerSection,
      '0', 'ENDTAB',
      '0', 'ENDSEC',
      '0', 'SECTION', '2', 'ENTITIES',
      ...this.entities,
      '0', 'ENDSEC',
      '0', 'EOF'
    ].join('\n');
  }
}

/**
 * Exports a production-ready 42 x 132mm H62 Brass Laser-Cut & Etched Bookmark DXF
 * Includes outer arched plaque profile (CUT), 4.2mm tassel eyelet (CUT), inner relief border,
 * and the live Quzhou cultural vector motif clipped cleanly to the engraving field (ENGRAVE / FOIL).
 */
export function generateBrassBookmarkDXF(pattern) {
  const dxf = new DXFWriter();
  const bw = 42.0;
  const bh = 132.0;
  const rTop = 21.0;
  const rBot = 4.5;

  // 1. Outer bookmark contour (traditional Ru-yi arched top + chamfered rounded bottom) on CUT layer
  const outerPts = [];
  // Bottom-left corner arc
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (Math.PI * 0.5 * i) / 10;
    outerPts.push([rBot + Math.cos(a) * rBot, rBot + Math.sin(a) * rBot]);
  }
  // Bottom-right corner arc
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI * 0.5 + (Math.PI * 0.5 * i) / 10;
    outerPts.push([bw - rBot + Math.cos(a) * rBot, rBot + Math.sin(a) * rBot]);
  }
  // Top semicircular arch (traditional Quzhou stone-arch crown)
  for (let i = 0; i <= 36; i++) {
    const a = (Math.PI * i) / 36;
    outerPts.push([bw * 0.5 + Math.cos(a) * rTop, bh - rTop + Math.sin(a) * rTop]);
  }
  dxf.addPolyline(outerPts, true, 'CUT');

  // 2. Top tassel hole (Ø4.2mm) & concentric decorative ring
  const holeX = bw * 0.5;
  const holeY = bh - 12.5;
  dxf.addCircle(holeX, holeY, 2.1, 'CUT');
  dxf.addCircle(holeX, holeY, 4.2, 'FOIL');

  // 3. Structural inner etching window (leaves >=3.2mm solid brass border frame for rigidity)
  const winX = 4.2;
  const winY = 16.0;
  const winW = bw - 8.4;
  const winH = 90.0;
  dxf.addRect(winX, winY, winW, winH, 'ENGRAVE');
  dxf.addRect(winX + 1.4, winY + 1.4, winW - 2.8, winH - 2.8, 'FOIL');

  // Bottom maker seal box (南孔造物 落款位)
  dxf.addRect(bw * 0.5 - 5.5, 4.8, 11.0, 8.2, 'ENGRAVE');

  // 4. Map Quzhou pattern vector paths into the etching window (preserving aspect by tiling vertically 2.5x)
  const scaleX = (winW - 3.6) / pattern.width;
  const scaleY = scaleX; // Keep 1:1 isotropic geometry
  const tileH = pattern.height * scaleY;
  const repeatsY = Math.ceil((winH - 3.6) / tileH);

  const clipMinX = winX + 1.8;
  const clipMaxX = winX + winW - 1.8;
  const clipMinY = winY + 1.8;
  const clipMaxY = winY + winH - 1.8;

  const inWin = (x, y) => x >= clipMinX && x <= clipMaxX && y >= clipMinY && y <= clipMaxY;

  const emitLayer = (items, cadLayer) => {
    for (let rep = 0; rep < repeatsY; rep++) {
      const yOff = clipMinY + rep * tileH;
      for (const item of items) {
        if (item.type === 'circle') {
          const cx = clipMinX + item.cx * scaleX;
          const cy = yOff + (pattern.height - item.cy) * scaleY;
          const r = item.r * scaleX;
          if (cx - r >= clipMinX && cx + r <= clipMaxX && cy - r >= clipMinY && cy + r <= clipMaxY && r >= 0.35) {
            dxf.addCircle(cx, cy, r, cadLayer);
          }
        } else if (item.type === 'polyline' || item.type === 'polygon') {
          let seg = [];
          const pts = item.type === 'polygon' ? [...item.points, item.points[0]] : item.points;
          for (const [px, py] of pts) {
            const mx = clipMinX + px * scaleX;
            const my = yOff + (pattern.height - py) * scaleY;
            if (inWin(mx, my)) {
              seg.push([mx, my]);
            } else if (seg.length >= 2) {
              dxf.addPolyline(seg, false, cadLayer);
              seg = [];
            } else {
              seg = [];
            }
          }
          if (seg.length >= 2) {
            dxf.addPolyline(seg, false, cadLayer);
          }
        }
      }
    }
  };

  emitLayer(pattern.layers.primary, 'ENGRAVE');
  emitLayer(pattern.layers.foil, 'FOIL');
  // Include architectural secondary lines selectively to keep laser cycle time crisp
  emitLayer(pattern.layers.secondary.filter((_, idx) => idx % 2 === 0), 'ENGRAVE');

  return {
    dxfText: dxf.toString(),
    stats: dxf.stats,
    dimensionsMm: { width: bw, height: bh, thickness: 0.8 }
  };
}

/**
 * Exports the Master Pattern itself as a 1:1 mm layered CAD DXF
 */
export function generatePatternDXF(pattern) {
  const dxf = new DXFWriter();
  const scale = 1 / pattern.pxPerMm;
  const W = pattern.physicalW;
  const H = pattern.physicalH;

  dxf.addRect(0, 0, W, H, 'CUT');
  dxf.addRect(-3, -3, W + 6, H + 6, 'BLEED');

  const mapPt = ([x, y]) => [x * scale, H - y * scale];
  const mapLayer = (items, cadLayer) => {
    for (const item of items) {
      if (item.type === 'circle') {
        dxf.addCircle(item.cx * scale, H - item.cy * scale, item.r * scale, cadLayer);
      } else if (item.type === 'polyline') {
        dxf.addPolyline(item.points.map(mapPt), false, cadLayer);
      } else if (item.type === 'polygon') {
        dxf.addPolyline(item.points.map(mapPt), true, cadLayer);
      }
    }
  };

  mapLayer(pattern.layers.primary, 'ENGRAVE');
  mapLayer(pattern.layers.secondary, 'ENGRAVE');
  mapLayer(pattern.layers.foil, 'FOIL');

  return {
    dxfText: dxf.toString(),
    stats: dxf.stats,
    dimensionsMm: { width: W, height: H }
  };
}
