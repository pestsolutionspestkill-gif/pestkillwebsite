/*
  3D model of the anti-termite porous pipe method (three.js). Loaded only in the browser, and only
  when the model scrolls into view, so the rest of the site never downloads three.js.

  The scene is driven by a stage number (0–7). Every visual value is worked out from the stage and
  the time since that stage began, so jumping to any step always shows the right picture.
*/
import * as THREE from 'three';

// ---------- Plan (metres; y is up). One house plinth 10 m × 8 m with three rooms. ----------
const PIPE_Y = 0.09;       // pipes lie in the soil filling, below the floor
const PIPE_R = 0.07;
const BEAM_W = 0.36;
const BEAM_TOP = 0.36;
const WALL_H = 2.5;

// Wall / plinth-beam lines: [x1, z1, x2, z2]
const BEAMS = [
  [-5, -4, 5, -4], [5, -4, 5, 4], [5, 4, -5, 4], [-5, 4, -5, -4], // outer
  [0, -4, 0, 4], [-5, 0, 0, 0], // internal walls
];
const COLUMNS = [[-5, -4], [5, -4], [5, 4], [-5, 4], [0, -4], [0, 4], [-5, 0], [0, 0]];

const rect = (x1, z1, x2, z2) => [[x1, z1], [x2, z1], [x2, z2], [x1, z2], [x1, z1]];
// Pipe runs. "inner": a loop inside every room; "outer": around the outside of the plinth;
// "link": sleeves through internal beams; "lead": from the network to the refill points outside.
const ROUTES = [
  { group: 'inner', pts: rect(-4.55, -3.55, -0.45, -0.45) },
  { group: 'inner', pts: rect(-4.55, 0.45, -0.45, 3.55) },
  { group: 'inner', pts: rect(0.45, -3.55, 4.55, 3.55) },
  { group: 'outer', pts: rect(-5.5, -4.5, 5.5, 4.5) },
  { group: 'link', pts: [[-2.5, -0.45], [-2.5, 0.45]] },
  { group: 'link', pts: [[-0.45, 2], [0.45, 2]] },
  { group: 'lead', pts: [[-3, 3.55], [-3, 5.45]] },
  { group: 'lead', pts: [[3, 3.55], [3, 5.45]] },
  { group: 'lead', pts: [[4.55, -2], [6.45, -2]] },
];
const REFILLS = [[-3, 5.45], [3, 5.45], [6.45, -2]];
const PUMP_AT = new THREE.Vector3(-4.4, 0, 6.4);

// Camera for each step: [position, target]
const VIEWS = [
  [[11, 8.5, 13], [0, 0, 0]],
  [[0.5, 15, 9.5], [0, 0, 0.6]],
  [[10.5, 8, 12.5], [0, 0, 0]],
  [[3.5, 5.8, 14.5], [0.5, 0, 3]],
  [[-9.5, 7.5, 14.5], [-1.2, 0, 2.2]],
  [[12, 8.5, 12], [0, 0.9, 0]],
  [[13, 10.5, 9], [0, 0, 0]],
  [[-7.5, 6.2, 14], [-2.2, 0.3, 3.8]],
];

const LABELS = [
  { text: 'Plinth beam', at: [5, 0.6, -1.6], stages: [0, 1, 2] },
  { text: 'Levelled soil · समतल मिट्टी', at: [2.6, 0.05, -1.8], stages: [0] },
  { text: 'Pipe layout · नक्शा', at: [-2.4, 0.1, -2.1], stages: [1] },
  { text: 'Porous pipe · 6–8" deep', at: [2.6, 0.12, -3.55], stages: [2] },
  { text: 'Outer ring pipe', at: [-5.5, 0.12, -2.2], stages: [2] },
  { text: 'Refill point (outside)', at: [3, 0.55, 5.45], stages: [3, 4] },
  { text: 'Termiticide pump', at: [-4.4, 1.3, 6.4], stages: [4, 7] },
  { text: 'Chemical barrier · रक्षा कवच', at: [2.6, 0.25, 0.4], stages: [4, 5, 6] },
  { text: 'PCC / floor', at: [-2.4, 0.4, -2], stages: [5] },
  { text: 'Walls', at: [5, WALL_H, 0], stages: [5] },
  { text: 'Termites stopped ✕', at: [6.3, 0.25, 1.4], stages: [6], warn: true },
  { text: 'No drilling · बिना तोड़-फोड़', at: [-3, 0.9, 5.45], stages: [7] },
];

