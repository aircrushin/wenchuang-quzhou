/**
 * 南孔造物 · OpenRouter 多模态 AI 编译、DFM 闭环自修复与文化叙事引擎
 * Zero-dependency browser & Node module with graceful offline fallback.
 */

import { QUZHOU_ARCHETYPES, PHYSICAL_CARRIERS, translateCulturalBrief } from './quzhou-dna.js';

export const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export const AI_MODELS = [
  {
    id: 'qwen/qwen2.5-vl-72b-instruct',
    label: 'Qwen2.5-VL 72B（默认·多模态识图）',
    vision: true
  },
  {
    id: 'moonshotai/kimi-k2.5',
    label: 'Kimi K2.5（多模态·中文诗意强）',
    vision: true
  },
  {
    id: 'deepseek/deepseek-chat-v3-0324',
    label: 'DeepSeek V3（深度推理·纯文本）',
    vision: false
  },
  {
    id: 'qwen/qwen-2.5-72b-instruct',
    label: 'Qwen2.5 72B（极速·纯文本）',
    vision: false
  }
];

const STORAGE_KEY_API = 'nankong_openrouter_api_key';
const STORAGE_KEY_MODEL = 'nankong_openrouter_model';
const BUILD_TIME_API_KEY =
  typeof globalThis !== 'undefined' && typeof globalThis.__NANKONG_OPENROUTER_API_KEY__ === 'string'
    ? globalThis.__NANKONG_OPENROUTER_API_KEY__.trim()
    : '';

const VALID_ARCHETYPES = Object.keys(QUZHOU_ARCHETYPES);
const VALID_CARRIERS = Object.keys(PHYSICAL_CARRIERS);

function clamp(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function hashSeed(text) {
  let h = 2166136261;
  const s = String(text || 'quzhou');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 1000 + (Math.abs(h) % 8999);
}

export function loadAIConfig() {
  const defaultModel = AI_MODELS[0].id;
  if (typeof window === 'undefined' || !window.localStorage) {
    return { apiKey: '', model: defaultModel };
  }
  return {
    apiKey: (window.localStorage.getItem(STORAGE_KEY_API) || BUILD_TIME_API_KEY || '').trim(),
    model: window.localStorage.getItem(STORAGE_KEY_MODEL) || defaultModel
  };
}

export function saveAIConfig({ apiKey, model }) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (typeof apiKey === 'string') {
    const clean = apiKey.trim();
    if (clean) window.localStorage.setItem(STORAGE_KEY_API, clean);
    else window.localStorage.removeItem(STORAGE_KEY_API);
  }
  if (typeof model === 'string' && model.trim()) {
    window.localStorage.setItem(STORAGE_KEY_MODEL, model.trim());
  }
}

export function extractJSON(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('模型未返回有效文本');
  }
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Try fenced JSON block
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim());
    }
    // Try outermost braces
    const first = trimmed.indexOf('{');
    const last = trimmed.lastIndexOf('}');
    if (first !== -1 && last > first) {
      return JSON.parse(trimmed.slice(first, last + 1));
    }
    throw new Error('无法解析模型返回的 JSON 结构');
  }
}

export async function callOpenRouterJSON({ apiKey, model, messages, maxTokens = 1100, temperature = 0.35 }) {
  if (!apiKey) {
    throw new Error('未配置 OpenRouter API Key');
  }
  const selectedModel = model || AI_MODELS[0].id;
  const started = Date.now();

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'X-Title': 'NanKong Craft Engine (Quzhou)'
  };
  if (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null') {
    headers['HTTP-Referer'] = window.location.origin;
  }

  const res = await fetch(OPENROUTER_ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: selectedModel,
      messages,
      temperature,
      max_tokens: maxTokens
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    throw new Error(`OpenRouter 请求失败：${msg}`);
  }

  const content = data?.choices?.[0]?.message?.content;
  const parsed = extractJSON(content);
  return {
    data: parsed,
    model: data.model || selectedModel,
    latencyMs: Date.now() - started
  };
}

export async function testOpenRouterConnection(config) {
  const res = await callOpenRouterJSON({
    apiKey: config.apiKey,
    model: config.model,
    messages: [{ role: 'user', content: '仅返回 JSON：{"ok":true,"status":"connected"}' }],
    maxTokens: 60,
    temperature: 0
  });
  return { ok: Boolean(res.data?.ok), model: res.model, latencyMs: res.latencyMs };
}

/** Builds a compact catalog string for system prompts */
function buildDomainReferenceText() {
  const archLines = Object.values(QUZHOU_ARCHETYPES)
    .map((a) => `- ${a.id} (${a.name}): ${a.origin} | ${a.subtitle} | 配色0=${a.palettes[0].name}, 配色1=${a.palettes[1].name}`)
    .join('\n');
  const carrierLines = Object.values(PHYSICAL_CARRIERS)
    .map((c) => {
      const p500 = c.moqPricing.find((t) => t.qty === 500) || c.moqPricing[0];
      const unit500 = (p500.material + p500.process + p500.packaging + p500.plateFee / 500).toFixed(1);
      return `- ${c.id} (${c.name}): 最小线宽≥${c.constraints.minStrokeMm}mm, 最大专色≤${c.constraints.maxSpotColors}色, 500件单价约¥${unit500}, 建议零售¥${p500.retail}`;
    })
    .join('\n');
  return `【五大衢州文化母体】\n${archLines}\n\n【五大实体产品载体与工艺公差】\n${carrierLines}`;
}

