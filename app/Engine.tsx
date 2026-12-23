"use client";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type Settings = {
  play?: boolean;
  view: number;
  revision?: number;
  paint: string;
  doors: boolean;
  lights: boolean;
  backdrop: number;
  ready?: () => void;
  finish?: () => void;
};
const ease = (x: number) => {
  x = T.MathUtils.clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
const directions = [
  [4.45, 1.55, 6.25, 0, 0.54, 0.13],
  [4.55, 1.68, -5.9, 0, 0.55, 0.05],
  [2.45, 0.61, 2.46, 1.0, 0.38, 1.45],
  [0, 0.925, 0.452, 0, 0.58, 1.37],
  [-0.2, 10.7, 0.24, 0, 0.01, 0.21],
];
function disposeGraph(obj: T.Object3D) {
  const mats = new Set<T.Material>();
  obj.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Sprite) {
      o.geometry?.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material])
        mats.add(m);
    }
  });
  for (const m of mats) {
    for (const t of Object.values(m)) if (t instanceof T.Texture) t.dispose();
    m.dispose();
  }
}
export default function Engine(settings: Settings) {
  const ref = useRef<HTMLDivElement>(null),
    options = useRef(settings);
  options.current = settings;
  const [fault, fail] = useState(false),
    [loading, wait] = useState(true);
  useEffect(() => {
    const host = ref.current!,
      film = !!settings.play,
      touch = matchMedia("(pointer:coarse)").matches,
      reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let renderer: T.WebGLRenderer,
      scene = new T.Scene(),
      camera = new T.PerspectiveCamera(28, 1, 0.025, 80),
      controls: OrbitControls,
      alive = true,
      frame = 0,
      onScreen = true;
    let observer: ResizeObserver,
      seen: IntersectionObserver,
      env: T.Texture | undefined;
    const feedback = () => {
      if (!alive) return;
      fail(true);
      wait(false);
      options.current.ready?.();
    };
    async function init() {
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });

      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.84;
      renderer.domElement.addEventListener("webglcontextlost", feedback);
      host.appendChild(renderer.domElement);
      const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const [asset, hdr] = await Promise.all([
        gl.loadAsync("/x1.glb"),
        new HDRLoader().loadAsync("/studio.hdr"),
      ]);
      if (!alive) {
        disposeGraph(asset.scene);
        hdr.dispose();
        return;
      }
      env = hdr;
      hdr.mapping = T.EquirectangularReflectionMapping;
      scene.environment = hdr;
      scene.environmentRotation.y = 1.4;
      const body = asset.scene;
      scene.add(body);
      const panels: T.MeshStandardMaterial[] = [],
        lamps: T.MeshStandardMaterial[] = [],
        rear: T.MeshStandardMaterial[] = [];
      const hinges = [-1, 1].map((side) => {
        const group = new T.Group();
        group.position.set(side * 1.01, 0.44, 0.95);
        body.add(group);
        return group;
      });
      const nodes: T.Object3D[] = [];
      const wheels = body.children.filter((n) => n.name.startsWith("Wheel"));
      body.traverse((o) => {
        if (
          /^(Body|Interior)Door[LR]/.test(o.name) &&
          !o.parent?.name.includes("Door")
        )
          nodes.push(o);
        if (!(o instanceof T.Mesh)) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          const n = m.name;
          if (n.startsWith("Paint 1")) {
            panels.push(m);
            m.metalness = 0.76;
            m.roughness = 0.19;
            m.clearcoat = 1;
            m.clearcoatRoughness = 0.11;
          }
          if (n.includes("Glass")) {
            m.transparent = true;
            m.opacity = 0.29;
            m.color.set("#17232d");
            m.metalness = 0.54;
            m.roughness = 0.09;
            m.depthWrite = false;
            m.side = T.DoubleSide;
          }
          if (n === "Headlight") {
            m.emissive.set("#e4f6ff");
            lamps.push(m);
          }
          if (n === "Brakelight") {
            m.emissive.set("#ff2100");
            rear.push(m);
          }
          if (n === "Brake") m.color.set("#ff4700");
          if (n === "Rim2") {
            m.color.set("#a1a5ac");
            m.roughness = 0.24;
          }
          if (n === "Tireside") m.color.set("#151518");
        }
      });
      for (const o of nodes) hinges[o.name.includes("DoorR") ? 0 : 1].attach(o);
      const light = new T.DirectionalLight(0xfff1da, 1.5);
      light.position.set(2, 4, 3);
      scene.add(light);
      const edge = new T.DirectionalLight(0xff9a58, 2);
      edge.position.set(-3, 2, -3);
      scene.add(edge);
      const lift = new T.HemisphereLight(0xffffff, 0x343038, 1.1);
      scene.add(lift);
      function radial(colors: string[]) {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const a = c.getContext("2d")!;
        const glow = a.createRadialGradient(128, 128, 0, 128, 128, 128);
        colors.forEach((v, i) => glow.addColorStop(i / (colors.length - 1), v));
        a.fillStyle = glow;
        a.fillRect(0, 0, 256, 256);
        return new T.CanvasTexture(c);
      }
      const shadow = new T.Mesh(
        new T.PlaneGeometry(4.45, 6.45),
        new T.MeshBasicMaterial({
          map: radial(["#000", "#000", "#000f", "#000b", "#0000"]),
          transparent: true,
          depthWrite: false,
        }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0, -0.008, 0.24);
      body.add(shadow);
      for (const x of [-1, 1])
        for (const z of [-1.09, 1.5]) {
          const wheel = shadow.clone();
          wheel.position.set(x, -0.002, z);
          wheel.scale.set(0.17, 0.13, 1);
          body.add(wheel);
        }
      const flare = radial([
        "#effbfffd",
        "#b8e3ff62",
        "#b5d9ff1c",
        "#accaff00",
      ]);
      const beams = [-1, 1].flatMap((sign) =>
        [0, 1].map((i) => {
          const f = new T.Sprite(
            new T.SpriteMaterial({
              map: flare,
              transparent: true,
              depthWrite: false,
              blending: T.AdditiveBlending,
              toneMapped: false,
            }),
          );
          f.position.set(0.55 * sign, 0.652, 2.255);
          f.scale.set(i ? 1.46 : 0.46, i ? 0.038 : 0.44, 1);
          body.add(f);
          return f;
        }),
      );
      function fit() {
        const w = host.clientWidth,
          h = host.clientHeight;
        if (!w || !h) return;
        renderer.setPixelRatio(
          Math.min(
            window.devicePixelRatio,
            touch ? 1.5 : 1.65,
            1650 / w,
            1190 / h,
          ),
        );
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      fit();
      observer = new ResizeObserver(fit);
      observer.observe(host);
      seen = new IntersectionObserver(([e]) => {
        onScreen = e.isIntersecting;
      });
      seen.observe(host);
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enablePan = false;
      controls.enableZoom = false;
      controls.enableDamping = true;
      controls.dampingFactor = 0.09;
      controls.minDistance = 0.4;
      controls.maxDistance = 14;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.enabled = !film;
      const to = new T.Vector3(),
        target = new T.Vector3(),
        color = new T.Color();
      let current = -1,
        revision = -1,
        changing = false,
        open = 0,
        began = 0,
        prior = 0,
        dirty = 4;
      const mark = () => {
        dirty = 4;
      };
      controls.addEventListener("start", () => {
        changing = false;
        mark();
      });
      controls.addEventListener("change", mark);
      observer.disconnect();
      observer = new ResizeObserver(() => {
        fit();
        current = -1;
        mark();
      });
      observer.observe(host);
      let last = "";
      function loop(now: number) {
        if (!alive) return;
        frame = requestAnimationFrame(loop);
        if (!onScreen && !film) return;
        const dt = Math.min(0.06, (now - prior) / 1000);
        prior = now;
        const s = options.current,
          key = [s.view, s.paint, s.doors, s.lights, s.backdrop].join();
        if (key !== last) {
          last = key;
          mark();
        }
        const factor = Math.max(1, 1.72 / camera.aspect),
          t = began ? (now - began) / 1000 : 0;
        let exposure = s.view === 3 ? 1.65 : 1,
          illumination = s.lights ? 1 : 0;
        if (film) {
          const a = ease((t - 1.04) / 2.36),
            launch = ease((t - 3.45) / 1.35);
          camera.fov = 26;
          const distance =
              (6.05 + 1.38 * a - 0.82 * launch) *
              Math.max(1, 1.36 / camera.aspect),
            angle = 1.06 * a + 0.43 * launch;
          camera.position.set(
            Math.sin(angle) * distance,
            0.7 + 0.94 * a - 0.42 * launch,
            Math.cos(angle) * distance,
          );
          body.position.z = launch * 10;
          for (const wheel of wheels) wheel.rotation.x = (launch * 10) / 0.386;
          camera.lookAt(0, 0.59, 0.26 + launch * 1.05);
          exposure = 0.008 + ease((t - 0.45) / 1.35) * 1.08;
          illumination =
            ease((t - 0.17) / 0.18) *
            (1 + 0.85 * Math.exp(-Math.pow((t - 0.48) * 5, 2)));
          if (t > 5.32) {
            options.current.finish?.();
            cancelAnimationFrame(frame);
            return;
          }
        } else {
          if (s.view !== current || (s.revision ?? -1) !== revision) {
            revision = s.revision ?? -1;
            const first = current < 0;
            current = s.view;
            const d = directions[current],
              scale = [0, 1, 4].includes(current)
                ? factor
                : current === 3
                  ? 1
                  : Math.max(1, 0.95 / camera.aspect);
            target.set(d[3], d[4], d[5]);
            to.set(d[0], d[1], d[2])
              .sub(target)
              .multiplyScalar(scale)
              .add(target);
            if (first || reduce) {
              camera.position.copy(to);
              controls.target.copy(target);
            }
            changing = true;
            mark();
          }
          controls.maxPolarAngle = Math.PI * (current === 3 ? 0.8 : 0.49);
          controls.maxDistance = current === 3 ? 2.8 : 32;
          if (changing) {
            const k = reduce ? 1 : 1 - Math.exp(-dt * 6);
            camera.position.lerp(to, k);
            controls.target.lerp(target, k);
            camera.lookAt(controls.target);
            if (camera.position.distanceTo(to) < 0.02) {
              changing = false;
              controls.update();
            }
            mark();
          } else controls.update();
          camera.fov = current === 3 ? 69 : current === 2 ? 40 : 28;
          if (!dirty) return;
          dirty--;
        }
        camera.updateProjectionMatrix();
        const want = s.doors ? 1 : 0;
        open += (want - open) * (reduce ? 1 : 1 - Math.exp(-dt * 5));
        if (Math.abs(want - open) > 0.001) mark();
        hinges.forEach((h, i) => {
          h.rotation.y = (i ? -1 : 1) * open * 0.95;
          h.rotation.x = open * 0.3;
        });
        color.set(s.paint);
        for (const m of panels) m.color.copy(color);
        for (const m of lamps) m.emissiveIntensity = 0.07 + illumination * 7;
        for (const m of rear) m.emissiveIntensity = 0.15 + illumination * 4;
        for (const b of beams)
          b.material.opacity =
            illumination *
            (film ? 1 : 0.5) *
            T.MathUtils.clamp((camera.position.z - 1.8) / 2, 0, 1);
        const power = [0.7, 1.4, 0.5][s.backdrop];
        scene.environmentIntensity = exposure * power;
        scene.environmentRotation.y = [2.63, 3.6, 5.1][s.backdrop];
        lift.intensity = exposure * power * 1.24;
        edge.intensity = exposure * (s.backdrop === 2 ? 4 : 1.95);
        light.intensity = exposure * power * 1.68;
        renderer.render(scene, camera);
        if (!began) {
          began = performance.now();
          wait(false);
          options.current.ready?.();
        }
      }
      frame = requestAnimationFrame(loop);
    }
    init().catch(feedback);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      seen?.disconnect();
      controls?.dispose();
      disposeGraph(scene);
      env?.dispose();
      if (renderer) {
        renderer.domElement.removeEventListener("webglcontextlost", feedback);
        renderer.domElement.remove();
        renderer.dispose();
      }
    };
  }, []);
  return (
    <div
      className={"engine " + (fault ? "fallback" : "")}
      ref={ref}
      aria-label="Vortex X1 interactive model"
    >
      {loading && <span>Loading 3D model</span>}
      {fault && (
        <span>Concept illustration · 3D unavailable on this device</span>
      )}
    </div>
  );
}
