/**
 * 南孔造物工坊 · 交互式前端主控引擎 (Visual Translation -> 3D Product -> CAD/STL/BOM)
 */

import { QUZHOU_ARCHETYPES, PHYSICAL_CARRIERS, CURATED_PROMPTS, translateCulturalBrief } from '../core/quzhou-dna.js';
import { generatePattern, renderPatternSVG } from '../core/pattern-engine.js';
import { generateBrassBookmarkDXF, generatePatternDXF } from '../core/cad-dxf.js';
import { generateDielineSVG, generateDielineDXF } from '../core/dieline-engine.js';
import { buildReliefHeightfield, generateReliefCoasterSTL } from '../core/relief-stl.js';
import { computeProductionBOM, generateTechPackHTML } from '../core/techpack-bom.js';
import { QuzhouProduct3DViewer, rasterizePatternTextures } from './renderer3d.js';
import {
  AI_MODELS,
  CURATED_SCULPT_PROMPTS,
  loadAIConfig,
  saveAIConfig,
  testOpenRouterConnection,
  buildFallbackNarrative,
  compileCulturalBriefWithAI,
  diagnoseAndRepairDFMWithAI,
  generateCulturalNarrativeWithAI,
  generateReliefSculptWithAI
} from '../core/ai-engine.js';

const state = {
  stage: 'product3d', // 'pattern' | 'product3d' | 'dieline' | 'techpack'
  archetypeId: 'lanke-weiqi',
  secondaryId: 'jianglang-yingbai',
  fusionRatio: 0.22,
  carrierId: 'cup',
  paletteIndex: 0,
  density: 0.56,
  foilWeight: 0.62,
  strokeMm: 0.52,
  seed: 4092,
  // Stage-specific view options
  patternTiled: false,
  patternPlate: 'all',
  patternRegMarks: false,
  cadMode: 'box-dieline', // 'box-dieline' | 'brass-bookmark'
  dielineLayers: { artwork: true, foil: true, cut: true, crease: true, bleed: true, dims: true },
  bomQty: 500,
  rationale: null,
  narrative: null,
  aiConfig: loadAIConfig(),
  aiEngineMeta: null,
  aiRepairReport: null,
  refImageDataUrl: null,
  refImageName: '',
  busyTranslate: false,
  busyRepair: false,
  busyNarrative: false,
  busySculpt: false,
  customSculpt: null,
  pattern: null
};

let viewer3d = null;
let toastTimer = null;

