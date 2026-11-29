/**
 * 南孔造物 · 零依赖纯 WebGL1 实时实体文创 3D 渲染引擎
 * Zero-dependency WebGL1 PBR-inspired Interactive 3D Product Studio
 *
 * Renders 5 real procedural Quzhou physical products with live texture mapping,
 * metallic gold foil specular glints, ceramic Fresnel glaze, silk drape folds,
 * and actual heightfield-displaced 3D relief coaster geometry:
 *   1. cup      - 衢州莹白瓷品茗杯 (3D Lathe with interior cavity, foot ring & gold rim)
 *   2. scarf    - 90cm 桑蚕丝方巾 (3D draped cloth mesh with anisotropic silk sheen)
 *   3. box      - 南孔精装烫金礼盒 (3D beveled gift box with live gold foil shimmer)
 *   4. bookmark - 龙游 H62 黄铜书签 (3D arched brass plate with etched grooves & tassel)
 *   5. coaster  - 3D 雕塑浮雕茶托 (Actual displaced relief mesh matching STL export!)
 */

import { buildReliefHeightfield } from '../core/relief-stl.js';

const VS_SRC = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUV;
uniform mat4 uMVP;
uniform mat4 uModel;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUV;
void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(uModel) * aNorm);
  vUV = aUV;
  gl_Position = uMVP * vec4(aPos, 1.0);
}
`;

const FS_SRC = `
precision highp float;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUV;
uniform sampler2D uDiffuse;
uniform sampler2D uFoilMask;
uniform vec3 uCamPos;
uniform int uMaterialMode; // 0:ceramic 1:silk 2:paperBox 3:brass 4:reliefWood 5:studioFloor
uniform vec3 uBaseTint;

// Procedural museum light-tent environment reflection (zero-dependency IBL)
vec3 sampleStudioEnv(vec3 R) {
  float up = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 skyGrad = mix(vec3(0.86, 0.83, 0.78), vec3(0.98, 0.99, 1.00), smoothstep(0.35, 0.92, up));
  // Vertical warm softbox window on front-left-upper
  float keyBox = smoothstep(0.62, 0.90, dot(normalize(R), normalize(vec3(0.56, 0.62, 0.55))));
  // Subtle cool celadon rim softbox on right-back
  float fillBox = smoothstep(0.68, 0.93, dot(normalize(R), normalize(vec3(-0.72, 0.36, 0.58))));
  // Overhead gallery strip
  float topStrip = smoothstep(0.78, 0.96, R.y);
  return skyGrad + vec3(0.52, 0.49, 0.44) * keyBox + vec3(0.22, 0.28, 0.30) * fillBox + vec3(0.26, 0.25, 0.23) * topStrip;
}

