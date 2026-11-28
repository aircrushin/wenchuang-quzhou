/**
 * 南孔造物 · 衢州在地文化基因图谱与AI语义视觉转译器
 * Authentic Quzhou Cultural Symbol Knowledge Graph & Semantic-to-Geometry Translator
 */

export const QUZHOU_ARCHETYPES = {
  'lanke-weiqi': {
    id: 'lanke-weiqi',
    code: 'LK',
    name: '烂柯弈界',
    subtitle: '烂柯山 · 围棋仙地 · 时空弈纹',
    english: 'Lanke Mountain Weiqi Topology',
    origin: '浙江衢州 · 柯城区烂柯山天生石梁',
    heritageTag: '国家级非遗 · 围棋文化发源圣地',
    culturalStory:
      '晋代樵夫王质入石室观仙对弈，一局未终而斧柯已烂。「山中方一日，世上已千年」的时空折跃，化作弯曲石梁托起19路棋阵与年轮涟漪。',
    geometryGrammar: [
      '天生石梁拱形张力场调制棋盘纵横网',
      '古谱星位(天元/星/小目)黑白玉石节奏排布',
      '烂柯斧柄年轮同心圆弧表达时空折叠',
      '鎏金气眼连线界定视觉呼吸主轴'
    ],
    craftAffinity: ['scarf', 'coaster', 'cup', 'box', 'bookmark'],
    recommendedCarrier: 'scarf',
    defaultSymmetry: 'p4m',
    palettes: [
      {
        id: 'shiliang-ink',
        name: '石梁黛墨',
        bg: '#F2EDE3',
        primary: '#1E242B',
        secondary: '#8F5A3C',
        accent: '#C49A45',
        light: '#FAF7F1',
        pantones: [
          { role: '底色 / 开化素宣', code: 'PANTONE Warm Gray 1 C', hex: '#F2EDE3', cmyk: '4 / 5 / 10 / 0' },
          { role: '主纹 / 石梁黛黑', code: 'PANTONE 433 C', hex: '#1E242B', cmyk: '78 / 65 / 54 / 72' },
          { role: '辅纹 / 斧柯古赭', code: 'PANTONE 7573 C', hex: '#8F5A3C', cmyk: '28 / 60 / 72 / 24' },
          { role: '烫金 / 仙弈星金', code: 'PANTONE 871 C', hex: '#C49A45', cmyk: '20 / 34 / 78 / 6' }
        ]
      },
      {
        id: 'midnight-go',
        name: '玄石星盘',
        bg: '#1B2026',
        primary: '#EDE7DB',
        secondary: '#6B7E82',
        accent: '#D4AC58',
        light: '#F7F3EA',
        pantones: [
          { role: '底色 / 乌石玄墨', code: 'PANTONE 433 C', hex: '#1B2026', cmyk: '80 / 68 / 58 / 76' },
          { role: '主纹 / 蛤贝玉白', code: 'PANTONE 7527 C', hex: '#EDE7DB', cmyk: '6 / 7 / 12 / 0' },
          { role: '辅纹 / 山岚石青', code: 'PANTONE 5483 C', hex: '#6B7E82', cmyk: '58 / 36 / 38 / 12' },
          { role: '烫金 / 星位鎏金', code: 'PANTONE 871 C', hex: '#D4AC58', cmyk: '16 / 28 / 74 / 2' }
        ]
      }
    ]
  },

  'nankong-liqi': {
    id: 'nankong-liqi',
    code: 'NK',
    name: '南孔礼器',
    subtitle: '东南阙里 · 孔氏南宗家庙 · 银杏礼格',
    english: 'Southern Confucius Ritual Lattice',
    origin: '浙江衢州 · 府山街道孔氏南宗家庙',
    heritageTag: '国家级非遗 · 衢州祭孔大典 · 南孔圣地',
    culturalStory:
      '建炎南渡，衍圣公孔端友负楷木圣像赐居衢州，成就「东南阙里」。以家庙步步锦花窗、思鲁阁古银杏扇脉与衢州作揖礼双弧，构筑当代中式礼仪秩序。',
    geometryGrammar: [
      '宋明家庙步步锦回纹花窗构建四方礼序网格',
      '千年银杏双裂扇叶与二叉叶脉几何抽离',
      '衢州作揖礼对称弧线收束中心纹章',
      '朱丹与古金套色兼顾特种纸烫金与织锦工艺'
    ],
    craftAffinity: ['box', 'scarf', 'coaster', 'bookmark', 'cup'],
    recommendedCarrier: 'box',
    defaultSymmetry: 'p4m',
    palettes: [
      {
        id: 'jiamiao-cinnabar',
        name: '家庙朱丹',
        bg: '#F6F0E4',
        primary: '#9F2F25',
        secondary: '#26211D',
        accent: '#C99B3B',
        light: '#FCF9F2',
        pantones: [
          { role: '底色 / 礼笺宣白', code: 'PANTONE 7527 C', hex: '#F6F0E4', cmyk: '3 / 5 / 11 / 0' },
          { role: '主纹 / 阙里朱漆', code: 'PANTONE 7621 C', hex: '#9F2F25', cmyk: '22 / 88 / 86 / 20' },
          { role: '辅纹 / 碑拓松烟', code: 'PANTONE Black 6 C', hex: '#26211D', cmyk: '68 / 66 / 65 / 78' },
          { role: '烫金 / 银杏古金', code: 'PANTONE 871 C', hex: '#C99B3B', cmyk: '19 / 34 / 82 / 5' }
        ]
      },
      {
        id: 'imperial-vermilion',
        name: '丹漆金笺',
        bg: '#7C231D',
        primary: '#F3E9D6',
        secondary: '#451512',
        accent: '#DFB65D',
        light: '#FBF6EC',
        pantones: [
          { role: '底色 / 宫墙绛红', code: 'PANTONE 1815 C', hex: '#7C231D', cmyk: '28 / 90 / 85 / 38' },
          { role: '主纹 / 象牙素宣', code: 'PANTONE 7500 C', hex: '#F3E9D6', cmyk: '4 / 7 / 16 / 0' },
          { role: '辅纹 / 暗漆褐', code: 'PANTONE 4975 C', hex: '#451512', cmyk: '42 / 82 / 76 / 68' },
          { role: '烫金 / 电化铝金', code: 'PANTONE 871 C', hex: '#DFB65D', cmyk: '12 / 24 / 70 / 0' }
        ]
      }
    ]
  },

  'longyou-shiyun': {
    id: 'longyou-shiyun',
    code: 'LY',
    name: '龙游石韵',
    subtitle: '龙游石窟 · 60°斜凿纹 · 千古石刻',
    english: 'Longyou Grottoes Chisel Acoustic Field',
    origin: '浙江衢州 · 龙游县凤凰山红砂岩地宫',
    heritageTag: '世界第九大奇迹 · 古代地下工程奇观',
    culturalStory:
      '二十四座人工开凿于红砂岩中的地下巨殿，四壁与鱼尾形巨柱密布整齐划一的60°斜向鱼鳞凿痕，辅以洞壁骏马、神鸟、游鱼石刻，凝固了两千年前的金石韵律。',
    geometryGrammar: [
      '精确60°/120°人字形斜凿平行线组构成声学律动肌理',
      '鱼尾形地下巨柱棱面切割明暗几何带',
      '1号窟石刻马鸟鱼图腾转译为极简金石徽印',
      '等宽刻槽路径天然契合黄铜酸蚀与激光镂空加工'
    ],
    craftAffinity: ['bookmark', 'coaster', 'box', 'cup', 'scarf'],
    recommendedCarrier: 'bookmark',
    defaultSymmetry: 'cmm',
    palettes: [
      {
        id: 'danxia-sandstone',
        name: '砂岩金石',
        bg: '#EFE7DA',
        primary: '#8B3E2D',
        secondary: '#2B221D',
        accent: '#BE8F46',
        light: '#F8F3EA',
        pantones: [
          { role: '底色 / 岩壁霜白', code: 'PANTONE 7528 C', hex: '#EFE7DA', cmyk: '6 / 8 / 15 / 0' },
          { role: '主纹 / 龙游红砂', code: 'PANTONE 7522 C', hex: '#8B3E2D', cmyk: '28 / 76 / 78 / 28' },
          { role: '辅纹 / 地宫玄褐', code: 'PANTONE 412 C', hex: '#2B221D', cmyk: '64 / 68 / 68 / 74' },
          { role: '烫金 / 精工黄铜', code: 'PANTONE 872 C', hex: '#BE8F46', cmyk: '22 / 38 / 78 / 8' }
        ]
      },
      {
        id: 'cavern-bronze',
        name: '地宫玄铜',
        bg: '#231C18',
        primary: '#D4A85C',
        secondary: '#9E4B38',
        accent: '#EFE5D1',
        light: '#F7F0E2',
        pantones: [
          { role: '底色 / 石窟深褐', code: 'PANTONE 412 C', hex: '#231C18', cmyk: '66 / 70 / 72 / 80' },
          { role: '主纹 / 錾刻古铜', code: 'PANTONE 872 C', hex: '#D4A85C', cmyk: '16 / 30 / 72 / 2' },
          { role: '辅纹 / 砂岩赤褐', code: 'PANTONE 7522 C', hex: '#9E4B38', cmyk: '24 / 70 / 72 / 20' },
          { role: '提亮 / 霜石浅金', code: 'PANTONE 7500 C', hex: '#EFE5D1', cmyk: '6 / 8 / 18 / 0' }
        ]
      }
    ]
  },

  'jianglang-yingbai': {
    id: 'jianglang-yingbai',
    code: 'JL',
    name: '江郎莹白',
    subtitle: '江郎三爿石 · 丹霞层理 · 衢州莹白瓷',
    english: 'Mount Jianglang Danxia & Yingbai Porcelain',
    origin: '浙江衢州 · 江山江郎山世遗 & 柯城莹白瓷窑口',
    heritageTag: '世界自然遗产 · 衢州非遗莹白瓷工艺',
    culturalStory:
      '江郎山郎峰、亚峰、灵峰三爿丹霞巨石拔地冲天，裂开三百米「一线天」；与明清「白如玉、明如镜、薄如纸」的衢州莹白瓷开片肌理融汇，成就山骨瓷魂。',
    geometryGrammar: [
      '三爿巨石垂直错落山脊与一线天鎏金光隙',
      '丹霞水平沉积岩层线形成疏密建筑韵律',
      '衢州莹白瓷釉面冰裂开片拓扑网柔和过渡',
      '360°周长数学闭环专供瓷杯高温烤花贴纸'
    ],
    craftAffinity: ['cup', 'coaster', 'scarf', 'box', 'bookmark'],
    recommendedCarrier: 'cup',
    defaultSymmetry: 'p2',
    palettes: [
      {
        id: 'yingbai-celadon',
        name: '莹白青釉',
        bg: '#EEF3F0',
        primary: '#2A4A4C',
        secondary: '#B44B3A',
        accent: '#C49A4A',
        light: '#F8FAF8',
        pantones: [
          { role: '底色 / 莹白玉釉', code: 'PANTONE 5527 C', hex: '#EEF3F0', cmyk: '7 / 2 / 5 / 0' },
          { role: '主纹 / 岚山苍青', code: 'PANTONE 5473 C', hex: '#2A4A4C', cmyk: '82 / 46 / 52 / 36' },
          { role: '辅纹 / 丹霞赤崖', code: 'PANTONE 7521 C', hex: '#B44B3A', cmyk: '18 / 76 / 74 / 12' },
          { role: '描金 / 一线天金', code: 'PANTONE 871 C', hex: '#C49A4A', cmyk: '20 / 34 / 76 / 6' }
        ]
      },
      {
        id: 'danxia-mist',
        name: '赤崖晨岚',
        bg: '#F4EDE4',
        primary: '#A33F30',
        secondary: '#375558',
        accent: '#C69943',
        light: '#FAF6F0',
        pantones: [
          { role: '底色 / 云雾素坯', code: 'PANTONE Warm Gray 1 C', hex: '#F4EDE4', cmyk: '4 / 6 / 10 / 0' },
          { role: '主纹 / 三爿丹赤', code: 'PANTONE 7522 C', hex: '#A33F30', cmyk: '22 / 80 / 78 / 16' },
          { role: '辅纹 / 青岚深黛', code: 'PANTONE 5473 C', hex: '#375558', cmyk: '76 / 44 / 48 / 28' },
          { role: '描金 / 晨光金线', code: 'PANTONE 871 C', hex: '#C69943', cmyk: '19 / 34 / 78 / 5' }
        ]
      }
    ]
  },

  'qianyuan-zhimai': {
    id: 'qianyuan-zhimai',
    code: 'QY',
    name: '钱源纸脉',
    subtitle: '钱江源头 · 千年开化纸 · 廿八都飞檐',
    english: 'Qiantang Headwaters & Kaihua Imperial Paper',
    origin: '浙江衢州 · 开化钱江源国家公园 & 江山廿八都',
    heritageTag: '明清御用开化纸 · 纸寿千年 · 钱塘源头',
    culturalStory:
      '钱塘江自开化百际沟清泉奔涌而出，润泽荛花草木，成就《四库全书》御用「开化纸」。以源头等高水脉交织手工纸纤维与廿八都叠瓦几何，呈现清雅东方自然观。',
    geometryGrammar: [
      '周期性无散度流场生成钱江源等高水脉波纹',
      '开化纸荛花植物长纤维有机散落与平衡留白',
      '廿八都古镇叠瓦飞檐阶梯三角锚定构图',
      '低饱和青靛苔绿配色适配布面提花与特种纸印艺'
    ],
    craftAffinity: ['coaster', 'scarf', 'cup', 'box', 'bookmark'],
    recommendedCarrier: 'coaster',
    defaultSymmetry: 'p2',
    palettes: [
      {
        id: 'kaihua-source',
        name: '纸脉青源',
        bg: '#F2ECE0',
        primary: '#233C4E',
        secondary: '#52735E',
        accent: '#B85A3A',
        light: '#F9F5EC',
        pantones: [
          { role: '底色 / 开化本白', code: 'PANTONE 7500 C', hex: '#F2ECE0', cmyk: '5 / 6 / 13 / 0' },
          { role: '主纹 / 溪源青靛', code: 'PANTONE 5405 C', hex: '#233C4E', cmyk: '86 / 62 / 42 / 38' },
          { role: '辅纹 / 钱源苔绿', code: 'PANTONE 5555 C', hex: '#52735E', cmyk: '66 / 34 / 58 / 18' },
          { role: '点缀 / 印泥赭朱', code: 'PANTONE 7579 C', hex: '#B85A3A', cmyk: '18 / 68 / 76 / 10' }
        ]
      },
      {
        id: 'nianbadu-moss',
        name: '古镇青瓦',
        bg: '#EAECE7',
        primary: '#2C3A36',
        secondary: '#6B7E6E',
        accent: '#B98D42',
        light: '#F5F7F3',
        pantones: [
          { role: '底色 / 雨霁素灰', code: 'PANTONE 7541 C', hex: '#EAECE7', cmyk: '8 / 4 / 8 / 0' },
          { role: '主纹 / 飞檐黛瓦', code: 'PANTONE 447 C', hex: '#2C3A36', cmyk: '74 / 54 / 62 / 56' },
          { role: '辅纹 / 竹林烟青', code: 'PANTONE 5565 C', hex: '#6B7E6E', cmyk: '56 / 34 / 52 / 14' },
          { role: '烫金 / 古檐铜金', code: 'PANTONE 871 C', hex: '#B98D42', cmyk: '22 / 38 / 80 / 8' }
        ]
      }
    ]
  }
};

