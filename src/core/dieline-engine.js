/**
 * 南孔造物 · 1:1 毫米级文创精装礼盒结构刀版引擎 (SVG + AutoCAD DXF)
 * Real Industrial Tuck-End Gift Box Dieline Generator
 *
 * Standard Box: 95(W) x 95(D) x 105(H) mm (fits 76mm Yingbai Porcelain Cup + Cushion Insert)
 * Layers:
 *   - Bleed (3mm outer print bleed)
 *   - Artwork (Live Quzhou cultural motif mapped to Front / Back / Sides / Top Lid)
 *   - Foil Stamping (Spot Pantone 871 C gold accents + Quzhou seal)
 *   - Crease (Dashed Blue fold lines)
 *   - Cut (Solid Red die-cut knife contour)
 *   - Dimensions (Engineering millimeter callouts)
 */

import { DXFWriter } from './cad-dxf.js';

function f(v) {
  return Number(v).toFixed(2);
}

export function computeBoxGeometry(dims = {}) {
  const W = Number(dims.width || 95);   // Front / Back width (mm)
  const D = Number(dims.depth || 95);   // Left / Right side depth (mm)
  const H = Number(dims.height || 105); // Box height (mm)
  const glue = 15;
  const tuck = 18;
  const dustH = Math.round(D * 0.48);
  const botH = Math.round(D * 0.56);
  const margin = 22;

  // X coordinates of vertical fold columns (left-to-right: Glue | Left | Front | Right | Back)
  const x0 = margin;
  const x1 = x0 + glue;
  const x2 = x1 + D;
  const x3 = x2 + W;
  const x4 = x3 + D;
  const x5 = x4 + W;

  // Y coordinates (top-down in SVG: Margin | Tuck | Top Lid (D) | Main Body (H) | Bottom Flaps (botH))
  const yTopTuck = margin;
  const yTopLid = yTopTuck + tuck;
  const yBodyTop = yTopLid + D;
  const yBodyBot = yBodyTop + H;
  const yBotEnd = yBodyBot + botH;

  const sheetW = x5 + margin;
  const sheetH = yBotEnd + margin + 14;

  return { W, D, H, glue, tuck, dustH, botH, margin, x0, x1, x2, x3, x4, x5, yTopTuck, yTopLid, yBodyTop, yBodyBot, yBotEnd, sheetW, sheetH };
}

/**
 * Builds exact structural Cut & Crease polylines for both SVG and DXF
 */
function buildDielineSegments(g) {
  const { x0, x1, x2, x3, x4, x5, yTopTuck, yTopLid, yBodyTop, yBodyBot, yBotEnd, dustH, W, D, tuck } = g;

  // Continuous outer CUT segments (in mm)
  const cutPolylines = [
    // Glue tab tapered outer edge
    [
      [x1, yBodyTop],
      [x0, yBodyTop + 6],
      [x0, yBodyBot - 6],
      [x1, yBodyBot]
    ],
    // Left top dust flap
    [
      [x1, yBodyTop],
      [x1 + 3, yBodyTop - dustH],
      [x2 - 8, yBodyTop - dustH],
      [x2 - 2, yBodyTop - 5],
      [x2, yBodyTop]
    ],
    // Front top lid + rounded tuck flap with thumb relief
    [
      [x2, yBodyTop],
      [x2, yTopLid],
      [x2 + 4, yTopTuck + 3],
      [x2 + 12, yTopTuck],
      [x3 - 12, yTopTuck],
      [x3 - 4, yTopTuck + 3],
      [x3, yTopLid],
      [x3, yBodyTop]
    ],
    // Right top dust flap
    [
      [x3, yBodyTop],
      [x3 + 2, yBodyTop - 5],
      [x3 + 8, yBodyTop - dustH],
      [x4 - 3, yBodyTop - dustH],
      [x4, yBodyTop]
    ],
    // Back top edge with thumb notch
    [
      [x4, yBodyTop],
      [x4 + W * 0.4, yBodyTop],
      [x4 + W * 0.45, yBodyTop + 7],
      [x4 + W * 0.55, yBodyTop + 7],
      [x4 + W * 0.6, yBodyTop],
      [x5, yBodyTop],
      [x5, yBodyBot]
    ],
    // Bottom flaps (4 interlocking panels)
    [
      [x1, yBodyBot],
      [x1 + 4, yBotEnd],
      [x2 - 4, yBotEnd],
      [x2, yBodyBot]
    ],
    [
      [x2, yBodyBot],
      [x2 + 3, yBotEnd + 4],
      [x3 - 3, yBotEnd + 4],
      [x3, yBodyBot]
    ],
    [
      [x3, yBodyBot],
      [x3 + 4, yBotEnd],
      [x4 - 4, yBotEnd],
      [x4, yBodyBot]
    ],
    [
      [x4, yBodyBot],
      [x4 + 3, yBotEnd - 6],
      [x5 - 3, yBotEnd - 6],
      [x5, yBodyBot]
    ]
  ];

  // Friction locking slits on top lid crease
  const lockSlits = [
    [[x2 + 3, yTopLid], [x2 + 12, yTopLid]],
    [[x3 - 12, yTopLid], [x3 - 3, yTopLid]]
  ];

  // Internal fold CREASE lines
  const creaseLines = [
    [[x1, yBodyTop], [x1, yBodyBot]],
    [[x2, yBodyTop], [x2, yBodyBot]],
    [[x3, yBodyTop], [x3, yBodyBot]],
    [[x4, yBodyTop], [x4, yBodyBot]],
    [[x1, yBodyTop], [x4, yBodyTop]],
    [[x1, yBodyBot], [x5, yBodyBot]],
    [[x2 + 12, yTopLid], [x3 - 12, yTopLid]]
  ];

  // 3mm Print Bleed Envelope
  const bleedBox = [
    [x0 - 3, yTopTuck - 3],
    [x5 + 3, yTopTuck - 3],
    [x5 + 3, yBotEnd + 7],
    [x0 - 3, yBotEnd + 7]
  ];

  return { cutPolylines, lockSlits, creaseLines, bleedBox };
}