void main() {
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCamPos - vWorldPos);
  vec3 R = reflect(-V, N);
  vec3 envCol = sampleStudioEnv(R);

  // Warm museum studio 3-point lighting
  vec3 L1 = normalize(vec3(2.4, 3.6, 2.8));   // Warm key
  vec3 L2 = normalize(vec3(-2.8, 1.8, 1.4));  // Cool celadon fill
  vec3 L3 = normalize(vec3(0.2, 2.2, -3.2));  // Rim highlight

  vec3 texCol = texture2D(uDiffuse, vUV).rgb;
  float foil = texture2D(uFoilMask, vUV).r;

  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  float diff3 = max(dot(N, L3), 0.0);

  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  vec3 H3 = normalize(L3 + V);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);

  vec3 col = texCol;

  if (uMaterialMode == 5) {
    // Soft gallery spotlight pedestal with multi-tier contact shadow
    float r = length(vWorldPos.xz);
    float innerShadow = smoothstep(0.12, 0.72, r);
    float outerShadow = smoothstep(0.35, 1.55, r);
    float ao = innerShadow * 0.55 + outerShadow * 0.45;
    vec3 floorBase = vec3(0.942, 0.924, 0.888);
    vec3 shadowCol = vec3(0.73, 0.69, 0.63);
    col = mix(shadowCol, floorBase, clamp(ao * 0.86 + 0.14, 0.0, 1.0));
    float edgeFade = 1.0 - smoothstep(1.35, 2.38, r);
    col = mix(vec3(0.958, 0.940, 0.904), col, edgeFade);
    gl_FragColor = vec4(col, 1.0);
    return;
  }

  if (uMaterialMode == 0) {
    // Quzhou Yingbai Porcelain Glaze: jade-like celadon translucency + crisp softbox Fresnel reflection + 24K gold rim
    float footAO = smoothstep(-0.82, -0.42, vWorldPos.y) * 0.16 + 0.84;
    float innerAO = gl_FrontFacing ? 1.0 : (0.76 + 0.24 * smoothstep(-0.65, 0.65, vWorldPos.y));
    float ao = footAO * innerAO;
    vec3 glazeTint = mix(texCol, texCol * vec3(0.97, 1.01, 0.99), 0.35);
    vec3 ambient = glazeTint * vec3(0.40, 0.42, 0.41) * ao;
    vec3 diffuse = glazeTint * (diff1 * vec3(0.66, 0.64, 0.60) + diff2 * vec3(0.24, 0.28, 0.29) + diff3 * 0.12) * ao;
    float specSharp = pow(max(dot(N, H1), 0.0), 140.0) * 0.95 + pow(max(dot(N, H3), 0.0), 64.0) * 0.42;
    float clearcoat = 0.07 + fresnel * 0.46;
    vec3 porcelain = mix(ambient + diffuse, envCol * vec3(0.96, 0.99, 0.98), clearcoat * 0.48) + vec3(1.0, 0.99, 0.96) * specSharp;
    vec3 goldMetal = vec3(0.88, 0.69, 0.28) * (0.32 + diff1 * 0.52 + envCol * 0.48) + vec3(1.0, 0.93, 0.68) * pow(max(dot(N, H1), 0.0), 64.0) * 1.35;
    col = mix(porcelain, goldMetal, clamp(foil * 0.90, 0.0, 1.0));
  } else if (uMaterialMode == 1) {
    // 16-Momme Mulberry Silk: soft cloth sheen + grazing anisotropic luster
    float wrapDiff = max((dot(N, L1) + 0.35) / 1.35, 0.0);
    vec3 ambient = texCol * vec3(0.44, 0.43, 0.41);
    vec3 diffuse = texCol * (wrapDiff * vec3(0.64, 0.61, 0.57) + diff2 * vec3(0.20, 0.22, 0.24));
    float sheen = pow(max(dot(N, H1), 0.0), 22.0) * 0.28 + fresnel * 0.22;
    vec3 silkLuster = mix(texCol, vec3(1.0, 0.97, 0.90), 0.55) * sheen;
    vec3 goldThread = vec3(0.85, 0.68, 0.34) * (0.48 + diff1 * 0.6 + pow(max(dot(N, H1), 0.0), 34.0) * 0.65);
    col = mix(ambient + diffuse + silkLuster, goldThread, clamp(foil * 0.55, 0.0, 1.0));
  } else if (uMaterialMode == 2) {
    // Rigid Cotton-Paper Gift Box: matte tactile Kaihua paper + brilliant metallic hot-foil stamping!
    vec3 ambient = texCol * vec3(0.48, 0.46, 0.43);
    vec3 diffuse = texCol * (diff1 * vec3(0.62, 0.59, 0.54) + diff2 * vec3(0.20, 0.21, 0.23) + diff3 * 0.14);
    float paperSpec = pow(max(dot(N, H1), 0.0), 14.0) * 0.06;
    float foilSpec = pow(max(dot(N, H1), 0.0), 54.0) * 1.45 + pow(max(dot(N, H2), 0.0), 32.0) * 0.55;
    vec3 foilMetal = vec3(0.88, 0.69, 0.29) * (0.34 + diff1 * 0.48 + envCol * 0.36) + vec3(1.0, 0.92, 0.68) * foilSpec;
    col = mix(ambient + diffuse + vec3(paperSpec), foilMetal, clamp(foil * 0.94, 0.0, 1.0));
  } else if (uMaterialMode == 3) {
    // H62 Brushed Brass Bookmark: metallic gold base + dark acid-etched recessed cultural grooves
    float brush = 0.96 + 0.04 * sin(vUV.y * 420.0);
    vec3 brassBase = vec3(0.84, 0.67, 0.34) * brush;
    vec3 etchedDark = vec3(0.22, 0.16, 0.10);
    float etchAmount = clamp(1.0 - dot(texCol, vec3(0.333)), 0.0, 1.0);
    float isEtched = smoothstep(0.18, 0.58, etchAmount) * (1.0 - foil * 0.65);
    vec3 surf = mix(brassBase, etchedDark, isEtched * 0.84);
    float spec = (pow(max(dot(N, H1), 0.0), 48.0) * 1.25 + pow(max(dot(N, H3), 0.0), 28.0) * 0.55) * (1.0 - isEtched * 0.7);
    col = surf * (0.30 + diff1 * 0.58 + diff2 * 0.20 + envCol * 0.28 * (1.0 - isEtched * 0.7)) + vec3(1.0, 0.91, 0.66) * spec + fresnel * vec3(0.34, 0.26, 0.12);
  } else if (uMaterialMode == 4) {
    // 3D Sculptural Relief Coaster: museum carved stoneware & antique gilt patina with cavity AO
    float reliefH = clamp((vWorldPos.y - 0.072) / 0.115, 0.0, 1.0);
    float cavityAO = 0.70 + 0.30 * smoothstep(0.0, 0.75, reliefH);
    vec3 baseCol = mix(uBaseTint * vec3(0.90, 0.85, 0.78), texCol, 0.28);
    vec3 crownPatina = mix(baseCol, vec3(0.86, 0.72, 0.46), smoothstep(0.52, 0.96, reliefH) * 0.38);
    vec3 ambient = crownPatina * vec3(0.38, 0.36, 0.33) * cavityAO;
    vec3 diffuse = crownPatina * (diff1 * vec3(0.78, 0.74, 0.68) + diff2 * vec3(0.24, 0.26, 0.28) + diff3 * 0.15) * cavityAO;
    float spec = pow(max(dot(N, H1), 0.0), 46.0) * 0.42 + fresnel * 0.18;
    vec3 goldHighlight = vec3(0.86, 0.68, 0.32) * (0.36 + diff1 * 0.62 + envCol * 0.28 + pow(max(dot(N, H1), 0.0), 48.0) * 0.9);
    col = mix(ambient + diffuse + envCol * vec3(0.95, 0.90, 0.82) * spec * 0.45, goldHighlight, clamp(foil * 0.36, 0.0, 1.0));
  }

  // Subtle filmic tone mapping
  col = col / (col + vec3(0.72)) * 1.48;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

