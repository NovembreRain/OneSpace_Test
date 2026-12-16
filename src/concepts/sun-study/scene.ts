/**
 * Sun Study: a white architect's model of a stylised Navi Mumbai, sitting on a plinth.
 * The pointer is the sun. x = time of day, y = time of year, solved for 19°N, so the
 * shadows are the real November (or June) shadows of a city at Navi Mumbai's latitude.
 *
 * Draw calls: plinth, blocks (1 instanced), trees (1 instanced), block edges (1 instanced
 * line set sharing the blocks' matrix buffer), roads, creek. One shadow-casting light.
 */
import * as THREE from "three";
import { clamp, damp, easeInOutCubic, easeOutBack, lerp, rng, smooth } from "@/shared/env";

export type SunTheme = "light" | "dark";
export type Readout = { time: string; date: string; az: number; alt: number };
export type Pick = { node: string; sector: number; homes: number; from: string; x: number; y: number } | null;
export type Label = { name: string; x: number; y: number; visible: boolean };

const PALETTE = {
  light: { bg: 0xeceae4, ground: 0xe3e0d8, plinth: 0xf1efea, model: 0xf8f7f3, tree: 0xeef0ea, edge: 0x0f172a, edgeA: 0.26, road: 0x0f172a, roadA: 0.1, water: 0x0f172a, waterA: 0.2, hemiSky: 0xf4f1ea, hemiGround: 0x9a958a, hemiI: 1.25, sunI: 2.1 },
  dark: { bg: 0x0c111b, ground: 0x0a0e17, plinth: 0x232b3b, model: 0x5a6377, tree: 0x4d5a70, edge: 0xdfe3ea, edgeA: 0.3, road: 0xdfe3ea, roadA: 0.1, water: 0x9fb4d6, waterA: 0.26, hemiSky: 0x7d8aa6, hemiGround: 0x0b0f18, hemiI: 1.2, sunI: 3.0 },
} as const;

const ACCENT = new THREE.Color(0xe4472b);
const LAT = (19.03 * Math.PI) / 180;
const NORTH = -2.35; // world rotation of true north, tuned so the afternoon sun rakes the front faces

/** Stylised node strip, west (creek) to east. Not a survey, a model. */
const STRIP = ["Vashi", "Sanpada", "Nerul", "Seawoods", "CBD Belapur", "Kharghar", "Kamothe", "Kalamboli", "New Panvel", "Panvel"];
const SAMPLE_FROM = ["₹78 L", "₹92 L", "₹1.05 Cr", "₹1.12 Cr", "₹1.24 Cr", "₹1.38 Cr", "₹64 L", "₹71 L", "₹58 L", "₹54 L"];

type Block = { x: number; z: number; base: number; w: number; h: number; d: number; sector: number; delay: number };
type Tree = { x: number; z: number; s: number; delay: number };
type Sector = { node: string; num: number; cx: number; cz: number; top: number; homes: number; from: string; blocks: number[] };

const W = 31, D = 17; // half-extents of the plinth

function creekZ(x: number) {
  return -D + 4.2 + 1.6 * Math.sin(x * 0.13 + 0.6) + 0.9 * Math.sin(x * 0.31 + 2);
}

