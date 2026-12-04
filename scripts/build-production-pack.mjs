/**
 * 南孔造物 · 实体产线批量打包脚本 & 单文件工坊构建器
 * Generates complete factory-ready deliverables (SVG, DXF, Binary STL, TechPack HTML/JSON)
 * for all 5 Quzhou cultural archetypes AND bundles dist/quzhou-craft-studio.html.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { generatePattern, renderPatternSVG } from '../src/core/pattern-engine.js';
import { generateBrassBookmarkDXF, generatePatternDXF } from '../src/core/cad-dxf.js';
import { generateDielineSVG, generateDielineDXF } from '../src/core/dieline-engine.js';
import { generateReliefCoasterSTL } from '../src/core/relief-stl.js';
import { buildTechPackJSON, generateTechPackHTML } from '../src/core/techpack-bom.js';
import { buildFallbackSculptSpec } from '../src/core/ai-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const FLAGSHIP_COLLECTION = [
  {
    folder: '01-lanke-weiqi',
    archetypeId: 'lanke-weiqi',
    secondaryId: 'jianglang-yingbai',
    fusionRatio: 0.16,
    carrierId: 'scarf',
    paletteIndex: 0,
    density: 0.56,
    foilWeight: 0.65,
    strokeMm: 0.52,
    seed: 4092
  },
  {
    folder: '02-nankong-liqi',
    archetypeId: 'nankong-liqi',
    secondaryId: 'qianyuan-zhimai',
    fusionRatio: 0.14,
    carrierId: 'box',
    paletteIndex: 0,
    density: 0.54,
    foilWeight: 0.74,
    strokeMm: 0.50,
    seed: 5128
  },
  {
    folder: '03-longyou-shiyun',
    archetypeId: 'longyou-shiyun',
    secondaryId: 'lanke-weiqi',
    fusionRatio: 0.12,
    carrierId: 'bookmark',
    paletteIndex: 0,
    density: 0.60,
    foilWeight: 0.72,
    strokeMm: 0.54,
    seed: 6084
  },
  {
    folder: '04-jianglang-yingbai',
    archetypeId: 'jianglang-yingbai',
    secondaryId: 'qianyuan-zhimai',
    fusionRatio: 0.16,
    carrierId: 'cup',
    paletteIndex: 0,
    density: 0.55,
    foilWeight: 0.68,
    strokeMm: 0.52,
    seed: 7315
  },
  {
    folder: '05-qianyuan-zhimai',
    archetypeId: 'qianyuan-zhimai',
    secondaryId: 'nankong-liqi',
    fusionRatio: 0.15,
    carrierId: 'coaster',
    paletteIndex: 0,
    density: 0.58,
    foilWeight: 0.62,
    strokeMm: 0.58,
    seed: 8204
  }
];

function buildDeliverables() {
  const manifest = [];
  for (const spec of FLAGSHIP_COLLECTION) {
    const outDir = path.join(ROOT, 'deliverables', spec.folder);
    fs.mkdirSync(outDir, { recursive: true });

    const pattern = generatePattern(spec);
    const seamlessPattern = generatePattern({ ...spec, layoutMode: 'seamless' });

    // 1. Master layered SVG (mm-scaled, with registration & spot plates)
    const masterSvg = renderPatternSVG(pattern, { includeRegistration: true });
    const cleanSvg = renderPatternSVG(seamlessPattern, { includeRegistration: false });
    const foilSvg = renderPatternSVG(pattern, { foilOnly: true });
    fs.writeFileSync(path.join(outDir, `${pattern.id}-master-vector.svg`), masterSvg, 'utf8');
    fs.writeFileSync(path.join(outDir, `${pattern.id}-seamless-tile.svg`), cleanSvg, 'utf8');
    fs.writeFileSync(path.join(outDir, `${pattern.id}-foil-plate-871C.svg`), foilSvg, 'utf8');

    // 2. Real 1:1 mm Packaging Dieline (SVG + AutoCAD DXF)
    const dielineSvg = generateDielineSVG(seamlessPattern);
    const dielineDxf = generateDielineDXF(seamlessPattern);
    fs.writeFileSync(path.join(outDir, `${pattern.id}-giftbox-dieline.svg`), dielineSvg, 'utf8');
    fs.writeFileSync(path.join(outDir, `${pattern.id}-giftbox-dieline.dxf`), dielineDxf.dxfText, 'utf8');

    // 3. Real H62 Brass Laser Bookmark CAD DXF + Master Pattern DXF
    const bookmarkDxf = generateBrassBookmarkDXF(seamlessPattern);
    const patternDxf = generatePatternDXF(pattern);
    fs.writeFileSync(path.join(outDir, `${pattern.id}-brass-bookmark-laser.dxf`), bookmarkDxf.dxfText, 'utf8');
    fs.writeFileSync(path.join(outDir, `${pattern.id}-pattern-cad.dxf`), patternDxf.dxfText, 'utf8');

    // 4. Real Watertight 3D-Printable Relief Coaster Binary STL (Ø90mm × 5.3mm)
    const flagshipSculpt = buildFallbackSculptSpec(spec.archetypeId);
    const stl = generateReliefCoasterSTL(seamlessPattern, {
      radialRings: 72,
      angularSegs: 180,
      heightRes: 256,
      sculptSpec: flagshipSculpt
    });
    fs.writeFileSync(path.join(outDir, `${pattern.id}-relief-coaster-90mm.stl`), stl.stlBytes);

    // 5. Factory Tech Pack (HTML ready for A4 PDF + structured JSON BOM)
    const techPackHtml = generateTechPackHTML(pattern, stl.metadata, bookmarkDxf.stats);
    const techPackJson = buildTechPackJSON(pattern, stl.metadata, {
      bookmark: bookmarkDxf.stats,
      dieline: dielineDxf.stats
    });
    fs.writeFileSync(path.join(outDir, `${pattern.id}-factory-techpack.html`), techPackHtml, 'utf8');
    fs.writeFileSync(path.join(outDir, `${pattern.id}-techpack-bom.json`), JSON.stringify(techPackJson, null, 2), 'utf8');

    manifest.push({
      folder: spec.folder,
      designId: pattern.id,
      archetype: pattern.archetype.name,
      carrier: pattern.carrier.name,
      palette: pattern.palette.name,
      dfmPass: pattern.metrics.strokePass,
      vectorPaths: pattern.metrics.totalPaths,
      stlTriangles: stl.metadata.triangleCount,
      stlVolumeCm3: stl.metadata.volumeCm3,
      bookmarkCadEntities: bookmarkDxf.stats,
      dielineCadEntities: dielineDxf.stats
    });
    console.log(
      `[OK] ${spec.folder} (${pattern.id}) -> SVG + DXF(x3) + STL(${stl.metadata.triangleCount} tris, ${stl.metadata.volumeCm3}cm3) + TechPack`
    );
  }

  fs.writeFileSync(path.join(ROOT, 'deliverables', 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

/**
 * Bundles src/core/* + src/studio/* into a single zero-dependency standalone HTML file
 * so it runs offline via file:// double-click AND inside publish_artifact!
 */
