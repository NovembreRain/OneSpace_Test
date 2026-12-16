/**
 * Lights On: Navi Mumbai at night as one field of points (a single draw call).
 * Windows stack into towers, sodium street lights trace the sector grids, cars run the
 * Sion–Panvel highway and the bridges, the runway at NMIA strobes, and Mumbai glows
 * across the creek. The opener switches the nodes on in roughly the order they were built.
 */
import * as THREE from "three";
import { clamp, damp, easeInOutCubic, lerp, rng } from "@/shared/env";
import { NMIA, NODES } from "@/shared/nodes";

export type LightsTheme = "dark" | "light";
export type LensInfo = { name: string; era: string; homes: number; x: number; y: number } | null;

const K = 700;
const toX = (lon: number) => -(lon - 73.04) * K; // facing south, east is on the left
const toZ = (lat: number) => -(19.17 - lat) * K;

const C = {
  warm: [1.0, 0.74, 0.42],
  sodium: [1.0, 0.56, 0.18],
  cool: [0.86, 0.92, 1.0],
  gold: [0.86, 0.74, 0.42],
  red: [1.0, 0.18, 0.12],
  head: [1.0, 0.95, 0.85],
  green: [0.4, 1.0, 0.6],
  city: [0.95, 0.82, 0.62],
};

const VERT = /* glsl */ `
uniform float uTime; uniform float uIntro; uniform float uPR; uniform float uScale;
uniform vec3 uLens; uniform float uLensR; uniform float uLensOn; uniform float uRipple;
uniform float uFocus; uniform float uFocusOn; uniform float uLight;
attribute vec3 aColor; attribute float aSize; attribute float aReveal; attribute float aKind;
attribute float aRand; attribute float aNode; attribute vec3 aEnd; attribute float aSpeed;
varying vec3 vColor; varying float vAlpha; varying float vCore;
void main(){
  vec3 p = position;
  if (aKind > 1.5 && aKind < 2.5) { p = mix(position, aEnd, fract(aRand + uTime * aSpeed)); }
  float on = smoothstep(aReveal, aReveal + 0.035, uIntro);
  float pop = 1.0 + 2.2 * on * (1.0 - smoothstep(aReveal + 0.01, aReveal + 0.14, uIntro));
  float tw = 1.0;
  if (aKind < 0.5) {
    float s = sin(uTime * (0.07 + aRand * 0.25) + aRand * 91.0);
    tw = (s > 0.965 ? 0.08 : 1.0) * (0.82 + 0.18 * sin(uTime * (0.6 + aRand) + aRand * 40.0));
  }
  if (aKind > 2.5 && aKind < 3.5) { float ph = fract(uTime * 0.9 - aRand); tw = 0.12 + 3.5 * smoothstep(0.9, 1.0, ph); }
  if (aKind > 4.5) { tw = 0.65 + 0.35 * sin(uTime * 1.5 + aRand * 6.0); }
  float d = distance(p.xz, uLens.xz);
  float lens = (1.0 - smoothstep(uLensR * 0.35, uLensR, d)) * uLensOn;
  float wave = sin(d * 0.9 - uTime * 4.5) * exp(-d * 0.05) * uRipple * uLensOn;
  p.y += lens * (0.5 + p.y * 0.35) + wave * 0.6;
  float focus = mix(1.0, abs(aNode - uFocus) < 0.5 ? 2.4 : 0.18, uFocusOn);
  float bright = tw * (1.0 + lens * 1.6 + max(wave, 0.0) * 1.2) * focus;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float sz = aSize * uPR * uScale / -mv.z * pop * (1.0 + lens * 0.9);
  float fog = 1.0 - smoothstep(110.0, 330.0, -mv.z);
  if (aKind > 5.5) {
    gl_PointSize = clamp(sz, 2.0, 420.0);
    vAlpha = on * fog * (0.85 + 0.15 * sin(uTime * 0.5 + aRand * 9.0)) * mix(1.0, focus, 0.7);
    vCore = -1.0;
  } else {
    gl_PointSize = clamp(sz, 1.2 * uPR, 26.0 * uPR);
    vAlpha = on * bright * fog * clamp(sz / (1.2 * uPR), 0.35, 1.0);
    vCore = clamp(sz / (3.0 * uPR), 0.0, 1.0);
  }
  vColor = aColor;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform float uLight; uniform vec3 uInk;
varying vec3 vColor; varying float vAlpha; varying float vCore;
void main(){
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  float halo = smoothstep(0.5, 0.0, r);
  float core = smoothstep(0.22, 0.0, r);
  if (vCore < 0.0) {
    // haze over a lit node: light pollution, very soft
    float hz = exp(-r * r * 14.0) * vAlpha;
    if (uLight > 0.5) { gl_FragColor = vec4(vColor * 0.9, hz * 0.022); return; }
    gl_FragColor = vec4(vColor * hz * 0.016, hz * 0.01);
    return;
  }
  if (uLight > 0.5) {
    // dawn: ink dots with a little of the light's colour left in them
    vec3 col = mix(uInk, vColor * 0.55, 0.28);
    float a = core * vAlpha * 0.9 + halo * 0.12 * vAlpha;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  } else {
    float I = (halo * halo * 0.55 + core * (0.9 + vCore * 0.6)) * vAlpha;
    gl_FragColor = vec4(vColor * I, clamp(I * 0.7, 0.0, 1.0));
  }
}`;

