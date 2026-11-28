"""
南孔造物 · 工业交付物数学验证与视觉质检脚本
1. Verifies binary STL manifold watertightness (exact Euler/edge-pairing check), bounding box & volume
2. Renders 3D Phong-shaded previews of the actual generated binary STL meshes
3. Parses & plots AutoCAD R12 DXF layers (CUT / CREASE / ENGRAVE / FOIL / BLEED)
4. Uses headless Chrome to generate real print-ready A4 Factory Spec PDFs & Studio screenshots
5. Composes a high-res Master Visual Showcase Contact Sheet for inspection
"""

import glob
import json
import os
import struct
import subprocess
from collections import defaultdict

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection, PolyCollection
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DELIV = os.path.join(ROOT, "deliverables")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def load_and_verify_stl(stl_path):
    with open(stl_path, "rb") as f:
        header = f.read(80)
        tri_count = struct.unpack("<I", f.read(4))[0]
        raw = f.read()
    assert len(raw) == tri_count * 50, f"STL byte mismatch in {stl_path}"

    dt = np.dtype([
        ("normal", "<f4", (3,)),
        ("v0", "<f4", (3,)),
        ("v1", "<f4", (3,)),
        ("v2", "<f4", (3,)),
        ("attr", "<u2"),
    ])
    data = np.frombuffer(raw, dtype=dt)
    verts = np.stack([data["v0"], data["v1"], data["v2"]], axis=1)  # (N, 3, 3)

    # Quantize vertices to 1e-4 mm for exact topological manifold check
    q = np.round(verts * 10000.0).astype(np.int64)
    edge_counts = defaultdict(int)
    directed_counts = defaultdict(int)
    for tri in q:
        a, b, c = tuple(tri[0]), tuple(tri[1]), tuple(tri[2])
        for u, v in ((a, b), (b, c), (c, a)):
            key = (u, v) if u < v else (v, u)
            edge_counts[key] += 1
            directed_counts[(u, v)] += 1

    non_manifold_edges = sum(1 for c in edge_counts.values() if c != 2)
    bad_winding = sum(1 for (u, v), c in directed_counts.items() if directed_counts.get((v, u), 0) != c)

    mins = verts.reshape(-1, 3).min(axis=0)
    maxs = verts.reshape(-1, 3).max(axis=0)
    bbox = (maxs - mins).tolist()

    # Exact signed volume
    v0, v1, v2 = data["v0"], data["v1"], data["v2"]
    vol_mm3 = abs(np.sum(np.einsum("ij,ij->i", v0, np.cross(v1, v2)))) / 6.0

    return {
        "tri_count": int(tri_count),
        "non_manifold_edges": int(non_manifold_edges),
        "bad_winding_edges": int(bad_winding),
        "watertight": (non_manifold_edges == 0 and bad_winding == 0),
        "bbox_mm": [round(x, 2) for x in bbox],
        "volume_cm3": round(float(vol_mm3 / 1000.0), 2),
        "verts": verts,
        "normals": data["normal"],
    }