function renderArtworkIntoPanel(pattern, px, py, pw, ph, mode = 'full') {
  const scaleX = pw / pattern.width;
  const scaleY = ph / pattern.height;
  const drawList = (items, color, strokeScale = 1, opMul = 1) => {
    let s = '';
    for (const item of items) {
      const op = Number(((item.opacity ?? 1) * opMul).toFixed(3));
      if (item.type === 'circle') {
        const cx = px + item.cx * scaleX;
        const cy = py + item.cy * scaleY;
        const r = item.r * Math.min(scaleX, scaleY);
        const fillAttr = item.fill ? `fill="${color}"` : 'fill="none"';
        const sw = item.strokeWidth ? `stroke="${color}" stroke-width="${f(item.strokeWidth * scaleX * strokeScale)}"` : '';
        s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${fillAttr} ${sw} opacity="${op}"/>`;
      } else if (item.type === 'polyline' || item.type === 'polygon') {
        const d =
          item.points
            .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${f(px + x * scaleX)} ${f(py + y * scaleY)}`)
            .join(' ') + (item.type === 'polygon' ? ' Z' : '');
        const fillAttr = item.type === 'polygon' && item.fill ? `fill="${color}"` : 'fill="none"';
        const sw = item.strokeWidth ? `stroke="${color}" stroke-width="${f(Math.max(0.25, item.strokeWidth * scaleX * strokeScale))}"` : '';
        s += `<path d="${d}" ${fillAttr} ${sw} opacity="${op}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
    }
    return s;
  };

  if (mode === 'foil') {
    return drawList(pattern.layers.foil, '#C59A42', 1.15, 0.96);
  }
  return (
    `<rect x="${f(px)}" y="${f(py)}" width="${f(pw)}" height="${f(ph)}" fill="${pattern.palette.bg}"/>` +
    drawList(pattern.layers.secondary, pattern.palette.secondary, 1, 0.85) +
    drawList(pattern.layers.lightFill, pattern.palette.light, 1, 0.95) +
    drawList(pattern.layers.primary, pattern.palette.primary, 1, 0.95)
  );
}

function escXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates 1:1 mm Production Gift Box Dieline SVG with Toggleable Industrial Layers
 */
export function generateDielineSVG(pattern, visibility = {}, narrative = null) {
  const show = {
    artwork: visibility.artwork ?? true,
    foil: visibility.foil ?? true,
    cut: visibility.cut ?? true,
    crease: visibility.crease ?? true,
    bleed: visibility.bleed ?? true,
    dims: visibility.dims ?? true
  };

  const g = computeBoxGeometry({ width: 95, depth: 95, height: 105 });
  const { cutPolylines, lockSlits, creaseLines, bleedBox } = buildDielineSegments(g);
  const { palette, archetype, id } = pattern;
  const boxTitle = (narrative?.cartoucheTitle || archetype.name).trim();
  const boxTitleTop = boxTitle.slice(0, 2);
  const boxTitleBot = boxTitle.slice(2, 4) || archetype.name.slice(2);
  const boxSub = (narrative?.cartoucheSubtitle || '衢州有礼').trim();
  const boxSeal = (narrative?.sealText || '南孔').trim().slice(0, 2);
  const boxInscription = (narrative?.inscription || '').trim();
  const boxEn = (narrative?.enHeritage || '').trim();

  // Panels receiving pattern artwork (with 3mm bleed extension on outer top/bottom)
  const panels = [
    { name: 'LEFT', x: g.x1, y: g.yBodyTop, w: g.D, h: g.H },
    { name: 'FRONT', x: g.x2, y: g.yBodyTop, w: g.W, h: g.H },
    { name: 'RIGHT', x: g.x3, y: g.yBodyTop, w: g.D, h: g.H },
    { name: 'TOP-LID', x: g.x2, y: g.yTopLid, w: g.W, h: g.D }
  ];

  const artworkSvg = show.artwork
    ? `<g id="layer-artwork">
      <rect x="${f(g.x1 - 3)}" y="${f(g.yBodyTop - 3)}" width="${f(g.x5 - g.x1 + 6)}" height="${f(g.H + 6)}" fill="${palette.bg}"/>
      <rect x="${f(g.x2 - 3)}" y="${f(g.yTopTuck - 3)}" width="${f(g.W + 6)}" height="${f(g.D + g.tuck + 6)}" fill="${palette.bg}"/>
      ${panels.map((p) => renderArtworkIntoPanel(pattern, p.x, p.y, p.w, p.h, 'base')).join('\n')}
      <!-- Back Panel Editorial Info & Barcode -->
      <g transform="translate(${f(g.x4 + 10)}, ${f(g.yBodyTop + 14)})">
        <text x="0" y="6" font-family="'Noto Serif SC', serif" font-size="6.2" font-weight="700" fill="${palette.primary}">南孔造物 · ${escXml(boxTitle)}</text>
        <text x="0" y="14" font-family="'Noto Sans SC', sans-serif" font-size="3.2" fill="${palette.secondary}">${escXml(archetype.origin)}</text>
        <line x1="0" y1="19" x2="74" y2="19" stroke="${palette.primary}" stroke-width="0.35" opacity="0.4"/>
        <text x="0" y="27" font-family="'Noto Sans SC', sans-serif" font-size="3.0" fill="${palette.primary}" opacity="0.85">材质：350g 开化棉纹特种艺术纸 · FSC环保认证</text>
        <text x="0" y="33" font-family="'Noto Sans SC', sans-serif" font-size="3.0" fill="${palette.primary}" opacity="0.85">工艺：4专色胶印 + 871C电化铝烫金 + 激凸压痕</text>
        <text x="0" y="39" font-family="'Noto Sans SC', sans-serif" font-size="3.0" fill="${palette.primary}" opacity="0.85">编号：${id} · 尺寸 95×95×105mm</text>
        ${boxInscription ? `<text x="0" y="47" font-family="'Noto Serif SC', serif" font-size="3.1" fill="${palette.primary}">题跋：${escXml(boxInscription.slice(0, 22))}</text>` : ''}
        ${boxEn ? `<text x="0" y="53" font-family="'Noto Sans SC', sans-serif" font-size="2.3" fill="${palette.secondary}" opacity="0.88">${escXml(boxEn.slice(0, 56))}</text>` : ''}
        <!-- EAN-13 Style Barcode Vector -->
        <g transform="translate(0, 62)">
          ${Array.from({ length: 28 }, (_, k) => `<rect x="${f(k * 1.45)}" y="0" width="${k % 3 === 0 ? 0.9 : 0.45}" height="12" fill="${palette.primary}"/>`).join('')}
          <text x="0" y="16" font-family="monospace" font-size="3.2" fill="${palette.primary}">6 972680 ${id.slice(-4)}12</text>
        </g>
      </g>
      <!-- Front Panel Title Cartouche -->
      <g transform="translate(${f(g.x2 + g.W * 0.5 - 15)}, ${f(g.yBodyTop + g.H * 0.5 - 24)})">
        <rect x="0" y="0" width="30" height="48" fill="${palette.bg}" fill-opacity="0.92" stroke="${palette.primary}" stroke-width="0.5"/>
        <rect x="2" y="2" width="26" height="44" fill="none" stroke="${palette.accent}" stroke-width="0.35"/>
        <text x="15" y="16" text-anchor="middle" font-family="'Noto Serif SC', serif" font-size="6.4" font-weight="700" fill="${palette.primary}">${escXml(boxTitleTop)}</text>
        <text x="15" y="26" text-anchor="middle" font-family="'Noto Serif SC', serif" font-size="6.4" font-weight="700" fill="${palette.primary}">${escXml(boxTitleBot)}</text>
        <line x1="8" y1="31" x2="22" y2="31" stroke="${palette.accent}" stroke-width="0.4"/>
        <text x="15" y="38" text-anchor="middle" font-family="'Noto Sans SC', sans-serif" font-size="2.7" fill="${palette.secondary}">${escXml(boxSub)}</text>
        <rect x="11.5" y="40.5" width="7" height="4" rx="0.6" fill="#A93529"/>
        <text x="15" y="43.4" text-anchor="middle" font-family="'Noto Serif SC', serif" font-size="2.3" fill="#F6F1E6">${escXml(boxSeal)}</text>
      </g>
    </g>`
    : '';

  const foilSvg = show.foil
    ? `<g id="layer-foil-gold">
      ${panels.map((p) => renderArtworkIntoPanel(pattern, p.x, p.y, p.w, p.h, 'foil')).join('\n')}
      <rect x="${f(g.x2 + g.W * 0.5 - 13)}" y="${f(g.yBodyTop + g.H * 0.5 - 22)}" width="26" height="44" fill="none" stroke="#C99A3B" stroke-width="0.65"/>
      <circle cx="${f(g.x2 + g.W * 0.5)}" cy="${f(g.yTopLid + g.D * 0.5)}" r="14" fill="none" stroke="#C99A3B" stroke-width="0.75"/>
    </g>`
    : '';

  const bleedSvg = show.bleed
    ? `<g id="layer-bleed" fill="none" stroke="#8C857B" stroke-width="0.45" stroke-dasharray="2.5 2">
      <path d="${bleedBox.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${f(x)} ${f(y)}`).join(' ')} Z"/>
    </g>`
    : '';

  const creaseSvg = show.crease
    ? `<g id="layer-crease" fill="none" stroke="#1E5AA8" stroke-width="0.55" stroke-dasharray="3.2 2.2">
      ${creaseLines.map(([[x1, y1], [x2, y2]]) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`).join('\n')}
    </g>`
    : '';

  const cutSvg = show.cut
    ? `<g id="layer-cut" fill="none" stroke="#D92B2B" stroke-width="0.72" stroke-linejoin="round">
      ${cutPolylines.map((pts) => `<path d="${pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${f(x)} ${f(y)}`).join(' ')}"/>`).join('\n')}
      ${lockSlits.map(([[x1, y1], [x2, y2]]) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`).join('')}
    </g>`
    : '';

  const dimsSvg = show.dims
    ? `<g id="layer-dimensions" font-family="'Noto Sans SC', monospace" font-size="4.2" fill="#2B2823">
      <!-- Horizontal top span callouts -->
      <line x1="${f(g.x1)}" y1="10" x2="${f(g.x5)}" y2="10" stroke="#2B2823" stroke-width="0.4"/>
      <line x1="${f(g.x1)}" y1="7" x2="${f(g.x1)}" y2="13" stroke="#2B2823" stroke-width="0.4"/>
      <line x1="${f(g.x5)}" y1="7" x2="${f(g.x5)}" y2="13" stroke="#2B2823" stroke-width="0.4"/>
      <text x="${f((g.x1 + g.x5) * 0.5)}" y="8.2" text-anchor="middle">展开总宽 ${f(g.x5 - g.x0)} mm (含15mm糊口 · 95×95×105mm 成品礼盒)</text>
      <!-- Vertical height callout -->
      <line x1="${f(g.x5 + 10)}" y1="${f(g.yBodyTop)}" x2="${f(g.x5 + 10)}" y2="${f(g.yBodyBot)}" stroke="#2B2823" stroke-width="0.4"/>
      <line x1="${f(g.x5 + 7)}" y1="${f(g.yBodyTop)}" x2="${f(g.x5 + 13)}" y2="${f(g.yBodyTop)}" stroke="#2B2823" stroke-width="0.4"/>
      <line x1="${f(g.x5 + 7)}" y1="${f(g.yBodyBot)}" x2="${f(g.x5 + 13)}" y2="${f(g.yBodyBot)}" stroke="#2B2823" stroke-width="0.4"/>
      <text x="${f(g.x5 + 14)}" y="${f((g.yBodyTop + g.yBodyBot) * 0.5)}" transform="rotate(90 ${f(g.x5 + 14)} ${f((g.yBodyTop + g.yBodyBot) * 0.5)})" text-anchor="middle">盒高 H=${g.H}mm</text>
      <!-- Panel Labels -->
      <text x="${f(g.x0 + g.glue * 0.5)}" y="${f(g.yBodyTop + g.H * 0.5)}" text-anchor="middle" font-size="3.6" fill="#666">糊口</text>
      <text x="${f(g.x1 + g.D * 0.5)}" y="${f(g.yBodyBot + 16)}" text-anchor="middle" font-size="3.8" fill="#555">左侧面 ${g.D}mm</text>
      <text x="${f(g.x2 + g.W * 0.5)}" y="${f(g.yBodyBot + 16)}" text-anchor="middle" font-size="3.8" fill="#555">主展示面 ${g.W}mm</text>
      <text x="${f(g.x3 + g.D * 0.5)}" y="${f(g.yBodyBot + 16)}" text-anchor="middle" font-size="3.8" fill="#555">右侧面 ${g.D}mm</text>
      <text x="${f(g.x4 + g.W * 0.5)}" y="${f(g.yBodyBot + 16)}" text-anchor="middle" font-size="3.8" fill="#555">背面 ${g.W}mm</text>
      <!-- Legend Footer -->
      <g transform="translate(${f(g.x0)}, ${f(g.sheetH - 8)})">
        <line x1="0" y1="-1.5" x2="12" y2="-1.5" stroke="#D92B2B" stroke-width="1.0"/>
        <text x="15" y="0" font-size="3.8">CUT 刀模裁切线</text>
        <line x1="58" y1="-1.5" x2="70" y2="-1.5" stroke="#1E5AA8" stroke-width="0.9" stroke-dasharray="3 2"/>
        <text x="73" y="0" font-size="3.8">CREASE 压痕折线</text>
        <line x1="118" y1="-1.5" x2="130" y2="-1.5" stroke="#C99A3B" stroke-width="1.0"/>
        <text x="133" y="0" font-size="3.8">FOIL 871C烫金版</text>
        <line x1="180" y1="-1.5" x2="192" y2="-1.5" stroke="#8C857B" stroke-width="0.8" stroke-dasharray="2.5 2"/>
        <text x="195" y="0" font-size="3.8">BLEED 3mm满版出血</text>
        <text x="${f(g.x5 - g.x0)}" y="0" text-anchor="end" font-size="3.8" fill="#666">1:1 MM 工业刀版 · ${id} · 南孔造物引擎直出</text>
      </g>
    </g>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${f(g.sheetW)}mm" height="${f(g.sheetH)}mm" viewBox="0 0 ${f(g.sheetW)} ${f(g.sheetH)}">
  <title>刀版图 1:1mm - ${id} (${archetype.name})</title>
  <rect width="${f(g.sheetW)}" height="${f(g.sheetH)}" fill="#FBF9F4"/>
  ${artworkSvg}
  ${foilSvg}
  ${bleedSvg}
  ${creaseSvg}
  ${cutSvg}
  ${dimsSvg}
</svg>`;
}

/**
 * Generates matching 1:1 mm AutoCAD DXF for die-making steel rule laser machines
 */
export function generateDielineDXF(pattern) {
  const g = computeBoxGeometry({ width: 95, depth: 95, height: 105 });
  const { cutPolylines, lockSlits, creaseLines, bleedBox } = buildDielineSegments(g);
  const dxf = new DXFWriter();
  const flipY = (y) => g.sheetH - y;

  for (const poly of cutPolylines) {
    dxf.addPolyline(poly.map(([x, y]) => [x, flipY(y)]), false, 'CUT');
  }
  for (const [[x1, y1], [x2, y2]] of lockSlits) {
    dxf.addLine(x1, flipY(y1), x2, flipY(y2), 'CUT');
  }
  for (const [[x1, y1], [x2, y2]] of creaseLines) {
    dxf.addLine(x1, flipY(y1), x2, flipY(y2), 'CREASE');
  }
  dxf.addPolyline(bleedBox.map(([x, y]) => [x, flipY(y)]), true, 'BLEED');

  // Add front panel foil stamping cartouche + lid medallion to FOIL layer
  dxf.addRect(g.x2 + g.W * 0.5 - 13, flipY(g.yBodyTop + g.H * 0.5 + 22), 26, 44, 'FOIL');
  dxf.addCircle(g.x2 + g.W * 0.5, flipY(g.yTopLid + g.D * 0.5), 14, 'FOIL');

  return {
    dxfText: dxf.toString(),
    stats: dxf.stats,
    dimensionsMm: { sheetW: g.sheetW, sheetH: g.sheetH, boxW: g.W, boxD: g.D, boxH: g.H }
  };
}