function escText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function compressImageToDataUrl(file, maxDim = 768) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('解析图片失败'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function updateAIBadgeUI() {
  const dot = document.getElementById('ai-dot');
  const label = document.getElementById('ai-pill-label');
  const badge = document.getElementById('ai-mode-badge');
  const hasKey = Boolean(state.aiConfig.apiKey);
  if (dot) dot.classList.toggle('online', hasKey);
  if (label) {
    const shortModel = (state.aiConfig.model || AI_MODELS[0].id).split('/').pop();
    label.textContent = hasKey ? `OpenRouter · ${shortModel}` : 'OpenRouter 未配置';
  }
  if (badge) {
    if (state.aiEngineMeta?.engineMode === 'openrouter') {
      const sec = ((state.aiEngineMeta.latencyMs || 0) / 1000).toFixed(1);
      badge.textContent = `AI · ${state.aiEngineMeta.usedVision ? '多模态识图' : 'LLM'} (${sec}s)`;
    } else {
      badge.textContent = hasKey ? 'OPENROUTER READY' : 'LOCAL FALLBACK';
    }
  }
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Renders an engineering blueprint SVG preview of the 42x132mm Brass Bookmark CAD */
function renderBookmarkCadSVG(pattern, vis) {
  const bw = 42, bh = 132, pad = 18;
  const vbW = bw + pad * 2 + 54;
  const vbH = bh + pad * 2;
  const ox = pad, oy = pad;
  const winX = ox + 4.2, winY = oy + 26, winW = bw - 8.4, winH = 90;
  const scaleX = (winW - 3.6) / pattern.width;
  const tileH = pattern.height * scaleX;

  const drawPaths = (items, color) => {
    let out = '';
    const reps = Math.ceil((winH - 3.6) / tileH);
    for (let r = 0; r < reps; r++) {
      const yOff = winY + 1.8 + r * tileH;
      for (const item of items) {
        if (item.type === 'circle') {
          out += `<circle cx="${(winX + 1.8 + item.cx * scaleX).toFixed(2)}" cy="${(yOff + item.cy * scaleX).toFixed(2)}" r="${(item.r * scaleX).toFixed(2)}" fill="none" stroke="${color}" stroke-width="0.38"/>`;
        } else if (item.type === 'polyline' || item.type === 'polygon') {
          const dClean = item.points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${(winX + 1.8 + x * scaleX).toFixed(2)} ${(yOff + y * scaleX).toFixed(2)}`).join(' ') + (item.type === 'polygon' ? ' Z' : '');
          out += `<path d="${dClean}" fill="none" stroke="${color}" stroke-width="0.38"/>`;
        }
      }
    }
    return out;
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" style="max-height:66vh">
    <defs>
      <clipPath id="bm-clip"><rect x="${winX + 1.8}" y="${winY + 1.8}" width="${winW - 3.6}" height="${winH - 3.6}"/></clipPath>
    </defs>
    <rect width="${vbW}" height="${vbH}" fill="#FAF7F0"/>
    ${vis.artwork ? `<path d="M ${ox} ${oy + 21} A 21 21 0 0 1 ${ox + bw} ${oy + 21} L ${ox + bw} ${oy + bh - 4.5} Q ${ox + bw} ${oy + bh} ${ox + bw - 4.5} ${oy + bh} L ${ox + 4.5} ${oy + bh} Q ${ox} ${oy + bh} ${ox} ${oy + bh - 4.5} Z" fill="#E8D5A7" fill-opacity="0.38"/>` : ''}
    <g clip-path="url(#bm-clip)">
      ${vis.artwork ? drawPaths(pattern.layers.primary, '#237A4B') : ''}
      ${vis.foil ? drawPaths(pattern.layers.foil, '#B6892C') : ''}
    </g>
    <rect x="${winX}" y="${winY}" width="${winW}" height="${winH}" fill="none" stroke="#237A4B" stroke-width="0.55"/>
    <rect x="${winX + 1.4}" y="${winY + 1.4}" width="${winW - 2.8}" height="${winH - 2.8}" fill="none" stroke="#B6892C" stroke-width="0.45"/>
    <rect x="${ox + bw * 0.5 - 5.5}" y="${oy + bh - 13}" width="11" height="8.2" fill="none" stroke="#237A4B" stroke-width="0.45"/>
    <text x="${ox + bw * 0.5}" y="${oy + bh - 7.8}" text-anchor="middle" font-size="3.2" font-family="'Noto Serif SC', serif" fill="#237A4B">南孔</text>
    ${vis.cut ? `<path d="M ${ox} ${oy + 21} A 21 21 0 0 1 ${ox + bw} ${oy + 21} L ${ox + bw} ${oy + bh - 4.5} Q ${ox + bw} ${oy + bh} ${ox + bw - 4.5} ${oy + bh} L ${ox + 4.5} ${oy + bh} Q ${ox} ${oy + bh} ${ox} ${oy + bh - 4.5} Z" fill="none" stroke="#D92B2B" stroke-width="0.8"/>
    <circle cx="${ox + bw * 0.5}" cy="${oy + 12.5}" r="2.1" fill="#FAF7F0" stroke="#D92B2B" stroke-width="0.7"/>` : ''}
    ${vis.foil ? `<circle cx="${ox + bw * 0.5}" cy="${oy + 12.5}" r="4.2" fill="none" stroke="#B6892C" stroke-width="0.5"/>` : ''}
    ${vis.dims ? `<g font-family="monospace" font-size="3.4" fill="#332F2A">
      <line x1="${ox}" y1="10" x2="${ox + bw}" y2="10" stroke="#332F2A" stroke-width="0.4"/>
      <text x="${ox + bw * 0.5}" y="8.2" text-anchor="middle">W = 42.0 mm</text>
      <line x1="${ox + bw + 8}" y1="${oy}" x2="${ox + bw + 8}" y2="${oy + bh}" stroke="#332F2A" stroke-width="0.4"/>
      <text x="${ox + bw + 12}" y="${oy + bh * 0.5}">H = 132.0 mm</text>
      <text x="${ox + bw + 12}" y="${oy + 14}" fill="#D92B2B">● Ø4.2mm 流苏穿孔 (CUT)</text>
      <text x="${ox + bw + 12}" y="${oy + 28}" fill="#237A4B">■ 0.25mm 半蚀刻区 (ENGRAVE)</text>
      <text x="${ox + bw + 12}" y="${oy + 38}" fill="#B6892C">■ 抛光亮金浮脊 (FOIL)</text>
      <text x="${ox + bw + 12}" y="${oy + 52}" fill="#555">材质：0.8mm H62拉丝黄铜</text>
      <text x="${ox + bw + 12}" y="${oy + 60}" fill="#555">公差：±0.05mm 光纤激光</text>
      <text x="${ox + bw + 12}" y="${oy + 68}" fill="#555">最小连桥：≥3.2mm 防折弯</text>
    </g>` : ''}
  </svg>`;
}

function recomputePattern() {
  state.pattern = generatePattern({
    archetypeId: state.archetypeId,
    secondaryId: state.secondaryId,
    fusionRatio: state.fusionRatio,
    carrierId: state.carrierId,
    paletteIndex: state.paletteIndex,
    density: state.density,
    foilWeight: state.foilWeight,
    strokeMm: state.strokeMm,
    seed: state.seed
  });
  state.pattern.customSculpt = state.customSculpt;
}

function renderLeftRail() {
  const arch = QUZHOU_ARCHETYPES[state.archetypeId];
  // Presets
  const presetWrap = document.getElementById('preset-chips');
  presetWrap.innerHTML = CURATED_PROMPTS.map(
    (p, i) => `<button class="chip-btn" data-preset="${i}">${p.label}</button>`
  ).join('');
  presetWrap.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.preset);
      const input = document.getElementById('brief-input');
      input.value = CURATED_PROMPTS[idx].text;
      runSemanticTranslation(CURATED_PROMPTS[idx].text);
    };
  });

  // Rationale chain
  const ratEl = document.getElementById('rationale-box');
  if (state.rationale) {
    ratEl.style.display = 'flex';
    const metaLine = state.aiEngineMeta?.engineMode === 'openrouter'
      ? `<div class="repair-meta">模型：${escText(state.aiEngineMeta.engineModel)} · ${((state.aiEngineMeta.latencyMs || 0) / 1000).toFixed(1)}s${state.aiEngineMeta.usedVision ? ' · 已融合参考图视觉' : ''}</div>`
      : state.aiEngineMeta?.engineNote
        ? `<div class="repair-meta">${escText(state.aiEngineMeta.engineNote)}</div>`
        : '';
    ratEl.innerHTML = state.rationale
      .map((r) => `<div class="rationale-step"><strong>${escText(r.stage)}</strong>${escText(r.summary)}</div>`)
      .join('') + metaLine;
  } else {
    ratEl.style.display = 'none';
  }

  // AI Custom Narrative Card (synced to Dieline SVG & A4 TechPack)
  const nar = state.narrative || buildFallbackNarrative(state.archetypeId, state.carrierId);
  const narEl = document.getElementById('narrative-card');
  if (narEl) {
    narEl.innerHTML = `
      <div class="narrative-head">
        <strong>${escText(nar.cartoucheTitle)} · ${escText(nar.cartoucheSubtitle)}</strong>
        <span class="narrative-seal">${escText(nar.sealText)}</span>
      </div>
      <div class="narrative-poem">「${escText(nar.inscription)}」</div>
      <div class="narrative-en">${escText(nar.enHeritage)}</div>
      <div class="narrative-pitch">卖点：${escText(nar.marketingPitch)}</div>
      <div class="repair-meta">已实时同步至 1:1mm 礼盒刀模与 A4 工厂打样单${nar.source === 'openrouter' ? ' · OpenRouter AI 生成' : ' · 本地默认'}</div>
    `;
  }

  // 5 Cultural Archetypes
  const listEl = document.getElementById('archetype-list');
  listEl.innerHTML = Object.values(QUZHOU_ARCHETYPES)
    .map((a) => {
      const p = a.palettes[0];
      return `<button class="arch-item ${a.id === state.archetypeId ? 'active' : ''}" data-arch="${a.id}">
        <div>
          <div class="arch-name">${a.name}</div>
          <div class="arch-sub">${a.subtitle}</div>
        </div>
        <div class="arch-dots">
          <i style="background:${p.bg}"></i>
          <i style="background:${p.primary}"></i>
          <i style="background:${p.secondary}"></i>
          <i style="background:${p.accent}"></i>
        </div>
      </button>`;
    })
    .join('');
  listEl.querySelectorAll('[data-arch]').forEach((btn) => {
    btn.onclick = () => {
      state.archetypeId = btn.dataset.arch;
      state.paletteIndex = 0;
      state.narrative = buildFallbackNarrative(state.archetypeId, state.carrierId);
      state.aiRepairReport = null;
      updateAll();
    };
  });

  document.getElementById('story-note').innerHTML =
    `<strong>${arch.heritageTag}</strong><br/>${arch.culturalStory}`;

  // Palettes & Pantones
  const palToggle = document.getElementById('palette-toggle');
  palToggle.innerHTML = arch.palettes
    .map(
      (p, idx) => `<button class="pal-btn ${idx === state.paletteIndex ? 'active' : ''}" data-pal="${idx}">
        <div>${p.name}</div>
        <div class="pal-bars">
          <span style="background:${p.bg}"></span>
          <span style="background:${p.primary}"></span>
          <span style="background:${p.secondary}"></span>
          <span style="background:${p.accent}"></span>
        </div>
      </button>`
    )
    .join('');
  palToggle.querySelectorAll('[data-pal]').forEach((btn) => {
    btn.onclick = () => {
      state.paletteIndex = Number(btn.dataset.pal);
      updateAll();
    };
  });

  const activePal = state.pattern.palette;
  document.getElementById('pantone-list').innerHTML = activePal.pantones
    .map(
      (pt) => `<div class="pantone-chip">
        <div class="swatch-bar" style="background:${pt.hex}"></div>
        <div>${pt.role.split(' / ')[1] || pt.role}</div>
        <code>${pt.code.replace('PANTONE ', 'PMS ')}</code>
      </div>`
    )
    .join('');
}

function renderRightRail() {
  // Carriers
  const carrierEl = document.getElementById('carrier-grid');
  carrierEl.innerHTML = Object.values(PHYSICAL_CARRIERS)
    .map(
      (c) => `<button class="carrier-btn ${c.id === state.carrierId ? 'active' : ''}" data-carrier="${c.id}">
        <span>${c.shortName}</span>
        <small>≥${c.constraints.minStrokeMm}mm</small>
      </button>`
    )
    .join('');
  carrierEl.querySelectorAll('[data-carrier]').forEach((btn) => {
    btn.onclick = () => {
      state.carrierId = btn.dataset.carrier;
      if (state.carrierId === 'bookmark') state.cadMode = 'brass-bookmark';
      else if (state.carrierId === 'box') state.cadMode = 'box-dieline';
      updateAll();
    };
  });

  // Secondary fusion select
  const secSel = document.getElementById('secondary-select');
  secSel.innerHTML = Object.values(QUZHOU_ARCHETYPES)
    .map((a) => `<option value="${a.id}" ${a.id === state.secondaryId ? 'selected' : ''}>${a.name} (${a.code})</option>`)
    .join('');

  // Sync slider values & readouts
  document.getElementById('val-fusion').textContent = `${Math.round(state.fusionRatio * 100)}%`;
  document.getElementById('slider-fusion').value = state.fusionRatio;
  document.getElementById('val-density').textContent = `${Math.round(state.density * 100)}%`;
  document.getElementById('slider-density').value = state.density;
  document.getElementById('val-foil').textContent = `${Math.round(state.foilWeight * 100)}%`;
  document.getElementById('slider-foil').value = state.foilWeight;
  document.getElementById('val-stroke').textContent = `${state.strokeMm.toFixed(2)} mm`;
  document.getElementById('slider-stroke').value = state.strokeMm;
  document.getElementById('val-seed').textContent = `#${state.seed}`;

  // Live DFM mini audit
  document.getElementById('dfm-mini').innerHTML = state.pattern.dfmChecks
    .map(
      (c) => `<div class="dfm-row">
        <span>${c.label.split(' ')[0]}</span>
        <span class="${c.status === 'pass' ? 'status-pass' : 'status-warn'}">${c.value} ${c.status === 'pass' ? '✓' : '▲'}</span>
      </div>`
    )
    .join('');

  // AI DFM Repair button & report
  const repairBtn = document.getElementById('btn-ai-repair');
  const hasWarn = state.pattern.dfmChecks.some((c) => c.status !== 'pass');
  if (repairBtn) {
    repairBtn.classList.toggle('urgent', hasWarn);
    repairBtn.disabled = state.busyRepair;
    repairBtn.textContent = state.busyRepair
      ? 'AI 工艺 Agent 正在诊断与闭环修复...'
      : hasWarn
        ? '▲ 检测到公差预警 · AI 一键闭环自修复'
        : 'AI 诊断工艺公差与成本优化';
  }
  const repairBox = document.getElementById('ai-repair-box');
  if (repairBox) {
    if (state.aiRepairReport) {
      const rep = state.aiRepairReport;
      repairBox.style.display = 'flex';
      repairBox.innerHTML = `
        <div><strong>AI 工程诊断：</strong>${escText(rep.diagnosis)}</div>
        <ul>${rep.actions.map((a) => `<li>${escText(a)}</li>`).join('')}</ul>
        <div style="color:var(--pass);font-weight:600;">${escText(rep.expectedOutcome)}</div>
        <div class="repair-meta">${rep.engineMode === 'openrouter' ? `OpenRouter · ${escText(rep.engineModel)} · ${((rep.latencyMs || 0) / 1000).toFixed(1)}s` : escText(rep.engineNote || '本地规则修复')}</div>
      `;
    } else {
      repairBox.style.display = 'none';
    }
  }

  // AI 2.5D Sculptural Relief Presets & Heightfield Preview
  const sculptPresetsEl = document.getElementById('sculpt-presets');
  if (sculptPresetsEl && !sculptPresetsEl.dataset.bound) {
    sculptPresetsEl.dataset.bound = '1';
    sculptPresetsEl.innerHTML = CURATED_SCULPT_PROMPTS.map(
      (p, i) => `<button class="chip-btn" data-sp="${i}">${p.label}</button>`
    ).join('');
    sculptPresetsEl.querySelectorAll('[data-sp]').forEach((btn) => {
      btn.onclick = () => {
        const item = CURATED_SCULPT_PROMPTS[Number(btn.dataset.sp)];
        const inp = document.getElementById('sculpt-input');
        if (inp) inp.value = item.text;
        runSculptGeneration(item.text);
      };
    });
  }

  const sculptBtn = document.getElementById('btn-gen-sculpt');
  if (sculptBtn) {
    sculptBtn.disabled = state.busySculpt;
    sculptBtn.textContent = state.busySculpt ? 'AI 正在雕刻 2.5D 高度场...' : 'AI 生成具象浮雕并映射 3D';
  }

  const sculptCard = document.getElementById('sculpt-preview-card');
  if (sculptCard) {
    if (state.customSculpt) {
      sculptCard.style.display = 'flex';
      const sc = state.customSculpt;
      const infoEl = document.getElementById('sculpt-info');
      if (infoEl) {
        infoEl.innerHTML = `
          <strong>${escText(sc.title)}</strong>
          <div>${escText(sc.summary)}</div>
          <div class="repair-meta">浮雕高 ${sc.reliefMm}mm · ${sc.primitives.length}图元 · ≥0.55mm公差 · ${sc.engineMode === 'openrouter' ? `OpenRouter ${((sc.latencyMs || 0) / 1000).toFixed(1)}s` : '本地母体'}</div>
        `;
      }
      renderSculptHeightCanvas(state.pattern, sc);
    } else {
      sculptCard.style.display = 'none';
    }
  }
}

function renderSculptHeightCanvas(pattern, sculptSpec) {
  const canvas = document.getElementById('sculpt-height-canvas');
  if (!canvas || !pattern) return;
  const res = 128;
  const hf = buildReliefHeightfield(pattern, res, sculptSpec);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(res, res);
  for (let y = 0; y < res; y++) {
    for (let x = 0; x < res; x++) {
      const dx = (x / (res - 1)) * 2 - 1;
      const dy = (y / (res - 1)) * 2 - 1;
      const r = Math.hypot(dx, dy);
      const idx = (y * res + x) * 4;
      if (r > 0.98) {
        img.data[idx] = 29; img.data[idx + 1] = 27; img.data[idx + 2] = 24; img.data[idx + 3] = 255;
        continue;
      }
      const h = r > 0.9 ? 0.92 : hf[y * res + x];
      // Warm bronze-gold topographic relief shading
      img.data[idx] = Math.round(32 + h * 212);
      img.data[idx + 1] = Math.round(28 + h * 176);
      img.data[idx + 2] = Math.round(24 + h * 96);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function renderStage() {
  const toolbar = document.getElementById('stage-toolbar');
  const viewport = document.getElementById('stage-viewport');
  const pat = state.pattern;

  // Update top masthead state
  document.querySelectorAll('.stage-btn').forEach((b) => b.classList.toggle('active', b.dataset.stage === state.stage));
  document.getElementById('design-code').textContent = pat.id;
  const dot = document.getElementById('dfm-dot');
  dot.classList.toggle('warn', !pat.metrics.strokePass);
  document.getElementById('dfm-label').textContent = pat.metrics.strokePass ? 'DFM PASS' : '线宽预警';

  if (state.stage !== 'product3d' && viewer3d) {
    viewer3d.stop();
    viewer3d = null;
  }

  if (state.stage === 'pattern') {
    toolbar.innerHTML = `
      <div class="toolbar-group">
        <button class="tool-pill ${!state.patternTiled ? 'active' : ''}" data-tile="0">单体母体 1:1</button>
        <button class="tool-pill ${state.patternTiled ? 'active' : ''}" data-tile="1">四方连续无缝 2×2</button>
        <button class="tool-pill ${state.patternRegMarks ? 'active' : ''}" id="btn-reg">十字套准标线</button>
      </div>
      <div class="toolbar-group">
        <span style="font-size:11px;color:var(--ink-soft)">专色分版:</span>
        ${['all', 'primary', 'secondary', 'foil']
          .map((pf) => {
            const names = { all: '全色合版', primary: '主纹专色', secondary: '辅纹肌理', foil: '871C烫金版' };
            return `<button class="tool-pill ${state.patternPlate === pf ? 'active' : ''}" data-plate="${pf}">${names[pf]}</button>`;
          })
          .join('')}
      </div>`;

    const svgStr = renderPatternSVG(pat, {
      includeRegistration: state.patternRegMarks && !state.patternTiled,
      plateFilter: state.patternPlate,
      foilOnly: state.patternPlate === 'foil'
    });

    viewport.innerHTML = `
      <div class="pattern-frame">
        ${
          state.patternTiled
            ? `<div class="pattern-tile-grid">${svgStr}${svgStr}${svgStr}${svgStr}</div>`
            : `<div class="pattern-svg-box">${svgStr}</div>`
        }
        <div class="pattern-caption">
          <span>${pat.archetype.name} · ${pat.layoutMode.toUpperCase()} · ${pat.physicalW.toFixed(1)}×${pat.physicalH.toFixed(1)}mm</span>
          <span>${pat.metrics.totalPaths} 矢量路径 · 油墨覆盖 ${pat.metrics.inkCoveragePct}%</span>
        </div>
      </div>`;

    toolbar.querySelectorAll('[data-tile]').forEach((b) => {
      b.onclick = () => { state.patternTiled = b.dataset.tile === '1'; renderStage(); };
    });
    toolbar.querySelectorAll('[data-plate]').forEach((b) => {
      b.onclick = () => { state.patternPlate = b.dataset.plate; renderStage(); };
    });
    document.getElementById('btn-reg').onclick = () => { state.patternRegMarks = !state.patternRegMarks; renderStage(); };
  } else if (state.stage === 'product3d') {
    toolbar.innerHTML = `
      <div class="toolbar-group">
        ${Object.values(PHYSICAL_CARRIERS)
          .map((c) => `<button class="tool-pill ${c.id === state.carrierId ? 'active' : ''}" data-c3d="${c.id}">${c.shortName}</button>`)
          .join('')}
      </div>
      <div class="toolbar-group">
        <button class="tool-pill active" id="btn-spin">自动展示旋转</button>
        <button class="tool-pill" id="btn-reset-cam">重置视角</button>
      </div>`;

    viewport.innerHTML = `
      <div class="studio3d-wrap">
        <canvas class="studio3d-canvas" id="canvas3d"></canvas>
        <div class="studio3d-hint">拖拽 360° 审视实物光泽 · 滚轮缩放 · 实时映射当前纹样与871C烫金层</div>
        <div class="studio3d-overlay">
          <h3>${pat.archetype.name} × ${pat.carrier.name}</h3>
          <p>${pat.carrier.craftProcess}<br/><span style="color:var(--ink-soft)">在地供应链：${pat.carrier.localSupplyChain}</span></p>
        </div>
      </div>`;

    const canvas = document.getElementById('canvas3d');
    viewer3d = new QuzhouProduct3DViewer(canvas);
    viewer3d.updatePattern(pat);
    viewer3d.start();

    toolbar.querySelectorAll('[data-c3d]').forEach((b) => {
      b.onclick = () => { state.carrierId = b.dataset.c3d; updateAll(); };
    });
    const spinBtn = document.getElementById('btn-spin');
    spinBtn.onclick = () => {
      viewer3d.autoRotate = !viewer3d.autoRotate;
      spinBtn.classList.toggle('active', viewer3d.autoRotate);
    };
    document.getElementById('btn-reset-cam').onclick = () => {
      viewer3d.rotY = 0.55;
      viewer3d.rotX = state.carrierId === 'scarf' || state.carrierId === 'coaster' ? 0.72 : 0.34;
      viewer3d.zoom = 3.15;
      viewer3d.renderFrame();
    };
  } else if (state.stage === 'dieline') {
    const layerLabels = { artwork: '印艺底图', foil: '871C烫金版', cut: 'CUT裁切刀模', crease: 'CREASE压痕', bleed: '3mm出血', dims: '毫米标注' };
    toolbar.innerHTML = `
      <div class="toolbar-group">
        <button class="tool-pill ${state.cadMode === 'box-dieline' ? 'active' : ''}" data-cad="box-dieline">精装礼盒刀版 (95×95×105mm)</button>
        <button class="tool-pill ${state.cadMode === 'brass-bookmark' ? 'active' : ''}" data-cad="brass-bookmark">H62黄铜书签激光CAD (42×132mm)</button>
      </div>
      <div class="toolbar-group">
        ${Object.entries(layerLabels)
          .map(([k, lbl]) => `<button class="tool-pill ${state.dielineLayers[k] ? 'active' : ''}" data-layer="${k}">${lbl}</button>`)
          .join('')}
      </div>`;

    const svgContent =
      state.cadMode === 'box-dieline'
        ? generateDielineSVG(pat, state.dielineLayers, state.narrative)
        : renderBookmarkCadSVG(pat, state.dielineLayers);

    viewport.innerHTML = `<div class="dieline-stage">${svgContent}</div>`;

    toolbar.querySelectorAll('[data-cad]').forEach((b) => {
      b.onclick = () => { state.cadMode = b.dataset.cad; renderStage(); };
    });
    toolbar.querySelectorAll('[data-layer]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.layer;
        state.dielineLayers[k] = !state.dielineLayers[k];
        renderStage();
      };
    });
  } else if (state.stage === 'techpack') {
    const bom = computeProductionBOM(pat, state.bomQty);
    toolbar.innerHTML = `
      <div class="toolbar-group">
        <span style="font-size:12px;font-weight:600;">试产/量产起订量 (MOQ)：</span>
        <input type="range" id="bom-qty-slider" min="100" max="3000" step="100" value="${state.bomQty}" style="width:180px"/>
        <strong style="font-family:var(--font-mono)">${state.bomQty} 件</strong>
      </div>
      <div class="toolbar-group">
        <button class="tool-pill active" id="btn-open-print">导出/打印 A4 工厂打样单</button>
      </div>`;

    viewport.innerHTML = `
      <div class="techpack-view">
        <div style="display:flex;justify-content:space-between;align-items:flex-end;">
          <div>
            <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--ink-soft)">FACTORY TECH PACK & SUPPLY CHAIN BOM</div>
            <h2 style="font-family:var(--font-serif);font-size:20px;">${pat.archetype.name} · ${pat.carrier.name}</h2>
          </div>
          <div style="text-align:right;font-family:var(--font-mono);font-size:11px;">${pat.id}<br/>预计交期：${bom.leadTimeDays}</div>
        </div>
        <div class="bom-hero">
          <div class="bom-metric"><label>综合核算单件成本</label><strong>¥${bom.unitCost.toFixed(2)}</strong></div>
          <div class="bom-metric"><label>整批生产总预算 (${bom.qty}件)</label><strong>¥${bom.totalBudget.toLocaleString()}</strong></div>
          <div class="bom-metric"><label>建议文创零售价</label><strong>¥${bom.suggestedRetail}</strong></div>
          <div class="bom-metric"><label>预估商业毛利率</label><strong style="color:var(--pass)">${bom.grossMarginPct}%</strong></div>
        </div>
        <div>
          <h3 style="font-family:var(--font-serif);font-size:13.5px;margin-bottom:6px;">一、DFM 可制造性自动审核明细</h3>
          <table class="bom-table">
            <thead><tr><th>工程校验项</th><th>当前实测</th><th>状态</th><th>工厂落地说明</th></tr></thead>
            <tbody>
              ${pat.dfmChecks
                .map(
                  (c) => `<tr><td>${c.label}</td><td style="font-family:var(--font-mono)">${c.value}</td><td class="${c.status === 'pass' ? 'status-pass' : 'status-warn'}">${c.status === 'pass' ? '✓ PASS' : '▲ WARN'}</td><td>${c.detail}</td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <div>
          <h3 style="font-family:var(--font-serif);font-size:13.5px;margin-bottom:6px;">二、单件成本拆解与衢州在地供应链匹配</h3>
          <table class="bom-table">
            <thead><tr><th>成本科目</th><th>单件分摊 (RMB)</th><th>工艺材质与供应链规格</th></tr></thead>
            <tbody>
              <tr><td>主体原材料</td><td style="font-family:var(--font-mono)">¥${bom.materialUnit.toFixed(2)}</td><td>${pat.carrier.materialSpec}</td></tr>
              <tr><td>核心工艺加工</td><td style="font-family:var(--font-mono)">¥${bom.processUnit.toFixed(2)}</td><td>${pat.carrier.craftProcess}</td></tr>
              <tr><td>礼盒包装辅材</td><td style="font-family:var(--font-mono)">¥${bom.packagingUnit.toFixed(2)}</td><td>350g特种开化棉纹纸礼盒 + 内托 + 文化故事卡</td></tr>
              <tr><td>开版/刀模摊销</td><td style="font-family:var(--font-mono)">¥${bom.platePerUnit.toFixed(2)}</td><td>总制版费 ¥${bom.plateFee}（满2000件免版费） · 推荐协作厂：${pat.carrier.localSupplyChain}</td></tr>
            </tbody>
          </table>
        </div>
        ${
          state.narrative
            ? `<div>
          <h3 style="font-family:var(--font-serif);font-size:13.5px;margin-bottom:6px;">三、AI 定制题跋、双语溯源卡与商业卖点（已直写刀模与打样单）</h3>
          <div style="background:var(--mat);border:1px solid var(--rule);border-left:3px solid var(--cinnabar);padding:10px 12px;font-size:12px;line-height:1.7;">
            <div><strong>礼盒主标 / 朱砂印：</strong>${escText(state.narrative.cartoucheTitle)} · ${escText(state.narrative.cartoucheSubtitle)}（印：${escText(state.narrative.sealText)}）</div>
            <div><strong>定制题跋：</strong>「${escText(state.narrative.inscription)}」</div>
            <div style="color:var(--ink-soft);font-style:italic;"><strong>Bilingual Card：</strong>${escText(state.narrative.enHeritage)}</div>
            <div style="color:var(--pass);"><strong>商业卖点：</strong>${escText(state.narrative.marketingPitch)}</div>
          </div>
        </div>`
            : ''
        }
      </div>`;

    document.getElementById('bom-qty-slider').oninput = (e) => {
      state.bomQty = Number(e.target.value);
      renderStage();
    };
    document.getElementById('btn-open-print').onclick = exportTechPack;
  }
}

function applyTranslationResult(res, silent = false) {
  if (!res) return;
  state.archetypeId = res.archetypeId;
  state.secondaryId = res.secondaryId;
  state.fusionRatio = res.fusionRatio;
  state.carrierId = res.carrierId;
  state.paletteIndex = res.paletteIndex;
  state.density = res.density;
  state.foilWeight = res.foilWeight;
  state.strokeMm = res.strokeMm;
  state.seed = res.seed;
  state.rationale = res.rationale;
  state.narrative = res.narrative || buildFallbackNarrative(res.archetypeId, res.carrierId);
  state.aiEngineMeta = {
    engineMode: res.engineMode || 'local-fallback',
    engineModel: res.engineModel || '',
    engineNote: res.engineNote || '',
    latencyMs: res.latencyMs || 0,
    usedVision: Boolean(res.usedVision)
  };
  state.aiRepairReport = null;
  updateAll();
  if (!silent) {
    const modeTag = res.engineMode === 'openrouter' ? 'OpenRouter AI' : '离线规则';
    showToast(`[${modeTag}] 已编译为 ${res.designCode} · 载体「${PHYSICAL_CARRIERS[res.carrierId].shortName}」`);
  }
}

async function runSemanticTranslation(text, silent = false, forceLocal = false) {
  if (forceLocal) {
    const localRes = translateCulturalBrief(text);
    if (localRes) {
      localRes.narrative = buildFallbackNarrative(localRes.archetypeId, localRes.carrierId, text);
      localRes.engineMode = 'local-fallback';
      applyTranslationResult(localRes, silent);
    }
    return;
  }

  const btn = document.getElementById('btn-translate');
  const budgetVal = Number(document.getElementById('budget-input')?.value || 0) || null;
  state.busyTranslate = true;
  if (btn) {
    btn.disabled = true;
    btn.textContent = state.aiConfig.apiKey
      ? (state.refImageDataUrl ? 'AI 正在多模态识图并编译产线...' : 'OpenRouter AI 正在编译文化基因...')
      : '正在运行离线规则转译...';
  }
  try {
    const res = await compileCulturalBriefWithAI({
      promptText: text,
      imageDataUrl: state.refImageDataUrl,
      budgetMax: budgetVal,
      config: state.aiConfig
    });
    applyTranslationResult(res, silent);
  } finally {
    state.busyTranslate = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'AI 解析文化基因并编译产线方案';
    }
  }
}

async function runDFMAIRepair() {
  if (state.busyRepair || !state.pattern) return;
  state.busyRepair = true;
  renderRightRail();
  const bom = computeProductionBOM(state.pattern, state.bomQty);
  const budgetVal = Number(document.getElementById('budget-input')?.value || 0) || null;
  const userBrief = document.getElementById('brief-input')?.value || '';
  try {
    const report = await diagnoseAndRepairDFMWithAI({
      pattern: state.pattern,
      bom,
      targetUnitCost: budgetVal,
      userBrief,
      config: state.aiConfig
    });
    const p = report.patchedParams || {};
    if (typeof p.strokeMm === 'number') state.strokeMm = p.strokeMm;
    if (typeof p.density === 'number') state.density = p.density;
    if (typeof p.foilWeight === 'number') state.foilWeight = p.foilWeight;
    if (typeof p.fusionRatio === 'number') state.fusionRatio = p.fusionRatio;
    if (typeof p.recommendedMoq === 'number') state.bomQty = p.recommendedMoq;
    state.aiRepairReport = report;
    updateAll();
    showToast(report.engineMode === 'openrouter' ? 'OpenRouter AI 工艺 Agent 已完成闭环修复' : '已完成本地 DFM 参数自修复');
  } finally {
    state.busyRepair = false;
    renderRightRail();
  }
}

async function runNarrativeGeneration() {
  if (state.busyNarrative || !state.pattern) return;
  const btn = document.getElementById('btn-gen-narrative');
  state.busyNarrative = true;
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'AI 创作中...';
  }
  try {
    const bom = computeProductionBOM(state.pattern, state.bomQty);
    const occasionBrief = document.getElementById('brief-input')?.value || '';
    const nar = await generateCulturalNarrativeWithAI({
      pattern: state.pattern,
      bom,
      occasionBrief,
      config: state.aiConfig
    });
    state.narrative = nar;
    updateAll();
    showToast(nar.engineMode === 'openrouter' ? 'AI 定制题跋与溯源卡已写入刀模与打样单' : '已刷新本地默认文化题跋');
  } finally {
    state.busyNarrative = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = '重新创作';
    }
  }
}

async function runSculptGeneration(overrideText = null) {
  if (state.busySculpt) return;
  const inp = document.getElementById('sculpt-input');
  const text = (overrideText !== null ? overrideText : inp?.value || '').trim();
  if (!text && !state.refImageDataUrl) {
    showToast('请输入浮雕画面描述，或点击下方衢州预设');
    return;
  }
  state.busySculpt = true;
  renderRightRail();
  try {
    const sculpt = await generateReliefSculptWithAI({
      promptText: text,
      archetypeId: state.archetypeId,
      imageDataUrl: state.refImageDataUrl,
      config: state.aiConfig
    });
    state.customSculpt = sculpt;
    state.carrierId = 'coaster';
    state.stage = 'product3d';
    updateAll();
    const tag = sculpt.engineMode === 'openrouter' ? 'OpenRouter AI' : '本地母体';
    showToast(`[${tag}] 已生成「${sculpt.title}」2.5D 高度场并实时映射 3D 茶托，可直接导出水密 STL`);
  } finally {
    state.busySculpt = false;
    renderRightRail();
  }
}

function exportSVG() {
  const svg = renderPatternSVG(state.pattern, { includeRegistration: true });
  downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${state.pattern.id}-master-vector.svg`);
  showToast(`已导出 1:1 mm 分层矢量文件 ${state.pattern.id}-master-vector.svg`);
}

function exportDXF() {
  const isBookmark = state.carrierId === 'bookmark' || (state.stage === 'dieline' && state.cadMode === 'brass-bookmark');
  const isBox = state.carrierId === 'box' || (state.stage === 'dieline' && state.cadMode === 'box-dieline');
  const out = isBookmark
    ? generateBrassBookmarkDXF(state.pattern)
    : isBox
      ? generateDielineDXF(state.pattern)
      : generatePatternDXF(state.pattern);
  const suffix = isBookmark ? 'brass-bookmark-laser' : isBox ? 'giftbox-dieline' : 'pattern-cad';
  downloadBlob(new Blob([out.dxfText], { type: 'application/dxf' }), `${state.pattern.id}-${suffix}.dxf`);
  showToast(`已导出 AutoCAD R12 DXF 图纸（CUT:${out.stats.CUT || 0} / ENGRAVE:${out.stats.ENGRAVE || 0}）`);
}

function exportSTL() {
  showToast('正在生成水密流形 3D 浮雕茶托 STL 网格...');
  setTimeout(() => {
    const stl = generateReliefCoasterSTL(state.pattern, { sculptSpec: state.customSculpt });
    downloadBlob(new Blob([stl.stlBytes], { type: 'application/octet-stream' }), `${state.pattern.id}-relief-coaster-90mm.stl`);
    showToast(`已导出水密 3D 模型「${stl.metadata.sculptTitle}」(${stl.metadata.triangleCount.toLocaleString()} 三角面 · 约${stl.metadata.estimatedGramsPLA}g PLA)`);
  }, 30);
}

function exportPNG() {
  const { diffCanvas } = rasterizePatternTextures(state.pattern, 2400);
  diffCanvas.toBlob((blob) => {
    downloadBlob(blob, `${state.pattern.id}-300dpi-print.png`);
    showToast('已导出 2400×2400px 300DPI 印刷母图 PNG');
  }, 'image/png');
}

function exportTechPack() {
  const dxf = generateDielineDXF(state.pattern);
  const stl = generateReliefCoasterSTL(state.pattern, { radialRings: 36, angularSegs: 96, heightRes: 128 });
  const html = generateTechPackHTML(state.pattern, stl.metadata, dxf.stats, state.narrative);
  downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${state.pattern.id}-factory-techpack.html`);
  showToast('已导出 A4 工厂打样规格单（浏览器打开即可打印/另存PDF）');
}

function updateAll() {
  recomputePattern();
  updateAIBadgeUI();
  renderLeftRail();
  renderRightRail();
  renderStage();
}

function setupAIModalAndUploads() {
  const modal = document.getElementById('ai-modal');
  const keyInput = document.getElementById('input-ai-key');
  const modelSelect = document.getElementById('select-ai-model');
  const statusEl = document.getElementById('ai-test-status');

  modelSelect.innerHTML = AI_MODELS.map((m) => `<option value="${m.id}">${m.label}</option>`).join('');

  const openModal = () => {
    keyInput.value = state.aiConfig.apiKey || '';
    modelSelect.value = state.aiConfig.model || AI_MODELS[0].id;
    statusEl.textContent = '';
    modal.style.display = 'flex';
  };
  const closeModal = () => { modal.style.display = 'none'; };

  document.getElementById('btn-ai-settings').onclick = openModal;
  document.getElementById('btn-ai-close').onclick = closeModal;
  modal.onclick = (e) => { if (e.target === modal) closeModal(); };

  document.getElementById('btn-ai-save').onclick = () => {
    state.aiConfig = { apiKey: keyInput.value.trim(), model: modelSelect.value };
    saveAIConfig(state.aiConfig);
    updateAIBadgeUI();
    closeModal();
    showToast(state.aiConfig.apiKey ? 'OpenRouter AI 配置已保存并启用' : '已切换为离线规则引擎');
  };

  document.getElementById('btn-ai-clear').onclick = () => {
    keyInput.value = '';
    state.aiConfig = { apiKey: '', model: modelSelect.value };
    saveAIConfig(state.aiConfig);
    updateAIBadgeUI();
    statusEl.style.color = 'var(--ink-soft)';
    statusEl.textContent = '已清除本地 API Key，当前为离线规则模式。';
  };

  document.getElementById('btn-ai-test').onclick = async () => {
    const tempCfg = { apiKey: keyInput.value.trim(), model: modelSelect.value };
    if (!tempCfg.apiKey) {
      statusEl.style.color = 'var(--cinnabar)';
      statusEl.textContent = '请先输入 OpenRouter API Key';
      return;
    }
    statusEl.style.color = 'var(--ink-mid)';
    statusEl.textContent = '正在测试 OpenRouter 连通性...';
    try {
      const res = await testOpenRouterConnection(tempCfg);
      statusEl.style.color = 'var(--pass)';
      statusEl.textContent = `✓ 连接成功 · ${res.model} · ${res.latencyMs}ms`;
    } catch (err) {
      statusEl.style.color = 'var(--cinnabar)';
      statusEl.textContent = `✗ ${err.message}`;
    }
  };

  // Multimodal reference image upload
  const fileInput = document.getElementById('ref-image-input');
  const previewEl = document.getElementById('ref-image-preview');
  fileInput.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      state.refImageDataUrl = await compressImageToDataUrl(file, 768);
      state.refImageName = file.name;
      previewEl.style.display = 'flex';
      previewEl.innerHTML = `<img src="${state.refImageDataUrl}" alt="参考图"/><span>${escText(file.name)}</span><button class="chip-btn" id="btn-clear-img">移除</button>`;
      document.getElementById('btn-clear-img').onclick = () => {
        state.refImageDataUrl = null;
        state.refImageName = '';
        fileInput.value = '';
        previewEl.style.display = 'none';
      };
      showToast('已载入参考图，点击编译即可触发多模态视觉转译');
    } catch (err) {
      showToast(err.message);
    }
  };
}

function init() {
  // Stage navigation
  document.querySelectorAll('.stage-btn').forEach((btn) => {
    btn.onclick = () => {
      state.stage = btn.dataset.stage;
      renderStage();
    };
  });

  // Semantic translator button
  document.getElementById('btn-translate').onclick = () => {
    runSemanticTranslation(document.getElementById('brief-input').value);
  };
  document.getElementById('btn-ai-repair').onclick = runDFMAIRepair;
  document.getElementById('btn-gen-narrative').onclick = runNarrativeGeneration;
  document.getElementById('btn-gen-sculpt').onclick = () => runSculptGeneration();
  document.getElementById('btn-clear-sculpt').onclick = () => {
    state.customSculpt = null;
    updateAll();
    showToast('已还原为参数化文化底纹浮雕');
  };
  setupAIModalAndUploads();

  // Sliders & controls
  document.getElementById('secondary-select').onchange = (e) => { state.secondaryId = e.target.value; updateAll(); };
  document.getElementById('slider-fusion').oninput = (e) => { state.fusionRatio = Number(e.target.value); updateAll(); };
  document.getElementById('slider-density').oninput = (e) => { state.density = Number(e.target.value); updateAll(); };
  document.getElementById('slider-foil').oninput = (e) => { state.foilWeight = Number(e.target.value); updateAll(); };
  document.getElementById('slider-stroke').oninput = (e) => { state.strokeMm = Number(e.target.value); updateAll(); };
  document.getElementById('btn-reseed').onclick = () => {
    state.seed = Math.floor(1000 + Math.random() * 8999);
    updateAll();
  };

  // Real production export buttons
  document.getElementById('exp-svg').onclick = exportSVG;
  document.getElementById('exp-dxf').onclick = exportDXF;
  document.getElementById('exp-stl').onclick = exportSTL;
  document.getElementById('exp-png').onclick = exportPNG;
  document.getElementById('exp-techpack').onclick = exportTechPack;

  // Default initial poetic translation (instant local bootstrap on first paint)
  const initialBrief = CURATED_PROMPTS[3].text; // 江郎三爿 · 莹白瓷杯
  document.getElementById('brief-input').value = initialBrief;
  runSemanticTranslation(initialBrief, true, true);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
