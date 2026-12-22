import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { STOPS, STORE, ZONE_IDS, zoneAt, type AreaId, type Point, type StopId, type ZoneId } from "@/lib/store/plan";
import { findPath, slide } from "@/lib/store/nav";
import { buildStore } from "./build";

export type ViewMode = "walk" | "iso" | "plan";
export type EngineEvents = {
  onStop(id: StopId | null): void;
  onTour(playing: boolean): void;
  onArea(area: AreaId | null): void;
  onPick(zone: ZoneId): void;
  onLock(locked: boolean): void;
  /** Screen position of each zone label, or null when it is out of view. */
  onLabels(positions: Record<ZoneId, { x: number; y: number } | null>): void;
};
export type Move = "forward" | "back" | "left" | "right" | "turnLeft" | "turnRight";
export type StoreEngine = Awaited<ReturnType<typeof createEngine>>;

const EYE = 1.62;
const WALK_SPEED = 1.9;
const DWELL = 6.5; // seconds spent at each stop of the automatic tour
const KEYS: Record<string, Move> = {
  // Physical positions: KeyW/KeyA are Z/Q on an AZERTY keyboard.
  KeyW: "forward", ArrowUp: "forward", KeyS: "back", ArrowDown: "back", KeyA: "left", KeyD: "right", ArrowLeft: "turnLeft", ArrowRight: "turnRight",
};
const LABEL_AT: Record<ZoneId, [number, number, number]> = { // x, height, depth
  welcome: [5.8, 1.9, 3.4], rest: [1.6, 2.7, 4], food: [10.2, 2.2, 1.9], wellness: [5.95, 1.75, 7.2], mind: [10.3, 2, 6.4],
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Throws when WebGL is unavailable: the caller shows the static fallback. */
export async function createEngine(host: HTMLElement, canvas: HTMLCanvasElement, ev: EngineEvents, opts: { reducedMotion: boolean }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // nothing that casts a shadow moves
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envMap;
  pmrem.dispose();

  const model = await buildStore();
  scene.add(model.root);

  const hemi = new THREE.HemisphereLight("#eaf2ff", "#b8a78c", 1);
  const sun = new THREE.DirectionalLight("#fff4e2", 1);
  sun.position.set(9.5, 12, 2.5);
  sun.target.position.set(6, 0, -4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 26 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(hemi, sun, sun.target);
  const spots = ([[1.1, 2, 2], [1.1, 2, 6], [5.8, 2.7, 3.2], [10.6, 2.3, 1.8], [5.9, 2.5, 6.6], [10.2, 2.5, 6.4]] as const).map(([x, h, y]) => {
    const l = new THREE.PointLight("#ffd3a0", 5, 7, 1.7);
    l.position.set(x, h, -y);
    scene.add(l);
    return l;
  });

  const camera = new THREE.PerspectiveCamera(66, 1, 0.05, 140);
  camera.rotation.order = "YXZ";
  const orbit = new OrbitControls(camera, canvas);
  orbit.enabled = false; orbit.enableDamping = true; orbit.maxPolarAngle = 1.35; orbit.minDistance = 6; orbit.maxDistance = 40;

  let mode: ViewMode = "walk", evening = false, disposed = false, visible = true;
  let pos: Point = { ...STOPS[0]!.pos }, yaw = 0, pitch = STOPS[0]!.pitch;
  const lookYaw = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.y - from.y);
  yaw = lookYaw(pos, STOPS[0]!.look);
  const held = new Set<Move>();
  type Travel = { path: Point[]; length: number; done: number; speed: number; stop: (typeof STOPS)[number] };
  let travel: Travel | null = null, tour = false, dwell = 0, stopIndex = 0, area: AreaId | null = null;

  const setTour = (on: boolean) => { if (tour !== on) { tour = on; ev.onTour(on); } };
  /** Any manual input takes over from the guided visit. */
  const takeOver = () => { travel = null; setTour(false); };

  function applyLight() {
    renderer.toneMappingExposure = evening ? 0.92 : 1;
    const bg = mode === "walk" ? (evening ? "#101a30" : "#cfe0ef") : evening ? "#1b2740" : "#e9ecef";
    scene.background = new THREE.Color(bg);
    scene.environmentIntensity = evening ? 0.2 : 0.36;
    hemi.intensity = evening ? 0.3 : 0.72;
    sun.intensity = evening ? 0.35 : mode === "walk" ? 0.95 : 1.35;
    for (const s of spots) s.intensity = evening ? 6.5 : 2.4;
    model.setEvening(evening);
  }
  function applyMode() {
    const walk = mode === "walk";
    model.roof.visible = walk; model.terminal.visible = walk;
    orbit.enabled = !walk;
    if (!walk) {
      const portrait = camera.aspect < 1;
      const target = new THREE.Vector3(STORE.width / 2, 0, -STORE.depth / 2 + (mode === "iso" ? 0.7 : 0.3)) /* leaves room for the bottom bar */;
      camera.fov = mode === "plan" ? 18 : 32;
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const fit = Math.max((STORE.depth + 2.6) / 2 / half, (STORE.width + 1.6) / 2 / (half * camera.aspect)) * (mode === "iso" ? (portrait ? 1.12 : 1.32) : 1);
      const dir = mode === "plan" ? new THREE.Vector3(0, 1, 0.0001) : new THREE.Vector3(0.28, 1, 0.86).normalize();
      orbit.maxDistance = Math.max(60, fit * 1.6);
      orbit.enableRotate = mode === "iso";
      orbit.target.copy(target);
      camera.position.copy(target).addScaledVector(dir, fit);
      camera.lookAt(target);
      orbit.update();
    } else camera.fov = camera.aspect < 1 ? 78 : 64;
    camera.updateProjectionMatrix();
    applyLight();
  }

  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    applyMode();
  }

  function goTo(id: StopId) {
    stopIndex = Math.max(0, STOPS.findIndex((s) => s.id === id));
    const stop = STOPS[stopIndex]!;
    if (mode !== "walk") { mode = "walk"; applyMode(); }
    dwell = 0;
    ev.onStop(stop.id);
    const path = opts.reducedMotion ? null : findPath(pos, stop.pos);
    if (!path) { pos = { ...stop.pos }; yaw = lookYaw(stop.pos, stop.look); pitch = stop.pitch; travel = null; return; }
    let length = 0;
    for (let i = 1; i < path.length; i++) length += Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y);
    travel = { path, length, done: 0, speed: Math.max(1.5, length / 6), stop };
  }
  function along(t: Travel, d: number): Point {
    let rest = Math.min(d, t.length);
    for (let i = 1; i < t.path.length; i++) {
      const a = t.path[i - 1]!, b = t.path[i]!, l = Math.hypot(b.x - a.x, b.y - a.y);
      if (rest <= l && l > 0) return { x: a.x + ((b.x - a.x) * rest) / l, y: a.y + ((b.y - a.y) * rest) / l };
      rest -= l;
    }
    return t.path[t.path.length - 1]!;
  }

  function stepTravel(dt: number) {
    if (!travel) return;
    const t = travel, left = t.length - t.done;
    t.done += Math.min(left, t.speed * dt * Math.min(1, 0.25 + t.done * 1.2, 0.2 + left * 1.2));
    pos = along(t, t.done);
    const ahead = along(t, t.done + 1.1);
    const arriving = left < 1.6;
    const goalYaw = arriving ? lookYaw(t.stop.pos, t.stop.look) : Math.hypot(ahead.x - pos.x, ahead.y - pos.y) > 0.05 ? lookYaw(pos, ahead) : yaw;
    const k = 1 - Math.exp(-dt * 2.6);
    yaw += wrap(goalYaw - yaw) * k;
    pitch += ((arriving ? t.stop.pitch : -0.03) - pitch) * k;
    if (left < 0.01 && Math.abs(wrap(goalYaw - yaw)) < 0.01) travel = null;
  }
  function stepManual(dt: number) {
    if (held.size === 0) return;
    takeOver();
    const turn = (held.has("turnRight") ? 1 : 0) - (held.has("turnLeft") ? 1 : 0);
    yaw += turn * 1.7 * dt;
    let f = (held.has("forward") ? 1 : 0) - (held.has("back") ? 1 : 0), s = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    const n = Math.hypot(f, s);
    if (n === 0) return;
    f = (f / n) * WALK_SPEED * dt; s = (s / n) * WALK_SPEED * dt;
    pos = slide(pos, Math.sin(yaw) * f + Math.cos(yaw) * s, Math.cos(yaw) * f - Math.sin(yaw) * s);
  }

  const v = new THREE.Vector3();
  function emitLabels() {
    const out = {} as Record<ZoneId, { x: number; y: number } | null>;
    for (const id of ZONE_IDS) {
      const [x, h, y] = LABEL_AT[id];
      v.set(x, h, -y).project(camera);
      const near = mode !== "walk" || Math.hypot(pos.x - x, pos.y - y) > 1.5;
      out[id] = near && v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.95 ? { x: ((v.x + 1) / 2) * host.clientWidth, y: ((1 - v.y) / 2) * host.clientHeight } : null;
    }
    ev.onLabels(out);
  }

  function draw(time: number) {
    if (mode === "walk") {
      camera.position.set(pos.x, EYE, -pos.y);
      camera.rotation.set(pitch, -yaw, 0);
    }
    // Breathing guide: 4 s in, 6 s out
    const t = (time / 1000) % 10, k = t < 4 ? t / 4 : 1 - (t - 4) / 6;
    model.breathing.scale.setScalar(opts.reducedMotion ? 1 : 0.7 + 0.85 * (0.5 - Math.cos(k * Math.PI) / 2));
    renderer.render(scene, camera);
  }

  let last = performance.now(), slow = 0, raf = 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden) { last = now; return; }
    const raw = (now - last) / 1000, dt = Math.min(raw, 0.1), tourDt = Math.min(raw, 0.5); // the guided path has no collisions: keep real time on slow devices
    last = now;
    if (mode === "walk") {
      stepManual(dt); stepTravel(tourDt);
      if (tour && !travel) {
        dwell += tourDt;
        if (dwell > DWELL) { if (stopIndex < STOPS.length - 1) goTo(STOPS[stopIndex + 1]!.id); else setTour(false); }
      }
      const a = zoneAt(pos);
      if (a !== area) { area = a; ev.onArea(a); }
    } else orbit.update();
    draw(now);
    emitLabels();
    // Adaptive resolution on slow devices
    slow = raw > 0.034 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 40 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio * 0.75); renderer.setPixelRatio(pixelRatio); renderer.setSize(host.clientWidth, host.clientHeight, false); slow = 0; }
  }

  // --- Input ----------------------------------------------------------------
  const ray = new THREE.Raycaster();
  function pick(clientX: number, clientY: number) {
    const r = canvas.getBoundingClientRect();
    const locked = document.pointerLockElement === canvas;
    ray.setFromCamera(new THREE.Vector2(locked ? 0 : ((clientX - r.left) / r.width) * 2 - 1, locked ? 0 : 1 - ((clientY - r.top) / r.height) * 2), camera);
    const hit = ray.intersectObject(model.root, true).find((h) => {
      let o: THREE.Object3D | null = h.object;
      for (; o; o = o.parent) if (!o.visible) return false;
      const m = (h.object as THREE.Mesh).material as THREE.Material;
      return !m.transparent; // look through glass
    });
    if (!hit) return;
    const p = { x: hit.point.x, y: -hit.point.z };
    const z = zoneAt({ x: THREE.MathUtils.clamp(p.x, 0, STORE.width), y: p.y > STORE.depth && p.y < STORE.depth + 0.2 ? STORE.depth : p.y });
    if (z && z !== "reserve") ev.onPick(z);
  }
  let drag: { id: number; x: number; y: number; moved: number } | null = null;
  const look = (dx: number, dy: number, k: number) => { yaw += dx * k; pitch = THREE.MathUtils.clamp(pitch - dy * k, -1.2, 1.2); };
  const down = (e: PointerEvent) => {
    host.focus({ preventScroll: true });
    if (drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    if (mode === "walk" && document.pointerLockElement !== canvas) canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (document.pointerLockElement === canvas) { if (e.movementX || e.movementY) { takeOver(); look(e.movementX, e.movementY, 0.0022); } return; }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (mode === "walk" && drag.moved > 5) { takeOver(); look(-dx, -dy, e.pointerType === "touch" ? 0.0055 : 0.004); } // drag the scene
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const click = drag.moved <= 5 && e.type === "pointerup";
    drag = null;
    if (click) pick(e.clientX, e.clientY);
  };
  const key = (e: KeyboardEvent) => {
    const m = KEYS[e.code];
    if (!m || mode !== "walk" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.type === "keydown") { held.add(m); e.preventDefault(); } else held.delete(m);
  };
  const keyup = (e: KeyboardEvent) => { const m = KEYS[e.code]; if (m) held.delete(m); };
  const release = () => held.clear();
  const lock = () => ev.onLock(document.pointerLockElement === canvas);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  host.addEventListener("keydown", key);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", release);
  document.addEventListener("pointerlockchange", lock);
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1]!.isIntersecting; });
  io.observe(host);

  resize();
  renderer.shadowMap.needsUpdate = true;
  raf = requestAnimationFrame(frame);

  return {
    setMode(m: ViewMode) { if (m !== "walk") takeOver(); held.clear(); if (document.pointerLockElement === canvas) document.exitPointerLock(); mode = m; applyMode(); },
    setEvening(on: boolean) { evening = on; applyLight(); },
    /** Walk to one stop, without starting the automatic tour. */
    visit(id: StopId) { setTour(false); goTo(id); },
    playTour() { setTour(true); goTo(STOPS[stopIndex === STOPS.length - 1 ? 0 : stopIndex]!.id); },
    pauseTour() { setTour(false); },
    step(delta: number) { goTo(STOPS[(stopIndex + delta + STOPS.length) % STOPS.length]!.id); },
    hold(m: Move, on: boolean) { if (on) held.add(m); else held.delete(m); },
    async lockPointer() { await canvas.requestPointerLock(); },
    /** Render at least 1920 px wide, whatever the on-screen size, and return a PNG. */
    snapshot(): Promise<Blob | null> {
      const w = host.clientWidth, h = host.clientHeight, scale = Math.max(1, 1920 / w);
      renderer.setPixelRatio(1);
      renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
      draw(performance.now());
      const blob = new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png")); // the bitmap is captured synchronously
      return blob.finally(() => { if (disposed) return; renderer.setPixelRatio(pixelRatio); renderer.setSize(host.clientWidth, host.clientHeight, false); });
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up);
      host.removeEventListener("keydown", key);
      window.removeEventListener("keyup", keyup); window.removeEventListener("blur", release);
      document.removeEventListener("pointerlockchange", lock);
      orbit.dispose(); model.dispose(); envMap.dispose(); renderer.dispose();
    },
  };
}