def render_stl_relief_preview(stl_info, title, out_png):
    """Renders a solid, depth-sorted Phong-lit 3D triangle mesh image directly from the binary STL."""
    verts = stl_info["verts"]
    normals = stl_info["normals"]
    centers = verts.mean(axis=1)
    # Filter visible triangles (top surface + front-facing outer rim wall)
    vis_mask = (normals[:, 2] > -0.15) & (centers[:, 2] > 0.3)
    v_vis = verts[vis_mask]
    n_vis = normals[vis_mask]
    c_vis = centers[vis_mask]

    # Painter's algorithm sort from back to front (oblique camera looking from -Y, +Z)
    depth = c_vis[:, 1] * 0.78 - c_vis[:, 2] * 0.62
    order = np.argsort(-depth)
    v_vis = v_vis[order]
    n_vis = n_vis[order]
    c_vis = c_vis[order]

    # Museum raking studio illumination to reveal crisp relief topography
    L1 = np.array([0.58, 0.42, 0.70])
    L1 /= np.linalg.norm(L1)
    L2 = np.array([-0.60, -0.30, 0.74])
    L2 /= np.linalg.norm(L2)
    V = np.array([0.0, -0.44, 0.90])
    V /= np.linalg.norm(V)
    H1 = L1 + V
    H1 /= np.linalg.norm(H1)

    diff1 = np.clip(n_vis @ L1, 0, 1)
    diff2 = np.clip(n_vis @ L2, 0, 1)
    spec = np.clip(n_vis @ H1, 0, 1) ** 32
    z_norm = np.clip((c_vis[:, 2] - 3.15) / 2.15, 0, 1)

    # Sculpted walnut-stoneware shading with golden-warm relief crown highlight
    shade = 0.24 + 0.58 * diff1 + 0.18 * diff2 + 0.24 * spec + 0.14 * z_norm
    rgb = np.stack([
        np.clip(shade * 0.80, 0, 1),
        np.clip(shade * 0.70, 0, 1),
        np.clip(shade * 0.56, 0, 1),
    ], axis=1)

    # Project 3D triangle vertices onto 2D oblique camera plane (tilt ~26 deg)
    px = v_vis[:, :, 0]
    py = v_vis[:, :, 1] * 0.86 + v_vis[:, :, 2] * 1.48
    polys = np.stack([px, py], axis=2)

    fig = plt.figure(figsize=(5.2, 5.2), dpi=180, facecolor="#F4EFE5")
    ax = fig.add_subplot(111, facecolor="#F4EFE5")
    pc = PolyCollection(polys, facecolors=rgb, edgecolors="none", antialiaseds=False)
    ax.add_collection(pc)
    ax.set_aspect("equal")
    ax.set_xlim(-49, 49)
    ax.set_ylim(-42, 54)
    ax.axis("off")
    ax.set_title(
        f"{title}\nSTL Watertight: {stl_info['tri_count']:,} tris | D90x{stl_info['bbox_mm'][2]}mm | {stl_info['volume_cm3']}cm3",
        fontsize=8.5, color="#1C1915", pad=6, family="DejaVu Sans"
    )
    plt.tight_layout(pad=0.4)
    fig.savefig(out_png, dpi=180, facecolor="#F4EFE5")
    plt.close(fig)


def parse_and_plot_dxf(dxf_path, title, out_png):
    with open(dxf_path, "r", encoding="utf-8") as f:
        lines = [line.strip() for line in f]

    layer_segs = defaultdict(list)
    layer_circles = defaultdict(list)
    i = 0
    n = len(lines)
    in_entities = False
    while i < n - 1:
        code, val = lines[i], lines[i + 1]
        if code == "2" and val == "ENTITIES":
            in_entities = True
        elif code == "0" and val == "ENDSEC" and in_entities:
            in_entities = False
        elif in_entities and code == "0" and val == "LINE":
            layer = "ENGRAVE"
            x1 = y1 = x2 = y2 = 0.0
            i += 2
            while i < n - 1 and lines[i] != "0":
                c, v = lines[i], lines[i + 1]
                if c == "8": layer = v
                elif c == "10": x1 = float(v)
                elif c == "20": y1 = float(v)
                elif c == "11": x2 = float(v)
                elif c == "21": y2 = float(v)
                i += 2
            layer_segs[layer].append([(x1, y1), (x2, y2)])
            continue
        elif in_entities and code == "0" and val == "CIRCLE":
            layer = "ENGRAVE"
            cx = cy = r = 0.0
            i += 2
            while i < n - 1 and lines[i] != "0":
                c, v = lines[i], lines[i + 1]
                if c == "8": layer = v
                elif c == "10": cx = float(v)
                elif c == "20": cy = float(v)
                elif c == "40": r = float(v)
                i += 2
            layer_circles[layer].append((cx, cy, r))
            continue
        elif in_entities and code == "0" and val == "POLYLINE":
            layer = "ENGRAVE"
            closed = False
            pts = []
            i += 2
            while i < n - 1:
                c, v = lines[i], lines[i + 1]
                if c == "0" and v == "SEQEND":
                    i += 2
                    break
                if c == "0" and v == "VERTEX":
                    vx = vy = 0.0
                    i += 2
                    while i < n - 1 and lines[i] != "0":
                        vc, vv = lines[i], lines[i + 1]
                        if vc == "10": vx = float(vv)
                        elif vc == "20": vy = float(vv)
                        i += 2
                    pts.append((vx, vy))
                    continue
                if c == "8": layer = v
                elif c == "70" and int(v) & 1: closed = True
                i += 2
            if len(pts) >= 2:
                if closed:
                    pts.append(pts[0])
                for k in range(len(pts) - 1):
                    layer_segs[layer].append([pts[k], pts[k + 1]])
            continue
        i += 2

    colors = {"CUT": "#D92B2B", "CREASE": "#1E5AA8", "ENGRAVE": "#237A4B", "FOIL": "#B6892C", "BLEED": "#8C857B"}
    fig, ax = plt.subplots(figsize=(5.5, 4.4), dpi=180, facecolor="#FAF7F0")
    ax.set_facecolor("#FAF7F0")
    for layer, segs in layer_segs.items():
        ls = "--" if layer in ("CREASE", "BLEED") else "-"
        lw = 1.15 if layer == "CUT" else 0.72
        lc = LineCollection(segs, colors=colors.get(layer, "#222"), linewidths=lw, linestyles=ls)
        ax.add_collection(lc)
    for layer, circs in layer_circles.items():
        for cx, cy, r in circs:
            ax.add_patch(plt.Circle((cx, cy), r, fill=False, edgecolor=colors.get(layer, "#222"), linewidth=0.95))
    ax.autoscale()
    ax.set_aspect("equal")
    ax.grid(True, color="#E2DACB", linewidth=0.4)
    ax.tick_params(labelsize=7, colors="#666")
    ax.set_xlabel("mm", fontsize=7.5)
    ax.set_ylabel("mm", fontsize=7.5)
    ax.set_title(title, fontsize=8.5, color="#1C1915")
    plt.tight_layout()
    fig.savefig(out_png, dpi=180, facecolor="#FAF7F0")
    plt.close(fig)

    return {k: len(v) + len(layer_circles.get(k, [])) for k, v in layer_segs.items()}