function buildCity(dense: boolean) {
  const r = rng(20261127);
  const blocks: Block[] = [];
  const trees: Tree[] = [];
  const sectors: Sector[] = [];
  const roads: number[] = [];
  const SW = 5.4, SD = 4.3, ROAD = 0.75;
  const cols = Math.floor((2 * W - 1) / (SW + ROAD));
  const rows = Math.floor((2 * D - 1) / (SD + ROAD));
  const x0 = -((cols * (SW + ROAD)) - ROAD) / 2;
  const z0 = -((rows * (SD + ROAD)) - ROAD) / 2;
  const nodeCount: Record<string, number> = {};

  for (let c = 0; c < cols; c++) {
    for (let rr = 0; rr < rows; rr++) {
      const sx = x0 + c * (SW + ROAD), sz = z0 + rr * (SD + ROAD);
      const cx = sx + SW / 2, cz = sz + SD / 2;
      const cz0 = creekZ(cx);
      if (sz < cz0 + 1.9) continue; // water and the far bank stay open
      const node = STRIP[Math.min(STRIP.length - 1, Math.floor(((cx + W) / (2 * W)) * STRIP.length))];
      nodeCount[node] = (nodeCount[node] ?? 0) + 1;
      const sIndex = sectors.length;
      const sector: Sector = { node, num: nodeCount[node] * 3 + Math.floor(r() * 3), cx, cz, top: 0, homes: 12 + Math.floor(r() * 60), from: SAMPLE_FROM[STRIP.indexOf(node)], blocks: [] };
      sectors.push(sector);
      // road hairlines around the sector
      roads.push(sx - ROAD / 2, sz - ROAD / 2, sx + SW + ROAD / 2, sz - ROAD / 2);
      roads.push(sx - ROAD / 2, sz - ROAD / 2, sx - ROAD / 2, sz + SD + ROAD / 2);

      // height field: tall spine through Belapur–Kharghar, low toward the edges
      const spine = Math.exp(-Math.pow((cx - 4) / 13, 2));
      const front = smooth(-D, D, cz);
      const roll = r();
      const kind = roll < 0.1 ? "park" : roll < 0.38 + spine * 0.3 ? "towers" : roll < 0.62 ? "slabs" : roll < 0.8 ? "court" : "low";
      const inset = 0.32;
      const ix = sx + inset, iz = sz + inset, iw = SW - inset * 2, id = SD - inset * 2;
      const dist = Math.hypot(cx - 4, cz - 2);
      const delay = dist / 34 + r() * 0.08;
      const add = (x: number, z: number, w: number, h: number, d: number, base = 0) => {
        sector.blocks.push(blocks.length);
        sector.top = Math.max(sector.top, base + h);
        blocks.push({ x, z, base, w, h, d, sector: sIndex, delay: delay + r() * 0.12 });
      };

      if (kind === "park") {
        const n = dense ? 14 : 8;
        for (let i = 0; i < n; i++) trees.push({ x: ix + r() * iw, z: iz + r() * id, s: 0.6 + r() * 0.6, delay: delay + 0.2 + r() * 0.2 });
        sector.homes = 0;
      } else if (kind === "towers") {
        // podium with towers on top
        const pod = 0.35 + r() * 0.25;
        add(cx, cz, iw * 0.92, pod, id * 0.86);
        const nx = r() < 0.5 ? 2 : 3, nz = 2;
        const tall = lerp(2.0, 6.8, spine) * (0.8 + front * 0.3);
        for (let a = 0; a < nx; a++)
          for (let b = 0; b < nz; b++) {
            if (r() < 0.18) continue;
            const tw = 0.85 + r() * 0.35;
            const x = ix + ((a + 0.5) / nx) * iw, z = iz + ((b + 0.5) / nz) * id;
            add(x, z, tw, tall * (0.6 + r() * 0.55), tw * (0.9 + r() * 0.3), pod);
          }
      } else if (kind === "slabs") {
        const rowsN = 3;
        for (let k = 0; k < rowsN; k++) {
          const z = iz + ((k + 0.5) / rowsN) * id;
          const n = 2;
          for (let a = 0; a < n; a++) {
            const x = ix + ((a + 0.5) / n) * iw;
            add(x, z, iw / n - 0.45, 0.9 + r() * 1.1 + spine * 0.8, 0.62);
          }
        }
        if (dense) for (let i = 0; i < 3; i++) trees.push({ x: ix + r() * iw, z: iz + id * (0.32 + (r() < 0.5 ? 0 : 0.34)), s: 0.45 + r() * 0.2, delay: delay + 0.3 });
      } else if (kind === "court") {
        const h = 1.0 + r() * 0.9 + spine;
        const t = 0.7;
        add(cx, iz + t / 2, iw, h, t);
        add(cx, iz + id - t / 2, iw, h, t);
        add(ix + t / 2, cz, t, h * 0.92, id - t * 2);
        add(ix + iw - t / 2, cz, t, h * 0.92, id - t * 2);
        trees.push({ x: cx, z: cz, s: 1.1, delay: delay + 0.3 });
      } else {
        const n = dense ? 16 : 10;
        for (let i = 0; i < n; i++) {
          const w = 0.45 + r() * 0.35;
          add(ix + w / 2 + r() * (iw - w), iz + w / 2 + r() * (id - w), w, 0.25 + r() * 0.45, w * (0.8 + r() * 0.5));
        }
      }
    }
  }
  // avenue trees along the main east–west road
  const avenueZ = z0 + 3 * (SD + ROAD) - ROAD / 2;
  for (let x = -W + 2; x < W - 2; x += dense ? 1.05 : 1.6) trees.push({ x, z: avenueZ + (r() - 0.5) * 0.12, s: 0.42, delay: 0.6 + Math.abs(x) / 60 });
  return { blocks, trees, sectors, roads };
}