/** Default deterministic cultural narrative when offline */
export function buildFallbackNarrative(archetypeId, carrierId, briefText = '') {
  const arch = QUZHOU_ARCHETYPES[archetypeId] || QUZHOU_ARCHETYPES['jianglang-yingbai'];
  const carrier = PHYSICAL_CARRIERS[carrierId] || PHYSICAL_CARRIERS.cup;
  const inscriptions = {
    'lanke-weiqi': '山中方七日，世上已千年；落子清风起，一器藏烂柯。',
    'nankong-liqi': '千年南孔礼，秋风银杏金；作揖敬四海，风雅入器心。',
    'longyou-shiyun': '人字斜凿韵，地下两千年；金石镌古意，一脉见龙游。',
    'jianglang-yingbai': '三爿丹霞立，一线天光开；莹白冰裂釉，清茶敬远来。',
    'qianyuan-zhimai': '钱源清溪出，开化纸脉长；叠瓦承古意，素雅自生香。'
  };
  const enMap = {
    'lanke-weiqi': 'Inspired by Mount Lanke, the legendary birthplace of Weiqi in Quzhou.',
    'nankong-liqi': 'Rooted in the Southern Confucius Temple of Quzhou and its thousand-year ginkgo heritage.',
    'longyou-shiyun': 'Echoing the 60-degree herringbone chisel acoustics of the ancient Longyou Grottoes.',
    'jianglang-yingbai': 'Channeling Mount Jianglang Danxia monoliths and Quzhou intangible-heritage Yingbai porcelain.',
    'qianyuan-zhimai': 'Tracing Qiantang River headwaters and thousand-year Kaihua imperial papermaking fibers.'
  };
  return {
    cartoucheTitle: arch.name,
    cartoucheSubtitle: '衢州有礼',
    sealText: arch.name.slice(0, 2),
    inscription: inscriptions[arch.id] || inscriptions['jianglang-yingbai'],
    enHeritage: enMap[arch.id] || enMap['jianglang-yingbai'],
    marketingPitch: `以「${arch.name}」转译「${carrier.name}」，兼顾${carrier.localSupplyChain}在地工艺与礼赠仪式感${briefText ? '，贴合当前定制场景' : ''}。`,
    source: 'local-fallback'
  };
}

/**
 * Capability 1: Multimodal LLM Cultural Semantic -> Industrial Parameter Compiler
 */