export const PHYSICAL_CARRIERS = {
  cup: {
    id: 'cup',
    name: '衢州莹白瓷 · 品茗杯',
    shortName: '莹白瓷品茗杯',
    english: 'Yingbai Porcelain Tea Cup',
    layoutMode: 'cup-wrap',
    craftProcess: '800°C 高温釉上花纸烤花 + 24K真金描口沿',
    dimensionsMm: { width: 238.76, height: 78, diameter: 76, wallMm: 2.8 },
    constraints: {
      minStrokeMm: 0.35,
      maxSpotColors: 4,
      bleedMm: 2.0,
      safeMarginMm: 5.0,
      requiresSeamlessX: true
    },
    localSupplyChain: '衢州柯城非遗莹白瓷工坊 / 龙泉青瓷协作窑口',
    materialSpec: '衢州本地高岭莹白瓷泥 · 1320°C还原焰素烧 · 800°C低温烤花贴纸 · 含金量12%德国贺利氏金水描边',
    moqPricing: [
      { qty: 100, plateFee: 1800, material: 24, process: 11, packaging: 9.5, retail: 168 },
      { qty: 500, plateFee: 1800, material: 19, process: 7.5, packaging: 6.8, retail: 168 },
      { qty: 2000, plateFee: 0, material: 15.5, process: 5.2, packaging: 4.9, retail: 168 }
    ]
  },
  scarf: {
    id: 'scarf',
    name: '烂柯 · 90cm 真丝方巾',
    shortName: '90cm真丝方巾',
    english: '90x90cm Mulberry Silk Scarf',
    layoutMode: 'scarf',
    craftProcess: '16姆米桑蚕素绉缎 · 300DPI数码渗透印 / 12mm手工卷边',
    dimensionsMm: { width: 900, height: 900, hemMm: 12 },
    constraints: {
      minStrokeMm: 0.25,
      maxSpotColors: 4,
      bleedMm: 12.0,
      safeMarginMm: 18.0,
      requiresSeamlessX: false
    },
    localSupplyChain: '浙西丝绸数码印染中心 / 杭州万事利协作打样线',
    materialSpec: '100% 6A级桑蚕丝 16姆米斜纹绸 · 活性环保染料双面渗透 · 12mm手工精细卷边',
    moqPricing: [
      { qty: 100, plateFee: 600, material: 78, process: 26, packaging: 14, retail: 398 },
      { qty: 500, plateFee: 0, material: 68, process: 18, packaging: 9.5, retail: 398 },
      { qty: 2000, plateFee: 0, material: 61, process: 13.5, packaging: 7.2, retail: 398 }
    ]
  },
  box: {
    id: 'box',
    name: '南孔有礼 · 烫金礼盒包装',
    shortName: '烫金礼盒刀版',
    english: 'Rigid Foil-Stamped Gift Box',
    layoutMode: 'seamless',
    craftProcess: '350g特种开化棉纹纸 · 专色胶印 + 871C电化铝烫金 + 模切压痕',
    dimensionsMm: { width: 95, depth: 95, height: 105, bleedMm: 3 },
    constraints: {
      minStrokeMm: 0.3,
      maxSpotColors: 4,
      bleedMm: 3.0,
      safeMarginMm: 4.0,
      requiresSeamlessX: false
    },
    localSupplyChain: '衢州智造新城特种纸包装厂 / 开化手工纸联名面纸',
    materialSpec: '350g FSC认证开化棉麻特种艺术纸 · 4专色胶印 + 局部激凸(0.4mm) + 库尔兹871C哑金烫印 + 激光刀模压痕',
    moqPricing: [
      { qty: 100, plateFee: 2400, material: 8.5, process: 7.2, packaging: 1.5, retail: 68 },
      { qty: 500, plateFee: 2400, material: 6.2, process: 4.1, packaging: 1.0, retail: 68 },
      { qty: 2000, plateFee: 0, material: 4.6, process: 2.4, packaging: 0.6, retail: 68 }
    ]
  },
  bookmark: {
    id: 'bookmark',
    name: '龙游石韵 · H62黄铜激光书签',
    shortName: '黄铜激光书签',
    english: 'CNC / Laser-Etched H62 Brass Bookmark',
    layoutMode: 'emblem',
    craftProcess: '0.8mm H62精工黄铜 · 激光镂空切割 + 双面0.25mm蚀刻 + PVD抗氧化',
    dimensionsMm: { width: 42, height: 132, thickness: 0.8 },
    constraints: {
      minStrokeMm: 0.45,
      maxSpotColors: 2,
      bleedMm: 0.0,
      safeMarginMm: 2.2,
      requiresBridgeCheck: true
    },
    localSupplyChain: '龙游精密五金蚀刻工坊 / 浙江永康激光微加工协作厂',
    materialSpec: '0.8mm国标H62精工拉丝黄铜 · 光纤激光精密外框切割(±0.05mm) · 半透蚀刻纹样 · 防指纹哑光封釉 + 真丝流苏',
    moqPricing: [
      { qty: 100, plateFee: 850, material: 9.2, process: 8.8, packaging: 5.5, retail: 79 },
      { qty: 500, plateFee: 850, material: 7.5, process: 5.2, packaging: 3.8, retail: 79 },
      { qty: 2000, plateFee: 0, material: 6.4, process: 3.1, packaging: 2.6, retail: 79 }
    ]
  },
  coaster: {
    id: 'coaster',
    name: '钱源 · 3D浮雕文创茶托',
    shortName: '3D浮雕茶托',
    english: '3D-Printable Sculptural Relief Coaster',
    layoutMode: 'emblem',
    craftProcess: 'CNC紫光檀/胡桃木精雕 或 陶瓷硅胶注浆母模 (水密STL直出)',
    dimensionsMm: { diameter: 90, baseMm: 3.8, reliefMm: 1.8, rimMm: 5.2 },
    constraints: {
      minStrokeMm: 0.55,
      maxSpotColors: 2,
      bleedMm: 0.0,
      safeMarginMm: 4.5,
      requiresWatertightSTL: true
    },
    localSupplyChain: '开化根雕木艺CNC精雕工坊 / 衢州3D打印树脂母模中心',
    materialSpec: 'Ø90mm × 5.6mm 水密3D浮雕模型 · 适配光固化树脂母模翻制莹白瓷 / 3轴CNC黑胡桃木精雕 / 桌面FDM直打验证',
    moqPricing: [
      { qty: 100, plateFee: 1200, material: 14, process: 12.5, packaging: 6.5, retail: 118 },
      { qty: 500, plateFee: 1200, material: 10.5, process: 7.4, packaging: 4.8, retail: 118 },
      { qty: 2000, plateFee: 0, material: 8.2, process: 4.9, packaging: 3.2, retail: 118 }
    ]
  }
};

