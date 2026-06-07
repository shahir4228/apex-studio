import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/* ============================================================
   Data
============================================================ */
const PAINTS = [
  "#d92626", "#ff7a00", "#ffd60a", "#2ecc71", "#1098f7", "#4f46e5",
  "#9b51e0", "#ff2d78", "#111418", "#f5f5f7", "#6b7280", "#0f5132",
];

const RIM_COLORS = [
  "#1a1a1d", "#9aa0a6", "#e8c468", "#c0392b", "#2c3e50", "#d9d9d9",
];

const FINISHES = {
  Gloss:    { metalness: 0.55, roughness: 0.18, clearcoat: 1.0,  clearcoatRoughness: 0.04 },
  Metallic: { metalness: 1.0,  roughness: 0.38, clearcoat: 0.7,  clearcoatRoughness: 0.18 },
  Matte:    { metalness: 0.12, roughness: 0.82, clearcoat: 0.08, clearcoatRoughness: 0.6  },
  Chrome:   { metalness: 1.0,  roughness: 0.02, clearcoat: 1.0,  clearcoatRoughness: 0.02 },
};

const BACKDROPS = {
  Studio: 0x0a0c10,
  Slate:  0x1b2230,
  White:  0xe9ebee,
  Sky:    0x12233a,
};

/* Each car: proportions + showroom card copy + arcade handling */
const CARS = {
  Sportster: {
    silhouette: "🏎️",
    tag: "Track focused",
    blurb: "Low, wide and hungry for apexes. Carbon wing standard.",
    body:  { l: 4.5, w: 1.94, h: 0.52, y: 0.52, r: 0.24 },
    nose:  { l: 1.7, w: 1.84, h: 0.30, y: 0.44, x: 1.55, r: 0.16 },
    cabin: { l: 1.9, w: 1.62, h: 0.44, y: 0.92, x: -0.25, r: 0.30 },
    roof:  { l: 1.2, w: 1.56, h: 0.08, y: 1.14, x: -0.35, r: 0.04 },
    wheel: { r: 0.47, t: 0.34, x: 1.5, z: 0.94, y: 0.47 },
    spoiler: true,
    drive: { accel: 26, top: 56, grip: 3.4, turn: 2.4 },
  },
  Cruiser: {
    silhouette: "🚗",
    tag: "Everyday GT",
    blurb: "Comfortable grand tourer. Smooth lines, long legs.",
    body:  { l: 4.6, w: 2.02, h: 0.82, y: 0.78, r: 0.20 },
    nose:  { l: 1.4, w: 1.95, h: 0.46, y: 0.62, x: 1.75, r: 0.14 },
    cabin: { l: 2.3, w: 1.76, h: 0.62, y: 1.36, x: -0.1, r: 0.22 },
    roof:  { l: 2.0, w: 1.7,  h: 0.12, y: 1.72, x: -0.1, r: 0.06 },
    wheel: { r: 0.53, t: 0.36, x: 1.56, z: 0.99, y: 0.53 },
    spoiler: false,
    drive: { accel: 20, top: 46, grip: 3.0, turn: 2.0 },
  },
  Overland: {
    silhouette: "🚙",
    tag: "Go anywhere",
    blurb: "High-riding 4x4 with chunky tyres and a roof rack stance.",
    body:  { l: 4.7, w: 2.1, h: 1.08, y: 0.98, r: 0.16 },
    nose:  { l: 1.2, w: 2.05, h: 0.66, y: 0.8, x: 1.85, r: 0.12 },
    cabin: { l: 2.7, w: 1.9, h: 0.82, y: 1.7, x: -0.05, r: 0.16 },
    roof:  { l: 2.6, w: 1.84, h: 0.14, y: 2.14, x: -0.05, r: 0.06 },
    wheel: { r: 0.64, t: 0.44, x: 1.6, z: 1.04, y: 0.64 },
    spoiler: false,
    drive: { accel: 18, top: 42, grip: 2.6, turn: 1.8 },
  },
};

/* ============================================================
   State
============================================================ */
const state = {
  screen: "select",          // select | studio | drive
  car: "Sportster",
  paint: "#d92626",
  finish: "Gloss",
  rim: "#1a1a1d",
  backdrop: "Studio",
  autoRotate: false,
};

