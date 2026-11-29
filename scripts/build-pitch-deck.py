r"""
南孔造物 · 冲奖答辩 PPT 自动生成脚本 (16:9 宋韵博物馆美学)
Generates an editable, high-craft 10-slide competition deck:
  D:\wenchuang-quzhou\南孔造物-冲奖答辩PPT.pptx
"""

import os
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DELIV = os.path.join(ROOT, "deliverables")
OUT_PPTX = os.path.join(ROOT, "南孔造物-冲奖答辩PPT.pptx")

# Song-dynasty / Museum Editorial Palette
C_BG = RGBColor(0xF6, 0xF2, 0xEA)        # 宣纸暖白
C_CARD = RGBColor(0xFD, 0xFB, 0xF7)      # 亮宣白卡
C_STONE = RGBColor(0xEB, 0xE3, 0xD5)     # 温润石纹
C_DARK = RGBColor(0x16, 0x1D, 0x1E)      # 松烟深墨
C_DARK2 = RGBColor(0x23, 0x2D, 0x2F)     # 墨青底卡
C_INK = RGBColor(0x1E, 0x26, 0x28)       # 正文深墨
C_MUTED = RGBColor(0x5E, 0x67, 0x68)     # 灰青辅文
C_RED = RGBColor(0xA9, 0x35, 0x29)       # 朱砂印红
C_GOLD = RGBColor(0xB8, 0x8A, 0x36)      # 871C 鎏金
C_CELADON = RGBColor(0x3B, 0x5E, 0x58)   # 莹白青釉
C_WHITE = RGBColor(0xFA, 0xF7, 0xF0)     # 暖白字
C_BORDER = RGBColor(0xD8, 0xCE, 0xBE)    # 淡金边框

FONT_SERIF = "Noto Serif SC"
FONT_SANS = "Microsoft YaHei"


def set_bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, x, y, w, h, fill_color=None, line_color=None, line_pt=1.0, rounded=False):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    sh = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded:
        sh.adjustments[0] = 0.06
    if fill_color is not None:
        sh.fill.solid()
        sh.fill.fore_color.rgb = fill_color
    else:
        sh.fill.background()
    if line_color is not None:
        sh.line.color.rgb = line_color
        sh.line.width = Pt(line_pt)
    else:
        sh.line.fill.background()
    return sh


def add_text(slide, x, y, w, h, text, size=14, color=C_INK, font=FONT_SANS,
             bold=False, align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP, line_spacing=1.25):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(0.04)
    tf.margin_right = Inches(0.04)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    lines = text.split("\n")
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        run = p.add_run()
        run.text = line
        run.font.name = font
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
    return tb


def add_image_fit(slide, img_path, x, y, w, h, border_color=C_BORDER, pad=0.06):
    if border_color is not None:
        add_rect(slide, x, y, w, h, fill_color=C_CARD, line_color=border_color, line_pt=1.0)
    ix, iy, iw, ih = x + pad, y + pad, w - 2 * pad, h - 2 * pad
    with Image.open(img_path) as im:
        pw, ph = im.size
    img_ratio = pw / ph
    box_ratio = iw / ih
    if img_ratio > box_ratio:
        dw = iw
        dh = iw / img_ratio
    else:
        dh = ih
        dw = ih * img_ratio
    dx = ix + (iw - dw) / 2.0
    dy = iy + (ih - dh) / 2.0
    slide.shapes.add_picture(img_path, Inches(dx), Inches(dy), Inches(dw), Inches(dh))


def add_header(slide, page_num, section_tag, title, subtitle=None):
    set_bg(slide, C_BG)
    # Top thin editorial accent bar
    add_rect(slide, 0.0, 0.0, 13.333, 0.06, fill_color=C_CELADON)
    add_rect(slide, 0.0, 0.0, 2.2, 0.06, fill_color=C_RED)
    # Cinnabar seal tag
    add_rect(slide, 0.60, 0.34, 0.10, 0.34, fill_color=C_RED)
    add_text(slide, 0.78, 0.32, 4.5, 0.36, section_tag.upper(), size=11, color=C_RED, bold=True)
    # Page badge top-right
    add_text(slide, 11.4, 0.32, 1.33, 0.34, f"{page_num:02d} / 10", size=11, color=C_MUTED, align=PP_ALIGN.RIGHT, bold=True)
    # Main title
    add_text(slide, 0.60, 0.68, 12.1, 0.58, title, size=26, color=C_INK, font=FONT_SERIF, bold=True)
    if subtitle:
        add_text(slide, 0.60, 1.24, 12.1, 0.38, subtitle, size=13, color=C_MUTED)
    # Subtle divider line
    add_rect(slide, 0.60, 1.66, 12.13, 0.015, fill_color=C_BORDER)
    # Footer
    add_text(slide, 0.60, 7.12, 7.0, 0.28, "南孔造物 · 衢州文化视觉转译与实体产线生成引擎 (Quzhou Craft Engine)", size=9.5, color=C_MUTED)
    add_text(slide, 9.6, 7.12, 3.13, 0.28, "让文化有出处 · 让 AI 懂工艺 · 让设计直通工厂", size=9.5, color=C_GOLD, align=PP_ALIGN.RIGHT)