// Minimal 4x4 Matrix Math
function mat4Identity() {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}
function mat4Mul(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}
function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1 / Math.tan(fovRad * 0.5);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0
  ]);
}
function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let zl = Math.hypot(zx, zy, zz) || 1;
  zx /= zl; zy /= zl; zz /= zl;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  let xl = Math.hypot(xx, xy, xz) || 1;
  xx /= xl; xy /= xl; xz /= xl;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1
  ]);
}
function mat4RotateY(rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}
function mat4RotateX(rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}

function computeSmoothNormals(pos, idx) {
  const norm = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const i0 = idx[i] * 3, i1 = idx[i + 1] * 3, i2 = idx[i + 2] * 3;
    const ax = pos[i1] - pos[i0], ay = pos[i1 + 1] - pos[i0 + 1], az = pos[i1 + 2] - pos[i0 + 2];
    const bx = pos[i2] - pos[i0], by = pos[i2 + 1] - pos[i0 + 1], bz = pos[i2 + 2] - pos[i0 + 2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    norm[i0] += nx; norm[i0 + 1] += ny; norm[i0 + 2] += nz;
    norm[i1] += nx; norm[i1 + 1] += ny; norm[i1 + 2] += nz;
    norm[i2] += nx; norm[i2 + 1] += ny; norm[i2 + 2] += nz;
  }
  for (let i = 0; i < norm.length; i += 3) {
    const l = Math.hypot(norm[i], norm[i + 1], norm[i + 2]) || 1;
    norm[i] /= l; norm[i + 1] /= l; norm[i + 2] /= l;
  }
  return norm;
}