/* ============================================================
   Renderer / Scene / Camera
============================================================ */
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, preserveDrawingBuffer: true, alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(BACKDROPS[state.backdrop]);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(6.5, 3.2, 7.5);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 5;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.target.set(0, 0.7, 0);
controls.autoRotateSpeed = 1.4;

/* Environment for realistic reflections (no external asset) */
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

/* ============================================================
   Lights
============================================================ */
const hemi = new THREE.HemisphereLight(0xffffff, 0x14171d, 0.5);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(6, 10, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 1;
key.shadow.camera.far = 60;
key.shadow.camera.left = -14;
key.shadow.camera.right = 14;
key.shadow.camera.top = 14;
key.shadow.camera.bottom = -14;
key.shadow.bias = -0.0004;
scene.add(key);

const rim = new THREE.DirectionalLight(0x88aaff, 1.1);
rim.position.set(-7, 5, -6);
scene.add(rim);

/* ============================================================
   Ground (studio = circle pad, drive = big track plane + props)
============================================================ */
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(40, 64),
  new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.55, metalness: 0.35 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(300, 150, 0x2a3142, 0x161a22);
grid.position.y = 0.001;
grid.material.transparent = true;
grid.material.opacity = 0.35;
scene.add(grid);

/* Drive-only course props (cones), hidden until drive mode */
const course = new THREE.Group();
course.visible = false;
scene.add(course);
(function buildCourse() {
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff7a00, roughness: 0.5, emissive: 0x3a1500, emissiveIntensity: 0.4 });
  const ring = 26;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 16), coneMat);
    cone.position.set(Math.cos(a) * ring, 0.55, Math.sin(a) * ring);
    cone.castShadow = true;
    course.add(cone);
  }
  // a few gates closer in
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 16), coneMat);
    cone.position.set(Math.cos(a) * 12, 0.55, Math.sin(a) * 12);
    cone.castShadow = true;
    course.add(cone);
  }
})();

/* ============================================================
   Materials
============================================================ */
const paintMat = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color(state.paint),
  ...FINISHES[state.finish],
});
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x0a0d12, metalness: 0.0, roughness: 0.08,
  transmission: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.05,
  reflectivity: 0.6,
});
const tireMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.85, metalness: 0.1 });
const rimMat  = new THREE.MeshStandardMaterial({ color: new THREE.Color(state.rim), roughness: 0.25, metalness: 0.95 });
const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0xfff0d0, emissiveIntensity: 0.7, roughness: 0.3 });
const tailMat  = new THREE.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff1010, emissiveIntensity: 0.8, roughness: 0.3 });
const trimMat  = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.5, metalness: 0.6 });

/* ============================================================
   Car builder
============================================================ */
let carGroup = null;

function roundedBox(dim, mat) {
  const g = new RoundedBoxGeometry(dim.l, dim.h, dim.w, 6, dim.r ?? 0.12);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* Wheel: outer group (steerable via rotation.y) holding a spin group
   (rolls via rotation.z, since the cylinder axle points along Z). */
function buildWheel(cfg) {
  const outer = new THREE.Group();
  const spin = new THREE.Group();

  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(cfg.r, cfg.r, cfg.t, 36),
    tireMat
  );
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  spin.add(tire);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(cfg.r * 0.62, cfg.r * 0.62, cfg.t * 1.04, 24),
    rimMat
  );
  hub.rotation.x = Math.PI / 2;
  hub.castShadow = true;
  spin.add(hub);

  const spokeCount = 6;
  for (let i = 0; i < spokeCount; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.r * 0.12, cfg.r * 1.0, cfg.t * 0.5),
      rimMat
    );
    spoke.rotation.x = Math.PI / 2;
    spoke.rotation.z = (i / spokeCount) * Math.PI * 2;
    spin.add(spoke);
  }

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(cfg.r * 0.16, cfg.r * 0.16, cfg.t * 1.1, 16),
    trimMat
  );
  cap.rotation.x = Math.PI / 2;
  spin.add(cap);

  outer.add(spin);
  outer.userData.spin = spin;
  return outer;
}