const EDGE_VERT = /* glsl */ `
attribute mat4 aM;
uniform float uReveal;
varying float vA;
void main(){
  vec4 w = modelMatrix * aM * vec4(position, 1.0);
  float d = length(vec2(aM[3][0] - 4.0, aM[3][2] - 2.0));
  vA = smoothstep(d - 5.0, d, uReveal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const EDGE_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vA;
void main(){ gl_FragColor = vec4(uColor, uAlpha * vA); }`;

const WATER_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha; uniform float uTime; uniform float uReveal;
varying vec3 vW;
void main(){
  // architect's hatching for water, drifting very slowly
  float k = (vW.x * 0.62 + vW.z * 0.62) * 5.0 + uTime * 0.12;
  float line = 1.0 - smoothstep(0.0, 0.09, abs(fract(k) - 0.5) - 0.38);
  float shimmer = 0.75 + 0.25 * sin(vW.x * 0.7 + uTime * 0.6);
  float d = length(vW.xz - vec2(4.0, 2.0));
  float rev = smoothstep(d - 6.0, d, uReveal);
  gl_FragColor = vec4(uColor, uAlpha * line * shimmer * rev);
}`;
const WATER_VERT = /* glsl */ `
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

function aoPatch(mat: THREE.Material) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vWY;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n#ifdef USE_INSTANCING\n vWY = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).y;\n#else\n vWY = (modelMatrix * vec4(transformed,1.0)).y;\n#endif");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vWY;")
      .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= mix(0.7, 1.0, smoothstep(0.0, 0.85, vWY));");
  };
}