type P = { x: number; y: number; z: number; c: number[]; s: number; rev: number; kind: number; node: number; ex?: number; ey?: number; ez?: number; sp?: number };

function build(dense: boolean) {
  const r = rng(1970);
  const pts: P[] = [];
  const q = dense ? 1 : 0.5;
  const gauss = () => (r() + r() + r() - 1.5) / 1.5;
  const eraLast = 0.92;

  NODES.forEach((n, ni) => {
    const cx = toX(n.lon), cz = toZ(n.lat);
    const rad = 7.5 * n.size + 3;
    const rot = (r() - 0.5) * 0.5;
    const ca = Math.cos(rot), sa = Math.sin(rot);
    const rev0 = n.era * 0.86 + 0.02;
    const loc = (u: number, v: number) => ({ x: cx + u * ca - v * sa, z: cz + u * sa + v * ca });
    // buildings: stacks of lit windows
    const nb = Math.round(250 * n.size * n.size * q);
    const towerBias = n.era > 0.4 ? 1.4 : 0.8; // newer nodes are taller
    for (let b = 0; b < nb; b++) {
      const u = gauss() * rad, v = gauss() * rad * 0.8;
      const g = Math.round(u / 1.6) * 1.6 + (r() - 0.5) * 0.7, h = Math.round(v / 1.6) * 1.6 + (r() - 0.5) * 0.7;
      const { x, z } = loc(g, h);
      const floors = Math.max(2, Math.round((r() < 0.25 ? 10 + r() * 22 : 2 + r() * 6) * towerBias));
      const lit = 0.25 + r() * 0.3;
      const col = r() < 0.72 ? C.warm : r() < 0.6 ? C.cool : C.gold;
      for (let f = 0; f < floors; f++) {
        if (r() > lit) continue;
        pts.push({ x: x + (r() - 0.5) * 0.25, y: 0.12 + f * 0.17, z: z + (r() - 0.5) * 0.25, c: col, s: 1.25 + r() * 0.7, rev: rev0 + r() * 0.06, kind: 0, node: ni });
      }
    }
    // haze
    for (let h = 0; h < 6; h++) {
      const { x, z } = loc(gauss() * rad * 0.7, gauss() * rad * 0.6);
      pts.push({ x, y: 0.5, z, c: C.warm, s: 190 * n.size, rev: rev0 + 0.03, kind: 6, node: ni });
    }
    // street lights on the sector grid
    const lines = Math.round(5 + n.size * 4);
    for (let i = -lines; i <= lines; i++) {
      const off = i * 2.4;
      if (Math.abs(off) > rad * 1.3) continue;
      const len = Math.sqrt(Math.max(0, (rad * 1.3) ** 2 - off * off));
      for (let t = -len; t < len; t += dense ? 0.75 : 1.4) {
        const a = loc(t, off), b = loc(off, t);
        pts.push({ x: a.x, y: 0.05, z: a.z, c: C.sodium, s: 1.25, rev: rev0 + 0.02 + r() * 0.05, kind: 1, node: ni });
        pts.push({ x: b.x, y: 0.05, z: b.z, c: C.sodium, s: 1.25, rev: rev0 + 0.02 + r() * 0.05, kind: 1, node: ni });
      }
    }
  });

  // roads with traffic: [lon, lat] polylines
  const roads: { path: number[][]; cars: number; rev: number }[] = [
    { path: [[72.93, 19.05], [73.0, 19.07], [73.02, 19.045], [73.04, 19.02], [73.07, 19.025], [73.1, 19.02], [73.12, 18.995]], cars: 520, rev: 0.03 }, // Vashi bridge + Sion–Panvel
    { path: [[72.995, 19.17], [73.0, 19.13], [73.01, 19.1], [73.02, 19.075], [73.035, 19.04], [73.04, 19.015]], cars: 260, rev: 0.32 }, // Thane–Belapur road
    { path: [[73.035, 18.965], [72.98, 18.975], [72.92, 18.99], [72.86, 19.0]], cars: 300, rev: eraLast }, // Atal Setu
    { path: [[73.04, 19.015], [73.03, 18.99], [73.025, 18.965]], cars: 120, rev: 0.74 }, // Belapur–Ulwe
  ];
  for (const rd of roads) {
    const segs = rd.path.length - 1;
    for (let i = 0; i < segs; i++) {
      const [a, b] = [rd.path[i], rd.path[i + 1]];
      const ax = toX(a[0]), az = toZ(a[1]), bx = toX(b[0]), bz = toZ(b[1]);
      const n = Math.round((rd.cars / segs) * q);
      const nx = -(bz - az), nz = bx - ax, nl = Math.hypot(nx, nz) || 1;
      for (let k = 0; k < n; k++) {
        const dir = r() < 0.5;
        const lane = (dir ? 0.35 : -0.35) + (r() - 0.5) * 0.15;
        const ox = (nx / nl) * lane, oz = (nz / nl) * lane;
        const s = { x: (dir ? ax : bx) + ox, z: (dir ? az : bz) + oz }, e = { x: (dir ? bx : ax) + ox, z: (dir ? bz : az) + oz };
        pts.push({ x: s.x, y: 0.12, z: s.z, ex: e.x, ey: 0.12, ez: e.z, sp: 0.015 + r() * 0.03, c: dir ? C.head : C.red, s: 1.3, rev: rd.rev + r() * 0.05, kind: 2, node: -1 });
      }
      // the road's own lamps
      const len = Math.hypot(bx - ax, bz - az);
      for (let t = 0; t < len; t += dense ? 0.9 : 1.6) {
        const f = t / len;
        pts.push({ x: lerp(ax, bx, f) + (nx / nl) * 0.7, y: 0.35, z: lerp(az, bz, f) + (nz / nl) * 0.7, c: C.sodium, s: 1.2, rev: rd.rev + f * 0.05, kind: 1, node: -1 });
      }
    }
  }

  // NMIA: runway edge lights, threshold, and a sequenced approach strobe from the west
  const rx = toX(NMIA.lon), rz = toZ(NMIA.lat);
  const halfLen = 12.5, halfW = 0.35, rwRot = 0.14;
  const rc = Math.cos(rwRot), rs = Math.sin(rwRot);
  const rw = (u: number, v: number) => ({ x: rx + u * rc - v * rs, z: rz + u * rs + v * rc });
  for (let u = -halfLen; u <= halfLen; u += 0.55) {
    for (const v of [-halfW, halfW]) { const p = rw(u, v); pts.push({ x: p.x, y: 0.06, z: p.z, c: C.head, s: 1.3, rev: eraLast + 0.01, kind: 4, node: -1 }); }
  }
  for (let v = -halfW; v <= halfW; v += 0.12) for (const u of [-halfLen, halfLen]) { const p = rw(u, v); pts.push({ x: p.x, y: 0.06, z: p.z, c: C.green, s: 1.5, rev: eraLast + 0.02, kind: 4, node: -1 }); }
  // approach lights run out beyond the west end (screen right) and strobe toward the threshold
  for (let i = 0; i < 26; i++) {
    const u = halfLen + 0.8 + i * 0.6;
    const p = rw(u, 0);
    pts.push({ x: p.x, y: 0.08, z: p.z, c: C.head, s: 2.0, rev: eraLast + 0.03, kind: 3, node: -1, ...{} });
    (pts[pts.length - 1] as P & { rr?: number }).rr = 1 - i / 26;
  }
  // terminal apron glow
  for (let i = 0; i < 260 * q; i++) { const p = rw((r() - 0.5) * 9, 2.4 + r() * 2.2); pts.push({ x: p.x, y: 0.1 + r() * 0.5, z: p.z, c: C.gold, s: 1.1, rev: eraLast + r() * 0.04, kind: 0, node: -1 }); }

  // Mumbai across the creek: on from the start, dimmer and cooler
  for (let i = 0; i < 4200 * q; i++) {
    const lat = 18.93 + r() * 0.3, lon = 72.8 + r() * 0.15 - (lat - 18.93) * 0.05;
    pts.push({ x: toX(lon), y: r() < 0.2 ? r() * 3 : 0.1, z: toZ(lat), c: r() < 0.5 ? C.city : C.cool, s: 0.9 + r() * 0.4, rev: -1, kind: 5, node: -1 });
  }
  return pts;
}