/** 1. Quzhou Yingbai Porcelain Tea Cup Lathe Mesh (with inner cavity & foot ring) */
function buildCupMesh() {
  // [radius, y, vTex] profile from outer bottom -> outer wall -> lip -> inner wall -> inner bottom
  const profile = [
    [0.0, -0.78, 0.99],
    [0.48, -0.78, 0.99],
    [0.52, -0.70, 0.97],
    [0.64, -0.56, 0.92],
    [0.72, -0.26, 0.72],
    [0.77, 0.14, 0.44],
    [0.80, 0.56, 0.16],
    [0.83, 0.78, 0.02],
    [0.78, 0.81, 0.01],
    [0.73, 0.75, 0.04],
    [0.69, 0.25, 0.50],
    [0.60, -0.42, 0.90],
    [0.44, -0.64, 0.98],
    [0.0, -0.66, 0.99]
  ];
  const segs = 64;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let p = 0; p < profile.length; p++) {
    const [r, y, v] = profile[p];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uv.push(u, v);
    }
  }
  const stride = segs + 1;
  for (let p = 0; p < profile.length - 1; p++) {
    for (let s = 0; s < segs; s++) {
      const a = p * stride + s;
      const b = a + 1;
      const c = (p + 1) * stride + s;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const pArr = new Float32Array(pos);
  const iArr = new Uint16Array(idx);
  return { pos: pArr, norm: computeSmoothNormals(pArr, iArr), uv: new Float32Array(uv), idx: iArr };
}

/** 2. Draped 90x90cm Mulberry Silk Scarf Mesh */
function buildScarfMesh() {
  const N = 48;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= N; j++) {
    const v = j / N;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const x = (u - 0.5) * 2.15;
      const z = (v - 0.5) * 2.15;
      // Elegant studio silk ripple folds
      const fold1 = 0.14 * Math.sin(u * Math.PI * 2.4 + v * 1.8);
      const fold2 = 0.065 * Math.cos(v * Math.PI * 3.6 - u * 2.2);
      const lift = 0.12 * Math.exp(-((u - 0.5) * (u - 0.5) + (v - 0.5) * (v - 0.5)) * 3.5);
      const y = fold1 + fold2 + lift - 0.1;
      pos.push(x, y, z);
      uv.push(u, v);
    }
  }
  const stride = N + 1;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = (j + 1) * stride + i;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const pArr = new Float32Array(pos);
  const iArr = new Uint16Array(idx);
  return { pos: pArr, norm: computeSmoothNormals(pArr, iArr), uv: new Float32Array(uv), idx: iArr };
}