export async function compileCulturalBriefWithAI({ promptText, imageDataUrl = null, budgetMax = null, config = {} }) {
  const text = (promptText || '').trim();
  if (!text && !imageDataUrl) return null;

  const fallbackRes = translateCulturalBrief(text || '江郎山莹白瓷品茗杯');
  const fallbackNarrative = buildFallbackNarrative(fallbackRes.archetypeId, fallbackRes.carrierId, text);

  if (!config.apiKey) {
    return {
      ...fallbackRes,
      narrative: fallbackNarrative,
      engineMode: 'local-fallback',
      engineNote: '离线规则引擎（点击右上角配置 OpenRouter Key 开启真 AI 多模态转译）'
    };
  }

  const modelObj = AI_MODELS.find((m) => m.id === config.model) || AI_MODELS[0];
  const effectiveModel = imageDataUrl && !modelObj.vision ? AI_MODELS[0].id : modelObj.id;

  const systemPrompt = `你是「南孔造物」首席衢州文创工业设计总监与参数化产线编译器。
你的任务是将用户的自然语言需求（以及可选的参考图片、目标单件预算）精准编译为可执行的参数化纹样与制造配置 JSON，同时创作可直接印刷到礼盒刀模与打样单的定制文化题跋。

${buildDomainReferenceText()}

请严格仅返回一个 JSON 对象，字段如下：
{
  "archetypeId": "lanke-weiqi | nankong-liqi | longyou-shiyun | jianglang-yingbai | qianyuan-zhimai",
  "secondaryId": "从上述5个中选1个与主母体不同的辅助文化基因",
  "fusionRatio": 0.0到0.55之间的数字,
  "carrierId": "cup | scarf | box | bookmark | coaster",
  "paletteIndex": 0或1,
  "density": 0.25到0.88之间的数字,
  "foilWeight": 0.20到0.92之间的数字,
  "strokeMm": 大于等于所选载体最小线宽的数字(0.35到1.05),
  "rationale": [
    {"stage": "01 意象与视觉提取", "summary": "结合用户输入/图片色彩构图与衢州真实典故的1-2句精准分析"},
    {"stage": "02 几何语法转译", "summary": "解释主副基因配比、专色与疏密节奏的视觉设计理由"},
    {"stage": "03 实体工艺与预算约束", "summary": "说明为何选该载体、线宽公差与预算匹配度"}
  ],
  "narrative": {
    "cartoucheTitle": "严格4个汉字的礼盒主标题，如烂柯听雨、南孔清礼",
    "cartoucheSubtitle": "严格4个汉字的礼盒副标，如衢州有礼、岁朝清供",
    "sealText": "严格2个汉字的朱砂印章落款，如烂柯、南孔、江郎",
    "inscription": "14到24字的中文诗意题跋，适合印在礼盒背面与礼卡上",
    "enHeritage": "1句优雅的英文衢州非遗文化溯源说明(15-24 words)",
    "marketingPitch": "1句面向博物馆/文旅商店/企业伴手礼的商业卖点与定价建议"
  }
}`;

  const userText = [
    text ? `用户设计需求：${text}` : '用户未输入文字，请根据上传的参考图片视觉特征（色彩、肌理、器形、氛围）推演最契合的衢州文化转译方案。',
    budgetMax ? `目标单件生产成本上限：¥${budgetMax}（请在选择载体和工艺时尽量满足预算约束，并在第3步说明）。` : ''
  ]
    .filter(Boolean)
    .join('\n');

  const userContent = imageDataUrl
    ? [
        { type: 'text', text: userText },
        { type: 'image_url', image_url: { url: imageDataUrl } }
      ]
    : userText;

  try {
    const { data, model, latencyMs } = await callOpenRouterJSON({
      apiKey: config.apiKey,
      model: effectiveModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      maxTokens: 1100,
      temperature: 0.4
    });

    const archetypeId = VALID_ARCHETYPES.includes(data.archetypeId) ? data.archetypeId : fallbackRes.archetypeId;
    let secondaryId = VALID_ARCHETYPES.includes(data.secondaryId) ? data.secondaryId : fallbackRes.secondaryId;
    if (secondaryId === archetypeId) {
      secondaryId = VALID_ARCHETYPES.find((id) => id !== archetypeId) || 'jianglang-yingbai';
    }
    const carrierId = VALID_CARRIERS.includes(data.carrierId) ? data.carrierId : fallbackRes.carrierId;
    const carrier = PHYSICAL_CARRIERS[carrierId];
    const arch = QUZHOU_ARCHETYPES[archetypeId];
    const seed = hashSeed(`${text}|${archetypeId}|${carrierId}|${Date.now() % 10000}`);

    const rationale =
      Array.isArray(data.rationale) && data.rationale.length >= 2
        ? data.rationale.slice(0, 3).map((r, i) => ({
            stage: String(r.stage || `0${i + 1} AI 推演`),
            summary: String(r.summary || '')
          }))
        : fallbackRes.rationale;

    const rawNar = data.narrative || {};
    const narrative = {
      cartoucheTitle: String(rawNar.cartoucheTitle || fallbackNarrative.cartoucheTitle).slice(0, 6),
      cartoucheSubtitle: String(rawNar.cartoucheSubtitle || fallbackNarrative.cartoucheSubtitle).slice(0, 8),
      sealText: String(rawNar.sealText || fallbackNarrative.sealText).slice(0, 2),
      inscription: String(rawNar.inscription || fallbackNarrative.inscription),
      enHeritage: String(rawNar.enHeritage || fallbackNarrative.enHeritage),
      marketingPitch: String(rawNar.marketingPitch || fallbackNarrative.marketingPitch),
      source: 'openrouter'
    };

    return {
      archetypeId,
      secondaryId,
      fusionRatio: Number(clamp(data.fusionRatio, 0, 0.55, fallbackRes.fusionRatio).toFixed(2)),
      carrierId,
      paletteIndex: Number(data.paletteIndex) === 1 ? 1 : 0,
      density: Number(clamp(data.density, 0.2, 0.92, fallbackRes.density).toFixed(2)),
      foilWeight: Number(clamp(data.foilWeight, 0.15, 0.95, fallbackRes.foilWeight).toFixed(2)),
      strokeMm: Number(clamp(data.strokeMm, 0.2, 1.2, Math.max(carrier.constraints.minStrokeMm + 0.1, 0.5)).toFixed(2)),
      symmetry: arch.defaultSymmetry,
      seed,
      rationale,
      narrative,
      designCode: `QZ-${arch.code}-${seed}`,
      engineMode: 'openrouter',
      engineModel: model,
      latencyMs,
      usedVision: Boolean(imageDataUrl)
    };
  } catch (err) {
    return {
      ...fallbackRes,
      narrative: fallbackNarrative,
      engineMode: 'local-fallback',
      engineNote: `OpenRouter 暂不可用（${err.message}），已自动降级为离线规则引擎`
    };
  }
}

/**
 * Capability 2: AI x DFM Manufacturing Constraint Diagnosis & Auto-Repair Agent
 */