export const CURATED_PROMPTS = [
  {
    label: '烂柯弈茶 · 丝绸方巾',
    text: '山中方一日世上已千年，以烂柯山天生石梁与围棋星位为骨架，融入一丝莹白瓷开片气息，做一款90cm商务真丝方巾'
  },
  {
    label: '东南阙里 · 中秋礼盒',
    text: '孔氏南宗家庙秋日银杏雨与步步锦花窗，朱漆配鎏金，为衢州有礼打造一款高定烫金茶叶礼盒刀版'
  },
  {
    label: '龙游地宫 · 黄铜书签',
    text: '龙游石窟60度鱼鳞斜凿纹与地下石柱折面光影，克制凌厉的金石质感，做成H62黄铜激光镂空书签'
  },
  {
    label: '江郎三爿 · 莹白瓷杯',
    text: '江郎山三爿丹霞巨石配一线天金光，融合衢州非遗莹白瓷青釉开片，设计360度无缝烤花品茗杯'
  },
  {
    label: '钱江源头 · 浮雕茶托',
    text: '钱江源头清溪等高水脉与千年开化纸植物纤维，叠合廿八都飞檐节奏，生成可直接CNC与3D打印的浮雕茶托'
  }
];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 9000 + 1000;
}

/**
 * Semantic Cultural Translator:
 * Maps natural-language Quzhou cultural briefs to structured geometric & manufacturing parameters
 * with an explicit visual translation reasoning chain.
 */
