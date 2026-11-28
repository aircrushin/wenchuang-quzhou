/**
 * 南孔造物 · 工厂级打样规格单 (Tech Pack) 与衢州在地供应链 BOM 成本引擎
 */

import { renderPatternSVG } from './pattern-engine.js';
import { generateDielineSVG } from './dieline-engine.js';

export function computeProductionBOM(pattern, qty = 500) {
  const { carrier, metrics } = pattern;
  const tiers = carrier.moqPricing;
  let tier = tiers[0];
  for (const t of tiers) {
    if (qty >= t.qty) tier = t;
  }
  const platePerUnit = tier.plateFee / Math.max(1, qty);
  const unitCost = tier.material + tier.process + tier.packaging + platePerUnit;
  const totalBudget = unitCost * qty;
  const grossMarginPct = ((tier.retail - unitCost) / tier.retail) * 100;

  return {
    qty,
    tier,
    plateFee: tier.plateFee,
    platePerUnit: Number(platePerUnit.toFixed(2)),
    materialUnit: tier.material,
    processUnit: tier.process,
    packagingUnit: tier.packaging,
    unitCost: Number(unitCost.toFixed(2)),
    totalBudget: Math.round(totalBudget),
    suggestedRetail: tier.retail,
    grossMarginPct: Number(grossMarginPct.toFixed(1)),
    leadTimeDays: qty <= 100 ? '7-10 工作日' : qty <= 500 ? '12-16 工作日' : '18-24 工作日',
    dfmPassed: metrics.strokePass
  };
}

export function buildTechPackJSON(pattern, stlMeta = null, dxfStats = null, narrative = null) {
  const bom100 = computeProductionBOM(pattern, 100);
  const bom500 = computeProductionBOM(pattern, 500);
  const bom2000 = computeProductionBOM(pattern, 2000);
  return {
    schema: 'quzhou-craft-techpack/v1',
    generatedAt: new Date().toISOString(),
    designId: pattern.id,
    culturalDNA: {
      primary: pattern.archetype.name,
      origin: pattern.archetype.origin,
      heritageTag: pattern.archetype.heritageTag,
      secondaryFusion: pattern.secondaryArchetype ? pattern.secondaryArchetype.name : null,
      fusionRatio: pattern.config.fusionRatio,
      palette: pattern.palette.name,
      pantones: pattern.palette.pantones
    },
    productSpec: {
      carrierId: pattern.carrier.id,
      carrierName: pattern.carrier.name,
      craftProcess: pattern.carrier.craftProcess,
      materialSpec: pattern.carrier.materialSpec,
      localSupplyChain: pattern.carrier.localSupplyChain,
      dimensionsMm: pattern.carrier.dimensionsMm
    },
    manufacturingMetrics: {
      ...pattern.metrics,
      dfmChecks: pattern.dfmChecks,
      cadEntities: dxfStats,
      reliefStl: stlMeta
    },
    culturalNarrative: narrative,
    costTiers: { moq100: bom100, moq500: bom500, moq2000: bom2000 }
  };
}

/**
 * Generates a print-ready A4 Factory Tech Pack HTML (directly convertible to PDF via Chrome headless)
 */