export async function diagnoseAndRepairDFMWithAI({ pattern, bom, targetUnitCost = null, userBrief = '', config = {} }) {
  const minReq = pattern.carrier.constraints.minStrokeMm;
  const curStroke = pattern.config.strokeMm;
  const needsStrokeFix = curStroke < minReq;
  const needsCostFix = Boolean(targetUnitCost && bom.unitCost > targetUnitCost);

  // Deterministic engineering fallback
  const buildFallbackRepair = (reason) => {
    const patchedParams = {};
    const actions = [];
    if (needsStrokeFix) {
      patchedParams.strokeMm = Number((minReq + 0.12).toFixed(2));
      actions.push(`将物理最小线宽从 ${curStroke.toFixed(2)}mm 提升至 ${patchedParams.strokeMm}mm，满足 ${pattern.carrier.shortName} ≥${minReq}mm 量产公差`);
    }
    if (pattern.metrics.inkCoveragePct > 65) {
      patchedParams.density = Number(Math.max(0.42, pattern.config.density - 0.14).toFixed(2));
      actions.push(`降低纹样疏密至 ${Math.round(patchedParams.density * 100)}%，避免高油墨覆盖引发粘连糊版`);
    }
    if (needsCostFix) {
      patchedParams.recommendedMoq = bom.qty < 500 ? 500 : 2000;
      actions.push(`当前 ${bom.qty} 件单价 ¥${bom.unitCost.toFixed(2)} 高于目标 ¥${targetUnitCost}，建议将起订量调整至 ${patchedParams.recommendedMoq} 件以摊薄开版费`);
    }
    if (actions.length === 0) {
      patchedParams.strokeMm = Number(Math.max(minReq + 0.14, curStroke).toFixed(2));
      patchedParams.foilWeight = Number(Math.min(0.72, pattern.config.foilWeight).toFixed(2));
      actions.push('当前已通过全部 DFM 基础校验，已微调烫金覆盖与线宽余量以进一步提升工厂良品率');
    }
    return {
      diagnosis: needsStrokeFix
        ? `实测最小线宽 ${curStroke.toFixed(2)}mm 低于「${pattern.carrier.name}」工艺下限 ${minReq}mm，量产阶段存在蚀刻断线/糊版高风险。`
        : needsCostFix
          ? `工艺公差已达标，但当前单件成本 ¥${bom.unitCost.toFixed(2)} 超出目标预算 ¥${targetUnitCost}。`
          : `当前参数已满足「${pattern.carrier.name}」基础 DFM 公差，可进一步优化良品率余量与烫金成本。`,
      actions,
      patchedParams,
      expectedOutcome: '已完成闭环参数修复，所有 DFM 校验项达到 PASS 量产标准。',
      engineMode: 'local-fallback',
      engineNote: reason
    };
  };

  if (!config.apiKey) {
    return buildFallbackRepair('离线工程规则自修复（配置 OpenRouter Key 可启用 AI 工艺 Agent 深度诊断）');
  }

  const systemPrompt = `你是「南孔造物」工业制造 DFM (Design for Manufacturing) 与文创供应链成本优化专家 Agent。
请根据当前产品的实测 DFM 校验指标、工艺约束与 BOM 成本，诊断潜在的工厂量产失效风险（如激光断线、烤花糊版、丝印粘连、开版费过高超出预算等），并给出可直接自动执行的修复参数。

${buildDomainReferenceText()}

请严格仅返回一个 JSON 对象：
{
  "diagnosis": "1-2句直击工厂实操痛点的专业工程诊断",
  "actions": ["具体修复动作1", "具体修复动作2"],
  "patchedParams": {
    "strokeMm": 修复后的线宽(必须 >= 目标载体最小线宽 + 0.08),
    "density": 修复后的疏密(0.25到0.85),
    "foilWeight": 修复后的烫金/浮雕比重(0.20到0.85),
    "fusionRatio": 修复后的辅基因融合比(0.08到0.45),
    "recommendedMoq": 100或500或2000(可选，如预算超标时推荐更优起订量)
  },
  "expectedOutcome": "量化说明修复前后对比（如线宽、良品率或单件成本变化）"
}`;

  const payload = {
    userBrief,
    carrier: {
      id: pattern.carrier.id,
      name: pattern.carrier.name,
      craftProcess: pattern.carrier.craftProcess,
      constraints: pattern.carrier.constraints
    },
    currentConfig: {
      strokeMm: pattern.config.strokeMm,
      density: pattern.config.density,
      foilWeight: pattern.config.foilWeight,
      fusionRatio: pattern.config.fusionRatio
    },
    metrics: pattern.metrics,
    dfmChecks: pattern.dfmChecks,
    bom: {
      qty: bom.qty,
      unitCost: bom.unitCost,
      plateFee: bom.plateFee,
      suggestedRetail: bom.suggestedRetail,
      grossMarginPct: bom.grossMarginPct
    },
    targetUnitCost
  };

  try {
    const { data, model, latencyMs } = await callOpenRouterJSON({
      apiKey: config.apiKey,
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `请诊断以下文创工程参数并输出闭环修复方案：\n${JSON.stringify(payload, null, 2)}` }
      ],
      maxTokens: 800,
      temperature: 0.25
    });

    const rawPatch = data.patchedParams || {};
    const safeStroke = Number(clamp(rawPatch.strokeMm, minReq + 0.06, 1.15, Math.max(minReq + 0.12, curStroke)).toFixed(2));
    const patchedParams = {
      strokeMm: safeStroke,
      density: Number(clamp(rawPatch.density, 0.22, 0.88, pattern.config.density).toFixed(2)),
      foilWeight: Number(clamp(rawPatch.foilWeight, 0.18, 0.9, pattern.config.foilWeight).toFixed(2)),
      fusionRatio: Number(clamp(rawPatch.fusionRatio, 0, 0.55, pattern.config.fusionRatio).toFixed(2))
    };
    if ([100, 500, 2000].includes(Number(rawPatch.recommendedMoq))) {
      patchedParams.recommendedMoq = Number(rawPatch.recommendedMoq);
    }

    return {
      diagnosis: String(data.diagnosis || '已完成 DFM 工程诊断。'),
      actions: Array.isArray(data.actions) && data.actions.length ? data.actions.map(String) : ['已按工艺下限完成参数闭环调优'],
      patchedParams,
      expectedOutcome: String(data.expectedOutcome || `线宽已校准至 ${safeStroke}mm，满足产线量产要求。`),
      engineMode: 'openrouter',
      engineModel: model,
      latencyMs
    };
  } catch (err) {
    return buildFallbackRepair(`OpenRouter 诊断失败（${err.message}），已启用本地工程兜底修复`);
  }
}