function buildCar(name) {
  const cfg = CARS[name];
  const group = new THREE.Group();

  const body = roundedBox(cfg.body, paintMat);
  body.position.set(0, cfg.body.y, 0);
  group.add(body);

  const nose = roundedBox(cfg.nose, paintMat);
  nose.position.set(cfg.nose.x, cfg.nose.y, 0);
  group.add(nose);

  const cabin = roundedBox(cfg.cabin, glassMat);
  cabin.position.set(cfg.cabin.x, cfg.cabin.y, 0);
  group.add(cabin);

  const roof = roundedBox(cfg.roof, paintMat);
  roof.position.set(cfg.roof.x, cfg.roof.y, 0);
  group.add(roof);

  // side sill trim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.body.l * 0.96, 0.08, cfg.body.w + 0.02),
    trimMat
  );
  trim.position.set(0, cfg.body.y - cfg.body.h * 0.42, 0);
  group.add(trim);

  // headlights
  const hlGeo = new THREE.BoxGeometry(0.12, 0.16, 0.34);
  const frontX = cfg.nose.x + cfg.nose.l / 2 - 0.05;
  [-1, 1].forEach((s) => {
    const hl = new THREE.Mesh(hlGeo, lightMat);
    hl.position.set(frontX, cfg.nose.y + 0.02, s * (cfg.nose.w / 2 - 0.32));
    group.add(hl);
  });

  // taillights
  const tlGeo = new THREE.BoxGeometry(0.1, 0.16, 0.5);
  const backX = -cfg.body.l / 2 + 0.02;
  [-1, 1].forEach((s) => {
    const tl = new THREE.Mesh(tlGeo, tailMat);
    tl.position.set(backX, cfg.body.y + 0.05, s * (cfg.body.w / 2 - 0.4));
    group.add(tl);
  });

  // overland roof rack
  if (name === "Overland") {
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.roof.l * 0.9, 0.06, cfg.roof.w * 0.92),
      trimMat
    );
    rack.position.set(cfg.roof.x, cfg.roof.y + 0.12, 0);
    rack.castShadow = true;
    group.add(rack);
  }

  // spoiler
  if (cfg.spoiler) {
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.06, cfg.body.w * 0.85),
      trimMat
    );
    wing.position.set(-cfg.body.l / 2 + 0.2, cfg.body.y + cfg.body.h * 0.55, 0);
    wing.castShadow = true;
    group.add(wing);
    [-1, 1].forEach((s) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.08), trimMat);
      stand.position.set(-cfg.body.l / 2 + 0.2, cfg.body.y + cfg.body.h * 0.38, s * cfg.body.w * 0.32);
      group.add(stand);
    });
  }

  // wheels — forward axis is +X, so front wheels are at +x
  const w = cfg.wheel;
  const wheels = { front: [], rear: [], all: [] };
  [["FL", w.x, w.z], ["FR", w.x, -w.z], ["RL", -w.x, w.z], ["RR", -w.x, -w.z]].forEach(([id, x, z]) => {
    const wheel = buildWheel(w);
    wheel.position.set(x, w.y, z);
    group.add(wheel);
    wheels.all.push(wheel);
    if (x > 0) wheels.front.push(wheel); else wheels.rear.push(wheel);
  });
  group.userData.wheels = wheels;
  group.userData.wheelRadius = w.r;

  return group;
}

function loadCar(name) {
  if (carGroup) scene.remove(carGroup);
  carGroup = buildCar(name);
  scene.add(carGroup);
}

/* ============================================================
   Apply state to materials
============================================================ */
function applyPaint()  { paintMat.color.set(state.paint); }
function applyFinish() { Object.assign(paintMat, FINISHES[state.finish]); paintMat.needsUpdate = true; }
function applyRim()    { rimMat.color.set(state.rim); }
function applyBackdrop() {
  scene.background = new THREE.Color(BACKDROPS[state.backdrop]);
  const lightBg = state.backdrop === "White";
  ground.material.color.set(lightBg ? 0xcfd2d8 : 0x0b0d12);
}

/* ============================================================
   Screen state machine
============================================================ */
function setScreen(name) {
  state.screen = name;
  document.body.classList.remove("screen-select", "screen-studio", "screen-drive");
  document.body.classList.add("screen-" + name);

  if (name === "studio") {
    controls.enabled = true;
    controls.autoRotate = state.autoRotate;
    course.visible = false;
    resetStudioView();
  } else {
    controls.enabled = false;
    controls.autoRotate = false;
  }

  if (name === "drive") {
    course.visible = true;
    startDrive();
  }
}

