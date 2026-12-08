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
function mesh(geometry, color) {
  const metal = /^#(?:b9|bf|c5|c6|c8|bd|ad|a8|b1|b4|b6|bb)/i.test(color);
  const material = new THREE.MeshStandardMaterial({
    color, roughness: metal ? 0.38 : 0.68, metalness: metal ? 0.55 : 0.05,
  });
  const object = new THREE.Mesh(geometry, material);
  componentGroup.add(object);
  scene.push(object);
  return object;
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
  box(
    0,
    0,
    0,
    2.4 * scale,
    0.64 * scale,
    1.3 * scale,
    cat === "C" ? "#d4bd96" : cat === "L" ? "#363d42" : "#272e39",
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
  box(
    0,
    0,
    0,
    2.45,
    1.67,
    1.02,
    chosen.id === "c-film" ? "#d9ae3c" : "#a5a3a0",
  );
  if (!smd) {
    wire(V(-0.77, -0.82, 0), V(-0.77, -2.08, 0), "#c6c8cc", 0.07);
    wire(V(0.77, -0.82, 0), V(0.77, -2.08, 0), "#c6c8cc", 0.07);
  } else {
    box(-1.15, -0.42, 0, 0.38, 0.3, 1.05, "#c1c7cb");
    box(1.15, -0.42, 0, 0.38, 0.3, 1.05, "#c1c7cb");
  }
  textPlane(V(0, 0.15, 0.523), currentMark, 0.35, "#453a1b");
}
function can(horizontal = false) {
  if (chosen.id === 'c-electro') return capacitorCAD('capacitor-aluminum', [0, 0, 5.3], 0.34, 2.05, '#fff7de');
  if (chosen.id === 'c-axiale') return capacitorCAD('capacitor-axial', [7.5, 0, 3.25], 0.32, 2.85, '#352d13');
  if (horizontal) {
    wire(V(-2.6, 0, 0), V(-1.47, 0, 0), "#bfc7ce");
    wire(V(1.47, 0, 0), V(2.6, 0, 0), "#bfc7ce");
    cylinder(V(-1.52, 0, 0), V(1.52, 0, 0), 0.67, 0.67, "#294c6b", 26);
    cylinder(V(-1.52, 0, 0), V(-1.4, 0, 0), 0.69, 0.69, "#bbc1c3");
    cylinder(V(1.4, 0, 0), V(1.52, 0, 0), 0.69, 0.69, "#7a8b9b");
    textPlane(V(0, 0.0, 0.683), currentMark, 0.3, "#ebf5ff");
    return;
  }
  let h = chosen.id === "c-super" ? 3.35 : 2.45,
    r = chosen.id === "c-super" ? 0.78 : 0.82;
  cylinder(
    V(0, -h / 2, 0),
    V(0, h / 2, 0),
    r,
    r,
    chosen.id === "c-super" ? "#4e4b65" : "#334d67",
    30,
  );
  cylinder(
    V(0, h / 2 - 0.12, 0),
    V(0, h / 2, 0),
    r + 0.015,
    r + 0.015,
    "#adb4b7",
    30,
  );
  cylinder(
    V(0, -h / 2, 0),
    V(0, -h / 2 + 0.09, 0),
    r + 0.02,
    r + 0.02,
    "#242d36",
    30,
  );
  if (chosen.mount === "THT") {
    wire(V(-0.38, -h / 2, 0), V(-0.38, -h / 2 - 0.95, 0));
    wire(V(0.38, -h / 2, 0), V(0.38, -h / 2 - 0.78, 0));
  } else {
    box(-0.65, -h / 2 - 0.08, 0, 0.55, 0.2, 0.55, "#bdc3c5");
    box(0.65, -h / 2 - 0.08, 0, 0.55, 0.2, 0.55, "#bdc3c5");
  }
  box(-r * 0.77, 0, r * 0.68, 0.23, h * 0.8, 0.06, "#8d9eab");
  textPlane(
    V(0.25, 0.17, r + 0.035),
    currentMark,
    0.27,
    "#d9effa",
    V(1, 0, 0),
    V(0, 1, 0),
  );
  textPlane(V(-r * 0.73, 0, r * 0.83), "−", 0.45, "#eff5f6");
}
function disc() {
  return capacitorCAD('capacitor-disc', [2.5, 0, 3.8], 0.46, 1.65, '#402717');
}
function drop() {
  if (chosen.id === 'c-tantalum') return capacitorCAD('capacitor-tantalum', [3.0, 0, 3.8], 0.25, 1.28, '#362416');
  ellipsoid(
    V(0, 0.1, 0),
    0.94,
    1.36,
    0.45,
    chosen.id === "c-tantalum" ? "#c17b44" : "#d79e47",
    23,
    17,
  );
  wire(V(-0.48, -0.9, 0), V(-0.48, -2.18, 0));
  wire(V(0.48, -0.9, 0), V(0.48, -2.18, 0));
  textPlane(V(0, 0.15, 0.48), currentMark, 0.27, "#482e26");
}
function smdtant() {
  box(
    0,
    0,
    0,
    2.6,
    1.42,
    1.55,
    chosen.id === "c-polymer" ? "#776e69" : "#d1ab62",
  );
  box(-1.13, -0.42, 0, 0.34, 0.34, 1.58, "#a8afb1");
  box(1.13, -0.42, 0, 0.34, 0.34, 1.58, "#a8afb1");
  box(-0.93, 0.0, 0.79, 0.2, 1.2, 0.04, "#f4e5c0");
  textPlane(V(0.13, 0, 0.812), currentMark, 0.34, "#332d26");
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
  box(0, 0, 0, 1.85, 1.1, 1.7, cat === "R" ? "#276c9c" : "#cfc9b0");
  for (let x of [-0.52, 0.52]) wire(V(x, -0.55, 0), V(x, -1.65, 0));
  cylinder(V(0, 0.55, 0), V(0, 0.66, 0), 0.55, 0.55, "#c3c8ca");
  box(0, 0.67, 0, 1.0, 0.06, 0.14, "#585f63");
  textPlane(V(0, 0.08, 0.86), currentMark, 0.26, cat === "R" ? "#e8f7fa" : "#332d26");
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