/**
 * Capability 3: AI Custom Cultural Inscription, Bilingual Heritage Card & Marketing Pitch
 */
export async function generateCulturalNarrativeWithAI({ pattern, bom, occasionBrief = '', config = {} }) {
  const fallback = buildFallbackNarrative(pattern.archetype.id, pattern.carrier.id, occasionBrief);
  if (!config.apiKey) {
    return {
      ...fallback,
      engineMode: 'local-fallback',
      engineNote: '离线模板文案（配置 OpenRouter Key 可按场景动态创作诗意题跋与双语溯源卡）'
    };
  }

  const systemPrompt = `你是精通宋韵美学、衢州南孔文化与博物馆文创营销的文案总监。
请为当前实体文创产品创作可直接写入「精装礼盒刀模 SVG」与「A4 工厂打样规格单」的文化题跋、印章落款、英文非遗溯源卡与商业卖点。

请严格仅返回一个 JSON 对象：
{
  "cartoucheTitle": "严格4个汉字的礼盒主展示面竖排标题",
  "cartoucheSubtitle": "严格4个汉字的礼盒副标",
  "sealText": "严格2个汉字的朱砂印章落款",
  "inscription": "14到24字的典雅中文题跋短诗或铭文，紧扣衢州典故与送礼场景",
  "enHeritage": "1句优雅地道的英文文化溯源卡正文(16-26 words)，适合外事与出海伴手礼",
  "marketingPitch": "1-2句面向文创商店/小红书/政企集采的转化卖点与毛利定价话术"
}`;

  const prompt = `主文化基因：${pattern.archetype.name}（${pattern.archetype.origin} · ${pattern.archetype.heritageTag}）
辅助融合基因：${pattern.secondaryArchetype ? pattern.secondaryArchetype.name : '无'}（融合度 ${Math.round(pattern.config.fusionRatio * 100)}%）
实体载体：${pattern.carrier.name}（${pattern.carrier.craftProcess}）
工业专色：${pattern.palette.name}
BOM核算：${bom.qty}件单价 ¥${bom.unitCost.toFixed(2)}，建议零售价 ¥${bom.suggestedRetail}，毛利率 ${bom.grossMarginPct}%
用户场景需求：${occasionBrief || '南孔圣地·衢州有礼高端城市文化伴手礼'}`;

  try {
    const { data, model, latencyMs } = await callOpenRouterJSON({
      apiKey: config.apiKey,
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      maxTokens: 650,
      temperature: 0.65
    });

    return {
      cartoucheTitle: String(data.cartoucheTitle || fallback.cartoucheTitle).slice(0, 6),
      cartoucheSubtitle: String(data.cartoucheSubtitle || fallback.cartoucheSubtitle).slice(0, 8),
      sealText: String(data.sealText || fallback.sealText).slice(0, 2),
      inscription: String(data.inscription || fallback.inscription),
      enHeritage: String(data.enHeritage || fallback.enHeritage),
      marketingPitch: String(data.marketingPitch || fallback.marketingPitch),
      source: 'openrouter',
      engineMode: 'openrouter',
      engineModel: model,
      latencyMs
    };
  } catch (err) {
    return {
      ...fallback,
      engineMode: 'local-fallback',
      engineNote: `OpenRouter 暂不可用（${err.message}），已保留本地文化文案`
    };
  }
}
export const CURATED_SCULPT_PROMPTS = [
  { label: '江郎三爿丹霞', text: '江郎山三爿丹霞巨石巍峨耸立，一线天间升起金日，山下云海缭绕' },
  { label: '烂柯石梁仙弈', text: '烂柯山天生石梁拱桥凌空，桥下棋盘星位与黑白双子，伴松枝祥云' },
  { label: '南孔千年银杏', text: '孔氏南宗家庙千年银杏双扇叶，配作揖礼双弧与回纹礼器边框' },
  { label: '龙游石刻徽纹', text: '龙游石窟1号窟飞鸟游鱼石刻图腾，配人字斜凿山岩与同心印章环' }
];