// ---------- Small helpers ----------
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2; };
const v3 = ([x, y, z]) => new THREE.Vector3(x, y, z);
const rand = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();

const canvasTexture = (w, h, draw, { repeat = [1, 1] } = {}) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
};

const speckle = (g, w, h, n, colors, size = [0.6, 2.2]) => {
  for (let i = 0; i < n; i += 1) {
    g.fillStyle = colors[Math.floor(rand() * colors.length)];
    g.beginPath();
    g.ellipse(rand() * w, rand() * h, size[0] + rand() * size[1], size[0] + rand() * size[1] * 0.7, rand() * 3, 0, Math.PI * 2);
    g.fill();
  }
};

const soilTopTexture = () => canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#9C7650'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 1600, ['#8A6643', '#B08A60', '#7A5939', '#A98256', '#C29C6E']);
}, { repeat: [5, 4] });

const soilSideTexture = () => canvasTexture(512, 256, (g, w, h) => {
  const bands = [[0, 0.12, '#5E4128'], [0.12, 0.42, '#8E6A45'], [0.42, 0.72, '#A9845A'], [0.72, 1, '#7D5F40']];
  for (const [a, b, c] of bands) { g.fillStyle = c; g.fillRect(0, a * h, w, (b - a) * h); }
  // Soft, wavy edges between layers
  g.globalAlpha = 0.35;
  for (const [a] of bands.slice(1)) {
    g.strokeStyle = '#3F2B1A'; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= w; x += 8) g.lineTo(x, a * h + Math.sin(x * 0.05) * 3 + (rand() - 0.5) * 2);
    g.stroke();
  }
  g.globalAlpha = 1;
  speckle(g, w, h, 900, ['#6B4D31', '#B89468', '#C6A57A', '#5A3F27']);
  speckle(g, w, h, 70, ['#CFC6B8', '#A9A095', '#8F877D'], [2, 5]); // pebbles
}, { repeat: [2, 1] });

const concreteTexture = () => canvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#BCC2CA'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 700, ['#AEB4BD', '#C9CED5', '#A2A9B3', '#D3D7DD'], [0.4, 1.2]);
}, { repeat: [2, 1] });

const porousTexture = () => canvasTexture(64, 32, (g, w, h) => {
  g.fillStyle = '#2E333A'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8D99A6';
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      g.beginPath();
      g.arc(col * 8 + (row % 2 ? 4 : 0) + 2, row * 8 + 4, 1.3, 0, Math.PI * 2);
      g.fill();
    }
  }
});

const polylinePath = (pts, y = PIPE_Y) => {
  const path = new THREE.CurvePath();
  for (let i = 0; i < pts.length - 1; i += 1) {
    path.add(new THREE.LineCurve3(new THREE.Vector3(pts[i][0], y, pts[i][1]), new THREE.Vector3(pts[i + 1][0], y, pts[i + 1][1])));
  }
  return path;
};

const disposeTree = (root) => {
  root.traverse((o) => {
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) { for (const k of ['map', 'emissiveMap']) m[k]?.dispose(); m.dispose(); }
  });
};

/**
 * Builds the model inside `host` (a sized element) with HTML labels in `labelHost`.
 * Throws when WebGL is not available. Returns { setStage, setActive, dispose }.
 */
