"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Sun,
  DoorOpen,
  Lightbulb,
  Rotate3D,
  Pause,
  Play,
} from "lucide-react";
const Engine = dynamic(() => import("./Engine"), {
  ssr: false,
  loading: () => (
    <div className="engine">
      <span>Preparing 3D studio</span>
    </div>
  ),
});
export function Mark() {
  return (
    <svg
      className="mMark"
      width="53"
      height="28"
      viewBox="0 0 64 32"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 2L32 15 64 2 44 28 48 16 32 30 16 16 20 28Z"
      />
    </svg>
  );
}
export function Ignition({ done }: { done: () => void }) {
  const [ready, set] = useState(false),
    [unavailable, useLive] = useState(false),
    [sound, toggle] = useState(false),
    audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") done();
    };
    window.addEventListener("keydown", k);
    const timer = window.setTimeout(done, 7950);
    return () => {
      window.removeEventListener("keydown", k);
      clearTimeout(timer);
      audio.current?.close();
    };
  }, []);
  useEffect(() => {
    if (ready) {
      const timer = setTimeout(done, 5300);
      return () => clearTimeout(timer);
    }
  }, [ready]);
  function engineSound() {
    if (audio.current) {
      audio.current.close();
      audio.current = null;
      toggle(false);
      return;
    }
    const ctx = new AudioContext();
    audio.current = ctx;
    toggle(true);
    const gain = ctx.createGain(),
      filter = ctx.createBiquadFilter(),
      t = ctx.currentTime;
    filter.type = "lowpass";
    filter.frequency.value = 345;
    filter.connect(gain).connect(ctx.destination);
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.047, t + 0.38);
    gain.gain.setTargetAtTime(0.0001, t + 3.15, 0.44);
    for (const f of [38, 51, 76.5, 102]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = f;
      osc.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.45);
      osc.frequency.exponentialRampToValueAtTime(f * 0.93, t + 1.32);
      osc.frequency.exponentialRampToValueAtTime(f * 3.6, t + 3.24);
      osc.connect(filter);
      osc.start();
      osc.stop(t + 4.9);
    }
  }
  return (
    <div
      className={"premiere " + (ready ? "running" : "")}
      role="dialog"
      aria-label="Motorverse ignition"
      aria-modal="true"
    >
      {unavailable ? (
        <Engine
          play
          view={0}
          lights
          doors={false}
          backdrop={0}
          paint="#ff6409"
          ready={() => set(true)}
          finish={done}
        />
      ) : (
        <video
          className="reel"
          muted
          autoPlay
          playsInline
          preload="auto"
          aria-hidden="true"
          onPlaying={() => set(true)}
          onError={() => useLive(true)}
        >
          <source src="/ignition.webm" type="video/webm" />
          <source
            src="/ignition.mp4"
            type="video/mp4"
            onError={() => useLive(true)}
          />
        </video>
      )}
      <div className="premiereTag">
        <Mark /> MOTORVERSE
      </div>
      <div className="rush" />
      <div className="controlbar">
        <button onClick={engineSound}>
          {sound ? <Volume2 /> : <VolumeX />}Sound {sound ? "on" : "off"}
        </button>
        <button onClick={done}>Skip intro</button>
      </div>
    </div>
  );
}
const angles = ["Exterior", "Rear", "Wheels", "Cockpit", "Overhead"];
const shades = [
  ["Cinder orange", "#ff6208"],
  ["Arctic silver", "#cdd4db"],
  ["Rosso", "#d21720"],
  ["Atlantic blue", "#146895"],
  ["Graphite", "#35363a"],
];
export function Tour({ full = false }: { full?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [load, go] = useState(full),
    [view, angle] = useState(0),
    [revision, resetView] = useState(0),
    [paint, coat] = useState(0),
    [doors, open] = useState(false),
    [lights, light] = useState(true),
    [scene, env] = useState(0),
    [play, roll] = useState(false),
    [manual, control] = useState(false);
  useEffect(() => {
    if (!root.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          go(true);
          io.disconnect();
        }
      },
      { rootMargin: "280px" },
    );
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!play) return;
    const t = setInterval(() => angle((n) => (n + 1) % angles.length), 3800);
    return () => clearInterval(t);
  }, [play]);
  useEffect(() => {
    if (
      !full ||
      manual ||
      matchMedia("(prefers-reduced-motion:reduce)").matches
    )
      return;
    const scroll = () => {
      const box = root.current?.getBoundingClientRect();
      if (box && box.height > window.innerHeight + 40) {
        const ratio = Math.max(
          0,
          Math.min(1, -box.top / (box.height - window.innerHeight)),
        );
        angle(Math.min(4, Math.floor(ratio * 5)));
      }
    };
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, [manual, full]);
  const touch = () => {
    control(true);
    roll(false);
  };
  return (
    <section
      ref={root}
      className={"tourWrap " + (full ? "fullTour" : "")}
      id="tour"
    >
      <div className={"tour tour" + scene} onPointerDown={touch}>
        <div className="tourHead">
          <div>
            <span className="kicker">3D concept studio</span>
            <h2>Vortex X1</h2>
          </div>
          <div className="roundControls">
            <button
              aria-label="Headlights"
              title="Headlights"
              aria-pressed={lights}
              onClick={() => light(!lights)}
            >
              <Lightbulb />
            </button>
            <button
              aria-label="Open doors"
              title="Doors"
              aria-pressed={doors}
              onClick={() => open(!doors)}
            >
              <DoorOpen />
            </button>
            <button
              aria-label="Change lighting"
              title={["Studio", "Daylight", "Dusk"][scene]}
              onClick={() => env((scene + 1) % 3)}
            >
              <Sun />
            </button>
            <button
              aria-label={play ? "Pause tour" : "Play tour"}
              title="Tour"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                control(true);
                roll(!play);
              }}
            >
              {play ? <Pause /> : <Play />}
            </button>
          </div>
        </div>
        <div className="tourView">
          {load && (
            <Engine
              revision={revision}
              view={view}
              paint={shades[paint][1]}
              doors={doors}
              lights={lights}
              backdrop={scene}
            />
          )}
        </div>
        <div className="tourControls">
          <div className="tones">
            {shades.map(([label, c], i) => (
              <button
                aria-pressed={paint === i}
                aria-label={label}
                key={label}
                title={label}
                style={{ backgroundColor: c }}
                onClick={() => coat(i)}
              />
            ))}
          </div>
          <div className="angles">
            {angles.map((n, i) => (
              <button
                key={n}
                aria-pressed={view === i}
                onClick={() => {
                  touch();
                  resetView((n) => n + 1);
                  angle(i);
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <small>
            <Rotate3D size={18} />{" "}
            {full && !manual ? "Scroll for the tour" : "Drag to rotate"}
          </small>
        </div>
      </div>
    </section>
  );
}
export function Hero({ replay }: { replay: () => void }) {
  return (
    <section className="hero3">
      <div className="backdrop3" />
      <div className="heroType">
        <h1>MOTORVERSE</h1>
        <span>
          Cars &amp; motorcycles <i /> India
        </span>
      </div>
      <div className="heroBelow">
        <div>
          <p className="heroName">
            Vortex X1<span>Concept</span>
          </p>
          <div className="heroBtns">
            <a className="mainAction" href="/vortex">
              Explore in 3D
            </a>
            <a className="minorAction" href="/vehicles">
              View collection
            </a>
          </div>
        </div>
        <button className="replay" onClick={replay}>
          <RotateCcw size={18} /> Replay intro
        </button>
      </div>
    </section>
  );
}