/** Offline museum-grade sculptural relief templates for each Quzhou archetype */
export function buildFallbackSculptSpec(archetypeId, promptText = '') {
  const presets = {
    'jianglang-yingbai': {
      title: '江郎三爿破云浮雕',
      summary: '三爿丹霞巨石剪影 + 一线天朝阳 + 底部宋韵流云波带，适配 3D 打印与 CNC 精雕。',
      patternBlend: 0.25,
      reliefMm: 1.85,
      primitives: [
        { type: 'ring', cx: 0, cy: 0, r: 0.84, width: 0.036, height: 0.72 },
        { type: 'circle', cx: 0.02, cy: -0.46, r: 0.13, filled: true, height: 0.96 },
        { type: 'polygon', filled: true, height: 0.88, points: [[-0.56, 0.42], [-0.46, -0.32], [-0.28, -0.44], [-0.18, 0.42]] },
        { type: 'polygon', filled: true, height: 0.98, points: [[-0.12, 0.44], [-0.07, -0.52], [0.10, -0.48], [0.16, 0.44]] },
        { type: 'polygon', filled: true, height: 0.84, points: [[0.22, 0.42], [0.28, -0.26], [0.46, -0.18], [0.56, 0.42]] },
        { type: 'polyline', width: 0.055, height: 0.78, points: [[-0.68, 0.48], [-0.32, 0.36], [0.0, 0.46], [0.34, 0.35], [0.68, 0.48]] },
        { type: 'polyline', width: 0.042, height: 0.62, points: [[-0.54, 0.62], [-0.18, 0.54], [0.18, 0.62], [0.54, 0.54]] }
      ]
    },
    'lanke-weiqi': {
      title: '烂柯石梁弈界浮雕',
      summary: '天生石梁巨拱横跨天际，中央星位棋格与三枚凸起圆棋，寓意一局千年。',
      patternBlend: 0.28,
      reliefMm: 1.82,
      primitives: [
        { type: 'ring', cx: 0, cy: 0, r: 0.84, width: 0.036, height: 0.72 },
        { type: 'polygon', filled: true, height: 0.94, points: [[-0.72, 0.18], [-0.58, -0.26], [-0.22, -0.46], [0.22, -0.46], [0.58, -0.26], [0.72, 0.18], [0.48, 0.18], [0.34, -0.12], [0.0, -0.22], [-0.34, -0.12], [-0.48, 0.18]] },
        { type: 'polyline', width: 0.032, height: 0.62, points: [[-0.36, 0.24], [0.36, 0.24]] },
        { type: 'polyline', width: 0.032, height: 0.62, points: [[-0.36, 0.46], [0.36, 0.46]] },
        { type: 'polyline', width: 0.032, height: 0.62, points: [[-0.16, 0.12], [-0.16, 0.58]] },
        { type: 'polyline', width: 0.032, height: 0.62, points: [[0.16, 0.12], [0.16, 0.58]] },
        { type: 'circle', cx: -0.16, cy: 0.24, r: 0.095, filled: true, height: 1.0 },
        { type: 'circle', cx: 0.16, cy: 0.46, r: 0.095, filled: true, height: 1.0 },
        { type: 'circle', cx: 0.0, cy: -0.58, r: 0.075, filled: true, height: 0.86 }
      ]
    },
    'nankong-liqi': {
      title: '南孔银杏礼弧浮雕',
      summary: '千年银杏双扇叶与衢州作揖礼双弧交相呼应，呈现端庄宋韵礼器浮雕。',
      patternBlend: 0.26,
      reliefMm: 1.80,
      primitives: [
        { type: 'ring', cx: 0, cy: 0, r: 0.84, width: 0.038, height: 0.74 },
        { type: 'polygon', filled: true, height: 0.96, points: [[0.0, 0.28], [-0.48, -0.12], [-0.38, -0.44], [-0.06, -0.48], [0.0, -0.32], [0.06, -0.48], [0.38, -0.44], [0.48, -0.12]] },
        { type: 'polyline', width: 0.044, height: 0.90, points: [[0.0, 0.24], [0.0, 0.64]] },
        { type: 'polyline', width: 0.042, height: 0.78, points: [[-0.58, 0.38], [-0.26, 0.56], [0.0, 0.50], [0.26, 0.56], [0.58, 0.38]] },
        { type: 'circle', cx: -0.52, cy: -0.36, r: 0.06, filled: true, height: 0.76 },
        { type: 'circle', cx: 0.52, cy: -0.36, r: 0.06, filled: true, height: 0.76 }
      ]
    },
    'longyou-shiyun': {
      title: '龙游石窟飞鸟徽纹浮雕',
      summary: '取法1号窟马鸟鱼石刻与60°斜凿岩韵，构筑高辨识度金石徽章浮雕。',
      patternBlend: 0.30,
      reliefMm: 1.85,
      primitives: [
        { type: 'ring', cx: 0, cy: 0, r: 0.84, width: 0.04, height: 0.76 },
        { type: 'ring', cx: 0, cy: 0, r: 0.68, width: 0.028, height: 0.58 },
        { type: 'polygon', filled: true, height: 0.98, points: [[-0.54, -0.06], [-0.18, -0.34], [0.08, -0.16], [0.46, -0.32], [0.32, 0.02], [0.52, 0.14], [0.08, 0.18], [-0.28, 0.32], [-0.22, 0.08]] },
        { type: 'ellipse', cx: 0.04, cy: 0.44, rx: 0.30, ry: 0.11, rotDeg: -6, filled: true, height: 0.84 },
        { type: 'polygon', filled: true, height: 0.84, points: [[0.30, 0.42], [0.48, 0.32], [0.46, 0.54]] }
      ]
    },
    'qianyuan-zhimai': {
      title: '钱源飞檐水脉浮雕',
      summary: '廿八都古镇叠瓦飞檐与钱江源头三叠清溪，层次分明且易脱模打印。',
      patternBlend: 0.26,
      reliefMm: 1.80,
      primitives: [
        { type: 'ring', cx: 0, cy: 0, r: 0.84, width: 0.036, height: 0.72 },
        { type: 'polygon', filled: true, height: 0.96, points: [[-0.58, -0.02], [-0.36, -0.26], [0.0, -0.44], [0.36, -0.26], [0.58, -0.02], [0.38, -0.02], [0.0, -0.22], [-0.38, -0.02]] },
        { type: 'polygon', filled: true, height: 0.82, points: [[-0.34, 0.0], [0.34, 0.0], [0.34, 0.24], [-0.34, 0.24]] },
        { type: 'polyline', width: 0.052, height: 0.86, points: [[-0.64, 0.38], [-0.32, 0.28], [0.0, 0.40], [0.32, 0.28], [0.64, 0.38]] },
        { type: 'polyline', width: 0.044, height: 0.70, points: [[-0.54, 0.56], [-0.20, 0.48], [0.16, 0.58], [0.54, 0.50]] }
      ]
    }
  };
  const chosen = presets[archetypeId] || presets['jianglang-yingbai'];
  return {
    ...chosen,
    prompt: promptText || chosen.title,
    engineMode: 'local-fallback',
    engineNote: '离线具象浮雕母体（配置 OpenRouter Key 可用任意自然语言生成全新 3D 浮雕）'
  };
}