export function generateTechPackHTML(pattern, stlMeta = null, dxfStats = null, narrative = null) {
  const bom100 = computeProductionBOM(pattern, 100);
  const bom500 = computeProductionBOM(pattern, 500);
  const bom2000 = computeProductionBOM(pattern, 2000);
  const masterSvg = renderPatternSVG(pattern, { includeRegistration: true });
  const foilSvg = renderPatternSVG(pattern, { foilOnly: true });
  const dielineSvg = generateDielineSVG(pattern, {}, narrative);
  const escHtml = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8"/>
<title>工厂打样技术规格单 · ${pattern.id} · ${pattern.archetype.name}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif; color: #1D1B18; background: #FAF7F1; line-height: 1.5; font-size: 11px; }
  .page { width: 100%; max-width: 190mm; margin: 0 auto; background: #FFFDF8; padding: 14mm 12mm; border: 1px solid #DFD7C8; }
  .page-break { page-break-before: always; margin-top: 10mm; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1D1B18; padding-bottom: 10px; margin-bottom: 14px; }
  h1 { font-family: 'Noto Serif SC', 'SimSun', serif; font-size: 22px; font-weight: 700; letter-spacing: 1px; }
  .seal { background: #A93529; color: #FAF7F1; font-family: 'Noto Serif SC', serif; padding: 3px 8px; font-size: 11px; letter-spacing: 2px; border-radius: 2px; }
  .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; background: #F5EFE4; padding: 10px; border: 1px solid #E3DACB; }
  .meta-item label { display: block; font-size: 9px; color: #6E675C; text-transform: uppercase; letter-spacing: 0.6px; }
  .meta-item strong { font-size: 11.5px; color: #1D1B18; }
  .section-title { font-family: 'Noto Serif SC', serif; font-size: 13px; font-weight: 700; border-left: 3px solid #A93529; padding-left: 8px; margin: 14px 0 8px; }
  .two-col { display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 12px; align-items: start; }
  .art-frame { border: 1px solid #D9D0C1; background: #FAF8F3; padding: 8px; }
  .art-frame svg { width: 100%; height: auto; max-height: 82mm; display: block; }
  .caption { font-size: 9.5px; color: #666055; margin-top: 5px; display: flex; justify-content: space-between; }
  .swatches { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 8px; }
  .swatch { border: 1px solid #DDD4C5; padding: 6px; background: #FFF; }
  .swatch-color { height: 22px; border: 1px solid rgba(0,0,0,0.08); margin-bottom: 5px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 10.5px; }
  th, td { border: 1px solid #DDD4C5; padding: 6px 8px; text-align: left; }
  th { background: #F3EDE2; font-weight: 600; color: #2D2A25; }
  .badge-pass { color: #246845; font-weight: 700; }
  .badge-warn { color: #B4412A; font-weight: 700; }
  .dieline-wrap { border: 1px solid #D9D0C1; background: #FFF; padding: 6px; }
  .dieline-wrap svg { width: 100%; height: auto; display: block; }
  footer { margin-top: 14px; border-top: 1px solid #DDD4C5; padding-top: 7px; display: flex; justify-content: space-between; font-size: 9.5px; color: #706A60; }
</style>
</head>
<body>
  <div class="page">
    <header>
      <div>
        <div style="font-size:10px;color:#7D7466;letter-spacing:1.2px;">NAN-KONG CRAFT ENGINE · 衢州在地文化实体生产打样规格单</div>
        <h1>${pattern.archetype.name} · ${pattern.carrier.name}</h1>
      </div>
      <div style="text-align:right">
        <span class="seal">南孔造物</span>
        <div style="font-family:monospace;font-size:11px;margin-top:4px;font-weight:700;">${pattern.id}</div>
      </div>
    </header>

    <div class="meta-grid">
      <div class="meta-item"><label>文化出处 ORIGIN</label><strong>${pattern.archetype.origin}</strong></div>
      <div class="meta-item"><label>核心工艺 CRAFT</label><strong>${pattern.carrier.craftProcess}</strong></div>
      <div class="meta-item"><label>专色方案 PALETTE</label><strong>${pattern.palette.name} (${pattern.palette.pantones.length}色)</strong></div>
      <div class="meta-item"><label>在地供应链 SUPPLY</label><strong>${pattern.carrier.localSupplyChain}</strong></div>
    </div>

    <div class="section-title">一、视觉转译母体与烫金/专色分版校样</div>
    <div class="two-col">
      <div class="art-frame">
        ${masterSvg}
        <div class="caption"><span>1:1 矢量母体 (含十字套准与裁切标)</span><span>${pattern.physicalW.toFixed(1)} × ${pattern.physicalH.toFixed(1)} mm</span></div>
      </div>
      <div class="art-frame">
        ${foilSvg}
        <div class="caption"><span>独立专色分版：871C 烫金 / 激光重点雕刻版</span><span>覆盖率 ${pattern.metrics.foilCoveragePct}%</span></div>
      </div>
    </div>

    <div class="section-title">二、Pantone 工业专色与 CMYK 印染对照标准</div>
    <div class="swatches">
      ${pattern.palette.pantones
        .map(
          (p) => `<div class="swatch">
          <div class="swatch-color" style="background:${p.hex}"></div>
          <div style="font-weight:700;font-size:10px;">${p.role}</div>
          <div style="font-family:monospace;font-size:9.5px;color:#444;">${p.code}</div>
          <div style="font-family:monospace;font-size:9px;color:#777;">CMYK ${p.cmyk}</div>
        </div>`
        )
        .join('')}
    </div>

    <div class="section-title">三、DFM 可制造性自动审核报告 (Design For Manufacturing)</div>
    <table>
      <thead><tr><th>校验项</th><th>实测参数</th><th>判定</th><th>工厂产线说明</th></tr></thead>
      <tbody>
        ${pattern.dfmChecks
          .map(
            (c) => `<tr>
            <td><strong>${c.label}</strong></td>
            <td style="font-family:monospace">${c.value}</td>
            <td class="${c.status === 'pass' ? 'badge-pass' : 'badge-warn'}">${c.status === 'pass' ? '✓ PASS 通过' : '▲ 需调整'}</td>
            <td>${c.detail}</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <div class="section-title">四、阶梯量产 BOM 成本核算与商业定价模型 (RMB)</div>
    <table>
      <thead><tr><th>量产阶梯</th><th>制版/刀模费</th><th>单件材料</th><th>单件工艺</th><th>包装辅材</th><th>核算单件成本</th><th>建议零售价</th><th>毛利率</th><th>交期</th></tr></thead>
      <tbody>
        ${[bom100, bom500, bom2000]
          .map(
            (b) => `<tr>
            <td><strong>${b.qty} 件</strong></td>
            <td>¥${b.plateFee}</td>
            <td>¥${b.materialUnit.toFixed(1)}</td>
            <td>¥${b.processUnit.toFixed(1)}</td>
            <td>¥${b.packagingUnit.toFixed(1)}</td>
            <td><strong>¥${b.unitCost.toFixed(2)}</strong></td>
            <td>¥${b.suggestedRetail}</td>
            <td class="badge-pass">${b.grossMarginPct}%</td>
            <td>${b.leadTimeDays}</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
    <footer>
      <span>材质规格：${pattern.carrier.materialSpec}</span>
      <span>页码 1 / 2 · 南孔造物数字产线自动签发</span>
    </footer>
  </div>

  <div class="page page-break">
    <header>
      <div>
        <div style="font-size:10px;color:#7D7466;letter-spacing:1.2px;">PRODUCTION DIELINE & 3D RELIEF SPEC · 刀版展开与实体模型参数</div>
        <h1>1:1 毫米级精装礼盒刀版图 · ${pattern.id}</h1>
      </div>
      <div style="font-family:monospace;font-size:10.5px;text-align:right;">BOX 95×95×105mm · BLEED 3mm<br/>DXF + STL 同步配套交付</div>
    </header>

    <div class="dieline-wrap">
      ${dielineSvg}
    </div>

    <div class="section-title">五、配套实体生产文件清单与设备直连参数</div>
    <table>
      <thead><tr><th>交付文件</th><th>工业标准格式</th><th>适用产线设备</th><th>核心工程参数</th></tr></thead>
      <tbody>
        <tr><td><strong>母体矢量与专色分版</strong></td><td>SVG (mm比例分层)</td><td>Adobe Illustrator / 丝印制版 / 陶瓷花纸厂</td><td>${pattern.metrics.totalPaths} 条路径 · 线宽 ${pattern.config.strokeMm}mm · 300DPI无损缩放</td></tr>
        <tr><td><strong>激光/刀模 CAD 图纸</strong></td><td>AutoCAD R12 DXF</td><td>光纤激光切割机 / 激光刀模机 (LightBurn / RDWorks)</td><td>${dxfStats ? `CUT:${dxfStats.CUT || 0} / CREASE:${dxfStats.CREASE || 0} / ENGRAVE:${dxfStats.ENGRAVE || 0} / FOIL:${dxfStats.FOIL || 0}` : '已分离 CUT/CREASE/ENGRAVE/FOIL 工业图层'}</td></tr>
        <tr><td><strong>3D浮雕实体茶托/瓷模</strong></td><td>Binary STL (水密流形)</td><td>光固化SLA树脂打印 / 3轴CNC木雕 / 桌面FDM</td><td>${stlMeta ? `Ø90×${stlMeta.boundingBoxMm[2]}mm · ${stlMeta.triangleCount.toLocaleString()} 三角面 · 体积 ${stlMeta.volumeCm3}cm³ (PLA约${stlMeta.estimatedGramsPLA}g / 胡桃木约${stlMeta.estimatedGramsWalnut}g)` : 'Ø90×5.3mm 水密网格 · 浮雕高度 1.65mm'}</td></tr>
        <tr><td><strong>300DPI 印刷母图</strong></td><td>PNG (无损高分)</td><td>丝绸数码直喷印花 / 胶印打样</td><td>2400×2400px 级无缝母图 · Pantone专色校准</td></tr>
      </tbody>
    </table>

    <div class="section-title">六、文化叙事与转译说明 (供文创吊牌 / 礼盒内衬卡直接使用)</div>
    <div style="background:#F5EFE4;border:1px solid #E3DACB;padding:10px 12px;line-height:1.7;">
      <p><strong>【${pattern.archetype.name} · ${pattern.archetype.heritageTag}】</strong>${pattern.archetype.culturalStory}</p>
      <p style="margin-top:5px;color:#554F46;"><strong>视觉转译逻辑：</strong>${pattern.archetype.geometryGrammar.join('；')}。</p>
      ${
        narrative
          ? `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #D1C6B4;">
          <p><strong>定制礼盒主标 / 印章：</strong>${escHtml(narrative.cartoucheTitle)} · ${escHtml(narrative.cartoucheSubtitle)}（朱砂印：${escHtml(narrative.sealText)}）</p>
          <p style="margin-top:3px;"><strong>定制诗意题跋：</strong>「${escHtml(narrative.inscription)}」</p>
          <p style="margin-top:3px;color:#554F46;font-style:italic;"><strong>Bilingual Heritage Card：</strong>${escHtml(narrative.enHeritage)}</p>
          <p style="margin-top:3px;color:#246845;"><strong>商业转化卖点：</strong>${escHtml(narrative.marketingPitch)}</p>
        </div>`
          : ''
      }
    </div>

    <footer>
      <span>南孔圣地 · 衢州有礼 · AI 视觉转译与实体产线闭环示范工程</span>
      <span>页码 2 / 2 · ${pattern.id}</span>
    </footer>
  </div>
</body>
</html>`;
}