function bundleStandaloneStudio() {
  const orderedFiles = [
    'src/core/quzhou-dna.js',
    'src/core/ai-engine.js',
    'src/core/pattern-engine.js',
    'src/core/cad-dxf.js',
    'src/core/dieline-engine.js',
    'src/core/relief-stl.js',
    'src/core/techpack-bom.js',
    'src/studio/renderer3d.js',
    'src/studio/app.js'
  ];

  const strippedModules = orderedFiles.map((rel) => {
    let src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    // Remove ES import lines
    src = src.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
    // Remove export keywords while preserving declarations
    src = src.replace(/^export\s+(?=(async\s+function|const|let|var|function|class)\b)/gm, '');
    return `/* ===== MODULE: ${rel} ===== */\n${src.trim()}`;
  });

  const css = fs.readFileSync(path.join(ROOT, 'src/studio/styles.css'), 'utf8');
  let html = fs.readFileSync(path.join(ROOT, 'src/studio/index.html'), 'utf8');

  const buildTimeApiKey = process.env.OPENROUTER_API_KEY?.trim() || '';
  const runtimeConfig = `<script>window.__NANKONG_OPENROUTER_API_KEY__=${JSON.stringify(buildTimeApiKey)};</script>`;
  html = html.replace('</head>', `${runtimeConfig}\n</head>`);

  html = html.replace('<link rel="stylesheet" href="./styles.css"/>', `<style>\n${css}\n</style>`);
  html = html.replace(
    '<script type="module" src="./app.js"></script>',
    `<script>\n(() => {\n'use strict';\n${strippedModules.join('\n\n')}\n})();\n</script>`
  );

  const outPath = path.join(ROOT, 'dist', 'quzhou-craft-studio.html');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`[OK] Bundled standalone studio -> dist/quzhou-craft-studio.html (${kb} KB)`);
}

buildDeliverables();
bundleStandaloneStudio();