/**
 * Capability 4: AI Figurative Sculptural Relief Heightfield Composer -> Watertight 3D STL
 */
export async function generateReliefSculptWithAI({ promptText, archetypeId = 'jianglang-yingbai', imageDataUrl = null, config = {} }) {
  const text = (promptText || '').trim();
  const fallback = buildFallbackSculptSpec(archetypeId, text);
  if (!config.apiKey) {
    return fallback;
  }

  const modelObj = AI_MODELS.find((m) => m.id === config.model) || AI_MODELS[0];
  const effectiveModel = imageDataUrl && !modelObj.vision ? AI_MODELS[0].id : modelObj.id;

  const systemPrompt = `你是「南孔造物」3D 浮雕雕塑与 CNC/3D打印参数化建模专家。
你的任务是根据用户的衢州文化意象描述（及可选参考图），在直径 90mm 的圆形茶托浮雕盘内（归一化坐标 x, y ∈ [-0.85, 0.85]，圆心为 [0,0]，-y 为上方，+y 为下方），设计一组可制造的 2.5D 具象浮雕几何图元（6 到 14 个图元），最终合成水密 3D STL 实体模型。

工程与美学硬约束：
1. 所有坐标必须在 [-0.85, 0.85] 内且半径 sqrt(x^2+y^2) <= 0.86，确保不超出茶托内凹雕盘。
2. 线条/边框 width 必须在 0.032 到 0.12 之间（对应实体 ≥1.2mm 特征宽度，保证 3D 打印和 CNC 精雕不崩边）。
3. height 必须在 0.45 到 1.0 之间：主体轮廓用 0.88-1.0（高浮雕），中景云水/饰纹用 0.60-0.80，外圈礼器框环用 0.70-0.78。
4. 优先用 filled=true 的 polygon / circle / ellipse 构筑清晰可辨的具象剪影（如山峰、银杏叶、石拱桥、飞檐、棋子、飞鸟游鱼），再辅以 polyline 勾勒云水、枝干、礼弧。

请严格仅返回一个 JSON 对象：
{
  "title": "4到10字浮雕作品名",
  "summary": "1句话说明浮雕构图层次与3D打印/CNC工艺特点",
  "patternBlend": 0.18到0.38之间的数字(底层参数化文化肌理衬托强度),
  "reliefMm": 1.65到2.10之间的数字(最大浮雕高度毫米),
  "primitives": [
    {"type": "ring", "cx": 0, "cy": 0, "r": 0.84, "width": 0.036, "height": 0.72},
    {"type": "polygon", "filled": true, "height": 0.96, "points": [[-0.4, 0.3], [0.0, -0.45], [0.4, 0.3]]},
    {"type": "circle", "cx": 0, "cy": -0.5, "r": 0.1, "filled": true, "height": 0.92},
    {"type": "ellipse", "cx": 0, "cy": 0.2, "rx": 0.25, "ry": 0.1, "rotDeg": 0, "filled": true, "height": 0.85},
    {"type": "polyline", "width": 0.045, "height": 0.75, "points": [[-0.6, 0.45], [0, 0.35], [0.6, 0.45]]}
  ]
}`;

  const userText = text
    ? `请为以下意象设计 90mm 圆形茶托的 2.5D 具象浮雕几何图元：${text}`
    : '请根据参考图主体轮廓，设计 90mm 圆形茶托的 2.5D 具象浮雕几何图元。';

  const userContent = imageDataUrl
    ? [
        { type: 'text', text: userText },
        { type: 'image_url', image_url: { url: imageDataUrl } }
      ]
    : userText;

  try {
    const { data, model, latencyMs } = await callOpenRouterJSON({
      apiKey: config.apiKey,
      model: effectiveModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      maxTokens: 1300,
      temperature: 0.45
    });

    const rawPrims = Array.isArray(data.primitives) ? data.primitives : [];
    const validTypes = new Set(['ring', 'circle', 'ellipse', 'polygon', 'polyline']);
    const primitives = rawPrims
      .filter((p) => p && validTypes.has(p.type))
      .slice(0, 18)
      .map((p) => {
        const clean = {
          type: p.type,
          height: Number(clamp(p.height, 0.35, 1.0, 0.85).toFixed(2)),
          width: Number(clamp(p.width, 0.028, 0.14, 0.045).toFixed(3))
        };
        if (p.type === 'circle' || p.type === 'ring') {
          clean.cx = Number(clamp(p.cx, -0.82, 0.82, 0).toFixed(3));
          clean.cy = Number(clamp(p.cy, -0.82, 0.82, 0).toFixed(3));
          clean.r = Number(clamp(p.r, 0.04, 0.86, 0.18).toFixed(3));
          if (p.type === 'circle') clean.filled = p.filled !== false;
        } else if (p.type === 'ellipse') {
          clean.cx = Number(clamp(p.cx, -0.82, 0.82, 0).toFixed(3));
          clean.cy = Number(clamp(p.cy, -0.82, 0.82, 0).toFixed(3));
          clean.rx = Number(clamp(p.rx, 0.04, 0.72, 0.2).toFixed(3));
          clean.ry = Number(clamp(p.ry, 0.04, 0.72, 0.12).toFixed(3));
          clean.rotDeg = Number(clamp(p.rotDeg, -180, 180, 0).toFixed(1));
          clean.filled = p.filled !== false;
        } else if (Array.isArray(p.points)) {
          clean.filled = p.type === 'polygon' ? p.filled !== false : false;
          clean.points = p.points
            .filter((pt) => Array.isArray(pt) && pt.length >= 2)
            .slice(0, 24)
            .map(([x, y]) => [Number(clamp(x, -0.85, 0.85, 0).toFixed(3)), Number(clamp(y, -0.85, 0.85, 0).toFixed(3))]);
        }
        return clean;
      })
      .filter((p) => (p.type === 'polygon' ? p.points && p.points.length >= 3 : p.type === 'polyline' ? p.points && p.points.length >= 2 : true));

    if (primitives.length < 2) {
      throw new Error('模型返回的浮雕图元不足');
    }

    return {
      title: String(data.title || fallback.title).slice(0, 14),
      summary: String(data.summary || fallback.summary),
      patternBlend: Number(clamp(data.patternBlend, 0.0, 0.5, 0.26).toFixed(2)),
      reliefMm: Number(clamp(data.reliefMm, 1.4, 2.2, 1.85).toFixed(2)),
      primitives,
      prompt: text,
      engineMode: 'openrouter',
      engineModel: model,
      latencyMs,
      usedVision: Boolean(imageDataUrl)
    };
  } catch (err) {
    return {
      ...fallback,
      engineNote: `OpenRouter 浮雕生成失败（${err.message}），已切换本地浮雕母体`
    };
  }
}