def chrome_render_pdf(html_path, pdf_path):
    url = "file:///" + html_path.replace("\\", "/")
    subprocess.run(
        [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", f"--print-to-pdf={pdf_path}", "--print-to-pdf-no-header", url],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )


def chrome_screenshot(url, out_png, width=1440, height=900):
    subprocess.run(
        [
            CHROME, "--headless=new", "--no-sandbox", "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader", "--virtual-time-budget=2500",
            f"--window-size={width},{height}", f"--screenshot={out_png}", url
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )


def main():
    report = []
    folders = sorted(glob.glob(os.path.join(DELIV, "0*")))
    stl_previews = []
    dxf_previews = []

    for folder in folders:
        name = os.path.basename(folder)
        stl_files = glob.glob(os.path.join(folder, "*.stl"))
        dxf_bm = glob.glob(os.path.join(folder, "*brass-bookmark-laser.dxf"))
        dxf_box = glob.glob(os.path.join(folder, "*giftbox-dieline.dxf"))
        tech_html = glob.glob(os.path.join(folder, "*factory-techpack.html"))
        master_svg = glob.glob(os.path.join(folder, "*master-vector.svg"))

        item_rep = {"folder": name}

        if stl_files:
            info = load_and_verify_stl(stl_files[0])
            out_stl_png = os.path.join(folder, "preview-stl-3d.png")
            render_stl_relief_preview(info, name, out_stl_png)
            stl_previews.append((name, out_stl_png))
            item_rep["stl"] = {k: v for k, v in info.items() if k not in ("verts", "normals")}
            assert info["watertight"], f"STL NOT WATERTIGHT: {stl_files[0]}"
            print(f"[STL VERIFIED] {name}: watertight=True, tris={info['tri_count']}, bbox={info['bbox_mm']}mm, vol={info['volume_cm3']}cm3")

        if dxf_bm:
            out_bm_png = os.path.join(folder, "preview-bookmark-cad.png")
            counts = parse_and_plot_dxf(dxf_bm[0], f"{name} · H62 Brass Bookmark DXF", out_bm_png)
            item_rep["bookmark_dxf_segments"] = counts
            if name == "03-longyou-shiyun":
                dxf_previews.append((name + " (Bookmark DXF)", out_bm_png))

        if dxf_box:
            out_box_png = os.path.join(folder, "preview-dieline-cad.png")
            counts = parse_and_plot_dxf(dxf_box[0], f"{name} · 95x95x105mm Dieline DXF", out_box_png)
            item_rep["dieline_dxf_segments"] = counts
            if name == "02-nankong-liqi":
                dxf_previews.append((name + " (Dieline DXF)", out_box_png))

        if tech_html:
            pdf_path = tech_html[0].replace(".html", ".pdf")
            chrome_render_pdf(tech_html[0], pdf_path)
            item_rep["pdf_bytes"] = os.path.getsize(pdf_path)
            print(f"[PDF RENDERED] {os.path.basename(pdf_path)} ({item_rep['pdf_bytes'] // 1024} KB)")

        if master_svg:
            # Render crisp full-bleed centered PNG proof of the mm-scaled SVG via temporary HTML wrapper
            png_path = master_svg[0].replace(".svg", "-300dpi-proof.png")
            with open(master_svg[0], "r", encoding="utf-8") as sf:
                svg_raw = sf.read()
            wrap_html = os.path.join(folder, "_tmp_proof.html")
            with open(wrap_html, "w", encoding="utf-8") as hf:
                hf.write(
                    "<!doctype html><html><body style='margin:0;background:#FAF8F4;display:grid;place-items:center;width:100vw;height:100vh;overflow:hidden;'>"
                    + svg_raw.replace("<svg ", "<svg style='max-width:96vw;max-height:96vh;width:auto;height:auto;' ")
                    + "</body></html>"
                )
            wrap_url = "file:///" + wrap_html.replace("\\", "/")
            is_wide = "JL" in os.path.basename(master_svg[0])
            chrome_screenshot(wrap_url, png_path, width=1400 if is_wide else 1080, height=640 if is_wide else 1080)
            os.remove(wrap_html)
            item_rep["svg_proof_png"] = os.path.basename(png_path)

        report.append(item_rep)

    # Capture live Studio screenshot (3D interactive workspace)
    studio_html = os.path.join(ROOT, "dist", "quzhou-craft-studio.html")
    studio_url = "file:///" + studio_html.replace("\\", "/")
    studio_png = os.path.join(DELIV, "showcase-studio-3d.png")
    chrome_screenshot(studio_url, studio_png, width=1480, height=920)
    print(f"[STUDIO CAPTURED] {studio_png}")

    # Also build a 5-Pattern Visual Gallery Contact Sheet
    proof_imgs = sorted(glob.glob(os.path.join(DELIV, "0*", "*-300dpi-proof.png")))
    if proof_imgs:
        gw, gh = 640, 560
        gallery = Image.new("RGB", (gw * 3, gh * 2), (244, 239, 229))
        for idx, pimg in enumerate(proof_imgs[:5]):
            im = Image.open(pimg).convert("RGB")
            im.thumbnail((gw - 24, gh - 24), Image.Resampling.LANCZOS)
            cx = (idx % 3) * gw + (gw - im.width) // 2
            cy = (idx // 3) * gh + (gh - im.height) // 2
            gallery.paste(im, (cx, cy))
        # 6th tile: insert live 3D Studio miniature!
        st_im = Image.open(studio_png).convert("RGB")
        st_im.thumbnail((gw - 24, gh - 24), Image.Resampling.LANCZOS)
        gallery.paste(st_im, (2 * gw + (gw - st_im.width) // 2, gh + (gh - st_im.height) // 2))
        gal_path = os.path.join(DELIV, "showcase-quzhou-patterns.png")
        gallery.save(gal_path)
        print(f"[PATTERN GALLERY] {gal_path}")

    # Build a crisp 2x3 Visual Contact Sheet of STL 3D reliefs + DXF CAD proofs
    tiles = stl_previews[:4] + dxf_previews[:2]
    if tiles:
        tw, th = 560, 480
        sheet = Image.new("RGB", (tw * 3, th * 2), (244, 239, 229))
        for idx, (_, img_path) in enumerate(tiles[:6]):
            im = Image.open(img_path).convert("RGB")
            im.thumbnail((tw - 16, th - 16), Image.Resampling.LANCZOS)
            cx = (idx % 3) * tw + (tw - im.width) // 2
            cy = (idx // 3) * th + (th - im.height) // 2
            sheet.paste(im, (cx, cy))
        sheet_path = os.path.join(DELIV, "showcase-manufacturing-proofs.png")
        sheet.save(sheet_path)
        print(f"[CONTACT SHEET] {sheet_path}")

    with open(os.path.join(DELIV, "verification-report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
    print("=== ALL MANUFACTURING VERIFICATIONS PASSED ===")


if __name__ == "__main__":
    main()