/** Solar position for latitude 19.03°N. hour: local solar-ish time, season: 0 = 21 Jun … 1 = 21 Dec. */
function sun(hour: number, season: number) {
  const dec = (lerp(23.44, -23.44, season) * Math.PI) / 180;
  const H = ((hour - 12.55) * 15 * Math.PI) / 180; // IST is ~38 min ahead of solar time at 73°E
  const sinAlt = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H);
  const alt = Math.asin(clamp(sinAlt, -1, 1));
  const cosAz = (Math.sin(dec) - Math.sin(alt) * Math.sin(LAT)) / (Math.cos(alt) * Math.cos(LAT));
  let az = Math.acos(clamp(cosAz, -1, 1));
  if (H > 0) az = 2 * Math.PI - az;
  return { alt, az };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function seasonToDate(s: number) {
  // 0 → 21 Jun, 1 → 21 Dec, walking forward through the second half of the year
  const day = 171 + s * 183;
  const dt = new Date(Date.UTC(2026, 0, 1) + day * 864e5);
  return `${String(dt.getUTCDate()).padStart(2, "0")} ${MONTHS[dt.getUTCMonth()]}`;
}
function hourToClock(h: number) {
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export class SunStudyScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(22, 1, 1, 400);
  private sunLight = new THREE.DirectionalLight(0xffffff, 2);
  private hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  private blocksMesh: THREE.InstancedMesh;
  private treesMesh: THREE.InstancedMesh;
  private edges: THREE.LineSegments;
  private edgeMat: THREE.ShaderMaterial;
  private roadMat: THREE.LineBasicMaterial;
  private waterMat: THREE.ShaderMaterial;
  private plinthMat: THREE.MeshLambertMaterial;
  private groundMat: THREE.MeshLambertMaterial;
  private modelMat: THREE.MeshLambertMaterial;
  private treeMat: THREE.MeshLambertMaterial;
  private city: ReturnType<typeof buildCity>;
  private dummy = new THREE.Object3D();
  private ray = new THREE.Raycaster();
  private v = new THREE.Vector3();
  private theme: SunTheme = "light";
  private size = { w: 1, h: 1 };
  private t0 = performance.now();

  // state
  private introStart = -1;
  private introDur = 3.5;
  grow = 1; // 0 plan → 1 model
  private reveal = 80;
  private hour = 15.67;
  private season = 0.87;
  private hourT = 15.67;
  private seasonT = 0.87;
  private pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };
  private scroll = 0;
  private scrollS = 0;
  private hovered = -1;
  private lift = new Float32Array(0);
  private liftT = new Float32Array(0);
  private dirty = true;
  private running = false;
  private lastReadout = "";
  onReadout: (r: Readout) => void = () => {};
  onFrame: () => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private tier: "high" | "low") {
    const dense = tier === "high";
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: location.search.includes("snap") });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, dense ? 1.75 : 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.city = buildCity(dense);
    const { blocks, trees, roads } = this.city;
    this.lift = new Float32Array(blocks.length);
    this.liftT = new Float32Array(blocks.length);

    // sun
    this.sunLight.castShadow = true;
    const sm = dense ? 2048 : 1024;
    this.sunLight.shadow.mapSize.set(sm, sm);
    const sc = this.sunLight.shadow.camera;
    sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 220;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.03;
    this.sunLight.shadow.radius = 3;
    this.scene.add(this.sunLight, this.sunLight.target, this.hemi);

    // ground + plinth
    this.groundMat = new THREE.MeshLambertMaterial();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), this.groundMat);
    ground.rotation.x = -Math.PI / 2; ground.position.y = -1.2; ground.receiveShadow = true;
    this.plinthMat = new THREE.MeshLambertMaterial();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W * 2, 1.2, D * 2), this.plinthMat);
    plinth.position.y = -0.6; plinth.receiveShadow = true; plinth.castShadow = true;
    this.scene.add(ground, plinth);

    // creek, as hatching on the plinth top
    const shape: THREE.Vector2[] = [];
    for (let x = -W; x <= W; x += 0.5) shape.push(new THREE.Vector2(x, creekZ(x) + 1.4));
    for (let x = W; x >= -W; x -= 0.5) shape.push(new THREE.Vector2(x, creekZ(x) - 1.6));
    const creekGeo = new THREE.ShapeGeometry(new THREE.Shape(shape));
    creekGeo.rotateX(Math.PI / 2);
    this.waterMat = new THREE.ShaderMaterial({ vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, transparent: true, depthWrite: false, uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 0.2 }, uTime: { value: 0 }, uReveal: { value: 80 } } });
    const creek = new THREE.Mesh(creekGeo, this.waterMat);
    creek.position.y = 0.012;
    creek.renderOrder = 1;
    this.scene.add(creek);
    // the far bank edge as a hairline
    const bankPts: number[] = [];
    for (let x = -W; x < W; x += 0.5) {
      bankPts.push(x, 0.01, creekZ(x) + 1.4, x + 0.5, 0.01, creekZ(x + 0.5) + 1.4);
      bankPts.push(x, 0.01, creekZ(x) - 1.6, x + 0.5, 0.01, creekZ(x + 0.5) - 1.6);
    }
    for (let i = 0; i < roads.length; i += 4) bankPts.push(roads[i], 0.008, roads[i + 1], roads[i + 2], 0.008, roads[i + 3]);
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(bankPts, 3));
    this.roadMat = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
    this.scene.add(new THREE.LineSegments(roadGeo, this.roadMat));

    // blocks
    const box = new THREE.BoxGeometry(1, 1, 1);
    this.modelMat = new THREE.MeshLambertMaterial();
    aoPatch(this.modelMat);
    this.blocksMesh = new THREE.InstancedMesh(box, this.modelMat, blocks.length);
    this.blocksMesh.castShadow = true; this.blocksMesh.receiveShadow = true;
    this.blocksMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < blocks.length; i++) this.blocksMesh.setColorAt(i, white);
    this.scene.add(this.blocksMesh);

    // block edges, sharing the instance matrices
    const edgeBase = new THREE.EdgesGeometry(box);
    const eg = new THREE.InstancedBufferGeometry();
    eg.setAttribute("position", edgeBase.getAttribute("position"));
    eg.setAttribute("aM", this.blocksMesh.instanceMatrix);
    eg.instanceCount = blocks.length;
    this.edgeMat = new THREE.ShaderMaterial({ vertexShader: EDGE_VERT, fragmentShader: EDGE_FRAG, transparent: true, depthWrite: false, uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 0.26 }, uReveal: { value: 80 } } });
    this.edges = new THREE.LineSegments(eg, this.edgeMat);
    this.edges.frustumCulled = false;
    this.edges.renderOrder = 2;
    this.scene.add(this.edges);

    // trees
    this.treeMat = new THREE.MeshLambertMaterial();
    aoPatch(this.treeMat);
    this.treesMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 1), this.treeMat, trees.length);
    this.treesMesh.castShadow = true;
    this.treesMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.treesMesh);

    this.setTheme("light");
    this.layout(1);
  }

  /** Place every instance for a given grow (0 = plan footprint, 1 = full height). */
  private layout(g: number, introT = -1) {
    const { blocks, trees } = this.city;
    const flat = lerp(1, 0.035, easeInOutCubic(this.scrollS));
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      let k = g;
      if (introT >= 0) {
        const t = clamp((introT - 1.4 - b.delay * 1.25) / 0.75);
        k = t <= 0 ? 0 : easeOutBack(t, 1.15);
      }
      const h = Math.max(0.02, b.h * k * flat);
      const base = b.base * Math.min(1, k) * flat + this.lift[i];
      this.dummy.position.set(b.x, base + h / 2, b.z);
      this.dummy.scale.set(b.w, h, b.d);
      this.dummy.updateMatrix();
      this.blocksMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.blocksMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      let k = g;
      if (introT >= 0) { const t = clamp((introT - 1.75 - tr.delay) / 0.6); k = t <= 0 ? 0.0001 : easeOutBack(t, 2); }
      const s = Math.max(0.0001, tr.s * k);
      this.dummy.position.set(tr.x, 0.32 * s * flat, tr.z);
      this.dummy.scale.set(s, s * flat, s);
      this.dummy.updateMatrix();
      this.treesMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.treesMesh.instanceMatrix.needsUpdate = true;
  }

  setTheme(t: SunTheme) {
    this.theme = t;
    const p = PALETTE[t];
    this.scene.background = new THREE.Color(p.bg);
    this.scene.fog = new THREE.Fog(p.bg, 110, 240);
    this.groundMat.color.set(p.ground);
    this.plinthMat.color.set(p.plinth);
    this.modelMat.color.set(p.model);
    this.treeMat.color.set(p.tree);
    (this.edgeMat.uniforms.uColor.value as THREE.Color).set(p.edge);
    this.edgeMat.uniforms.uAlpha.value = p.edgeA;
    this.roadMat.color.set(p.road);
    this.roadMat.opacity = p.roadA;
    (this.waterMat.uniforms.uColor.value as THREE.Color).set(p.water);
    this.waterMat.uniforms.uAlpha.value = p.waterA;
    this.dirty = true;
  }

  resize(w: number, h: number) {
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the model filling the frame on tall screens
    this.camera.fov = w / h < 0.8 ? 34 : w / h < 1.2 ? 28 : 22;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  setPointer(nx: number, ny: number) {
    this.pointer.tx = nx; this.pointer.ty = ny; this.pointer.active = true;
    // x: 06:30 → 18:15, y: top = June solstice, bottom = December solstice
    this.hourT = lerp(6.5, 18.25, clamp((nx + 1) / 2));
    this.seasonT = clamp((ny + 1) / 2);
  }
  /** Touch devices: the day runs on its own, slowly. */
  autoSun(t: number) {
    this.hourT = 11.5 + Math.sin(t * 0.12) * 5.2;
    this.seasonT = 0.87;
  }
  setScroll(p: number) { this.scroll = p; }

  playIntro() { this.introStart = performance.now(); this.hour = 6.1; this.hourT = 15.67; this.season = this.seasonT = 0.87; }
  skipIntro() { this.introStart = -1; this.reveal = 80; this.grow = 1; this.hour = this.hourT; this.layout(1); this.dirty = true; }
  get introPlaying() { return this.introStart >= 0; }

  pick(clientX: number, clientY: number): Pick {
    if (this.introPlaying || this.scrollS > 0.2) return this.setHover(-1);
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const hit = this.ray.intersectObject(this.blocksMesh, false)[0];
    if (!hit || hit.instanceId == null) return this.setHover(-1);
    return this.setHover(this.city.blocks[hit.instanceId].sector);
  }

  private setHover(sector: number): Pick {
    if (sector !== this.hovered) {
      const white = new THREE.Color(1, 1, 1);
      const tint = new THREE.Color(1, 1, 1).lerp(ACCENT, this.theme === "light" ? 0.55 : 0.75);
      if (this.hovered >= 0) for (const i of this.city.sectors[this.hovered].blocks) { this.blocksMesh.setColorAt(i, white); this.liftT[i] = 0; }
      if (sector >= 0) for (const i of this.city.sectors[sector].blocks) { this.blocksMesh.setColorAt(i, tint); this.liftT[i] = 0.35; }
      if (this.blocksMesh.instanceColor) this.blocksMesh.instanceColor.needsUpdate = true;
      this.hovered = sector;
      this.dirty = true;
    }
    if (sector < 0) return null;
    const s = this.city.sectors[sector];
    const p = this.project(s.cx, s.top + 0.4, s.cz);
    return { node: s.node, sector: s.num, homes: s.homes, from: s.from, x: p.x, y: p.y };
  }

  project(x: number, y: number, z: number) {
    this.v.set(x, y, z).project(this.camera);
    return { x: (this.v.x * 0.5 + 0.5) * this.size.w, y: (-this.v.y * 0.5 + 0.5) * this.size.h, behind: this.v.z > 1 };
  }

  /** Screen positions of the node names, for the map state. */
  labels(): Label[] {
    const out: Label[] = [];
    for (const name of STRIP) {
      const ss = this.city.sectors.filter((s) => s.node === name);
      if (!ss.length) continue;
      const cx = ss.reduce((a, s) => a + s.cx, 0) / ss.length, cz = ss.reduce((a, s) => a + s.cz, 0) / ss.length;
      const p = this.project(cx, 0.5, cz);
      out.push({ name, x: p.x, y: p.y, visible: this.scrollS > 0.55 });
    }
    return out;
  }

  get scrollProgress() { return this.scrollS; }

  private updateCamera(dt: number) {
    const sp = easeInOutCubic(this.scrollS);
    let polar: number, radius: number, azim: number;
    const aspectW = this.size.w / this.size.h;
    const wide = aspectW > 1.2;
    // on wide screens the model sits right of centre, leaving the left for the headline
    const tx = lerp(wide ? -15 : 0, 0, sp), tz = lerp(wide ? 3 : 6, 0, sp);
    if (this.introStart >= 0) {
      const t = (performance.now() - this.introStart) / 1000;
      const k = easeInOutCubic(clamp((t - 1.15) / 1.8));
      polar = lerp(0.02, 0.93, k);
      radius = lerp(150, 128, k);
      azim = lerp(0, -0.5, k);
    } else {
      polar = 0.93; radius = 128; azim = -0.5;
    }
    polar = lerp(polar, 0.05, sp);
    radius = lerp(radius, 150, sp);
    azim = lerp(azim, 0, sp);
    this.pointer.x = damp(this.pointer.x, this.pointer.tx, 3, dt);
    this.pointer.y = damp(this.pointer.y, this.pointer.ty, 3, dt);
    azim += this.pointer.x * 0.06 * (1 - sp);
    polar += this.pointer.y * 0.03 * (1 - sp);
    const aspect = this.size.w / this.size.h;
    if (aspect < 0.8) radius *= 1.05;
    this.camera.position.set(tx + radius * Math.sin(polar) * Math.sin(azim), radius * Math.cos(polar), tz + radius * Math.sin(polar) * Math.cos(azim));
    this.camera.up.set(0, 1, 0);
    if (polar < 0.06) this.camera.up.set(Math.sin(azim) * -1, 0, -Math.cos(azim));
    this.camera.lookAt(tx, 0, tz);
  }

  private updateSun(dt: number) {
    this.hour = damp(this.hour, this.hourT, this.introPlaying ? 1.6 : 2.6, dt);
    this.season = damp(this.season, this.seasonT, 2.6, dt);
    const { alt, az } = sun(this.hour, this.season);
    const a = Math.max(alt, 0.03);
    const dir = new THREE.Vector3(Math.sin(az + NORTH) * Math.cos(a), Math.sin(a), -Math.cos(az + NORTH) * Math.cos(a));
    this.sunLight.position.copy(dir.multiplyScalar(90));
    this.sunLight.target.position.set(0, 0, 0);
    const p = PALETTE[this.theme];
    const golden = 1 - smooth(0.05, 0.42, alt);
    this.sunLight.color.setRGB(1, lerp(0.97, 0.72, golden), lerp(0.92, 0.5, golden));
    this.sunLight.intensity = p.sunI * lerp(1, 0.75, golden);
    this.hemi.color.set(p.hemiSky);
    this.hemi.groundColor.set(p.hemiGround);
    this.hemi.intensity = p.hemiI * lerp(1, 0.82, golden);
    const r: Readout = { time: hourToClock(this.hour), date: seasonToDate(this.season), az: Math.round((az * 180) / Math.PI), alt: Math.round((alt * 180) / Math.PI) };
    const key = `${r.time}${r.date}${r.az}${r.alt}`;
    if (key !== this.lastReadout) { this.lastReadout = key; this.onReadout(r); }
  }

  frame = (dt: number) => {
    const now = performance.now();
    const t = (now - this.t0) / 1000;
    this.waterMat.uniforms.uTime.value = t;
    let moving = false;
    if (this.introStart >= 0) {
      const it = (now - this.introStart) / 1000;
      this.reveal = lerp(0, 60, clamp((it - 0.15) / 1.3));
      this.edgeMat.uniforms.uReveal.value = this.reveal;
      this.waterMat.uniforms.uReveal.value = this.reveal;
      this.layout(0, it);
      moving = true;
      if (it > this.introDur) { this.introStart = -1; this.layout(1); }
    } else {
      this.edgeMat.uniforms.uReveal.value = 80;
      this.waterMat.uniforms.uReveal.value = 80;
    }
    const ps = this.scrollS;
    this.scrollS = damp(this.scrollS, this.scroll, 6, dt);
    let liftMoving = false;
    for (let i = 0; i < this.lift.length; i++) {
      if (Math.abs(this.lift[i] - this.liftT[i]) > 0.002) { this.lift[i] = damp(this.lift[i], this.liftT[i], 10, dt); liftMoving = true; }
    }
    if (!this.introPlaying && (Math.abs(ps - this.scrollS) > 1e-4 || liftMoving)) { this.layout(1); moving = true; }
    this.updateCamera(dt);
    this.updateSun(dt);
    // The scene is cheap, but there is still no reason to redraw a still frame.
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;
    void moving;
    this.onFrame();
  };

  start() { this.running = true; }
  stop() { this.running = false; }
  get isRunning() { return this.running; }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
    });
    this.renderer.dispose();
  }
}