/** 3. Rigid Foil-Stamped Gift Box (95 x 95 x 105mm proportions) */
function buildBoxMesh() {
  const w = 0.72, h = 0.80, d = 0.72;
  const faces = [
    // Front (+Z)
    { n: [0, 0, 1], v: [[-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]] },
    // Back (-Z)
    { n: [0, 0, -1], v: [[w, -h, -d], [-w, -h, -d], [-w, h, -d], [w, h, -d]] },
    // Right (+X)
    { n: [1, 0, 0], v: [[w, -h, d], [w, -h, -d], [w, h, -d], [w, h, d]] },
    // Left (-X)
    { n: [-1, 0, 0], v: [[-w, -h, -d], [-w, -h, d], [-w, h, d], [-w, h, -d]] },
    // Top (+Y)
    { n: [0, 1, 0], v: [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]] },
    // Bottom (-Y)
    { n: [0, -1, 0], v: [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d]] }
  ];
  const pos = [], norm = [], uv = [], idx = [];
  let vBase = 0;
  for (const f of faces) {
    for (let k = 0; k < 4; k++) {
      pos.push(...f.v[k]);
      norm.push(...f.n);
    }
    uv.push(0, 1, 1, 1, 1, 0, 0, 0);
    idx.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
    vBase += 4;
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

/** 4. H62 Laser-Etched Brass Bookmark (42 x 132 x 0.8mm proportions, arched top) */
function buildBookmarkMesh() {
  const bw = 0.42, bh = 1.32, thick = 0.032;
  const profile = [];
  const halfW = bw;
  // Rounded bottom + arched top
  profile.push([-halfW, -bh * 0.5]);
  profile.push([halfW, -bh * 0.5]);
  const archSteps = 28;
  for (let i = 0; i <= archSteps; i++) {
    const a = (Math.PI * i) / archSteps;
    profile.push([Math.cos(a) * halfW, bh * 0.5 - halfW + Math.sin(a) * halfW]);
  }
  const pos = [], norm = [], uv = [], idx = [];
  const N = profile.length;
  // Front face fan from center
  const cFront = 0;
  pos.push(0, 0, thick); norm.push(0, 0, 1); uv.push(0.5, 0.5);
  for (let i = 0; i < N; i++) {
    const [x, y] = profile[i];
    pos.push(x, y, thick); norm.push(0, 0, 1);
    uv.push((x + halfW) / (2 * halfW), 1 - (y + bh * 0.5) / bh);
  }
  for (let i = 0; i < N; i++) {
    idx.push(cFront, 1 + i, 1 + ((i + 1) % N));
  }
  // Back face fan
  const cBack = pos.length / 3;
  pos.push(0, 0, -thick); norm.push(0, 0, -1); uv.push(0.5, 0.5);
  for (let i = 0; i < N; i++) {
    const [x, y] = profile[i];
    pos.push(x, y, -thick); norm.push(0, 0, -1);
    uv.push(1 - (x + halfW) / (2 * halfW), 1 - (y + bh * 0.5) / bh);
  }
  for (let i = 0; i < N; i++) {
    idx.push(cBack, cBack + 1 + ((i + 1) % N), cBack + 1 + i);
  }
  // Side beveled rim
  const sideStart = pos.length / 3;
  for (let i = 0; i < N; i++) {
    const [x, y] = profile[i];
    const l = Math.hypot(x, y) || 1;
    pos.push(x, y, thick, x, y, -thick);
    norm.push(x / l, y / l, 0, x / l, y / l, 0);
    uv.push(0.02, 0.02, 0.02, 0.02);
  }
  for (let i = 0; i < N; i++) {
    const a = sideStart + i * 2;
    const b = sideStart + ((i + 1) % N) * 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

/** 5. Actual Heightfield-Displaced 3D Sculptural Relief Coaster Mesh (matches STL export!) */
function buildReliefCoasterMesh(pattern) {
  const hasSculpt = Boolean(pattern.customSculpt);
  const res = hasSculpt ? 208 : 160;
  const heightfield = buildReliefHeightfield(pattern, res, pattern.customSculpt || null);
  const nR = hasSculpt ? 58 : 46;
  const nT = hasSculpt ? 144 : 112;
  const R = 1.05;
  const pos = [];
  const uv = [];
  const idx = [];

  const sampleH = (u, v) => {
    const x = Math.max(0, Math.min(res - 1.001, u * (res - 1)));
    const y = Math.max(0, Math.min(res - 1.001, v * (res - 1)));
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    return (
      (heightfield[iy * res + ix] * (1 - fx) + heightfield[iy * res + ix + 1] * fx) * (1 - fy) +
      (heightfield[(iy + 1) * res + ix] * (1 - fx) + heightfield[(iy + 1) * res + ix + 1] * fx) * fy
    );
  };

  const evalY = (x, z) => {
    const r = Math.hypot(x, z);
    const rn = r / R;
    if (rn >= 0.90) {
      const t = (rn - 0.90) / 0.10;
      if (t < 0.25) return 0.075 + 0.095 * (t / 0.25);
      if (t > 0.78) return 0.17 - 0.03 * ((t - 0.78) / 0.22);
      return 0.17;
    }
    const u = 0.5 + x / (R * 1.82);
    const v = 0.5 + z / (R * 1.82);
    const fade = rn > 0.84 ? Math.max(0, 1 - (rn - 0.84) / 0.06) : 1;
    const dispScale = hasSculpt ? 0.118 : 0.088;
    return 0.075 + sampleH(u, v) * dispScale * fade;
  };

  // Center top vertex (0)
  pos.push(0, evalY(0, 0), 0);
  uv.push(0.5, 0.5);
  for (let ir = 1; ir <= nR; ir++) {
    const r = (ir / nR) * R;
    for (let it = 0; it < nT; it++) {
      const a = (it / nT) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      pos.push(x, evalY(x, z), z);
      uv.push(0.5 + x / (R * 1.9), 0.5 + z / (R * 1.9));
    }
  }
  for (let it = 0; it < nT; it++) {
    idx.push(0, 1 + ((it + 1) % nT), 1 + it);
  }
  for (let ir = 0; ir < nR - 1; ir++) {
    const r0 = 1 + ir * nT;
    const r1 = 1 + (ir + 1) * nT;
    for (let it = 0; it < nT; it++) {
      const nx = (it + 1) % nT;
      idx.push(r0 + it, r1 + nx, r1 + it, r0 + it, r0 + nx, r1 + nx);
    }
  }
  // Outer side rim skirt down to y=-0.06
  const botStart = pos.length / 3;
  const outerTopStart = 1 + (nR - 1) * nT;
  for (let it = 0; it < nT; it++) {
    const a = (it / nT) * Math.PI * 2;
    pos.push(Math.cos(a) * R, -0.06, Math.sin(a) * R);
    uv.push(0.02, 0.02);
  }
  for (let it = 0; it < nT; it++) {
    const nx = (it + 1) % nT;
    idx.push(outerTopStart + it, outerTopStart + nx, botStart + it, botStart + it, outerTopStart + nx, botStart + nx);
  }
  const pArr = new Float32Array(pos);
  const iArr = new Uint16Array(idx);
  return { pos: pArr, norm: computeSmoothNormals(pArr, iArr), uv: new Float32Array(uv), idx: iArr };
}

/** Pedestal studio floor plane for grounded soft contact shadow */
function buildFloorMesh() {
  const s = 2.4;
  const y = -0.84;
  return {
    pos: new Float32Array([-s, y, -s, s, y, -s, s, y, s, -s, y, s]),
    norm: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
    uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    idx: new Uint16Array([0, 2, 1, 0, 3, 2])
  };
}

/** Draws Pattern Layers Directly into High-Res Canvas Textures (Diffuse + Foil Metallic Mask) */
export function rasterizePatternTextures(pattern, widthPx = 2048, heightPx = 2048) {
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = widthPx;
  diffCanvas.height = heightPx;
  const dctx = diffCanvas.getContext('2d');

  const foilCanvas = document.createElement('canvas');
  foilCanvas.width = widthPx;
  foilCanvas.height = heightPx;
  const fctx = foilCanvas.getContext('2d');

  const { palette, layers, width, height, archetype, carrier } = pattern;
  dctx.fillStyle = palette.bg;
  dctx.fillRect(0, 0, widthPx, heightPx);
  fctx.fillStyle = '#000000';
  fctx.fillRect(0, 0, widthPx, heightPx);

  const sx = widthPx / width;
  const sy = heightPx / height;
  const sAvg = (sx + sy) * 0.5;

  const drawList = (ctx, items, color, strokeMul = 1) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const item of items) {
      ctx.globalAlpha = item.opacity ?? 1;
      if (item.type === 'circle') {
        ctx.beginPath();
        ctx.arc(item.cx * sx, item.cy * sy, item.r * Math.min(sx, sy), 0, Math.PI * 2);
        if (item.fill) {
          ctx.fillStyle = color;
          ctx.fill();
        }
        if (item.strokeWidth) {
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.2, item.strokeWidth * sAvg * strokeMul);
          ctx.stroke();
        }
      } else if (item.type === 'polyline' || item.type === 'polygon') {
        if (!item.points.length) continue;
        ctx.beginPath();
        ctx.moveTo(item.points[0][0] * sx, item.points[0][1] * sy);
        for (let i = 1; i < item.points.length; i++) {
          ctx.lineTo(item.points[i][0] * sx, item.points[i][1] * sy);
        }
        if (item.type === 'polygon') ctx.closePath();
        if (item.type === 'polygon' && item.fill) {
          ctx.fillStyle = color;
          ctx.fill();
        }
        if (item.strokeWidth) {
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.2, item.strokeWidth * sAvg * strokeMul);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  };

  drawList(dctx, layers.secondary, palette.secondary);
  drawList(dctx, layers.lightFill, palette.light);
  drawList(dctx, layers.primary, palette.primary);
  drawList(dctx, layers.foil, palette.accent);
  drawList(fctx, layers.foil, '#FFFFFF', 1.35);

  // Carrier-specific authentic 3D detailing
  if (carrier.id === 'cup') {
    // 24K Gold top lip rim band on porcelain cup
    fctx.fillStyle = '#FFFFFF';
    fctx.fillRect(0, 0, widthPx, heightPx * 0.055);
    dctx.fillStyle = '#CFA347';
    dctx.fillRect(0, 0, widthPx, heightPx * 0.055);
  } else if (carrier.id === 'box') {
    // Elegant center cartouche label on rigid box face
    const size = Math.min(widthPx, heightPx);
    const cw = widthPx * 0.34, ch = heightPx * 0.50;
    const cx = (widthPx - cw) * 0.5, cy = (heightPx - ch) * 0.5;
    const sc = size / 1024;
    dctx.fillStyle = palette.bg;
    dctx.globalAlpha = 0.94;
    dctx.fillRect(cx, cy, cw, ch);
    dctx.globalAlpha = 1;
    dctx.strokeStyle = palette.primary;
    dctx.lineWidth = 4 * sc;
    dctx.strokeRect(cx, cy, cw, ch);
    dctx.strokeStyle = palette.accent;
    dctx.lineWidth = 3 * sc;
    dctx.strokeRect(cx + 14 * sc, cy + 14 * sc, cw - 28 * sc, ch - 28 * sc);
    fctx.strokeStyle = '#FFFFFF';
    fctx.lineWidth = 6 * sc;
    fctx.strokeRect(cx + 14 * sc, cy + 14 * sc, cw - 28 * sc, ch - 28 * sc);

    dctx.fillStyle = palette.primary;
    dctx.textAlign = 'center';
    dctx.font = `700 ${Math.round(68 * sc)}px "Noto Serif SC", serif`;
    dctx.fillText(archetype.name.slice(0, 2), widthPx * 0.5, cy + ch * 0.36);
    dctx.fillText(archetype.name.slice(2), widthPx * 0.5, cy + ch * 0.56);
    dctx.fillStyle = palette.secondary;
    dctx.font = `500 ${Math.round(28 * sc)}px "Noto Sans SC", sans-serif`;
    dctx.fillText('南孔圣地 · 衢州有礼', widthPx * 0.5, cy + ch * 0.72);
    // Cinnabar stamp
    dctx.fillStyle = '#A93529';
    dctx.fillRect(widthPx * 0.5 - 38 * sc, cy + ch * 0.79, 76 * sc, 44 * sc);
    dctx.fillStyle = '#FAF6EE';
    dctx.font = `700 ${Math.round(26 * sc)}px "Noto Serif SC", serif`;
    dctx.fillText('南孔', widthPx * 0.5, cy + ch * 0.855);
  }

  return { diffCanvas, foilCanvas };
}

function hexToRgb01(hex) {
  const clean = (hex || '#DDD5C7').replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export class QuzhouProduct3DViewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
    this.rotY = 0.55;
    this.rotX = 0.34;
    this.zoom = 3.15;
    this.autoRotate = true;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.carrierId = 'cup';
    this.pattern = null;
    this.rafId = null;
    this.meshes = {};
    this.textures = {};

    if (this.gl) {
      this._initGL();
    }
    this._bindEvents();
  }

  _initGL() {
    const gl = this.gl;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS_SRC));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS_SRC));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    this.prog = prog;

    this.loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      aUV: gl.getAttribLocation(prog, 'aUV'),
      uMVP: gl.getUniformLocation(prog, 'uMVP'),
      uModel: gl.getUniformLocation(prog, 'uModel'),
      uDiffuse: gl.getUniformLocation(prog, 'uDiffuse'),
      uFoilMask: gl.getUniformLocation(prog, 'uFoilMask'),
      uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
      uMaterialMode: gl.getUniformLocation(prog, 'uMaterialMode'),
      uBaseTint: gl.getUniformLocation(prog, 'uBaseTint')
    };

    this.meshes.cup = this._uploadMesh(buildCupMesh());
    this.meshes.scarf = this._uploadMesh(buildScarfMesh());
    this.meshes.box = this._uploadMesh(buildBoxMesh());
    this.meshes.bookmark = this._uploadMesh(buildBookmarkMesh());
    this.meshes.floor = this._uploadMesh(buildFloorMesh());

    this.textures.diffuse = gl.createTexture();
    this.textures.foil = gl.createTexture();

    gl.enable(gl.DEPTH_TEST);
  }

  _uploadMesh(data) {
    const gl = this.gl;
    const mkBuf = (target, arr) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, arr, gl.STATIC_DRAW);
      return b;
    };
    return {
      posBuf: mkBuf(gl.ARRAY_BUFFER, data.pos),
      normBuf: mkBuf(gl.ARRAY_BUFFER, data.norm),
      uvBuf: mkBuf(gl.ARRAY_BUFFER, data.uv),
      idxBuf: mkBuf(gl.ELEMENT_ARRAY_BUFFER, data.idx),
      count: data.idx.length
    };
  }

  _uploadTex(texObj, canvasEl) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, texObj);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvasEl);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  updatePattern(pattern) {
    this.pattern = pattern;
    this.carrierId = pattern.carrier.id;
    // Set ideal camera elevation per carrier
    if (this.carrierId === 'scarf' || this.carrierId === 'coaster') {
      this.rotX = 0.72;
      this.zoom = 3.55;
    } else if (this.carrierId === 'bookmark') {
      this.rotX = 0.14;
      this.zoom = 3.25;
    } else {
      this.rotX = 0.34;
      this.zoom = 3.68;
    }

    if (!this.gl) {
      this._draw2DFallback();
      return;
    }
    const texW = 2048;
    const texH = this.carrierId === 'cup' ? 1024 : 2048;
    const { diffCanvas, foilCanvas } = rasterizePatternTextures(pattern, texW, texH);
    this._uploadTex(this.textures.diffuse, diffCanvas);
    this._uploadTex(this.textures.foil, foilCanvas);
    if (this.carrierId === 'coaster') {
      this.meshes.coaster = this._uploadMesh(buildReliefCoasterMesh(pattern));
    }
    this.renderFrame();
  }

  _bindEvents() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.autoRotate = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.rotY += (e.clientX - this.lastX) * 0.01;
      this.rotX = Math.max(-0.5, Math.min(1.35, this.rotX + (e.clientY - this.lastY) * 0.008));
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.renderFrame();
    });
    const stop = () => { this.dragging = false; };
    c.addEventListener('pointerup', stop);
    c.addEventListener('pointercancel', stop);
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom = Math.max(2.1, Math.min(5.2, this.zoom + e.deltaY * 0.002));
      this.renderFrame();
    }, { passive: false });
  }

  start() {
    if (this.rafId) return;
    const tick = () => {
      if (this.autoRotate && !this.dragging) {
        this.rotY += 0.0055;
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _drawMesh(mesh, modelMat, vpMat, materialMode, tint) {
    const gl = this.gl;
    const mvp = mat4Mul(vpMat, modelMat);
    gl.uniformMatrix4fv(this.loc.uModel, false, modelMat);
    gl.uniformMatrix4fv(this.loc.uMVP, false, mvp);
    gl.uniform1i(this.loc.uMaterialMode, materialMode);
    gl.uniform3fv(this.loc.uBaseTint, tint);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.enableVertexAttribArray(this.loc.aPos);
    gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
    gl.enableVertexAttribArray(this.loc.aNorm);
    gl.vertexAttribPointer(this.loc.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
    gl.enableVertexAttribArray(this.loc.aUV);
    gl.vertexAttribPointer(this.loc.aUV, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  renderFrame() {
    if (!this.gl || !this.pattern) return;
    const gl = this.gl;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(240, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    // Warm Xuan-paper studio backdrop
    gl.clearColor(0.955, 0.935, 0.898, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const camX = Math.sin(0) * this.zoom;
    const camY = Math.sin(this.rotX) * this.zoom;
    const camZ = Math.cos(this.rotX) * this.zoom;
    const proj = mat4Perspective((36 * Math.PI) / 180, w / h, 0.1, 30.0);
    const view = mat4LookAt([camX, camY, camZ], [0, -0.04, 0], [0, 1, 0]);
    const vp = mat4Mul(proj, view);

    gl.uniform3fv(this.loc.uCamPos, new Float32Array([camX, camY, camZ]));

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.diffuse);
    gl.uniform1i(this.loc.uDiffuse, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.foil);
    gl.uniform1i(this.loc.uFoilMask, 1);

    const tint = new Float32Array(hexToRgb01(this.pattern.palette.bg));

    // Studio floor with contact shadow
    this._drawMesh(this.meshes.floor, mat4Identity(), vp, 5, tint);

    const modeMap = { cup: 0, scarf: 1, box: 2, bookmark: 3, coaster: 4 };
    const activeMesh = this.meshes[this.carrierId] || this.meshes.cup;
    let model = mat4RotateY(this.rotY);
    if (this.carrierId === 'bookmark') {
      model = mat4Mul(mat4RotateX(-0.08), model);
    }
    this._drawMesh(activeMesh, model, vp, modeMap[this.carrierId] ?? 0, tint);
  }

  _draw2DFallback() {
    const ctx = this.canvas.getContext('2d');
    if (!ctx || !this.pattern) return;
    const { diffCanvas } = rasterizePatternTextures(this.pattern, 512);
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const s = Math.min(this.canvas.width, this.canvas.height) * 0.72;
    ctx.drawImage(diffCanvas, (this.canvas.width - s) * 0.5, (this.canvas.height - s) * 0.5, s, s);
  }
}
