import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const colors: Record<string, string> = {
  "Titanium Silver": "#bdc4cc",
  "Solar Orange": "#ff6800",
  Olive: "#595e37",
  Crimson: "#cd122a",
  Emerald: "#008859",
  Sapphire: "#155adc",
  Black: "#16171a",
  White: "#ffffff",
  Bronze: "#ca8446",
  Chrome: "#eeeeee",
  Graphite: "#353640",
  Tan: "#a96933",
  Red: "#cc2020",
};
type Build = {
  id: number;
  paint: string;
  wheel: string;
  seat: string;
  extra: boolean;
  satin: boolean;
};
function vehicle(b: Build) {
  const group = new T.Group(),
    bike = b.id % 2 === 1,
    suv = b.id === 2;
  const mat = (color: string, m = 0.5, r = 0.27) =>
    new T.MeshStandardMaterial({
      color,
      metalness: m,
      roughness: r,
      side: T.DoubleSide,
    });
  const body = mat(colors[b.paint], 0.65, b.satin ? 0.62 : 0.2),
    rim = mat(colors[b.wheel], 0.8),
    glass = mat("#101725", 0.72, 0.12),
    tire = mat("#101012", 0.04, 0.8),
    carbon = mat("#26272b"),
    seat = mat(colors[b.seat], 0.1, 0.65),
    steel = mat("#aaaeb2", 0.8),
    led = mat("#dcffff"),
    red = mat("#e01412");
  led.emissive.set("#a0dfff");
  red.emissive.set("#da0000");
  function mesh(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
    const part = new T.Mesh(g, m);
    part.position.set(x, y, z);
    group.add(part);
    return part;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    r = 0.03,
  ) {
    return mesh(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
  }
  function bar(
    x: number,
    y: number,
    X: number,
    Y: number,
    z: number,
    r: number,
    m: T.Material,
  ) {
    const part = mesh(
      new T.CylinderGeometry(r, r, Math.hypot(X - x, Y - y), 14),
      m,
      (x + X) / 2,
      (y + Y) / 2,
      z,
    );
    part.rotation.z = -Math.atan2(X - x, Y - y);
  }
  // Stations along the chassis: position, lower and upper heights, half-width
  function shell(rows: number[][], m: T.Material, taper = 0.84) {
    const pos: number[] = [],
      idx: number[] = [];
    rows.forEach(([x, l, h, w], i) => {
      const path = [
        [0, l],
        [w * 0.95, l],
        [w, l + 0.06],
        [w, l + (h - l) * 0.6],
        [w * taper, h - 0.035],
        [w * taper * 0.84, h],
        [0, h],
      ];
      const ring = path.concat(
        path
          .slice(1, -1)
          .reverse()
          .map(([z, y]) => [-z, y]),
      );
      ring.forEach(([z, y], j) => {
        pos.push(x, y, z);
        if (i) {
          const a = i * 12 + j,
            c = i * 12 + ((j + 1) % 12);
          idx.push(a - 12, a, c, c, c - 12, a - 12);
        }
      });
    });
    const end = (rows.length - 1) * 12;
    for (let j = 1; j < 11; j++)
      idx.push(0, j, j + 1, end, end + j + 1, end + j);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(g, m);
  }
  const wheels: T.Group[] = [];
  const R = bike ? 0.33 : suv ? 0.43 : 0.365;
  for (const x of bike ? [-0.74, 0.74] : [-1.4, 1.4])
    for (const z of bike ? [0] : [-0.93, 0.93]) {
      const start = group.children.length;
      const cylinder = (r: number, d: number, m: T.Material) => {
        mesh(new T.CylinderGeometry(r, r, d, 48), m, x, R, z).rotation.x =
          Math.PI / 2;
      };
      mesh(new T.TorusGeometry(R - 0.082, 0.082, 16, 56), tire, x, R, z);
      cylinder(R - 0.14, 0.07, carbon);
      cylinder(0.072, 0.24, steel);
      mesh(
        new T.TorusGeometry(R - 0.135, 0.021, 10, 48),
        rim,
        x,
        R,
        z,
      ).scale.z = 5;
      for (let j = 0; j < 10; j++) {
        let a = (j * Math.PI) / 5;
        box(
          x + Math.sin(a) * 0.11,
          R + Math.cos(a) * 0.11,
          z,
          0.026,
          R - 0.15,
          0.21,
          rim,
          0.007,
        ).rotation.z = -a + 0.15;
      }
      const hub = new T.Group();
      hub.position.set(x, R, z);
      const parts = group.children.slice(start);
      group.add(hub);
      parts.forEach((p) => {
        p.position.sub(hub.position);
        hub.add(p);
      });
      wheels.push(hub);
    }
  if (!bike) {
    shell(
      suv
        ? [
            [-2.18, 0.36, 1.1, 0.91],
            [-1.97, 0.29, 1.25, 0.97],
            [-0.8, 0.26, 1.28, 0.98],
            [2, 0.3, 1.3, 0.98],
            [2.14, 0.38, 1.24, 0.96],
          ]
        : [
            [-2.24, 0.16, 0.4, 0.82],
            [-2.06, 0.13, 0.59, 0.94],
            [-1.48, 0.13, 0.78, 0.97],
            [-1, 0.14, 0.75, 0.92],
            [0.55, 0.14, 0.74, 0.9],
            [1.35, 0.14, 0.89, 0.98],
            [2.05, 0.22, 0.84, 0.96],
            [2.21, 0.33, 0.72, 0.88],
          ],
      body,
    );
    shell(
      suv
        ? [
            [-0.97, 1.22, 1.29, 0.91],
            [-0.56, 1.23, 1.89, 0.9],
            [1.94, 1.23, 1.88, 0.91],
            [2.08, 1.23, 1.3, 0.92],
          ]
        : [
            [-1.18, 0.71, 0.77, 0.75],
            [-0.34, 0.71, 1.19, 0.79],
            [0.04, 0.71, 1.27, 0.82],
            [0.57, 0.71, 1.26, 0.82],
            [1.53, 0.78, 0.89, 0.81],
          ],
      glass,
      0.78,
    );
    box(
      suv ? 0.68 : 0.3,
      suv ? 1.89 : 1.24,
      0,
      suv ? 2.64 : 0.83,
      0.06,
      suv ? 1.5 : 1.13,
      body,
    );
    for (const side of [-1, 1]) {
      box(0, 0.18, side * 0.93, 2, 0.095, 0.08, carbon);
      box(-0.6, suv ? 1.39 : 0.88, side * 0.99, 0.21, 0.088, 0.16, body);
      box(
        -2.16,
        suv ? 0.99 : 0.47,
        side * 0.64,
        0.18,
        0.078,
        0.49,
        carbon,
      ).rotation.z = suv ? 0 : 0.36;
      box(
        -2.19,
        suv ? 0.99 : 0.481,
        side * 0.64,
        0.15,
        0.03,
        0.46,
        led,
      ).rotation.z = suv ? 0 : 0.36;
      box(0.34, suv ? 1.16 : 0.67, side * 0.932, 0.19, 0.038, 0.036, steel);
      if (suv) box(0.38, 1.55, side * 0.84, 0.1, 0.66, 0.08, carbon);
      for (const x of [-1.4, 1.4])
        mesh(
          new T.TorusGeometry(R + 0.032, 0.048, 8, 36, Math.PI),
          suv ? carbon : body,
          x,
          R,
          side * 0.966,
        );
      box(0.04, 0.81, side * 0.35, 0.46, 0.65, 0.44, seat, 0.12);
    }
    box(-2.21, suv ? 0.7 : 0.28, 0, 0.11, suv ? 0.43 : 0.175, 1.04, tire);
    box(2.18, suv ? 1.06 : 0.63, 0, 0.09, 0.068, 1.65, red);
    if (b.extra) {
      const h = suv ? 2.03 : 1.08;
      for (const s of [-1, 1])
        box(
          suv ? 0.6 : 1.85,
          h - 0.12,
          0.48 * s,
          suv ? 2 : 0.08,
          0.25,
          0.066,
          carbon,
        );
      box(suv ? 0.6 : 1.88, h, 0, suv ? 2.4 : 0.33, 0.075, 1.82, carbon);
    }
  } else {
    box(0.02, 0.49, 0, 0.62, 0.48, 0.42, carbon, 0.09);
    shell(
      [
        [-0.48, 0.59, 0.85, 0.12],
        [-0.26, 0.56, 1, 0.24],
        [0.02, 0.53, 0.95, 0.24],
        [0.21, 0.58, 0.78, 0.16],
      ],
      body,
    );
    box(0.34, 0.764, 0, 0.52, 0.104, 0.34, seat, 0.05).rotation.z = 0.18;
    shell(
      [
        [0.33, 0.62, 0.73, 0.16],
        [0.78, 0.82, 0.93, 0.14],
        [0.87, 0.91, 0.96, 0.08],
      ],
      body,
    );
    for (const s of [-1, 1]) {
      bar(-0.74, 0.33, -0.438, 1, 0.118 * s, 0.038, mat("#d69a37"));
      bar(0.74, 0.33, 0, 0.44, 0.135 * s, 0.054, carbon);
      bar(-0.39, 0.8, 0.25, 0.45, s * 0.235, 0.025, steel);
      bar(0.25, 0.45, 0.66, 0.83, s * 0.19, 0.028, carbon);
      mesh(
        new T.CylinderGeometry(0.135, 0.135, 0.065, 32),
        steel,
        0.025,
        0.44,
        s * 0.218,
      ).rotation.x = Math.PI / 2;
      bar(0.27, 0.29, 0.78, 0.51, s * 0.244, 0.062, steel);
    }
    if (b.id === 1) {
      shell(
        [
          [-0.48, 0.41, 0.7, 0.19],
          [-0.34, 0.18, 0.75, 0.255],
          [0.11, 0.18, 0.58, 0.251],
          [0.18, 0.24, 0.4, 0.22],
        ],
        body,
      );
      shell(
        [
          [-0.91, 0.82, 0.9, 0.12],
          [-0.66, 0.7, 0.98, 0.22],
          [-0.41, 0.63, 0.91, 0.219],
        ],
        body,
      );
      box(-0.64, 1.008, 0, 0.31, 0.06, 0.3, glass).rotation.z = 0.54;
    }
    box(-0.48, 0.99, 0, 0.085, 0.06, 0.73, carbon);
    box(
      b.id === 1 ? -0.91 : -0.62,
      0.87,
      0,
      0.09,
      b.id === 1 ? 0.05 : 0.2,
      0.237,
      led,
      0.045,
    );
    box(0.82, 0.9, 0, 0.098, 0.042, 0.18, red);
    if (b.extra) box(0.7, 1.05, 0, 0.4, 0.28, 0.47, carbon, 0.08);
  }
  return { group, wheels, glass, led };
}
export default function Viewer({
  build,
  scene,
}: {
  build: Build;
  scene: string;
}) {
  const ref = useRef<HTMLDivElement>(null),
    [failed, fail] = useState(false);
  const [auto, spin] = useState(false),
    [xray, x] = useState(false),
    [lamp, light] = useState(true),
    [drive, go] = useState(false);
  const options = useRef({ auto, xray, lamp, drive, scene });
  options.current = { auto, xray, lamp, drive, scene };
  const speed = useRef<HTMLSpanElement>(null),
    keys = useRef(new Set<string>());
  const ar = useRef<() => void>(() => {}),
    [xr, enable] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      fail(true);
      return;
    }
    const world = new T.Scene(),
      cam = new T.PerspectiveCamera(34, 1, 0.01, 100),
      controls = new OrbitControls(cam, renderer.domElement);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    el.appendChild(renderer.domElement);
    const env = new RoomEnvironment(),
      pm = new T.PMREMGenerator(renderer),
      map = pm.fromScene(env);
    world.environment = map.texture;
    world.environmentIntensity = 0.55;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.83;
    env.dispose();
    pm.dispose();
    const { group, wheels, glass, led } = vehicle(build),
      bike = build.id % 2 === 1;
    world.add(group);
    const sun = new T.DirectionalLight(0xffffff, 3);
    sun.position.set(-4, 6, 4);
    world.add(sun);
    const hemi = new T.HemisphereLight(0xffffff, 0x664433, 1);
    world.add(hemi);
    const floor = new T.GridHelper(60, 60, 0x999999, 0x999999);
    floor.material.transparent = true;
    floor.material.opacity = 0.2;
    world.add(floor);
    const shadow = new T.Mesh(
      new T.CircleGeometry(1, 48),
      new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.5 }),
    );
    shadow.scale.set(bike ? 1 : 2.3, bike ? 0.42 : 1.18, 1);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.01;
    world.add(shadow);
    const track = new T.Group();
    const road = new T.Mesh(
      new T.PlaneGeometry(120, 9),
      new T.MeshStandardMaterial({ color: "#24262c" }),
    );
    road.rotation.x = -Math.PI / 2;
    track.add(road);
    for (const sign of [-1, 1]) {
      for (let i = -12; i < 6; i++) {
        const dash = new T.Mesh(
          new T.BoxGeometry(2, 0.02, 0.08),
          new T.MeshBasicMaterial({ color: "#eeeee8" }),
        );
        dash.position.set(i * 5, 0.025, sign * 1.65);
        track.add(dash);
        const rail = new T.Mesh(
          new T.BoxGeometry(4.95, 0.14, 0.14),
          new T.MeshBasicMaterial({ color: sign > 0 ? "#ff6b11" : "#92ceff" }),
        );
        rail.position.set(i * 5, 0.4, sign * 4.45);
        track.add(rail);
        const tower = new T.Mesh(
          new T.BoxGeometry(4, 3 + Math.abs((i * 7) % 12), 3),
          new T.MeshStandardMaterial({ color: 0x292834 }),
        );
        tower.position.set(i * 5, 0, sign * 9);
        track.add(tower);
      }
    }
    world.add(track);
    track.visible = false;
    let velocity = 0;
    const keydown = (e: KeyboardEvent) => {
      if (
        options.current.drive &&
        e.key.startsWith("Arrow") &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        keys.current.add(e.key);
      }
    };
    const keyup = (e: KeyboardEvent) => keys.current.delete(e.key);
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", clear);
    const size = () => {
      const w = el.clientWidth,
        h = el.clientHeight || 1;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      renderer.setSize(w, h);
      const d = (bike ? 3.45 : 6.75) * Math.max(1, 1.35 / cam.aspect);
      controls.target.set(0, build.id === 2 ? 0.94 : 0.63, 0);
      cam.position.set(-0.65 * d, 0.25 * d + 0.57, 0.82 * d);
      controls.minDistance = d * 0.38;
      controls.maxDistance = d * 1.8;
      controls.update();
    };
    const obs = new ResizeObserver(size);
    obs.observe(el);
    size();
    controls.enablePan = false;
    controls.maxPolarAngle = 1.54;
    controls.autoRotateSpeed = 2;
    let active = true;
    if (navigator.xr)
      navigator.xr
        .isSessionSupported("immersive-ar")
        .then((v) => active && enable(v))
        .catch(() => {});
    ar.current = async () => {
      try {
        const session = await navigator.xr!.requestSession("immersive-ar");
        renderer.xr.enabled = true;
        await renderer.xr.setSession(session);
        group.position.set(0, -1.35, bike ? -2 : -4);
        floor.visible = shadow.visible = false;
        session.addEventListener("end", () => {
          group.position.set(0, 0, 0);
          floor.visible = shadow.visible = true;
          renderer.xr.enabled = false;
          size();
        });
      } catch {
        alert("AR permission or device support required");
      }
    };
    let last = 0,
      dirty = true,
      prev = "";
    controls.addEventListener("change", () => {
      dirty = true;
    });
    const repaint = new ResizeObserver(() => {
      dirty = true;
    });
    repaint.observe(el);
    renderer.setAnimationLoop((now) => {
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const o = options.current;
      const key = [o.xray, o.lamp, o.scene, o.drive].join();
      if (
        !dirty &&
        !renderer.xr.isPresenting &&
        !o.auto &&
        !o.drive &&
        key === prev
      )
        return;
      prev = key;
      dirty = false;
      if (!renderer.xr.isPresenting) {
        controls.autoRotate = o.auto;
        controls.update(dt);
      }
      glass.transparent = o.xray;
      glass.opacity = o.xray ? 0.16 : 1;
      led.emissiveIntensity = o.lamp ? 3 : 0;
      led.color.set(o.lamp ? "#ddffff" : "#222222");
      hemi.intensity = o.scene === "Daylight" ? 3 : 0.65;
      sun.color.set(o.scene === "City" ? "#99bcff" : "#fff1df");
      if (o.drive && !renderer.xr.isPresenting) {
        if (!track.visible) {
          velocity = 5;
          controls.enabled = false;
          floor.visible = false;
          track.visible = true;
          cam.fov = 62;
          cam.updateProjectionMatrix();
        }
        const held = (k: string) => Number(keys.current.has("Arrow" + k));
        velocity = T.MathUtils.clamp(
          velocity +
            dt * (8 * held("Up") - 14 * held("Down") - 0.15 * velocity),
          0,
          52,
        );
        const lateral = (held("Left") - held("Right")) * Math.min(4, velocity);
        group.position.z = T.MathUtils.clamp(
          group.position.z + lateral * dt,
          -3.2,
          3.2,
        );
        group.rotation.y = lateral * 0.02;
        track.position.x = (track.position.x + velocity * dt) % 5;
        wheels.forEach(
          (w) => (w.rotation.z += (dt * velocity) / (bike ? 0.33 : 0.38)),
        );
        const distance = (bike ? 3.4 : 5.7) * Math.max(1, 0.85 / cam.aspect);
        cam.position.set(distance, bike ? 1.7 : 2.6, group.position.z * 0.8);
        cam.lookAt(-4, 0.5, group.position.z);
        if (speed.current)
          speed.current.textContent = Math.round(velocity * 3.6) + " km/h";
      } else if (track.visible) {
        track.visible = false;
        floor.visible = true;
        group.position.set(0, 0, 0);
        group.rotation.y = 0;
        cam.fov = 34;
        controls.enabled = true;
        clear();
        size();
      }

      renderer.render(world, cam);
    });
    return () => {
      active = false;
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", clear);
      clear();
      repaint.disconnect();
      renderer.setAnimationLoop(null);
      renderer.xr.getSession()?.end();
      obs.disconnect();
      controls.dispose();
      world.traverse((n: any) => {
        n.geometry?.dispose();
        n.material?.dispose();
      });
      map.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [
    build.id,
    build.paint,
    build.wheel,
    build.seat,
    build.satin,
    build.extra,
  ]);
  return (
    <>
      <div ref={ref} className="canvas" />
      {failed && <p>Enable WebGL to see this 3D model.</p>}
      <div className="tools row">
        {drive ? (
          <>
            <span ref={speed} />{" "}
            {["Left", "Up", "Down", "Right"].map((k, i) => (
              <button
                key={k}
                aria-label={
                  ["Steer left", "Accelerate", "Brake", "Steer right"][i]
                }
                style={{ touchAction: "none", userSelect: "none" }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  keys.current.add("Arrow" + k);
                }}
                onLostPointerCapture={() => keys.current.delete("Arrow" + k)}
              >
                {["←", "↑", "↓", "→"][i]}
              </button>
            ))}
          </>
        ) : (
          <>
            <button className={auto ? "on" : ""} onClick={() => spin(!auto)}>
              Orbit
            </button>
            <button onClick={() => light(!lamp)}>
              {lamp ? "Lights off" : "Lights on"}
            </button>
            {build.id % 2 === 0 && (
              <button className={xray ? "on" : ""} onClick={() => x(!xray)}>
                Interior
              </button>
            )}
          </>
        )}
        <button className={drive ? "on" : ""} onClick={() => go(!drive)}>
          {drive ? "Stop" : "Drive"}
        </button>
        {xr && !drive && <button onClick={() => ar.current()}>AR view</button>}
      </div>
    </>
  );
}
