// Three.js meshes share the original teaching model builders below.
const renderScene = new THREE.Scene();
const componentGroup = new THREE.Group();
renderScene.add(componentGroup);
function V(x, y, z) { return { x, y, z }; }
const add = (a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z),
  sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z),
  mul = (a, s) => V(a.x * s, a.y * s, a.z * s),
  cross = (a, b) => V(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x),
  len = v => Math.hypot(v.x, v.y, v.z),
  unit = v => mul(v, 1 / (len(v) || 1)),
  vec3 = v => new THREE.Vector3(v.x, v.y, v.z);
function mesh(geometry, color, opts = {}) {
  const metal = opts.metal ?? /^#(?:b9|bf|c5|c6|c8|bd|ad|a8|b1|b4|b6|bb|cb|cf|d2|d4|d5|d8)/i.test(color);
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? (metal ? 0.32 : 0.62),
    metalness: opts.metalness ?? (metal ? 0.65 : 0.06),
  });
  const object = new THREE.Mesh(geometry, material);
  componentGroup.add(object);
  scene.push(object);
  return object;
}
function texturedMesh(geometry, surface, opts = {}) {
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: opts.roughness ?? 0.45,
    metalness: opts.metalness ?? 0.12,
    transparent: !!opts.transparent,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    polygonOffset: !!opts.polygonOffset,
    polygonOffsetFactor: opts.polygonOffset ? -1 : 0,
    polygonOffsetUnits: opts.polygonOffset ? -1 : 0,
  });
  const object = new THREE.Mesh(geometry, material);
  componentGroup.add(object);
  scene.push(object);
  return object;
}
function prismMesh(pts2D, yMin, yMax, color, opts = {}) {
  // Convex 2D polygon in XZ plane extruded vertically from yMin to yMax (pure BufferGeometry)
  const n = pts2D.length;
  const pos = [];
  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  let cx = 0, cz = 0;
  for (const [x, z] of pts2D) { cx += x; cz += z; }
  cx /= n; cz /= n;
  // Determine winding in XZ (signed area > 0 means CCW in XZ when viewed from +Y? Check cross product)
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = pts2D[i], [x2, z2] = pts2D[(i + 1) % n];
    area2 += x1 * z2 - x2 * z1;
  }
  const ordered = area2 < 0 ? pts2D : [...pts2D].reverse();
  // With area2 < 0 (CW in X-right, Z-down = CCW viewed from +Y):
  for (let i = 0; i < n; i++) {
    const [x1, z1] = ordered[i], [x2, z2] = ordered[(i + 1) % n];
    // Top cap (+Y normal)
    pushTri([cx, yMax, cz], [x1, yMax, z1], [x2, yMax, z2]);
    // Bottom cap (-Y normal)
    pushTri([cx, yMin, cz], [x2, yMin, z2], [x1, yMin, z1]);
    // Side quad (outward normal)
    pushTri([x1, yMin, z1], [x2, yMin, z2], [x2, yMax, z2]);
    pushTri([x1, yMin, z1], [x2, yMax, z2], [x1, yMax, z1]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.computeVertexNormals();
  return mesh(geometry, color, opts);
}
function beveledRectPts(hw, hd, cut = 0.14) {
  return [
    [-hw + cut, -hd], [hw - cut, -hd],
    [hw, -hd + cut], [hw, hd - cut],
    [hw - cut, hd], [-hw + cut, hd],
    [-hw, hd - cut], [-hw, -hd + cut],
  ];
}
function box(x, y, z, w, h, d, color) {
  const object = mesh(new THREE.BoxGeometry(w, h, d), color);
  object.position.set(x, y, z);
  return object;
}
function cylinder(a, b, r1, r2, color, segments = 32) {
  const direction = vec3(sub(b, a));
  const object = mesh(new THREE.CylinderGeometry(r2, r1, direction.length(), segments), color);
  object.position.copy(vec3(mul(add(a, b), 0.5)));
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return object;
}
function wire(a, b, color = '#b9c6d0', radius = 0.06) {
  return cylinder(a, b, radius, radius, color, 12);
}
function path(points, color = '#c98048', radius = 0.055) {
  const curve = new THREE.CatmullRomCurve3(points.map(vec3));
  return mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 2), radius, 8, false), color);
}
function ellipsoid(center, rx, ry, rz, color, ns = 32, nt = 24) {
  const object = mesh(new THREE.SphereGeometry(1, Math.max(24, ns), Math.max(16, nt)), color);
  object.position.copy(vec3(center));
  object.scale.set(rx, ry, rz);
  return object;
}
function torus(R = 0.95, r = 0.35, color = '#304048', nu = 64, nv = 20) {
  return mesh(new THREE.TorusGeometry(R, r, nv, nu), color);
}
function textPlane(pos, text, size = 0.45, color = '#fff', ax = V(1,0,0), ay = V(0,1,0)) {
  if (!text) return;
  labels.push({pos, text, size, color, ax, ay});
  // Local canvas textures work over file:// too. Depth testing keeps ink behind the body at the rear.
  const surface = document.createElement('canvas');
  const context = surface.getContext('2d');
  const font = '800 128px Arial, sans-serif';
  context.font = font;
  const measured = context.measureText(String(text)).width;
  surface.width = Math.ceil(measured + 24);
  surface.height = 176;
  context.font = font;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.fillText(String(text), surface.width / 2, surface.height / 2);
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  const width = size * surface.width / 128;
  const material = new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, side: THREE.FrontSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const object = new THREE.Mesh(new THREE.PlaneGeometry(width, size * surface.height / 128), material);
  const x = vec3(unit(ax)), y = vec3(unit(ay));
  object.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
  object.position.copy(vec3(pos));
  object.userData.marking = String(text);
  componentGroup.add(object);
  scene.push(object);
  return object;
}
function disposeComponent() {
  for (const object of scene) {
    object.geometry.dispose();
    object.material.map?.dispose();
    object.material.dispose();
  }
  componentGroup.clear();
  componentGroup.position.set(0, 0, 0);
}
function coilHelix({
  radius = 0.72,
  height = 2,
  turns = 9,
  cx = 0,
  cy = 0,
  cz = 0,
  axis = "y",
  wireRad = 0.058,
}) {
  let pts = [];
  let N = turns * 24;
  for (let i = 0; i <= N; i++) {
    let t = i / N,
      a = t * Math.PI * 2 * turns;
    pts.push(
      axis === "y"
        ? V(
            cx + radius * Math.cos(a),
            cy - height / 2 + t * height,
            cz + radius * Math.sin(a),
          )
        : V(
            cx - height / 2 + t * height,
            cy + radius * Math.cos(a),
            cz + radius * Math.sin(a),
          ),
    );
  }
  path(pts, "#d48443", wireRad);
}
function axial(isCoil = false, isMelf = false) {
  let b = isCoil ? getBands(val * 1e6, bands) : getBands(val, bands),
    colors = b?.parts || [];
  let x0 = -1.48,
    x1 = 1.48,
    rad = isMelf ? 0.42 : 0.53;
  wire(V(-2.65, 0, 0), V(x0, 0, 0), "#c5ccd6", isMelf ? 0.035 : 0.06);
  wire(V(x1, 0, 0), V(2.65, 0, 0), "#c5ccd6", isMelf ? 0.035 : 0.06);
  cylinder(
    V(x0, 0, 0),
    V(x0 + 0.21, 0, 0),
    0.31,
    rad,
    isCoil ? "#3c98a9" : isMelf ? "#ddd0a1" : "#e9d8b4",
  );
  let n = colors.length;
  let bodyStart = x0 + 0.21,
    bodyEnd = x1 - 0.21;
  let bodyColor = isCoil
    ? "#3c98a9"
    : isMelf
      ? "#ddd0a1"
      : chosen.id === "r-metal" || chosen.id === "r-precision"
        ? "#c8dce0"
        : "#e8d8b5";
  let cursor = bodyStart;
  colors.forEach((c, i) => {
    let xx = -1.02 + i * (2.05 / Math.max(n - 1, 1)),
      w = i === n - 1 ? 0.14 : 0.18,
      left = Math.max(bodyStart, xx - w / 2),
      right = Math.min(bodyEnd, xx + w / 2);
    if (left > cursor)
      cylinder(V(cursor, 0, 0), V(left, 0, 0), rad, rad, bodyColor);
    if (right > left)
      cylinder(V(left, 0, 0), V(right, 0, 0), rad + 0.003, rad + 0.003, c.hex);
    cursor = Math.max(cursor, right);
  });
  if (cursor < bodyEnd)
    cylinder(V(cursor, 0, 0), V(bodyEnd, 0, 0), rad, rad, bodyColor);
  cylinder(
    V(x1 - 0.21, 0, 0),
    V(x1, 0, 0),
    rad,
    0.31,
    isCoil ? "#3c98a9" : isMelf ? "#ddd0a1" : "#e9d8b4",
  );
  if (isMelf) {
    cylinder(V(x0, 0, 0), V(x0 + 0.18, 0, 0), 0.4, 0.4, "#bdc3c6");
    cylinder(V(x1 - 0.18, 0, 0), V(x1, 0, 0), 0.4, 0.4, "#bdc3c6");
  }
}
function chip() {
  let tiny = chosen.pkg === "0402",
    scale = tiny ? 0.7 : chosen.id === "r-chip1206" ? 1.15 : 1;
  if (cat === "C") {
    // Realistic MLCC proportions: thicker near-square ceramic cross-section with rounded metal end caps
    const len = tiny ? 1.75 : 2.35;
    const h = tiny ? 0.86 : 1.08;
    const d = tiny ? 0.88 : 1.32;
    const capW = tiny ? 0.36 : 0.46;
    box(0, 0, 0, len - capW * 1.1, h, d, "#c7a274");
    const capColor = "#c8d0d6";
    // Slightly overhanging rounded nickel-tin end terminations
    box(-(len / 2 - capW / 2), 0, 0, capW, h + 0.05, d + 0.05, capColor);
    box(len / 2 - capW / 2, 0, 0, capW, h + 0.05, d + 0.05, capColor);
    // Subtle dark nickel barrier transition rings
    box(-(len / 2 - capW - 0.015), 0, 0, 0.03, h + 0.02, d + 0.02, "#9ca4ab");
    box(len / 2 - capW - 0.015, 0, 0, 0.03, h + 0.02, d + 0.02, "#9ca4ab");
    return;
  }
  box(
    0,
    0,
    0,
    2.4 * scale,
    0.64 * scale,
    1.3 * scale,
    cat === "L" ? "#363d42" : "#272e39",
  );
  box(-1.08 * scale, 0, 0, 0.42 * scale, 0.69 * scale, 1.38 * scale, "#b9c2c8");
  box(1.08 * scale, 0, 0, 0.42 * scale, 0.69 * scale, 1.38 * scale, "#b9c2c8");
  if (!["blank", "ferrite"].includes(chosen.mode)) {
    // Ink lies on the top (+Y) face, centered between the metal end caps.
    textPlane(V(0, 0.326 * scale, 0), currentMark, 0.38 * scale, "#edf1ee", V(1, 0, 0), V(0, 0, -1));
  }
}
function power() {
  box(
    0,
    0,
    0,
    2.25,
    0.82,
    2.25,
    chosen.id === "l-molded" ? "#292c35" : "#393d3d",
  );
  box(-0.92, -0.38, 0, 0.41, 0.19, 2.18, "#b4bcc3");
  box(0.92, -0.38, 0, 0.41, 0.19, 2.18, "#b4bcc3");
  box(
    0,
    0.425,
    0,
    1.96,
    0.035,
    1.96,
    chosen.id === "l-molded" ? "#46464b" : "#47515a",
  );
  textPlane(
    V(0, 0.45, 0.55),
    currentMark,
    0.62,
    "#e9ece8",
    V(1, 0, 0),
    V(0, 0, -1),
  );
}
function filmCap() {
  let smd = chosen.mount === "SMD";
  if (smd) {
    // Realistic SMD stacked metallized PPS/PEN film capacitor (distinct from MLCC)
    const w = 2.55, h = 1.05, d = 1.65;
    // Layered amber/caramel stacked film core with visible lamination strata
    const stratCanvas = document.createElement('canvas');
    stratCanvas.width = 256;
    stratCanvas.height = 128;
    const sctx = stratCanvas.getContext('2d');
    sctx.fillStyle = '#cf8c3e';
    sctx.fillRect(0, 0, 256, 128);
    for (let y = 10; y < 120; y += 9) {
      sctx.fillStyle = (y % 18 === 0) ? 'rgba(255,232,185,0.22)' : 'rgba(92,48,14,0.18)';
      sctx.fillRect(0, y, 256, 3);
    }
    const core = texturedMesh(new THREE.BoxGeometry(w - 0.56, h - 0.08, d), stratCanvas, { roughness: 0.46, metalness: 0.06 });
    core.position.set(0, 0, 0);
    // Protective matte amber top & bottom outer film jackets
    box(0, h / 2 - 0.03, 0, w - 0.54, 0.07, d + 0.01, "#dda054");
    box(0, -h / 2 + 0.03, 0, w - 0.54, 0.07, d + 0.01, "#b8742a");
    // Matte metallized Schoopage end-spray terminations + bottom solder pads
    for (const side of [-1, 1]) {
      box(side * (w / 2 - 0.16), 0, 0, 0.32, h + 0.02, d + 0.03, "#b9c2c8");
      box(side * (w / 2 - 0.24), -h / 2 - 0.03, 0, 0.48, 0.08, d - 0.08, "#cbd3d9");
    }
    return;
  }
  // THT Box Film Capacitor (WIMA / X2 Polypropylene Box style)
  prismMesh(beveledRectPts(1.25, 0.54, 0.08), -0.82, 0.84, "#e3b838", { roughness: 0.44, metalness: 0.05 });
  // Subtle recessed epoxy potting underside + 2 PCB standoff feet
  box(0, -0.84, 0, 2.26, 0.05, 0.90, "#b78f24");
  box(-1.05, -0.86, 0, 0.18, 0.08, 0.86, "#d3a82c");
  box(1.05, -0.86, 0, 0.18, 0.08, 0.86, "#d3a82c");
  wire(V(-0.82, -0.84, 0), V(-0.82, -2.10, 0), "#ccd2d8", 0.068);
  wire(V(0.82, -0.84, 0), V(0.82, -2.10, 0), "#ccd2d8", 0.068);
  textPlane(V(0, 0.10, 0.548), currentMark, 0.38, "#382e12");
  textPlane(V(0, 0.848, 0), currentMark, 0.30, "#382e12", V(1, 0, 0), V(0, 0, -1));
}
function can(horizontal = false) {
  if (chosen.id === 'c-electro') return capacitorCAD('capacitor-aluminum', [0, 0, 5.3], 0.34, 2.05, '#fff7de');

  if (horizontal || chosen.id === 'c-axiale') {
    // Realistic Polarized Axial Aluminum Electrolytic Capacitor
    // Left (-X) = Positive (+) with iconic crimp groove & black rubber end-seal
    // Right (+X) = Negative (-) with bare aluminum can base & arrow stripe pointing toward (-)
    const r = 0.68;
    // Axial tinned leads
    wire(V(-2.75, 0, 0), V(-1.60, 0, 0), "#cbd2d8", 0.058);
    wire(V(1.60, 0, 0), V(2.75, 0, 0), "#cbd2d8", 0.058);
    // Lead weld collars
    cylinder(V(-1.64, 0, 0), V(-1.54, 0, 0), 0.16, 0.16, "#cfd6dc", 20);
    cylinder(V(1.54, 0, 0), V(1.64, 0, 0), 0.16, 0.16, "#cfd6dc", 20);
    // Positive (+, -X) black rubber bung seal & rolled aluminum end shoulder
    cylinder(V(-1.58, 0, 0), V(-1.46, 0, 0), r - 0.12, r - 0.06, "#1f242b", 32);
    cylinder(V(-1.52, 0, 0), V(-1.28, 0, 0), r - 0.02, r, "#1d588c", 36);
    // Deep circumferential Positive (+) Crimp Groove (-1.28 to -1.04)
    cylinder(V(-1.28, 0, 0), V(-1.16, 0, 0), r, r - 0.11, "#16426b", 36);
    cylinder(V(-1.16, 0, 0), V(-1.04, 0, 0), r - 0.11, r, "#1d588c", 36);
    // Negative (-, +X) bare aluminum bottom cap
    cylinder(V(1.44, 0, 0), V(1.56, 0, 0), r - 0.01, r - 0.06, "#cfd6dc", 36);

    // Main blue sleeve with wrapped CanvasTexture (Negative arrow stripe pointing +X + live value)
    const sleeveLen = 2.48;
    const sc = document.createElement('canvas');
    sc.width = 1024;
    sc.height = 512;
    const ctx = sc.getContext('2d');
    ctx.fillStyle = '#1b578c';
    ctx.fillRect(0, 0, 1024, 512);
    // On CylinderGeometry rotated z=-PI/2: local +Y -> +X (negative end, canvas y=0), local -Y -> -X (positive end, canvas y=512).
    // Local +Z faces viewer when u=0 (x=0,1024). Draw silver '-' stripe near top-front (u ≈ 0.82) & text across front (u ≈ 0.02 / 0.5 -> rotate x cleanly!)
    const stripeX = 330;
    ctx.fillStyle = '#dce6f0';
    ctx.fillRect(stripeX, 0, 96, 512);
    ctx.fillStyle = '#12314d';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let yy = 75; yy <= 440; yy += 115) {
      ctx.fillText('▲', stripeX + 48, yy - 24);
      ctx.fillText('−', stripeX + 48, yy + 20);
    }
    // Live capacitance & voltage marking right next to the stripe on the front face
    ctx.save();
    ctx.translate(525, 256);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#f4f9ff';
    ctx.font = '800 58px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(currentMark || '100 µF 16V', 0, 0);
    ctx.restore();

    const sleeveGeo = new THREE.CylinderGeometry(r + 0.004, r + 0.004, sleeveLen, 40, 1, true);
    const sleeve = texturedMesh(sleeveGeo, sc, { roughness: 0.42, metalness: 0.14 });
    sleeve.position.set(0.20, 0, 0);
    sleeve.rotation.z = -Math.PI / 2;
    // Rotate around X so u ≈ 0.48 (stripe at 0.35 + text at 0.51) faces front-top (+Z/+Y)
    sleeve.rotation.x = Math.PI * 0.82;
    labels.push({ pos: V(0.2, 0, r), text: currentMark, size: 0.3, color: '#f4f9ff', ax: V(1,0,0), ay: V(0,1,0) });
    return;
  }

  if (chosen.id === 'c-smdalu') {
    // Realistic V-Chip SMD Aluminum Electrolytic Capacitor
    const r = 0.84;
    // 1. Chamfered Black Plastic Base Plate (chamfered corners on +X positive side, square on -X negative side)
    const b = 1.06, ch = 0.36;
    const basePts = [
      [-b, -b], [b - ch, -b], [b, -b + ch],
      [b, b - ch], [b - ch, b], [-b, b],
    ];
    prismMesh(basePts, -1.22, -0.96, "#1b1f26", { roughness: 0.60, metalness: 0.06 });
    // 2. Flat folded tinned SMD leads tucked under base and extending slightly past edges
    box(-0.76, -1.24, 0, 0.82, 0.08, 0.44, "#cfd6dc");
    box(0.76, -1.24, 0, 0.82, 0.08, 0.44, "#cfd6dc");
    // 3. Bare brushed silver aluminum cylindrical can with lower crimp groove & top shoulder
    cylinder(V(0, -0.96, 0), V(0, -0.82, 0), r, r, "#cfd6dc", 40);
    cylinder(V(0, -0.82, 0), V(0, -0.73, 0), r, r - 0.07, "#aeb7be", 40);
    cylinder(V(0, -0.73, 0), V(0, -0.64, 0), r - 0.07, r, "#cfd6dc", 40);
    cylinder(V(0, -0.64, 0), V(0, 1.04, 0), r, r, "#d8dfe5", 40);
    cylinder(V(0, 1.04, 0), V(0, 1.14, 0), r, r - 0.08, "#cfd6dc", 40);

    // 4. Top Aluminum Lid (circular clipped PlaneGeometry rotated -PI/2 around X so left=-X, upright!)
    const topC = document.createElement('canvas');
    topC.width = 512;
    topC.height = 512;
    const tctx = topC.getContext('2d');
    tctx.beginPath();
    tctx.arc(256, 256, 250, 0, Math.PI * 2);
    tctx.clip();
    tctx.fillStyle = '#dae1e7';
    tctx.fillRect(0, 0, 512, 512);
    // Subtle concentric brushed aluminum rings
    tctx.strokeStyle = 'rgba(255,255,255,0.25)';
    tctx.lineWidth = 3;
    for (let rr = 48; rr <= 230; rr += 32) {
      tctx.beginPath();
      tctx.arc(256, 256, rr, 0, Math.PI * 2);
      tctx.stroke();
    }
    // Authentic Black Cathode (-) crescent bar on left (-X) side of top lid
    tctx.fillStyle = '#151920';
    tctx.fillRect(0, 0, 165, 512);
    tctx.fillStyle = '#eef4fa';
    tctx.font = '900 72px Arial, sans-serif';
    tctx.textAlign = 'center';
    tctx.textBaseline = 'middle';
    tctx.fillText('−', 96, 256);
    // Live capacitance & voltage split cleanly: line 1 = "100 µF", line 2 = "16V"
    const rawMark = String(currentMark || '100 µF 16V').trim();
    const vm = rawMark.match(/^(.+?)\s+(\d+(?:\.\d+)?V)$/i);
    const line1 = vm ? vm[1] : rawMark;
    const line2 = vm ? vm[2] : '';
    tctx.fillStyle = '#12171e';
    tctx.font = '800 68px Arial, sans-serif';
    tctx.fillText(line1, 326, 212);
    tctx.font = '800 60px Arial, sans-serif';
    tctx.fillText(line2, 326, 298);

    const lidD = (r - 0.082) * 2;
    const lid = texturedMesh(new THREE.PlaneGeometry(lidD, lidD), topC, {
      roughness: 0.30, metalness: 0.55, transparent: true, polygonOffset: true,
    });
    lid.rotation.x = -Math.PI / 2;
    lid.position.set(0, 1.144, 0);
    labels.push({ pos: V(0, 1.15, 0), text: currentMark, size: 0.3, color: '#12171e', ax: V(1,0,0), ay: V(0,0,-1) });
    return;
  }

  // Realistic Radial Supercapacitor (EDLC) — wrapped cylindrical sleeve, vent top, CORRECT lead lengths!
  const h = 3.15, r = 0.80;
  // Inner rubber base plug & exposed aluminum top rim
  cylinder(V(0, -h / 2, 0), V(0, -h / 2 + 0.10, 0), r - 0.03, r, "#1d2229", 36);
  cylinder(V(0, h / 2 - 0.14, 0), V(0, h / 2, 0), r, r - 0.04, "#d2d9df", 36);

  // Top brushed aluminum safety-vent cap (etched Y-score lines)
  const ventC = document.createElement('canvas');
  ventC.width = 256;
  ventC.height = 256;
  const vctx = ventC.getContext('2d');
  vctx.fillStyle = '#cfd6dc';
  vctx.fillRect(0, 0, 256, 256);
  vctx.strokeStyle = '#737d87';
  vctx.lineWidth = 6;
  for (let k = 0; k < 3; k++) {
    const a = (k * 2 * Math.PI) / 3 - Math.PI / 2;
    vctx.beginPath();
    vctx.moveTo(128, 128);
    vctx.lineTo(128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98);
    vctx.stroke();
  }
  const ventTop = texturedMesh(new THREE.CylinderGeometry(r - 0.045, r - 0.045, 0.02, 36), ventC, { roughness: 0.28, metalness: 0.72 });
  ventTop.position.set(0, h / 2, 0);

  // Wrapped Cylindrical Sleeve Texture:
  // With rotation.y = Math.PI: u=0.5 faces +Z front, u=0.25 faces -X (left, directly above shorter '-' lead!)
  const sc = document.createElement('canvas');
  sc.width = 1024;
  sc.height = 512;
  const ctx = sc.getContext('2d');
  ctx.fillStyle = '#252d44';
  ctx.fillRect(0, 0, 1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0.03)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.10)');
  grad.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);
  // Flush vertical silver cathode (-) stripe aligned directly above the shorter -X lead (u ≈ 0.31)
  const sx = 285;
  ctx.fillStyle = '#cfdbe6';
  ctx.fillRect(sx, 0, 88, 512);
  ctx.fillStyle = '#1b2436';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let yy = 78; yy <= 440; yy += 118) {
    ctx.font = '900 54px Arial, sans-serif';
    ctx.fillText('−', sx + 44, yy - 16);
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText('▼', sx + 44, yy + 28);
  }
  // Crisp live EDLC value & voltage centered squarely on front-right (u ≈ 0.56)
  ctx.fillStyle = '#eaf3fc';
  ctx.font = '800 44px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EDLC SUPERCAP', 585, 168);
  ctx.fillStyle = '#7de6d5';
  ctx.font = '800 58px Arial, sans-serif';
  ctx.fillText(currentMark || '1 F 5.5V', 585, 268);
  ctx.fillStyle = '#9bb3cc';
  ctx.font = '700 34px Arial, sans-serif';
  ctx.fillText('LOW ESR • POLARIZED', 585, 355);

  const sleeve = texturedMesh(new THREE.CylinderGeometry(r + 0.004, r + 0.004, h - 0.20, 40, 1, true), sc, { roughness: 0.44, metalness: 0.14 });
  sleeve.position.set(0, -0.02, 0);
  sleeve.rotation.y = Math.PI;
  labels.push({ pos: V(0, 0, r), text: currentMark, size: 0.3, color: '#eaf3fc', ax: V(1,0,0), ay: V(0,1,0) });

  // CORRECT POLARITY LEAD LENGTHS: Left (-X, cathode '-' stripe) = SHORTER, Right (+X, anode '+') = LONGER!
  wire(V(-0.36, -h / 2, 0), V(-0.36, -h / 2 - 0.82, 0), "#cbd2d8", 0.062);
  wire(V(0.36, -h / 2, 0), V(0.36, -h / 2 - 1.24, 0), "#cbd2d8", 0.062);
}
function disc() {
  return capacitorCAD('capacitor-disc', [2.5, 0, 3.8], 0.46, 1.65, '#402717');
}
function drop() {
  if (chosen.id === 'c-tantalum') return capacitorCAD('capacitor-tantalum', [3.0, 0, 3.8], 0.25, 1.28, '#362416');
  // Realistic Radial Dipped Multilayer Ceramic Capacitor (MLCC Radial)
  const epoxy = "#e5b833";
  prismMesh(beveledRectPts(0.92, 0.34, 0.24), -0.54, 0.60, epoxy, { roughness: 0.36, metalness: 0.04 });
  ellipsoid(V(0, 0.06, 0), 1.00, 0.82, 0.44, epoxy, 28, 20);
  // Glossy epoxy dip skirts clinging down the top of both leads
  cylinder(V(-0.56, -0.52, 0), V(-0.62, -0.94, 0), 0.19, 0.095, epoxy, 16);
  cylinder(V(0.56, -0.52, 0), V(0.62, -0.94, 0), 0.19, 0.095, epoxy, 16);
  // Authentic kinked/formed THT radial leads
  path([V(-0.62, -0.88, 0), V(-0.74, -1.16, 0), V(-0.58, -1.42, 0), V(-0.58, -2.18, 0)], "#cbd2d8", 0.056);
  path([V(0.62, -0.88, 0), V(0.74, -1.16, 0), V(0.58, -1.42, 0), V(0.58, -2.18, 0)], "#cbd2d8", 0.056);
  textPlane(V(0, 0.08, 0.452), currentMark, 0.34, "#2d2214");
}
function smdtant() {
  const isPoly = chosen.id === "c-polymer";
  const bodyColor = isPoly ? "#242830" : "#e4b23c";
  const lowerColor = isPoly ? "#1d2027" : "#d39f2b";
  const w = isPoly ? 2.72 : 2.60;
  const h = isPoly ? 0.94 : 1.18;
  const d = isPoly ? 1.72 : 1.56;

  // Beveled trapezoidal molded resin body (lower half + slightly narrower upper half around mold parting line)
  prismMesh(beveledRectPts(w / 2, d / 2, 0.10), -h * 0.46, 0.04, lowerColor, { roughness: isPoly ? 0.54 : 0.44, metalness: 0.05 });
  prismMesh(beveledRectPts(w / 2 - 0.07, d / 2 - 0.07, 0.10), 0.04, h * 0.50, bodyColor, { roughness: isPoly ? 0.50 : 0.40, metalness: 0.05 });

  // Authentic folded L/J-lead tinned metal terminals wrapping down both ends and tucked underneath
  for (const side of [-1, 1]) {
    box(side * (w / 2 + 0.03), -h * 0.22, 0, 0.08, h * 0.56, d * 0.62, "#cfd6dc");
    box(side * (w / 2 - 0.22), -h * 0.49, 0, 0.54, 0.08, d * 0.62, "#cfd6dc");
  }

  // TOP FACE (+Y) Marking & Anode (+) Polarity Bar (authentic PCB top-view readability!)
  const tc = document.createElement('canvas');
  tc.width = 512;
  tc.height = 300;
  const ctx = tc.getContext('2d');
  ctx.fillStyle = bodyColor;
  ctx.fillRect(0, 0, 512, 300);
  // Anode (+) Polarity Stripe on left (-X) end of TOP face
  ctx.fillStyle = isPoly ? '#e2e8f0' : '#8c4c14';
  ctx.fillRect(24, 18, 72, 264);
  ctx.fillStyle = isPoly ? '#1e242c' : '#fce8c0';
  ctx.font = '900 56px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', 60, 150);

  // Crisp capacitance & voltage laser/ink marking split cleanly: line 1 = "100 µF", line 2 = "16V"
  const rawMark = String(currentMark || '10 µF 16V').trim();
  const vm = rawMark.match(/^(.+?)\s+(\d+(?:\.\d+)?V)$/i);
  const line1 = vm ? vm[1] : rawMark;
  const line2 = vm ? vm[2] : '';
  ctx.fillStyle = isPoly ? '#f1f5f9' : '#3a2410';
  ctx.font = '800 72px Arial, sans-serif';
  ctx.fillText(line1, 300, 110);
  ctx.font = '800 62px Arial, sans-serif';
  ctx.fillText(line2, 300, 204);

  const topPlate = texturedMesh(new THREE.PlaneGeometry(w - 0.22, d - 0.22), tc, {
    roughness: 0.42, metalness: 0.05, polygonOffset: true,
  });
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.set(0, h * 0.503, 0);
  labels.push({ pos: V(0, h * 0.51, 0), text: currentMark, size: 0.32, color: isPoly ? '#f1f5f9' : '#3a2410', ax: V(1,0,0), ay: V(0,0,-1) });
}
function coil() {
  // KiCad 10 Fastron 07HCP: native top is Z=10.05 mm; overlay faces +Y in the viewer.
  const marking = libraryModel('inductor-07hcp', [2.5, 0, 10.075], 0.34, '#fff6c5', V(1, 0, 0), V(0, 0, -1));
  if (marking) marking.scale.setScalar(Math.min(1, 1.9 / marking.geometry.parameters.width));
}
function toroidModel() {
  torus(1.14, 0.5, "#333d45");
  for (let i = 0; i < 36; i++) {
    let u = (i / 36) * 2 * Math.PI,
      pts = [];
    for (let j = 0; j <= 13; j++) {
      let a = (j / 13) * 2 * Math.PI;
      let rr = 1.14 + 0.52 * Math.cos(a);
      pts.push(V(rr * Math.cos(u), rr * Math.sin(u), 0.53 * Math.sin(a)));
    }
    path(pts, i < 18 ? "#db924a" : "#bf7239", 0.047);
  }
  wire(V(-1.5, -0.85, 0), V(-1.85, -2.0, 0));
  wire(V(1.5, -0.85, 0), V(1.85, -2.0, 0));
}
function airModel() {
  coilHelix({ radius: 0.65, height: 2.3, turns: 8, axis: "x", wireRad: 0.079 });
  wire(V(-1.2, -0.65, 0), V(-1.8, -1.48, 0), "#d38a4c", 0.075);
  wire(V(1.2, 0.65, 0), V(1.8, -1.48, 0), "#d38a4c", 0.075);
}
function rfModel() {
  cylinder(V(-1.36, 0, 0), V(1.36, 0, 0), 0.43, 0.43, "#c6b17c");
  box(-1.36, 0, 0, 0.32, 0.91, 0.91, "#b9c3ca");
  box(1.36, 0, 0, 0.32, 0.91, 0.91, "#b9c3ca");
  coilHelix({
    radius: 0.46,
    height: 2.44,
    turns: 12,
    axis: "x",
    wireRad: 0.047,
  });
}
function choke() {
  box(0, 0, 0, 2.9, 0.42, 1.42, "#424951");
  for (let k of [-0.78, 0.78]) {
    cylinder(V(k, -0.25, 0), V(k, 0.62, 0), 0.55, 0.55, "#374044");
    for (let i = 0; i < 7; i++)
      cylinder(
        V(k, -0.2 + i * 0.115, 0),
        V(k, -0.15 + i * 0.115, 0),
        0.6,
        0.6,
        i % 2 ? "#a96831" : "#c38745",
      );
  }
  for (let x of [-1, 1])
    for (let z of [-0.4, 0.4]) wire(V(x, -0.24, z), V(x, -1.26, z));
}
function block() {
  box(0, 0, 0, 2.55, 0.92, 1.2, "#e9e3d7");
  wire(V(-2.46, 0, 0), V(-1.28, 0, 0));
  wire(V(1.28, 0, 0), V(2.46, 0, 0));
  // Print on the ceramic top (+Y), with a margin even for long entered values.
  const marking = textPlane(V(0, 0.466, 0), currentMark, 0.36, "#46494d", V(1, 0, 0), V(0, 0, -1));
  if (marking) marking.scale.setScalar(Math.min(1, 2.25 / marking.geometry.parameters.width));
}
// CAD meshes remain offline classic-script data; disposal uses the existing scene lifecycle.
function libraryModel(key, labelPoint, size, color, ax = V(1,0,0), ay = V(0,1,0)) {
  const model = window.RLC_LIBRARY_MODELS[key];
  for (const part of model.meshes) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3));
    geometry.setIndex(part.indices);
    geometry.computeVertexNormals();
    const object = mesh(geometry, part.color);
    const metal = part.color === '#d2d1c7' || part.color === '#b66d2e' || part.color === '#b34515';
    object.material.metalness = metal ? 0.55 : 0.05;
    object.material.roughness = metal ? 0.4 : 0.7;
    object.userData.sourceModel = model.id;
    object.userData.sourceSha256 = model.sourceSha256;
  }
  // A lesson overlay, separate from the original STEP. Coordinates are native millimetres.
  if (!labelPoint) return;
  const {center, scale} = model.normalization;
  const [x,y,z] = labelPoint;
  const marking = textPlane(V((x-center[0])*scale, (z-center[2])*scale, (center[1]-y)*scale), currentMark, size, color, ax, ay);
  if (marking) marking.userData.educationalOverlay = true;
  return marking;
}
// Project the lesson print onto the front triangles of the actual curved CAD surface.
// The retained source and factory polarity geometry remain untouched.
function capacitorCAD(key, point, size, maxWidth, color) {
  libraryModel(key, null);
  const data = window.RLC_LIBRARY_MODELS[key];
  const {center, scale} = data.normalization;
  const origin = V((point[0]-center[0])*scale, (point[2]-center[2])*scale, 0);
  const label = textPlane(origin, currentMark, size, color);
  const width = Math.min(maxWidth, label.geometry.parameters.width);
  const height = label.geometry.parameters.height * width / label.geometry.parameters.width;
  label.geometry.dispose();
  const geometry = new THREE.PlaneGeometry(width, height, 32, 12);
  const vertices = geometry.attributes.position;
  // A +Z view ray intersects an XY triangle using barycentric coordinates.
  // Taking the nearest surface also handles the bead and lenticular disc exactly.
  for (let i=0; i<vertices.count; i++) {
    const x=origin.x+vertices.getX(i), y=origin.y+vertices.getY(i);
    let front=-Infinity;
    for (const part of data.meshes) {
      if (part.color === '#d2d1c7') continue; // No print on the leads or metal end caps.
      const p=part.positions, indices=part.indices;
      for (let j=0; j<indices.length; j+=3) {
        const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3;
        if (x<Math.min(p[a],p[b],p[c]) || x>Math.max(p[a],p[b],p[c]) ||
            y<Math.min(p[a+1],p[b+1],p[c+1]) || y>Math.max(p[a+1],p[b+1],p[c+1])) continue;
        const det=(p[b+1]-p[c+1])*(p[a]-p[c])+(p[c]-p[b])*(p[a+1]-p[c+1]);
        if (Math.abs(det)<1e-12) continue;
        const u=((p[b+1]-p[c+1])*(x-p[c])+(p[c]-p[b])*(y-p[c+1]))/det;
        const v=((p[c+1]-p[a+1])*(x-p[c])+(p[a]-p[c])*(y-p[c+1]))/det;
        if (u>=-1e-6 && v>=-1e-6 && u+v<=1.000001)
          front=Math.max(front,u*p[a+2]+v*p[b+2]+(1-u-v)*p[c+2]);
      }
    }
    if (!Number.isFinite(front)) throw new Error('Capacitor lesson print exceeds CAD body: '+key);
    vertices.setZ(i,front+0.006);
  }
  vertices.needsUpdate=true;
  geometry.computeVertexNormals();
  label.geometry=geometry;
  label.userData.educationalOverlay=true;
  label.userData.surfaceProjected=true;
  label.userData.sourceModelKey=key;
}
function sip() {
  libraryModel('network-sip8', [8.89,-1.265,2.8], 0.32, '#302519');
}
function array() {
  box(0, 0, 0, 2.6, 0.43, 1.15, "#383d46");
  for (let i = 0; i < 4; i++) {
    let x = -0.94 + i * 0.63;
    box(x, 0.0, 0.62, 0.32, 0.5, 0.16, "#b1bbc3");
    box(x, 0.0, -0.62, 0.32, 0.5, 0.16, "#b1bbc3");
  }
  if (chosen.mode !== "blank") {
    textPlane(V(0, 0.221, 0), currentMark, 0.35, "#f3eee0", V(1, 0, 0), V(0, 0, -1));
  }
}
function pot() {
  // Offline mesh derived from the attributed STEP; see assets/models/source/.
  const model = window.RLC_ROTARY_MODEL;
  for (const part of model.meshes) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3));
    geometry.setIndex(part.indices);
    geometry.computeVertexNormals();
    const object = mesh(geometry, part.color);
    object.material.metalness = part.color === '#5f5f5f' ? 0.55 : 0.05;
    object.material.roughness = part.color === '#5f5f5f' ? 0.4 : 0.7;
    object.userData.sourceModel = model.id;
    object.userData.sourceSha256 = model.sourceSha256;
  }
  // Educational value overlay on the front panel, not a factory marking.
  const { center, scale } = model.normalization;
  textPlane(V((6.961-center[0])*scale, (3.4-center[2])*scale,
    (center[1]+2.47)*scale), currentMark, 0.3, '#fff7de');
  scene[scene.length-1].userData.educationalOverlay = true;
}
function trimmer() {
  if (chosen.id === 'r-trim') {
    libraryModel('trimmer-3296w', [-2.54,-2.435,5.3], 0.36, '#fff7de');
    return;
  }
  if (chosen.id === 'c-smtrim' || chosen.mount === 'SMD') {
    // Realistic Low-Profile SMD Ceramic Trimmer Capacitor (Murata TZ03 / TZY2 style) — NO THT LEADS!
    prismMesh(beveledRectPts(1.12, 0.98, 0.18), -0.34, 0.34, "#e6e1d3", { roughness: 0.42, metalness: 0.05 });
    // Two wrap-around metallic SMD solder pads on left (-X) and right (+X)
    for (const side of [-1, 1]) {
      box(side * 1.15, -0.02, 0, 0.12, 0.68, 0.86, "#cbd3d9");
      box(side * 0.95, -0.36, 0, 0.48, 0.08, 0.86, "#cbd3d9");
    }
    // Recessed color-coded stator ring + brushed silver rotor screw with flat screwdriver slot
    cylinder(V(0, 0.33, 0), V(0, 0.38, 0), 0.68, 0.68, "#2a7cc0", 32);
    cylinder(V(0, 0.38, 0), V(0, 0.45, 0), 0.54, 0.52, "#d5dce2", 32);
    box(0, 0.455, 0, 0.86, 0.05, 0.13, "#3b434b");
    box(0, 0.455, 0, 0.13, 0.05, 0.50, "#3b434b");
    textPlane(V(0, 0.0, 0.992), currentMark, 0.22, "#2a2720");
    return;
  }
  // Realistic THT Cylindrical D-Shaped Trimmer Capacitor (6mm Color-Coded Dielectric Body)
  // Build D-shaped prism: circular back + flat front face (+Z)
  const dPts = [];
  const rad = 0.88;
  for (let i = 0; i <= 18; i++) {
    const a = -Math.PI * 0.28 + (i / 18) * (Math.PI * 1.56); // from front-right around back to front-left
    dPts.push([Math.cos(a) * rad, -Math.sin(a) * rad]);
  }
  // White ceramic bottom stator base
  prismMesh(dPts, -0.56, -0.36, "#e8e3d6", { roughness: 0.46, metalness: 0.04 });
  // Classic trimmer-blue cylindrical D-housing
  prismMesh(dPts, -0.36, 0.46, "#2a7cc0", { roughness: 0.40, metalness: 0.08 });
  // Metallic rotor top cap with Phillips/cross screwdriver adjustment slot
  cylinder(V(0, 0.46, 0), V(0, 0.58, 0), 0.62, 0.58, "#d4dbe1", 32);
  box(0, 0.585, 0, 0.92, 0.06, 0.14, "#363e47");
  box(0, 0.585, 0, 0.14, 0.06, 0.92, "#363e47");
  // Two radial THT leads
  for (let x of [-0.48, 0.48]) wire(V(x, -0.56, 0), V(x, -1.68, 0), "#cbd2d8", 0.062);
  // Crisp marking on the flat front (+Z) face of the D-housing
  textPlane(V(0, 0.05, 0.695), currentMark, 0.24, "#f0f7fc");
}
function buildScene() {
  disposeComponent();
  scene = [];
  labels = [];
  switch (chosen.shape) {
    case "axial":
      axial(chosen.mode === "indbands", !!chosen.melf);
      break;
    case "block":
      block();
      break;
    case "sip":
      sip();
      break;
    case "pot":
      pot();
      break;
    case "trimmer":
      trimmer();
      break;
    case "chip":
      chip();
      break;
    case "array":
      array();
      break;
    case "power":
      power();
      break;
    case "film":
      filmCap();
      break;
    case "disc":
      disc();
      break;
    case "electro":
      can();
      break;
    case "axiale":
      can(true);
      break;
    case "drop":
      drop();
      break;
    case "tantsmd":
      smdtant();
      break;
    case "coil":
      coil();
      break;
    case "toroid":
      toroidModel();
      break;
    case "air":
      airModel();
      break;
    case "choke":
      choke();
      break;
    case "rf":
      rfModel();
      break;
  }
  const bounds = new THREE.Box3().setFromObject(componentGroup);
  const center = bounds.getCenter(new THREE.Vector3());
  componentGroup.position.copy(center).multiplyScalar(-1);
  modelRadius = Math.max(1.6, bounds.getBoundingSphere(new THREE.Sphere()).radius);
}
const canvas = $('view');
const camera3D = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
let renderer3D = null, orbit = null, syncingCamera = false, contextLost = false;
let modelRadius = 2.7, baseDistance = 10;
const status3D = document.createElement('div');
status3D.className = 'renderer-status';
status3D.setAttribute('role', 'status');
status3D.hidden = true;
canvas.after(status3D);
function show3DStatus(message) {
  status3D.textContent = message;
  status3D.hidden = !message;
}
const ambient = new THREE.HemisphereLight(0xe7f5ff, 0x52637a, 2.4);
renderScene.add(ambient);
const keyLight = new THREE.DirectionalLight(0xfff3e1, 3.1);
keyLight.position.set(-3, 5, 7);
renderScene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x9cdcff, 1.6);
rimLight.position.set(4, 1, -4);
renderScene.add(rimLight);
function renderFrame() {
  if (renderer3D && !contextLost) renderer3D.render(renderScene, camera3D);
}
function draw3D() {
  if (!renderer3D || contextLost) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w < 10 || h < 10) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  if (renderer3D.getPixelRatio() !== pixelRatio) renderer3D.setPixelRatio(pixelRatio);
  if (canvas.width !== Math.round(w * renderer3D.getPixelRatio()) || canvas.height !== Math.round(h * renderer3D.getPixelRatio())) {
    renderer3D.setSize(w, h, false);
  }
  camera3D.aspect = w / h;
  camera3D.updateProjectionMatrix();
  baseDistance = modelRadius * 1.2 / (Math.sin(THREE.MathUtils.degToRad(camera3D.fov / 2)) * Math.min(1, camera3D.aspect));
  orbit.minDistance = baseDistance / 2.35;
  orbit.maxDistance = baseDistance / 0.55;
  const distance = baseDistance / zoom;
  syncingCamera = true;
  camera3D.position.set(-Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance);
  orbit.update();
  syncingCamera = false;
  renderFrame();
}
try {
  renderer3D = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
  renderer3D.setClearColor(0x000000, 0);
  renderer3D.outputColorSpace = THREE.SRGBColorSpace;
  renderer3D.toneMapping = THREE.ACESFilmicToneMapping;
  renderer3D.toneMappingExposure = 1.05;
  orbit = new THREE.OrbitControls(camera3D, canvas);
  orbit.enablePan = false;
  orbit.enableDamping = false;
  orbit.minPolarAngle = 0.07;
  orbit.maxPolarAngle = Math.PI - 0.07;
  orbit.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
  orbit.addEventListener('start', () => { drag = true; });
  orbit.addEventListener('end', () => { drag = false; });
  orbit.addEventListener('change', () => {
    if (syncingCamera) return;
    const distance = camera3D.position.length();
    yaw = -Math.atan2(camera3D.position.x, camera3D.position.z);
    pitch = Math.asin(camera3D.position.y / distance);
    zoom = Math.max(0.55, Math.min(2.35, baseDistance / distance));
    renderFrame();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    show3DStatus('การแสดง 3D หยุดชั่วคราว กำลังรอการเชื่อมต่อกราฟิกกลับมา…');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    show3DStatus('');
    draw3D();
  });
} catch (error) {
  renderer3D = null;
  show3DStatus('เปิด 3D ไม่ได้: ต้องใช้เบราว์เซอร์ที่รองรับ WebGL 2 ลองเปิดการเร่งกราฟิกแล้วโหลดหน้าใหม่ บทเรียนและแบบฝึกหัดยังใช้ได้');
  for (const id of ['left', 'right', 'zoomIn', 'zoomOut', 'resetView', 'autoRotate']) $(id).disabled = true;
}
function zoomTo(factor) {
  zoom = Math.max(0.55, Math.min(2.35, zoom * factor));
  draw3D();
}
$('left').onclick = () => { yaw -= 0.32; draw3D(); };
$('right').onclick = () => { yaw += 0.32; draw3D(); };
$('zoomIn').onclick = () => zoomTo(1.19);
$('zoomOut').onclick = () => zoomTo(0.84);
$('resetView').onclick = () => { yaw = -0.38; pitch = 0.3; zoom = 1; draw3D(); };
$('autoRotate').onclick = () => {
  spinning = !spinning;
  $('autoRotate').textContent = spinning ? 'Ⅱ หยุดหมุน' : '▶ หมุนอัตโนมัติ';
};
let lastFrame = 0;
function tick(ms) {
  const elapsed = Math.min((ms - lastFrame) / 1000, 0.05);
  lastFrame = ms;
  if (renderer3D && spinning && !drag && !document.hidden && !contextLost) {
    yaw += elapsed * 0.25;
    draw3D();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
new ResizeObserver(draw3D).observe(canvas.parentElement);
window.addEventListener('resize', draw3D);