export function translateCulturalBrief(promptText) {
  const text = (promptText || '').trim();
  if (!text) {
    return null;
  }

  const archetypeSignals = {
    'lanke-weiqi': ['烂柯', '围棋', '棋', '石梁', '王质', '弈', '千年', '星位', '天元', '斧', '黑白', 'lanke', 'weiqi', 'go'],
    'nankong-liqi': ['南孔', '孔子', '家庙', '有礼', '银杏', '阙里', '花窗', '步步锦', '作揖', '朱漆', '礼', '中秋', 'nankong', 'confucius'],
    'longyou-shiyun': ['龙游', '石窟', '斜凿', '凿痕', '地宫', '红砂岩', '石柱', '石刻', '金石', '黄铜', 'longyou', 'grotto'],
    'jianglang-yingbai': ['江郎', '三爿', '丹霞', '一线天', '莹白瓷', '瓷', '开片', '冰裂', '青釉', '茶杯', '品茗', 'jianglang', 'porcelain'],
    'qianyuan-zhimai': ['钱江源', '钱源', '开化纸', '开化', '廿八都', '飞檐', '溪', '水脉', '纤维', '根雕', '胡桃木', 'kaihua', 'paper']
  };

  const carrierSignals = {
    cup: ['杯', '瓷', '茶具', '盖碗', '烤花', '花纸', '品茗', 'cup', 'mug', 'porcelain'],
    scarf: ['方巾', '丝巾', '丝绸', '真丝', '领巾', '织锦', 'scarf', 'silk'],
    box: ['礼盒', '包装', '刀版', '盒子', '烫金', '伴手礼', '茶礼', 'box', 'packaging'],
    bookmark: ['书签', '黄铜', '金属', '激光', '镂空', '文房', '镇纸', 'bookmark', 'brass'],
    coaster: ['茶托', '杯垫', '浮雕', '3d', '3D', '打印', 'stl', 'STL', '木雕', '印章', 'coaster', 'relief']
  };

  const scores = Object.keys(archetypeSignals).map((id) => {
    let score = 0;
    const hits = [];
    for (const kw of archetypeSignals[id]) {
      if (text.toLowerCase().includes(kw.toLowerCase())) {
        score += kw.length >= 2 ? 3 : 1.5;
        hits.push(kw);
      }
    }
    return { id, score, hits };
  });
  scores.sort((a, b) => b.score - a.score);

  const primaryId = scores[0].score > 0 ? scores[0].id : 'lanke-weiqi';
  const secondaryCandidate = scores[1] && scores[1].score > 0 ? scores[1].id : null;

  let carrierId = QUZHOU_ARCHETYPES[primaryId].recommendedCarrier;
  let bestCarrierScore = 0;
  const carrierHits = [];
  for (const [cid, kws] of Object.entries(carrierSignals)) {
    let cscore = 0;
    for (const kw of kws) {
      if (text.toLowerCase().includes(kw.toLowerCase())) {
        cscore += kw.length >= 2 ? 3 : 1.5;
        carrierHits.push(kw);
      }
    }
    if (cscore > bestCarrierScore) {
      bestCarrierScore = cscore;
      carrierId = cid;
    }
  }

  const density = /繁复|密|满版|华丽|厚重|盛大/.test(text)
    ? 0.78
    : /极简|疏朗|留白|清雅|克制|素/.test(text)
      ? 0.36
      : 0.56;

  const foilWeight = /烫金|金光|鎏金|描金|高定|黄铜|华贵|秋日/.test(text)
    ? 0.76
    : /素雅|淡墨|水墨|原木/.test(text)
      ? 0.32
      : 0.54;

  const paletteIndex = /玄|暗|夜|深色|黑|宫墙|绛/.test(text) ? 1 : 0;
  const fusionRatio = secondaryCandidate ? 0.32 : 0.14;
  const secondaryId =
    secondaryCandidate ||
    (primaryId === 'lanke-weiqi' ? 'jianglang-yingbai' : primaryId === 'nankong-liqi' ? 'qianyuan-zhimai' : 'lanke-weiqi');

  const carrier = PHYSICAL_CARRIERS[carrierId];
  const primaryArch = QUZHOU_ARCHETYPES[primaryId];
  const secondaryArch = QUZHOU_ARCHETYPES[secondaryId];
  const seed = hashString(text);

  const rationale = [
    {
      stage: '01 意象抽取',
      summary: `识别核心母题「${primaryArch.name}」${scores[0].hits.length ? `（命中：${scores[0].hits.slice(0, 4).join(' / ')}）` : '（语境推演）'}，叠合「${secondaryArch.name}」${Math.round(fusionRatio * 100)}% 辅助肌理。`
    },
    {
      stage: '02 几何转译',
      summary: `${primaryArch.geometryGrammar[0]}；节奏密度设为 ${Math.round(density * 100)}%，金线/浮雕强调比重 ${Math.round(foilWeight * 100)}%。`
    },
    {
      stage: '03 实体工艺约束',
      summary: `锁定载体「${carrier.name}」，自动启用 ${carrier.constraints.minStrokeMm}mm 最小线宽公差与 ${carrier.constraints.maxSpotColors} 专色分版校验。`
    }
  ];

  return {
    archetypeId: primaryId,
    secondaryId,
    fusionRatio,
    carrierId,
    paletteIndex,
    density,
    foilWeight,
    strokeMm: Math.max(carrier.constraints.minStrokeMm + 0.12, 0.48),
    symmetry: primaryArch.defaultSymmetry,
    seed,
    rationale,
    designCode: `QZ-${primaryArch.code}-${seed}`
  };
}