function resetStudioView() {
  if (carGroup) {
    carGroup.position.set(0, 0, 0);
    carGroup.rotation.set(0, 0, 0);
    carGroup.userData.wheels?.front.forEach((wf) => (wf.rotation.y = 0));
  }
  camera.position.set(6.5, 3.2, 7.5);
  controls.target.set(0, 0.7, 0);
}

/* ============================================================
   Drive mode (arcade)
============================================================ */
const drive = {
  active: false,
  speed: 0,        // m/s along heading (can be negative = reverse)
  heading: Math.PI, // face -X to start (so +screen)
  x: 0, z: 0,
  steer: 0,        // -1..1 visual front-wheel angle
  rollAngle: 0,
};
const keys = Object.create(null);

function startDrive() {
  drive.active = true;
  drive.speed = 0;
  drive.heading = Math.PI;
  drive.x = 0; drive.z = 0;
  drive.steer = 0;
  for (const k in keys) keys[k] = false;
}
function stopDrive() { drive.active = false; }

function handleKey(e, down) {
  const map = {
    ArrowUp: "up", KeyW: "up",
    ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    Space: "brake",
  };
  const k = map[e.code];
  if (!k) return;
  keys[k] = down;
  if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
}
window.addEventListener("keydown", (e) => { if (state.screen === "drive") handleKey(e, true); });
window.addEventListener("keyup",   (e) => { if (state.screen === "drive") handleKey(e, false); });

function updateDrive(dt) {
  if (!drive.active || !carGroup) return;
  const d = CARS[state.car].drive;

  // throttle / brake
  if (keys.up)        drive.speed += d.accel * dt;
  else if (keys.down) drive.speed -= d.accel * 0.8 * dt;
  else drive.speed *= 1 - Math.min(1, 0.8 * dt); // engine drag

  if (keys.brake) drive.speed *= 1 - Math.min(1, 4 * dt); // handbrake

  // clamp
  drive.speed = Math.max(-d.top * 0.4, Math.min(d.top, drive.speed));

  // steering input -> target angle, eased
  let steerInput = 0;
  if (keys.left)  steerInput += 1;
  if (keys.right) steerInput -= 1;
  drive.steer += (steerInput - drive.steer) * Math.min(1, 8 * dt);

  // turn rate scales with speed (and reverses when backing up)
  const speedFrac = drive.speed / d.top;
  drive.heading += drive.steer * d.turn * dt * Math.sign(drive.speed || 1) * Math.min(1, Math.abs(speedFrac) * 2.2);

  // integrate position: forward = (cos h, 0, -sin h)
  const fx = Math.cos(drive.heading);
  const fz = -Math.sin(drive.heading);
  drive.x += fx * drive.speed * dt;
  drive.z += fz * drive.speed * dt;

  // keep on the pad
  const lim = 70;
  drive.x = Math.max(-lim, Math.min(lim, drive.x));
  drive.z = Math.max(-lim, Math.min(lim, drive.z));

  // place car
  carGroup.position.set(drive.x, 0, drive.z);
  carGroup.rotation.y = drive.heading;

  // wheel visuals
  const w = carGroup.userData.wheels;
  const radius = carGroup.userData.wheelRadius || 0.5;
  drive.rollAngle += (drive.speed * dt) / radius;
  w.all.forEach((wheel) => (wheel.userData.spin.rotation.z = -drive.rollAngle));
  w.front.forEach((wheel) => (wheel.rotation.y = drive.steer * 0.5));

  // chase camera
  const camDist = 8, camHeight = 3.4;
  const camX = drive.x - fx * camDist;
  const camZ = drive.z - fz * camDist;
  camera.position.lerp(new THREE.Vector3(camX, camHeight, camZ), Math.min(1, 5 * dt));
  camera.lookAt(drive.x + fx * 2, 0.8, drive.z + fz * 2);

  // HUD
  speedEl.textContent = Math.round(Math.abs(drive.speed) * 3.6); // m/s -> km/h
}

/* ============================================================
   UI wiring
============================================================ */
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

const speedEl = document.getElementById("speedVal");

function buildSelectScreen() {
  const wrap = document.getElementById("carCards");
  Object.entries(CARS).forEach(([name, cfg]) => {
    const card = el("button", "car-card");
    card.innerHTML =
      `<div class="silhouette">${cfg.silhouette}</div>` +
      `<h3>${name}</h3>` +
      `<div class="tag">${cfg.tag}</div>` +
      `<p>${cfg.blurb}</p>`;
    card.onclick = () => {
      state.car = name;
      loadCar(name);
      updateSwatchActives();
      setScreen("studio");
    };
    wrap.appendChild(card);
  });
}