def add_notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


def build_deck():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    img_studio = os.path.join(DELIV, "showcase-studio-3d.png")
    img_patterns = os.path.join(DELIV, "showcase-quzhou-patterns.png")
    img_proofs = os.path.join(DELIV, "showcase-manufacturing-proofs.png")
    img_bambu = os.path.join(DELIV, "showcase-bambu-slicer.jpg")

    # Prepare a clean cropped hero closeup of the 3D porcelain cup for Cover P01
    hero_crop_path = os.path.join(DELIV, "_cover_cup_crop.png")
    with Image.open(img_studio) as im:
        W, H = im.size
        crop = im.crop((int(W * 0.22), int(H * 0.12), int(W * 0.79), int(H * 0.94)))
        crop.save(hero_crop_path)

    # =========================================================================
    # P01: COVER
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, C_DARK)
    add_rect(s1, 0.0, 0.0, 13.333, 0.08, fill_color=C_GOLD)
    add_rect(s1, 0.0, 0.0, 2.8, 0.08, fill_color=C_RED)

    # Cinnabar seal badge
    seal = add_rect(s1, 0.75, 0.88, 0.88, 0.88, fill_color=C_RED, rounded=True)
    add_text(s1, 0.75, 0.94, 0.88, 0.78, "南孔\n造物", size=20, color=C_WHITE, font=FONT_SERIF, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE, line_spacing=1.05)
    add_text(s1, 1.82, 0.96, 5.2, 0.34, "QUZHOU CRAFT ENGINE · 工业级 AI 文创产线", size=12, color=C_GOLD, bold=True)
    add_text(s1, 1.82, 1.32, 5.2, 0.36, "南孔圣地 · 衢州有礼 · 数字化实体制造闭环", size=12, color=RGBColor(0xB8, 0xC2, 0xC4))

    add_text(s1, 0.75, 2.15, 6.2, 1.55, "衢州文化视觉转译与\n实体产线生成引擎", size=38, color=C_WHITE, font=FONT_SERIF, bold=True, line_spacing=1.22)
    add_text(s1, 0.75, 3.88, 6.0, 0.95, "别人用 AI 画概念图，停在 JPG；\n我们用多模态 AI 编译文化基因、自动修复工厂公差，\n30 秒直出可量产的 CAD 刀模、水密 3D STL 与 A4 工厂打样单。", size=15, color=RGBColor(0xD5, 0xDC, 0xDE), line_spacing=1.45)

    # 4 deliverable pills
    pills = ["1:1mm 分层 SVG", "AutoCAD R12 DXF", "51,840面 水密STL", "A4 工厂单 & BOM"]
    for i, label in enumerate(pills):
        px = 0.75 + (i % 2) * 2.95
        py = 5.20 + (i // 2) * 0.62
        add_rect(s1, px, py, 2.75, 0.46, fill_color=C_DARK2, line_color=C_GOLD, line_pt=0.9, rounded=True)
        add_text(s1, px, py + 0.05, 2.75, 0.36, label, size=12.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    # Right hero visual frame
    add_rect(s1, 7.15, 0.75, 5.48, 5.95, fill_color=C_BG, line_color=C_GOLD, line_pt=1.5)
    add_image_fit(s1, hero_crop_path, 7.22, 0.82, 5.34, 5.36, border_color=None, pad=0.02)
    add_text(s1, 7.25, 6.22, 5.28, 0.38, "江郎莹白 × 衢州非遗莹白瓷品茗杯 · WebGL1 实时柔光打样", size=11, color=C_INK, align=PP_ALIGN.CENTER, bold=True)

    add_text(s1, 0.75, 6.86, 11.8, 0.32, "让文化有出处  ·  让 AI 懂工艺  ·  让设计直通工厂", size=12, color=C_GOLD)
    add_notes(s1, "开场 20 秒：各位评委好，这是「南孔造物」——面向衢州在地文化的 AI 视觉转译与实体产线引擎。当前 99% 的 AI 文创停留在像素概念图，我们直接把链路打通到了可开模、可切片、可报价的工厂制造文件。")

    # =========================================================================
    # P02: INDUSTRY PAIN POINTS vs SOLUTION
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    add_header(s2, 2, "01 · 破题与痛点", "为什么 99% 的 AI 文创工具停在“概念图”？",
               "文创落地最大的鸿沟不是“画得像不像”，而是工厂能不能接单开模、算清成本。")

    # Left Pain Card
    add_rect(s2, 0.60, 1.95, 5.85, 3.85, fill_color=C_CARD, line_color=C_BORDER, line_pt=1.0, rounded=True)
    add_rect(s2, 0.60, 1.95, 5.85, 0.54, fill_color=C_STONE)
    add_text(s2, 0.82, 2.04, 5.4, 0.38, "传统 AI 生图工具（MJ / 即梦 / SD）的落地死结", size=15, color=C_INK, font=FONT_SERIF, bold=True)
    pains = [
        ("无物理尺寸与分版", "输出不可分色的像素 JPG，无法提供 1:1mm 矢量路径与 871C 烫金专色版"),
        ("不懂工艺公差被退单", "黄铜蚀刻 <0.45mm 断线、瓷器烤花 <0.35mm 糊版，工厂无法直接生产"),
        ("3D 网格破面不可打印", "AI 3D 生成普遍存在非流形边、零厚度壳体，切片软件报错无法 CNC/打印"),
        ("周期长、起订门槛高", "传统采风→打稿→刀模→报价需 14 天与万元级前期费用，难以小单测款")
    ]
    for idx, (t, desc) in enumerate(pains):
        yy = 2.66 + idx * 0.74
        add_text(s2, 0.85, yy, 5.35, 0.28, f"×  {t}", size=13, color=C_RED, bold=True)
        add_text(s2, 1.12, yy + 0.27, 5.10, 0.42, desc, size=11, color=C_MUTED)

    # Right Solution Card
    add_rect(s2, 6.88, 1.95, 5.85, 3.85, fill_color=C_DARK, line_color=C_GOLD, line_pt=1.4, rounded=True)
    add_rect(s2, 6.88, 1.95, 5.85, 0.54, fill_color=C_CELADON)
    add_text(s2, 7.10, 2.04, 5.4, 0.38, "南孔造物：面向制造业的“可制造 AI 产线”", size=15, color=C_WHITE, font=FONT_SERIF, bold=True)
    wins = [
        ("多模态语义 → 工业参数", "自然语言 + 衢州实景图 + 预算上限，直接编译为主副基因与制造参数"),
        ("AI × DFM 闭环自修复", "实时检测线宽公差与 BOM 超支，Agent 3 秒自动修复至 DFM PASS"),
        ("51,840 面 100% 水密 STL", "2.5D 具象浮雕强约束 ≥0.55mm 特征，Bambu Studio 零报错一次过切"),
        ("30 秒直通衢州本地工厂", "同步导出 SVG / 分层 DXF / STL / A4 工厂单，支持 100 件小单柔性起订")
    ]
    for idx, (t, desc) in enumerate(wins):
        yy = 2.66 + idx * 0.74
        add_text(s2, 7.12, yy, 5.35, 0.28, f"✓  {t}", size=13, color=C_GOLD, bold=True)
        add_text(s2, 7.38, yy + 0.27, 5.10, 0.42, desc, size=11, color=RGBColor(0xD2, 0xDC, 0xDE))

    # Bottom 3 KPI strips
    kpis = [("14 天 → 30 秒", "从文化需求到全套工厂交付包"), ("0 非流形边", "5 套 51,840 面水密 STL 全数过检"), ("100 件起订", "BOM 成本与毛利实时透明核算")]
    for i, (big, sub) in enumerate(kpis):
        kx = 0.60 + i * 4.14
        add_rect(s2, kx, 6.02, 3.85, 0.88, fill_color=C_CARD, line_color=C_GOLD, line_pt=1.0, rounded=True)
        add_text(s2, kx + 0.18, 6.10, 3.5, 0.42, big, size=20, color=C_RED, font=FONT_SERIF, bold=True)
        add_text(s2, kx + 0.18, 6.53, 3.5, 0.30, sub, size=11, color=C_MUTED)
    add_notes(s2, "这一页明确差异化：我们不是又一个文生图壳子，而是用 AI 求解制造业的几何、公差与成本约束。")

    # =========================================================================
    # P03: 5 QUZHOU CULTURAL GENES
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    add_header(s3, 3, "02 · 在地文化内核", "五大衢州文化基因库：有出处、可求解、不拼贴",
               "将衢州最具辨识度的历史地标与非遗工艺抽象为参数化母体，支持任意双基因权重融合。")

    add_image_fit(s3, img_patterns, 0.60, 1.90, 7.35, 5.00, border_color=C_BORDER)

    genes = [
        ("LK · 烂柯弈界", "烂柯山天生石梁弧场 × 19 路围棋星位拓扑 × 斧柯年轮"),
        ("NK · 南孔礼器", "孔氏南宗家庙步步锦花窗 × 千年银杏扇脉 × 作揖礼双弧"),
        ("LY · 龙游石韵", "龙游石窟 60° 人字斜凿声波肌理 × 1 号窟马鸟鱼石刻徽纹"),
        ("JL · 江郎莹白", "江郎山三爿丹霞峭壁与一线天金光 × 非遗莹白瓷冰裂开片"),
        ("QY · 钱源纸脉", "钱江源周期水脉 × 千年开化纸纤维 × 廿八都叠瓦飞檐")
    ]
    for i, (gname, gdesc) in enumerate(genes):
        gy = 1.90 + i * 1.01
        add_rect(s3, 8.20, gy, 4.53, 0.90, fill_color=C_CARD, line_color=C_BORDER, line_pt=0.9, rounded=True)
        add_rect(s3, 8.20, gy, 0.08, 0.90, fill_color=C_RED if i == 3 else C_CELADON)
        add_text(s3, 8.42, gy + 0.08, 4.2, 0.30, gname, size=13.5, color=C_INK, font=FONT_SERIF, bold=True)
        add_text(s3, 8.42, gy + 0.39, 4.18, 0.46, gdesc, size=10.5, color=C_MUTED, line_spacing=1.2)
    add_notes(s3, "所有纹样都严格遵循四方连续或周长闭环数学约束，0.00mm 拼接误差，且直接携带衢州在地非遗工艺溯源。")

    # =========================================================================
    # P04: SYSTEM ARCHITECTURE (DUAL-LAYER ANTI-HALLUCINATION)
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    add_header(s4, 4, "03 · 核心架构", "「多模态 AI 编排 × 确定性工业内核」双层防幻觉架构",
               "大模型负责文化理解、审美配比与创意题跋；底层数学引擎强制钳制物理公差与拓扑零缺陷。")

    stages = [
        ("01 多模态输入", C_CELADON, ["自然语言场景描述", "衢州实景/文物参考图", "单件预算上限约束", "目标受众与礼赠语境"]),
        ("02 OpenRouter AI 编译", C_RED, ["Qwen2.5-VL / DeepSeek", "主副基因融合配比求解", "3 步文化转译推理链", "双语溯源卡 & 2.5D 浮雕"]),
        ("03 DFM 闭环自修复", C_GOLD, ["实时读取线宽与 BOM", "识别蚀刻/烤花/打印风险", "自动放宽公差与疏密", "推荐最优 MOQ 摊薄版费"]),
        ("04 确定性制造内核", C_DARK, ["严格 Schema 物理钳制", "1:1mm 分层 SVG / 871C", "AutoCAD R12 分层 DXF", "51,840 面水密 STL / PDF"])
    ]
    for i, (stitle, scolor, bullets) in enumerate(stages):
        sx = 0.60 + i * 3.09
        add_rect(s4, sx, 2.02, 2.86, 3.65, fill_color=C_CARD, line_color=C_BORDER, line_pt=1.0, rounded=True)
        add_rect(s4, sx, 2.02, 2.86, 0.56, fill_color=scolor)
        add_text(s4, sx + 0.12, 2.11, 2.62, 0.38, stitle, size=13.5, color=C_WHITE, font=FONT_SERIF, bold=True, align=PP_ALIGN.CENTER)
        for j, b in enumerate(bullets):
            add_text(s4, sx + 0.18, 2.78 + j * 0.68, 2.50, 0.55, f"▪  {b}", size=12, color=C_INK, line_spacing=1.2)
        if i < 3:
            add_text(s4, sx + 2.86, 3.55, 0.23, 0.40, "→", size=20, color=C_GOLD, bold=True, align=PP_ALIGN.CENTER)

    # Bottom Reliability Banner
    add_rect(s4, 0.60, 5.95, 12.13, 0.92, fill_color=C_DARK, line_color=C_GOLD, line_pt=1.0, rounded=True)
    add_text(s4, 0.88, 6.08, 11.6, 0.32, "工程可靠性亮点：零依赖单文件工坊 (264KB HTML) + 在线多模态 / 离线规则双模兜底", size=14, color=C_GOLD, font=FONT_SERIF, bold=True)
    add_text(s4, 0.88, 6.44, 11.6, 0.34, "无需后端服务器部署，双击浏览器即可运行完整 WebGL1 实时 3D 渲染与工业文件导出；断网环境 100% 平滑降级。", size=11.5, color=RGBColor(0xD2, 0xDC, 0xDE))
    add_notes(s4, "评委如果追问大模型幻觉问题，直接指这一页：所有 AI 输出坐标、线宽、比例都会经过严格物理区间钳制，再交由确定性几何内核生成零缺陷文件。")

    # =========================================================================
    # P05: BREAKTHROUGH 1 - AI x DFM AUTO-REPAIR
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    add_header(s5, 5, "04 · 技术壁垒一", "AI × DFM 制造公差诊断与闭环自修复 Agent",
               "文创落地最怕工厂退单——让 AI 在设计阶段就替工厂把好“线宽、分色、成本”三道关。")

    # 3-step DFM loop cards
    dfm_steps = [
        ("STEP 1 · 实时工艺红线预警", C_RED, "0.24 mm  <  0.45 mm",
         "切换至 H62 黄铜激光书签并拉细线宽至 0.24mm，引擎立刻捕获蚀刻断线/糊版风险，状态灯变红报警。"),
        ("STEP 2 · Agent 工程诊断与求解", C_CELADON, "公差 + 阶梯 BOM 联合求解",
         "DFM Agent 读取底层几何实测路径总长、专色分版数与单件报价，自动计算最小安全线宽与最优起订量。"),
        ("STEP 3 · 3 秒一键闭环自修复", C_GOLD, "DFM PASS · 良率与成本双达标",
         "自动放宽物理线宽至 ≥0.48mm、优化纹样疏密并摊薄开版费，状态瞬间恢复绿色 PASS，并输出修复战报。")
    ]
    for i, (t, col, badge, body) in enumerate(dfm_steps):
        cx = 0.60 + i * 4.14
        add_rect(s5, cx, 1.98, 3.85, 3.35, fill_color=C_CARD, line_color=col, line_pt=1.4, rounded=True)
        add_rect(s5, cx, 1.98, 3.85, 0.50, fill_color=col)
        add_text(s5, cx + 0.16, 2.06, 3.53, 0.34, t, size=13, color=C_WHITE, bold=True)
        add_rect(s5, cx + 0.22, 2.70, 3.41, 0.56, fill_color=C_STONE, rounded=True)
        add_text(s5, cx + 0.22, 2.78, 3.41, 0.40, badge, size=14, color=col, font=FONT_SERIF, bold=True, align=PP_ALIGN.CENTER)
        add_text(s5, cx + 0.22, 3.44, 3.41, 1.65, body, size=12, color=C_INK, line_spacing=1.45)

    # Bottom Tolerance Matrix Table Strip
    add_rect(s5, 0.60, 5.56, 12.13, 1.32, fill_color=C_CARD, line_color=C_BORDER, line_pt=1.0, rounded=True)
    add_text(s5, 0.84, 5.66, 11.6, 0.30, "内置 5 大实体载体工艺公差红线（实时联动 DFM 引擎）", size=12.5, color=C_INK, font=FONT_SERIF, bold=True)
    specs = [
        ("桑蚕丝方巾", "≥ 0.25 mm", "16姆米数码直喷"),
        ("精装烫金礼盒", "≥ 0.30 mm", "871C 烫金/模切"),
        ("莹白瓷品茗杯", "≥ 0.35 mm", "800°C 烤花+描金"),
        ("H62 黄铜书签", "≥ 0.45 mm", "激光精切+酸蚀"),
        ("3D 浮雕茶托", "≥ 0.55 mm", "3D打印 / 三轴CNC")
    ]
    for i, (name, tol, proc) in enumerate(specs):
        sx = 0.84 + i * 2.36
        add_text(s5, sx, 6.02, 2.22, 0.26, name, size=11.5, color=C_INK, bold=True)
        add_text(s5, sx, 6.28, 2.22, 0.28, tol, size=14, color=C_RED, font=FONT_SERIF, bold=True)
        add_text(s5, sx, 6.56, 2.22, 0.24, proc, size=9.5, color=C_MUTED)
    add_notes(s5, "这是现场演示含金量最高的环节：我们故意把黄铜线宽拉到 0.24mm 触发红警，让 AI Agent 现场自动修回 DFM PASS。")

    # =========================================================================
    # P06: BREAKTHROUGH 2 - 2.5D SCULPTURAL RELIEF & WATERTIGHT STL
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    add_header(s6, 6, "05 · 技术壁垒二", "2.5D 具象浮雕 → 51,840 面 100% 水密 STL 与 CAD 直出",
               "打破参数化只能做抽象底纹的局限，实现烂柯石梁、南孔银杏、龙游鸟鱼、江郎三爿等具象浮雕直出。")

    add_image_fit(s6, img_proofs, 0.60, 1.90, 8.20, 5.02, border_color=C_BORDER)

    # Right verification metrics panel
    add_rect(s6, 9.02, 1.90, 3.71, 5.02, fill_color=C_DARK, line_color=C_GOLD, line_pt=1.2, rounded=True)
    add_text(s6, 9.25, 2.10, 3.25, 0.38, "数学校验报告实测指标", size=15, color=C_GOLD, font=FONT_SERIF, bold=True)
    metrics = [
        ("51,840", "单枚茶托三角面数（极坐标平滑网格）"),
        ("0 处", "非流形边 & 反向法线（欧拉边配对校验）"),
        ("Ø90 × 5.3mm", "标准茶托物理包围盒（含防溢边沿与底槽）"),
        ("≥ 0.55 mm", "强约束最小特征宽度 + 双遍高斯拔模平滑"),
        ("5 图层 DXF", "CUT / CREASE / ENGRAVE / FOIL / BLEED")
    ]
    for i, (mval, mdesc) in enumerate(metrics):
        my = 2.66 + i * 0.82
        add_text(s6, 9.25, my, 3.25, 0.34, mval, size=17, color=C_WHITE, font=FONT_SERIF, bold=True)
        add_text(s6, 9.25, my + 0.34, 3.25, 0.38, mdesc, size=10.5, color=RGBColor(0xC6, 0xD0, 0xD2))
    add_notes(s6, "左侧 4 枚都是从真实导出的二进制 STL 文件直接渲染的实拍网格图，右下角是从真实 DXF 解析的刀版与黄铜书签图层。")

    # =========================================================================
    # P07: KILLER PROOF - BAMBU STUDIO SLICER VERIFICATION
    # =========================================================================
    s7 = prs.slides.add_slide(blank)
    add_header(s7, 7, "06 · 工业软件实证（杀手锏）", "Bambu Studio 零报错一次过切：真正可落地的 3D 制造文件",
               "直接将系统导出的江郎三爿茶托 STL 拖入拓竹 Bambu Studio，无需任何人工修面，直接生成打印 G-code。")

    add_image_fit(s7, img_bambu, 0.60, 1.90, 8.65, 5.02, border_color=C_GOLD, pad=0.05)

    # Right 4 slicer cards
    slicer_cards = [
        ("机型与工艺配置", "Bambu Lab X1 Carbon", "0.4mm 喷嘴 · 0.20mm Standard · PLA Basic"),
        ("水密与拓扑质检", "0 破面 · 一次过切", "90×90×5.3mm · 51,840 面 · 体积 24.19 cm³"),
        ("耗材与打印耗时", "36m23s / 19.20 g", "共 27 层 · 耗材 6.34 m · 含准备总计 43m39s"),
        ("单枚材料成本", "约 ¥0.31 / 枚", "同样支持树脂光固化、青瓷翻模与三轴 CNC 精雕")
    ]
    for i, (ct, cval, csub) in enumerate(slicer_cards):
        cy = 1.90 + i * 1.28
        add_rect(s7, 9.48, cy, 3.25, 1.15, fill_color=C_CARD, line_color=C_BORDER, line_pt=1.0, rounded=True)
        add_rect(s7, 9.48, cy, 0.08, 1.15, fill_color=C_RED if i == 1 else C_CELADON)
        add_text(s7, 9.68, cy + 0.08, 2.95, 0.24, ct, size=10.5, color=C_MUTED, bold=True)
        add_text(s7, 9.68, cy + 0.34, 2.95, 0.36, cval, size=16.5, color=C_INK, font=FONT_SERIF, bold=True)
        add_text(s7, 9.68, cy + 0.74, 2.95, 0.34, csub, size=9.8, color=C_MUTED)
    add_notes(s7, "这是我们的硬核实证页：拖进主流切片软件零告警直接出刀路，江郎三爿丹霞、朝阳、云水与冰裂微纹清晰可见，单枚打印仅 36 分钟。")

    # =========================================================================
    # P08: FULL PRODUCTION PACK & QUZHOU LOCAL SUPPLY CHAIN
    # =========================================================================
    s8 = prs.slides.add_slide(blank)
    add_header(s8, 8, "07 · 全链路交付", "一源五载体：直通衢州本土非遗与制造供应链",
               "同一组文化基因实时映射 5 大实体载体，AI 定制题跋与中英溯源卡直接写入刀版与 A4 工厂打样单。")

    carriers = [
        ("01 · 衢州莹白瓷品茗杯", "柯城非遗莹白瓷窑口", "800°C 釉上花纸烤花 + 24K 真金描口沿\n360° 无缝周长闭环矢量直出"),
        ("02 · 90cm 桑蚕丝方巾", "浙西丝绸数码印染厂", "16 姆米斜纹真丝 + 300DPI 专色分版\n手工卷边与四方连续母体直出"),
        ("03 · 南孔精装烫金礼盒", "开化纸业 + 本地包装厂", "1:1mm CUT/CREASE/FOIL 分层刀模\nAI 题跋、朱砂落款与英文溯源卡直写"),
        ("04 · H62 黄铜激光书签", "龙游五金精密蚀刻厂", "0.8mm 拉丝黄铜激光精切 + 酸蚀凹纹\n自动执行 ≥0.45mm DFM 最小线宽"),
        ("05 · 3D 浮雕文创茶托", "3D 打印农场 / CNC 工坊", "Ø90×5.3mm 51,840 面水密 Binary STL\n支持黑胡桃木精雕与树脂/瓷模翻制")
    ]
    for i, (cn, sup, desc) in enumerate(carriers):
        col = i % 3
        row = i // 3
        cx = 0.60 + col * 4.14
        cy = 1.96 + row * 2.48
        add_rect(s8, cx, cy, 3.85, 2.22, fill_color=C_CARD, line_color=C_BORDER, line_pt=1.0, rounded=True)
        add_rect(s8, cx, cy, 3.85, 0.44, fill_color=C_STONE)
        add_text(s8, cx + 0.16, cy + 0.08, 3.53, 0.30, cn, size=13, color=C_INK, font=FONT_SERIF, bold=True)
        add_text(s8, cx + 0.16, cy + 0.56, 3.53, 0.30, f"对接产线：{sup}", size=11, color=C_RED, bold=True)
        add_text(s8, cx + 0.16, cy + 0.94, 3.53, 1.15, desc, size=11.5, color=C_MUTED, line_spacing=1.45)

    # 6th slot: Factory Tech Pack highlight card
    add_rect(s8, 8.88, 4.44, 3.85, 2.22, fill_color=C_DARK, line_color=C_GOLD, line_pt=1.3, rounded=True)
    add_text(s8, 9.10, 4.62, 3.45, 0.36, "A4 双页工厂打样规格单", size=14.5, color=C_GOLD, font=FONT_SERIF, bold=True)
    add_text(s8, 9.10, 5.06, 3.45, 1.45, "• 自动汇总 Pantone 专色与工艺公差\n• 实时核算 100 / 500 / 2000 件阶梯 BOM\n• 已为 5 大旗舰系列批量生成 PDF 与 JSON\n• 拿单即可直接对接工厂打样排产", size=11.5, color=C_WHITE, line_spacing=1.42)
    add_notes(s8, "这套体系不是空谈概念，每一件载体都对应衢州柯城、龙游、开化等真实产业带，并且输出完整的 A4 工厂打样单与阶梯报价。")

    # =========================================================================
    # P09: BUSINESS MODEL & C2M UNIT ECONOMICS
    # =========================================================================
    s9 = prs.slides.add_slide(blank)
    add_header(s9, 9, "08 · 商业落地", "商业模式与衢州文旅 C2M 柔性定制闭环",
               "以「小单快反 + 零库存试销 + AI 轻定制」切入文旅景区、政企外事礼与游客 C2M 三大高毛利赛道。")

    # Top 3 channels
    channels = [
        ("B2B · 政企/外事伴手礼", "100 件小单柔性起订", "针对会议论坛、招商外事、高校校友礼，AI 30 秒写入专属题跋、印章落款与中英双语溯源卡，大幅压降定制起订门槛。"),
        ("B2B2C · 景区/博物馆联名", "零库存快速测款", "对接江郎山、烂柯山、孔氏南宗家庙、龙游石窟文创店，先用 3D 工坊与小批量打样测款，爆款再放量。"),
        ("B2C · 游客拍图轻定制", "实景照 → 专属文创", "游客在景区拍一张实景照上传小程序，AI 实时生成专属浮雕茶托/丝巾/礼盒，直连本地产线寄送到家。")
    ]
    for i, (ct, tag, desc) in enumerate(channels):
        cx = 0.60 + i * 4.14
        add_rect(s9, cx, 1.98, 3.85, 2.55, fill_color=C_CARD, line_color=C_BORDER, line_pt=1.0, rounded=True)
        add_text(s9, cx + 0.20, 2.14, 3.45, 0.34, ct, size=14.5, color=C_INK, font=FONT_SERIF, bold=True)
        add_rect(s9, cx + 0.20, 2.56, 1.85, 0.32, fill_color=C_RED, rounded=True)
        add_text(s9, cx + 0.20, 2.58, 1.85, 0.28, tag, size=10.5, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER)
        add_text(s9, cx + 0.20, 3.02, 3.45, 1.38, desc, size=11.5, color=C_MUTED, line_spacing=1.42)

    # Bottom Unit Economics Bar
    add_rect(s9, 0.60, 4.82, 12.13, 2.08, fill_color=C_DARK, line_color=C_GOLD, line_pt=1.2, rounded=True)
    add_text(s9, 0.88, 4.98, 11.5, 0.34, "单品经济模型测算（以 500 套南孔精装文创礼盒为例）", size=14, color=C_GOLD, font=FONT_SERIF, bold=True)
    econ = [
        ("¥32 – ¥38", "单套综合 BOM 成本", "含开版摊薄、包装与本地代工"),
        ("¥168 – ¥198", "建议终端零售价", "景区文创/政企伴手礼主流价格带"),
        ("68% – 78%", "综合毛利率区间", "高文化附加值 + 柔性按单生产"),
        ("90%+", "打样前置成本降幅", "设计到出制造文件 14 天 → 30 秒")
    ]
    for i, (ev, et, es) in enumerate(econ):
        ex = 0.88 + i * 2.95
        add_text(s9, ex, 5.44, 2.75, 0.44, ev, size=22, color=C_WHITE, font=FONT_SERIF, bold=True)
        add_text(s9, ex, 5.94, 2.75, 0.28, et, size=12, color=C_GOLD, bold=True)
        add_text(s9, ex, 6.24, 2.75, 0.36, es, size=10, color=RGBColor(0xC2, 0xCC, 0xCE))
    add_notes(s9, "商业账非常清晰：我们用软件把原本万元级、14 天的打样门槛压到 30 秒，让衢州本地中小非遗工坊也能承接 100 件小单高毛利定制。")

    # =========================================================================
    # P10: LIVE DEMO TRANSITION & CLOSING
    # =========================================================================
    s10 = prs.slides.add_slide(blank)
    set_bg(s10, C_DARK)
    add_rect(s10, 0.0, 0.0, 13.333, 0.08, fill_color=C_GOLD)
    add_rect(s10, 0.0, 0.0, 2.8, 0.08, fill_color=C_RED)

    add_text(s10, 0.80, 0.88, 11.7, 0.36, "LIVE SYSTEM DEMO · 3 分钟真实工坊实操", size=13, color=C_GOLD, bold=True, align=PP_ALIGN.CENTER)
    add_text(s10, 0.80, 1.36, 11.7, 0.72, "眼见为实：现场 30 秒跑通全链路", size=36, color=C_WHITE, font=FONT_SERIF, bold=True, align=PP_ALIGN.CENTER)

    demo_steps = [
        ("01", "多模态识图 + 预算编译", "上传衢州实景照 + 设定预算 ≤¥35\n实时输出 3 步推理链与定制题跋"),
        ("02", "DFM 公差预警与自修复", "故意拉细黄铜书签线宽至 0.24mm\nAI Agent 3 秒自动修复至 DFM PASS"),
        ("03", "2.5D 具象浮雕直出 STL", "一键生成江郎三爿丹霞高度场\n现场导出 51,840 面水密 .stl"),
        ("04", "题跋直写刀模 & A4 打样单", "核验礼盒竖排主标与朱砂落款\n拖动 MOQ 实时联动成本与毛利")
    ]
    for i, (num, dt, dd) in enumerate(demo_steps):
        dx = 0.75 + i * 3.04
        add_rect(s10, dx, 2.48, 2.80, 2.65, fill_color=C_DARK2, line_color=C_GOLD, line_pt=1.0, rounded=True)
        add_text(s10, dx + 0.18, 2.66, 0.70, 0.44, num, size=24, color=C_RED, font=FONT_SERIF, bold=True)
        add_text(s10, dx + 0.18, 3.16, 2.44, 0.44, dt, size=14, color=C_WHITE, font=FONT_SERIF, bold=True)
        add_text(s10, dx + 0.18, 3.68, 2.44, 1.25, dd, size=11.5, color=RGBColor(0xC8, 0xD2, 0xD4), line_spacing=1.42)

    add_rect(s10, 2.40, 5.60, 8.53, 0.92, fill_color=C_RED, rounded=True)
    add_text(s10, 2.40, 5.74, 8.53, 0.64, "南孔圣地 · 衢州有礼 — 用可制造的 AI，让千年文脉走进日常器物", size=18, color=C_WHITE, font=FONT_SERIF, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    add_text(s10, 0.80, 6.82, 11.7, 0.32, "感谢各位评委聆听 · 敬请指导", size=12, color=RGBColor(0xA6, 0xB2, 0xB4), align=PP_ALIGN.CENTER)
    add_notes(s10, "切屏打开 dist/quzhou-craft-studio.html，按 DEMO_SCRIPT.md 顺序完成 3 分钟高光实操。")

    prs.save(OUT_PPTX)
    if os.path.exists(hero_crop_path):
        os.remove(hero_crop_path)
    print(f"[OK] Generated 10-slide pitch deck -> {OUT_PPTX} ({os.path.getsize(OUT_PPTX) / 1024:.1f} KB)")


if __name__ == "__main__":
    build_deck()