export const createPipingScene = (host, labelHost, { reducedMotion = false, onInteract, onLost, startActive = true } = {}) => {
  const small = Math.min(host.clientWidth, window.innerWidth) < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.className = 'p3d-canvas';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0d1b2a, 26, 48);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

  // Lights
  scene.add(new THREE.HemisphereLight(0xEAF4FF, 0x6B4E33, 1.25));
  const sun = new THREE.DirectionalLight(0xFFF3E0, 2.2);
  sun.position.set(9, 15, 8);
  sun.castShadow = renderer.shadowMap.enabled;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x7FD6FF, 0.7);
  rim.position.set(-10, 6, -8);
  scene.add(rim);

  const world = new THREE.Group();
  scene.add(world);

  // ---------- Ground: a cut-out block of soil showing its layers ----------
  const soilSide = new THREE.MeshStandardMaterial({ map: soilSideTexture(), roughness: 1 });
  const soilTop = new THREE.MeshStandardMaterial({ map: soilTopTexture(), roughness: 1 });
  const soilBottom = new THREE.MeshStandardMaterial({ color: 0x4A3420, roughness: 1 });
  const soil = new THREE.Mesh(new THREE.BoxGeometry(16, 2.4, 13.5), [soilSide, soilSide, soilTop, soilBottom, soilSide, soilSide]);
  soil.position.set(0, -1.2, 0.5);
  soil.receiveShadow = true;
  world.add(soil);
  // A slim edge highlight so the block reads as a model
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(soil.geometry), new THREE.LineBasicMaterial({ color: 0xE8C99B, transparent: true, opacity: 0.35 }));
  edge.position.copy(soil.position);
  world.add(edge);

  // ---------- Plinth beams, columns and rebar ----------
  const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTexture(), roughness: 0.85 });
  const beamDepth = 0.75;
  for (const [x1, z1, x2, z2] of BEAMS) {
    const len = Math.hypot(x2 - x1, z2 - z1) + BEAM_W;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(len, beamDepth, BEAM_W), concreteMat);
    beam.position.set((x1 + x2) / 2, BEAM_TOP - beamDepth / 2, (z1 + z2) / 2);
    beam.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    beam.castShadow = true; beam.receiveShadow = true;
    world.add(beam);
  }
  const rebarMat = new THREE.MeshStandardMaterial({ color: 0x9A5B34, roughness: 0.5, metalness: 0.6 });
  const columns = new THREE.Group();
  for (const [x, z] of COLUMNS) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.7, 0.46), concreteMat);
    col.position.set(x, BEAM_TOP + 0.35, z);
    col.castShadow = true;
    columns.add(col);
    for (const [dx, dz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6), rebarMat);
      bar.position.set(x + dx, BEAM_TOP + 0.7 + 0.45, z + dz);
      columns.add(bar);
    }
  }
  world.add(columns);

  // ---------- Layout lines (step 2) ----------
  const layoutMat = new THREE.LineDashedMaterial({ color: 0xFFC14D, dashSize: 0.28, gapSize: 0.16, transparent: true, opacity: 0 });
  const layout = new THREE.Group();
  for (const r of ROUTES) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(r.pts.map(([x, z]) => new THREE.Vector3(x, 0.025, z))), layoutMat);
    line.computeLineDistances();
    layout.add(line);
  }
  world.add(layout);

  // ---------- Pipes ----------
  const porousMap = porousTexture();
  const pipes = ROUTES.map((r) => {
    const path = polylinePath(r.pts);
    const length = path.getLength();
    const geo = new THREE.TubeGeometry(path, Math.max(8, Math.round(length * 10)), PIPE_R, 10, false);
    const map = porousMap.clone();
    map.needsUpdate = true;
    map.repeat.set(length * 5, 1);
    const mat = new THREE.MeshStandardMaterial({ map, color: 0xFFFFFF, roughness: 0.55, metalness: 0.1, emissive: 0x19E28B, emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    geo.setDrawRange(0, 0);
    world.add(mesh);
    // Wider see-through tube: the treated soil around each pipe
    const zone = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, Math.round(length * 6)), 0.36, 14, false),
      new THREE.MeshStandardMaterial({ color: 0x22D37F, emissive: 0x16B86B, emissiveIntensity: 0.6, transparent: true, opacity: 0, depthWrite: false, roughness: 0.4 }));
    zone.renderOrder = 2;
    world.add(zone);
    return { ...r, path, length, mesh, zone, total: geo.index.count };
  });
  // Joints at corners and junctions
  const jointMat = new THREE.MeshStandardMaterial({ color: 0x1B1F24, roughness: 0.4, metalness: 0.3 });
  const joints = new THREE.Group();
  const seen = new Set();
  for (const r of ROUTES) {
    for (const [x, z] of r.pts) {
      const k = `${x},${z}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const j = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), jointMat);
      j.position.set(x, PIPE_Y, z);
      j.userData.group = r.group;
      joints.add(j);
    }
  }
  world.add(joints);

  // Treated soil sheet under each room and in the ring outside the plinth
  const sheetMat = new THREE.MeshBasicMaterial({ color: 0x2BE38F, transparent: true, opacity: 0, depthWrite: false });
  const sheets = new THREE.Group();
  for (const [x1, z1, x2, z2] of [[-4.82, -3.82, -0.18, -0.18], [-4.82, 0.18, -0.18, 3.82], [0.18, -3.82, 4.82, 3.82]]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), sheetMat);
    s.rotation.x = -Math.PI / 2;
    s.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
    sheets.add(s);
  }
  const ringShape = new THREE.Shape([[-6.05, -5.05], [6.05, -5.05], [6.05, 5.05], [-6.05, 5.05]].map(([x, z]) => new THREE.Vector2(x, z)));
  ringShape.holes.push(new THREE.Path([[-5.18, -4.18], [-5.18, 4.18], [5.18, 4.18], [5.18, -4.18]].map(([x, z]) => new THREE.Vector2(x, z))));
  const ring = new THREE.Mesh(new THREE.ShapeGeometry(ringShape), sheetMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  sheets.add(ring);
  sheets.renderOrder = 1;
  world.add(sheets);

  // ---------- Refill points outside the building ----------
  const capMat = new THREE.MeshStandardMaterial({ color: 0x2563EB, roughness: 0.35, metalness: 0.2, emissive: 0x2563EB, emissiveIntensity: 0 });
  const refills = REFILLS.map(([x, z]) => {
    const g = new THREE.Group();
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 12), new THREE.MeshStandardMaterial({ color: 0x2E333A, roughness: 0.5 }));
    riser.position.y = PIPE_Y + 0.17;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.62), concreteMat);
    box.position.y = 0.15;
    box.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 20), capMat);
    cap.position.y = 0.34;
    g.add(riser, box, cap);
    g.position.set(x, 0, z);
    g.scale.set(1, 0.001, 1);
    g.userData.cap = cap;
    world.add(g);
    return g;
  });

  // ---------- Pump with hose to the front-left refill point ----------
  const pump = new THREE.Group();
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 28), new THREE.MeshStandardMaterial({ color: 0xF3F6F8, roughness: 0.35 }));
  tank.position.y = 0.53;
  tank.castShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.2, 28), new THREE.MeshStandardMaterial({ color: 0x0E9F6E, roughness: 0.4 }));
  band.position.y = 0.62;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 18), new THREE.MeshStandardMaterial({ color: 0x1F2937 }));
  lid.position.y = 1.1;
  pump.add(tank, band, lid);
  pump.position.copy(PUMP_AT);
  world.add(pump);
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(PUMP_AT.x + 0.3, 0.95, PUMP_AT.z - 0.1),
    new THREE.Vector3(PUMP_AT.x + 0.9, 0.9, PUMP_AT.z - 0.4),
    new THREE.Vector3(-3.2, 0.75, 5.9),
    new THREE.Vector3(-3, 0.42, 5.45),
  ]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 40, 0.045, 8, false), new THREE.MeshStandardMaterial({ color: 0x15803D, roughness: 0.5 }));
  world.add(hose);

  // ---------- Floor (PCC) and walls, see-through so the pipes stay visible ----------
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xC9CED6, roughness: 0.8, transparent: true, opacity: 0, depthWrite: false });
  const slabs = new THREE.Group();
  for (const [x1, z1, x2, z2] of [[-4.82, -3.82, -0.18, -0.18], [-4.82, 0.18, -0.18, 3.82], [0.18, -3.82, 4.82, 3.82]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.1, z2 - z1), slabMat);
    s.position.set((x1 + x2) / 2, 0.27, (z1 + z2) / 2);
    slabs.add(s);
  }
  slabs.renderOrder = 3;
  world.add(slabs);
  const wallMat = new THREE.MeshPhysicalMaterial({ color: 0xF4F7FB, roughness: 0.15, transmission: 0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const wallEdgeMat = new THREE.LineBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0 });
  const walls = new THREE.Group();
  for (const [x1, z1, x2, z2] of BEAMS) {
    const len = Math.hypot(x2 - x1, z2 - z1) + 0.23;
    const geo = new THREE.BoxGeometry(len, WALL_H, 0.23);
    const w = new THREE.Mesh(geo, wallMat);
    w.position.set((x1 + x2) / 2, BEAM_TOP + WALL_H / 2, (z1 + z2) / 2);
    w.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), wallEdgeMat);
    w.add(e);
    walls.add(w);
  }
  walls.renderOrder = 4;
  world.add(walls);

  // ---------- Chemical flowing through the pipes ----------
  const pieces = [];
  for (const r of ROUTES) {
    // Leads flow inward from the refill point
    const pts = r.group === 'lead' ? [...r.pts].reverse() : r.pts;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = new THREE.Vector3(pts[i][0], PIPE_Y, pts[i][1]);
      const b = new THREE.Vector3(pts[i + 1][0], PIPE_Y, pts[i + 1][1]);
      pieces.push({ a, b, len: a.distanceTo(b) });
    }
  }
  const totalLen = pieces.reduce((s, p) => s + p.len, 0);
  const DROPS = small ? 110 : 190;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8DFFC4 }), DROPS);
  const dropState = Array.from({ length: DROPS }, () => {
    let pick = rand() * totalLen;
    let piece = 0;
    while (pick > pieces[piece].len && piece < pieces.length - 1) { pick -= pieces[piece].len; piece += 1; }
    return { piece, d: pick };
  });
  drops.visible = false;
  world.add(drops);

  // ---------- Termites ----------
  const termiteGeo = {
    abdomen: new THREE.SphereGeometry(1, 14, 10),
    thorax: new THREE.SphereGeometry(0.55, 12, 8),
    head: new THREE.SphereGeometry(0.5, 12, 8),
    leg: new THREE.CylinderGeometry(0.06, 0.06, 1.1, 5),
  };
  const stopRingGeo = new THREE.RingGeometry(0.22, 0.32, 28);
  const termites = Array.from({ length: small ? 8 : 16 }, (_, i) => {
    const body = new THREE.MeshStandardMaterial({ color: 0xE3C083, roughness: 0.5, emissive: 0xFF2D2D, emissiveIntensity: 0 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xA8641A, roughness: 0.45, emissive: 0xFF2D2D, emissiveIntensity: 0 });
    const g = new THREE.Group();
    const ab = new THREE.Mesh(termiteGeo.abdomen, body); ab.scale.set(1.25, 0.62, 0.72); ab.position.x = -0.9;
    const th = new THREE.Mesh(termiteGeo.thorax, body); th.position.x = 0.35;
    const hd = new THREE.Mesh(termiteGeo.head, headMat); hd.position.x = 1.05;
    g.add(ab, th, hd);
    for (const side of [-1, 1]) {
      for (const k of [-0.25, 0.3, 0.8]) {
        const leg = new THREE.Mesh(termiteGeo.leg, headMat);
        leg.position.set(k, -0.15, side * 0.55);
        leg.rotation.x = side * 1.1;
        g.add(leg);
      }
    }
    g.scale.setScalar(0.17);
    const angle = (i / (small ? 8 : 16)) * Math.PI * 2 + rand() * 0.3;
    const start = new THREE.Vector3(Math.cos(angle) * 8.4, 0.06, Math.sin(angle) * 6.9);
    g.position.copy(start);
    g.visible = false;
    world.add(g);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xFF4D4D, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(stopRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    world.add(ring);
    return { g, start, ring, ringMat, mats: [body, headMat], phase: rand() * 4, speed: 0.75 + rand() * 0.5 };
  });
  // Where a termite walking towards the centre meets the outer treated ring
  const stopPoint = (start) => {
    const dir = start.clone().setY(0).normalize();
    const t = Math.min(6.1 / Math.abs(dir.x || 1e-6), 5.1 / Math.abs(dir.z || 1e-6));
    return dir.multiplyScalar(t).setY(0.06);
  };
  for (const t of termites) { t.stop = stopPoint(t.start); t.ring.position.set(t.stop.x, 0.05, t.stop.z); }

  // ---------- Labels ----------
  const labels = LABELS.map((l) => {
    const el = document.createElement('span');
    el.className = `p3d-label${l.warn ? ' warn' : ''}`;
    el.textContent = l.text;
    labelHost.appendChild(el);
    return { ...l, el, pos: v3(l.at) };
  });

  // ---------- Camera control: drag to turn, gently swaying otherwise ----------
  const view = { pos: v3(VIEWS[0][0]), target: v3(VIEWS[0][1]) };
  const orbit = { az: 0, el: 0, dragging: false, x: 0, y: 0, sx: 0, told: false };
  const el = renderer.domElement;
  const onDown = (e) => { orbit.dragging = true; orbit.x = e.clientX; orbit.y = e.clientY; orbit.sx = e.clientX; orbit.told = false; };
  const onMove = (e) => {
    if (!orbit.dragging) return;
    if (!orbit.told && Math.abs(e.clientX - orbit.sx) > 12) { orbit.told = true; el.setPointerCapture?.(e.pointerId); onInteract?.(); }
    orbit.az -= (e.clientX - orbit.x) * 0.008;
    orbit.el = Math.max(-0.5, Math.min(0.55, orbit.el + (e.clientY - orbit.y) * 0.005));
    orbit.x = e.clientX; orbit.y = e.clientY;
  };
  const onUp = () => { orbit.dragging = false; };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);

  // ---------- State ----------
  let stage = 0;
  let stageStart = performance.now();
  let active = true;
  let frame = 0;
  let last = performance.now();
  const smooth = { slab: 0, walls: 0, refill: 0, pump: 0, layout: 0, charge: 0 };

  const resize = () => {
    const w = host.clientWidth; const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (w > 700 && w / h > 1.2) camera.setViewOffset(w, h, -Math.min(240, w * 0.17), 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const tmp = new THREE.Vector3();
  const m4 = new THREE.Matrix4();

  const perf = { sum: 0, n: 0, lowered: false };
  const tick = (now) => {
    frame = 0;
    if (!active) return;
    const raw = (now - last) / 1000;
    const dt = Math.min(0.05, raw);
    last = now;
    if (!perf.lowered && raw < 0.5) {
      perf.sum += raw; perf.n += 1;
      if (perf.n >= 90) {
        if (perf.sum / perf.n > 1 / 32) {
          perf.lowered = true;
          renderer.setPixelRatio(1);
          renderer.shadowMap.enabled = false;
          sun.castShadow = false;
          resize();
        }
        perf.sum = 0; perf.n = 0;
      }
    }
    const st = reducedMotion ? 100 : (now - stageStart) / 1000;
    const time = now / 1000;
    const k = 1 - Math.exp(-dt * 5);

    // Targets for this step
    const growMain = stage < 2 ? 0 : stage === 2 ? ease(st / 3.2) : 1;
    const growLead = stage < 3 ? 0 : stage === 3 ? ease(st / 1.4) : 1;
    const target = {
      layout: stage === 1 ? 1 : 0,
      refill: stage >= 3 ? 1 : 0,
      pump: stage === 4 || stage === 7 ? 1 : 0,
      charge: stage < 4 ? 0 : stage === 4 ? ease((st - 0.6) / 4) : 1,
      slab: stage >= 5 ? 1 : 0,
      walls: stage >= 5 ? 1 : 0,
    };
    for (const key of Object.keys(smooth)) smooth[key] += (target[key] - smooth[key]) * (reducedMotion ? 1 : k);

    layoutMat.opacity = smooth.layout;
    layoutMat.dashOffset = reducedMotion ? 0 : -time * 0.6;
    layout.visible = smooth.layout > 0.01;

    for (const p of pipes) {
      const g = p.group === 'lead' ? growLead : growMain;
      p.mesh.geometry.setDrawRange(0, Math.floor((p.total * g) / 3) * 3);
      p.mesh.visible = g > 0;
      const pulse = stage === 7 ? 0.35 + 0.25 * Math.sin(time * 4) : 0.45;
      p.mesh.material.emissiveIntensity = smooth.charge * pulse;
      p.zone.material.opacity = smooth.charge * (stage >= 5 ? 0.2 : 0.26);
      p.zone.visible = smooth.charge > 0.01;
    }
    for (const j of joints.children) j.visible = (j.userData.group === 'lead' ? growLead : growMain) > 0.98;
    sheetMat.opacity = smooth.charge * 0.2;
    sheets.visible = smooth.charge > 0.01;

    for (const r of refills) {
      r.scale.y = Math.max(0.001, smooth.refill);
      r.visible = smooth.refill > 0.01;
    }
    capMat.emissiveIntensity = stage === 7 ? 0.5 + 0.5 * Math.sin(time * 5) : stage === 4 ? 0.35 : 0;

    pump.scale.setScalar(Math.max(0.001, smooth.pump));
    pump.visible = smooth.pump > 0.01;
    hose.visible = smooth.pump > 0.5;

    slabMat.opacity = smooth.slab * 0.55;
    slabs.position.y = (1 - smooth.slab) * 1.2;
    slabs.visible = smooth.slab > 0.01;
    wallMat.opacity = smooth.walls * 0.16;
    wallEdgeMat.opacity = smooth.walls * 0.7;
    walls.scale.y = Math.max(0.001, smooth.walls);
    walls.position.y = (1 - smooth.walls) * -BEAM_TOP;
    walls.visible = smooth.walls > 0.01;
    columns.visible = smooth.walls < 0.5;

    // Chemical drops
    const flowing = (stage === 4 || stage === 7) && !reducedMotion;
    drops.visible = flowing;
    if (flowing) {
      for (let i = 0; i < DROPS; i += 1) {
        const s = dropState[i];
        s.d += dt * 1.6;
        while (s.d > pieces[s.piece].len) { s.d -= pieces[s.piece].len; s.piece = (s.piece + 1) % pieces.length; }
        const pc = pieces[s.piece];
        tmp.copy(pc.a).lerp(pc.b, s.d / pc.len);
        m4.makeTranslation(tmp.x, tmp.y + 0.005, tmp.z);
        drops.setMatrixAt(i, m4);
      }
      drops.instanceMatrix.needsUpdate = true;
    }

    // Termites walk in, meet the barrier, turn red and go back
    const showTermites = stage === 6;
    for (const t of termites) {
      t.g.visible = showTermites;
      if (!showTermites) { t.ring.visible = false; continue; }
      const cycle = 6.5;
      const u = reducedMotion ? 0.5 : ((st * t.speed + t.phase) % cycle) / cycle;
      let pos; let hit = 0; let facing;
      if (u < 0.5) { pos = t.start.clone().lerp(t.stop, ease(u / 0.5)); facing = t.stop.clone().sub(t.start); }
      else if (u < 0.62) { pos = t.stop.clone(); hit = 1; facing = t.stop.clone().sub(t.start); }
      else { pos = t.stop.clone().lerp(t.start, ease((u - 0.62) / 0.38)); facing = t.start.clone().sub(t.stop); hit = Math.max(0, 1 - (u - 0.62) * 4); }
      t.g.position.copy(pos);
      t.g.position.y = 0.06 + (reducedMotion ? 0 : Math.abs(Math.sin(time * 14 + t.phase)) * 0.012);
      t.g.rotation.y = -Math.atan2(facing.z, facing.x);
      for (const m of t.mats) m.emissiveIntensity = hit * 0.9;
      t.ring.visible = hit > 0.02;
      t.ringMat.opacity = hit * 0.85;
      t.ring.scale.setScalar(1 + (1 - hit) * 0.8);
    }

    // Labels
    const w = host.clientWidth; const h = host.clientHeight;
    for (const l of labels) {
      const on = l.stages.includes(stage);
      if (!on) { l.el.classList.remove('on'); continue; }
      tmp.copy(l.pos).project(camera);
      const visible = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
      l.el.classList.toggle('on', visible);
      const half = (l.el.offsetWidth || 120) / 2 + 8;
      const lx = Math.min(w - half, Math.max(half, ((tmp.x + 1) / 2) * w));
      const ly = Math.max((l.el.offsetHeight || 26) + 8, ((1 - tmp.y) / 2) * h);
      l.el.style.transform = `translate(${lx}px, ${ly}px) translate(-50%, -100%)`;
    }

    // Camera
    const [vp, vt] = VIEWS[stage];
    const narrow = camera.aspect < 1 ? 1.45 : camera.aspect < 1.4 ? 1.15 : 1;
    const want = v3(vp).sub(v3(vt)).multiplyScalar(narrow).add(v3(vt));
    view.pos.lerp(want, reducedMotion ? 1 : k * 0.7);
    view.target.lerp(v3(vt), reducedMotion ? 1 : k * 0.7);
    if (!orbit.dragging && !reducedMotion) orbit.az += (Math.sin(time * 0.25) * 0.16 - orbit.az) * dt * 0.3;
    const off = view.pos.clone().sub(view.target);
    const sph = new THREE.Spherical().setFromVector3(off);
    sph.theta += orbit.az;
    sph.phi = Math.min(1.45, Math.max(0.2, sph.phi - orbit.el));
    camera.position.copy(view.target).add(new THREE.Vector3().setFromSpherical(sph));
    camera.lookAt(view.target);

    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };

  const onContextLost = (e) => { e.preventDefault(); active = false; cancelAnimationFrame(frame); frame = 0; onLost?.(); };
  el.addEventListener('webglcontextlost', onContextLost);
  active = startActive;

  const start = () => { if (!frame && active && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else start(); };
  document.addEventListener('visibilitychange', onVis);
  start();

  return {
    setStage(i) {
      if (i === stage) return;
      stage = Math.max(0, Math.min(VIEWS.length - 1, i));
      stageStart = performance.now();
      orbit.el *= 0.3;
    },
    setActive(on) {
      active = on;
      if (on) start(); else { cancelAnimationFrame(frame); frame = 0; }
    },
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('webglcontextlost', onContextLost);
      for (const l of labels) l.el.remove();
      disposeTree(scene);
      porousMap.dispose();
      renderer.dispose();
      el.remove();
    },
  };
};

export const STEP_COUNT = VIEWS.length;