export class LightsScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.5, 900);
  private mat: THREE.ShaderMaterial;
  private points: THREE.Points;
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private ray = new THREE.Raycaster();
  private hit = new THREE.Vector3();
  private v = new THREE.Vector3();
  private size = { w: 1, h: 1 };
  private t0 = performance.now();
  private introStart = -1;
  private intro = 1;
  private pointer = { x: 0, y: 0, tx: 0, ty: 0, cx: -1, cy: -1, inside: false };
  private lensW = new THREE.Vector3(0, 0, -60);
  private lensT = new THREE.Vector3(0, 0, -60);
  private ripple = 0;
  private scroll = 0;
  private scrollS = 0;
  private focusT = -1;
  private focusOn = 0;
  private light = false;
  onEra: (i: number) => void = () => {};
  private lastEra = -1;

  static readonly INTRO = 4.0;

  constructor(private canvas: HTMLCanvasElement, tier: "high" | "low") {
    const dense = tier === "high";
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: location.search.includes("snap") });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, dense ? 1.75 : 1.5));
    this.renderer.setClearColor(0x000000, 0);

    const pts = build(dense);
    const n = pts.length;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), end = new Float32Array(n * 3);
    const size = new Float32Array(n), rev = new Float32Array(n), kind = new Float32Array(n), rnd = new Float32Array(n), node = new Float32Array(n), spd = new Float32Array(n);
    const R = rng(11);
    pts.forEach((p, i) => {
      pos.set([p.x, p.y, p.z], i * 3);
      col.set(p.c, i * 3);
      end.set([p.ex ?? p.x, p.ey ?? p.y, p.ez ?? p.z], i * 3);
      size[i] = p.s; rev[i] = p.rev; kind[i] = p.kind; node[i] = p.node; spd[i] = p.sp ?? 0;
      rnd[i] = (p as P & { rr?: number }).rr ?? R();
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(end, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aReveal", new THREE.BufferAttribute(rev, 1));
    g.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    g.setAttribute("aRand", new THREE.BufferAttribute(rnd, 1));
    g.setAttribute("aNode", new THREE.BufferAttribute(node, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(spd, 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: {
        uTime: { value: 0 }, uIntro: { value: 1 }, uPR: { value: this.renderer.getPixelRatio() }, uScale: { value: 60 },
        uLens: { value: this.lensW }, uLensR: { value: 16 }, uLensOn: { value: 0 }, uRipple: { value: 0 },
        uFocus: { value: -1 }, uFocusOn: { value: 0 }, uLight: { value: 0 }, uInk: { value: new THREE.Color(0x1d1a16) },
      },
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  get count() { return (this.points.geometry.getAttribute("position") as THREE.BufferAttribute).count; }

  setTheme(t: LightsTheme) {
    this.light = t === "light";
    this.mat.uniforms.uLight.value = this.light ? 1 : 0;
    this.mat.blending = this.light ? THREE.NormalBlending : THREE.CustomBlending;
    this.mat.needsUpdate = true;
  }

  resize(w: number, h: number) {
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 62 : 42;
    this.camera.updateProjectionMatrix();
    this.mat.uniforms.uScale.value = (h / 900) * 230;
  }

  setPointer(cx: number, cy: number, inside: boolean) {
    this.pointer.tx = (cx / this.size.w) * 2 - 1;
    this.pointer.ty = (cy / this.size.h) * 2 - 1;
    this.pointer.cx = cx; this.pointer.cy = cy; this.pointer.inside = inside;
    this.ripple = Math.min(1, this.ripple + 0.08);
  }
  setScroll(p: number) { this.scroll = p; }
  focus(i: number) { this.focusT = i; }

  playIntro() { this.introStart = performance.now(); this.intro = 0; this.lastEra = -1; }
  skipIntro() { this.introStart = -1; this.intro = 1; this.onEra(-1); }
  get introPlaying() { return this.introStart >= 0; }

  /** The node nearest the lens, for the label that rides with the cursor. */
  lensInfo(): LensInfo {
    if (!this.pointer.inside || this.introPlaying) return null;
    let best = -1, bd = 1e9;
    NODES.forEach((n, i) => { const d = Math.hypot(toX(n.lon) - this.lensW.x, toZ(n.lat) - this.lensW.z) / (n.size + 0.4); if (d < bd) { bd = d; best = i; } });
    const near = Math.hypot(toX(NMIA.lon) - this.lensW.x, toZ(NMIA.lat) - this.lensW.z);
    if (near < 10) return { name: "Navi Mumbai Airport", era: "Opened Dec 2025", homes: 0, x: this.pointer.cx, y: this.pointer.cy };
    if (best < 0 || bd > 16) return null;
    const n = NODES[best];
    return { name: n.name, era: n.eraLabel, homes: n.homes, x: this.pointer.cx, y: this.pointer.cy };
  }

  /** Where a node sits on screen (for the index hover state). */
  project(i: number) {
    const n = NODES[i];
    this.v.set(toX(n.lon), 0, toZ(n.lat)).project(this.camera);
    return { x: (this.v.x * 0.5 + 0.5) * this.size.w, y: (-this.v.y * 0.5 + 0.5) * this.size.h };
  }

  private updateCamera(dt: number) {
    // three framings: top-down map (opener), the approach (hero), top-down again (scroll)
    const it = this.introStart >= 0 ? (performance.now() - this.introStart) / 1000 : 99;
    const swoop = easeInOutCubic(clamp((it - 2.35) / 1.55));
    const sp = easeInOutCubic(this.scrollS);
    const narrow = this.size.w / this.size.h < 0.8;
    const top = { p: new THREE.Vector3(-4, narrow ? 260 : 175, -98), t: new THREE.Vector3(-4, 0, -99) };
    const hero = { p: new THREE.Vector3(narrow ? 0 : -8, narrow ? 46 : 36, narrow ? 40 : 30), t: new THREE.Vector3(narrow ? 0 : -8, 0, narrow ? -100 : -96) };
    const k = it < 99 ? swoop : 1;
    const p = top.p.clone().lerp(hero.p, k);
    const t = top.t.clone().lerp(hero.t, k);
    // an arc rather than a straight line, like a descent
    p.y += Math.sin(k * Math.PI) * 30;
    p.lerp(top.p, sp);
    t.lerp(top.t, sp);
    this.pointer.x = damp(this.pointer.x, this.pointer.tx, 2.5, dt);
    this.pointer.y = damp(this.pointer.y, this.pointer.ty, 2.5, dt);
    const drift = (performance.now() - this.t0) / 1000;
    p.x += this.pointer.x * 3 * (1 - sp) + Math.sin(drift * 0.1) * 1.2;
    p.y += -this.pointer.y * 1.5 * (1 - sp);
    this.camera.position.copy(p);
    this.camera.up.set(0, 1, 0);
    if (k < 0.02 || sp > 0.98) this.camera.up.set(0, 0, -1);
    else if (k < 0.5 || sp > 0.5) this.camera.up.set(0, Math.min(1, k * 2), -(1 - Math.min(1, k * 2))).normalize();
    this.camera.lookAt(t);
  }

  frame = (dt: number) => {
    const t = (performance.now() - this.t0) / 1000;
    const u = this.mat.uniforms;
    u.uTime.value = t;
    if (this.introStart >= 0) {
      const it = (performance.now() - this.introStart) / 1000;
      this.intro = clamp((it - 0.35) / 2.1);
      const era = this.intro <= 0 ? -1 : Math.min(5, Math.floor(this.intro * 6.2));
      if (era !== this.lastEra) { this.lastEra = era; this.onEra(era); }
      if (it > LightsScene.INTRO) { this.introStart = -1; this.intro = 1; this.onEra(-1); }
    }
    u.uIntro.value = this.intro;
    this.scrollS = damp(this.scrollS, this.scroll, 5, dt);
    this.updateCamera(dt);
    // lens: pointer ray onto the ground
    if (this.pointer.inside && this.pointer.cx >= 0) {
      const ndc = new THREE.Vector2(this.pointer.tx, -this.pointer.ty);
      this.ray.setFromCamera(ndc, this.camera);
      if (this.ray.ray.intersectPlane(this.plane, this.hit)) this.lensT.copy(this.hit);
    }
    this.lensW.lerp(this.lensT, 1 - Math.exp(-8 * dt));
    u.uLensOn.value = damp(u.uLensOn.value, this.pointer.inside && !this.introPlaying && this.scrollS < 0.3 ? 1 : 0, 4, dt);
    this.ripple = damp(this.ripple, 0, 1.2, dt);
    u.uRipple.value = this.ripple;
    u.uLensR.value = lerp(14, 26, this.scrollS);
    this.focusOn = damp(this.focusOn, this.focusT >= 0 ? 1 : 0, 6, dt);
    if (this.focusT >= 0) u.uFocus.value = this.focusT;
    u.uFocusOn.value = this.focusOn;
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.points.geometry.dispose();
    this.mat.dispose();
    this.renderer.dispose();
  }
}