function buildStudioPanel() {
  // paint swatches
  const sw = document.getElementById("swatches");
  PAINTS.forEach((c) => {
    const s = el("div", "swatch" + (c === state.paint ? " active" : ""));
    s.style.background = c;
    s.dataset.color = c;
    s.onclick = () => {
      state.paint = c;
      document.getElementById("colorPicker").value = c;
      [...sw.children].forEach((x) => x.classList.remove("active"));
      s.classList.add("active");
      applyPaint();
    };
    sw.appendChild(s);
  });
  document.getElementById("colorPicker").oninput = (e) => {
    state.paint = e.target.value;
    [...sw.children].forEach((x) => x.classList.remove("active"));
    applyPaint();
  };

  // finishes
  const fin = document.getElementById("finishes");
  Object.keys(FINISHES).forEach((name) => {
    const p = el("button", "pill" + (name === state.finish ? " active" : ""), name);
    p.onclick = () => {
      state.finish = name;
      [...fin.children].forEach((x) => x.classList.remove("active"));
      p.classList.add("active");
      applyFinish();
    };
    fin.appendChild(p);
  });

  // rims
  const rimWrap = document.getElementById("rims");
  RIM_COLORS.forEach((c) => {
    const s = el("div", "swatch" + (c === state.rim ? " active" : ""));
    s.style.background = c;
    s.dataset.color = c;
    s.onclick = () => {
      state.rim = c;
      [...rimWrap.children].forEach((x) => x.classList.remove("active"));
      s.classList.add("active");
      applyRim();
    };
    rimWrap.appendChild(s);
  });

  // backdrops
  const bd = document.getElementById("backdrops");
  Object.keys(BACKDROPS).forEach((name) => {
    const p = el("button", "pill" + (name === state.backdrop ? " active" : ""), name);
    p.onclick = () => {
      state.backdrop = name;
      [...bd.children].forEach((x) => x.classList.remove("active"));
      p.classList.add("active");
      applyBackdrop();
    };
    bd.appendChild(p);
  });

  // topbar
  document.getElementById("changeCar").onclick = () => setScreen("select");
  const ar = document.getElementById("autorotate");
  ar.onclick = () => {
    state.autoRotate = !state.autoRotate;
    controls.autoRotate = state.autoRotate;
    ar.classList.toggle("active", state.autoRotate);
  };

  // toolbar
  document.getElementById("resetView").onclick = resetStudioView;
  document.getElementById("screenshot").onclick = () => {
    renderer.render(scene, camera);
    const link = document.createElement("a");
    link.download = `apex-${state.car.toLowerCase()}-${Date.now()}.png`;
    link.href = renderer.domElement.toDataURL("image/png");
    link.click();
  };
  document.getElementById("testDrive").onclick = () => setScreen("drive");

  // drive screen
  document.getElementById("exitDrive").onclick = () => { stopDrive(); setScreen("studio"); };

  // touch controls
  const touchMap = { up: "up", down: "down", left: "left", right: "right" };
  document.querySelectorAll(".tbtn").forEach((btn) => {
    const k = touchMap[btn.dataset.key];
    if (!k) return;
    const press = (v) => (e) => { e.preventDefault(); keys[k] = v; };
    btn.addEventListener("pointerdown", press(true));
    btn.addEventListener("pointerup", press(false));
    btn.addEventListener("pointerleave", press(false));
    btn.addEventListener("pointercancel", press(false));
  });
}

function updateSwatchActives() {
  document.querySelectorAll("#swatches .swatch").forEach((s) =>
    s.classList.toggle("active", s.dataset.color === state.paint));
  document.querySelectorAll("#rims .swatch").forEach((s) =>
    s.classList.toggle("active", s.dataset.color === state.rim));
}

/* ============================================================
   Resize + Loop
============================================================ */
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let last = performance.now();
function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (state.screen === "drive") updateDrive(dt);
  else controls.update();

  renderer.render(scene, camera);
}

/* ============================================================
   Boot
============================================================ */
buildSelectScreen();
buildStudioPanel();
loadCar(state.car);
applyBackdrop();
setScreen("select");
animate();

window.addEventListener("load", () => {
  setTimeout(() => document.getElementById("loader").classList.add("hidden"), 400);
});
