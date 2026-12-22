"use client";
import { useEffect, useState, useRef } from "react";
import { Entry, AccountForm } from "./Entry";
import { Finish, styleOf, extraFor, FinishLabel } from "./Finish";
import catalog from "./catalog.json";
import dynamic from "next/dynamic";
import {
  ArrowDown,
  ArrowUpRight,
  Heart,
  MapPin,
  SlidersHorizontal,
  ArrowLeft,
  X,
  Search,
  Sparkles,
  QrCode,
  Trash2,
  Menu,
  ScanLine,
  Box,
} from "lucide-react";
import { gsap } from "gsap";
import QR from "qrcode";
const Viewer = dynamic(() => import("./Viewer"), {
  ssr: false,
  loading: () => <p>Loading 3D studio…</p>,
});
const money = (n: number) => "₹" + n.toLocaleString("en-IN");

const paints = [
  "#bbc0c8",
  "#ff6505",
  "#626742",
  "#bb1629",
  "#006444",
  "#1456cd",
  "#18181a",
  "#eee",
];
type Build = {
  id: number;
  city: string;
  paint: string;
  wheel: string;
  seat: string;
  extra: boolean;
  satin: boolean;
};
type Vehicle = {
  id: number;
  name: string;
  kind: string;
  price: number;
  city: string;
  paint: string;
  spec: string;
  qty: number;
};
type Saved = Build & {
  key: string;
  items: Record<string, number>;
  price: number;
  name: string;
  total: number;
  qty: number;
  budget?: number;
  mode?: string;
};
type Order = Saved & {
  ticket: string;
  owner: string;
  kind: string;
  note: string;
  day: string;
  status: string;
  amount: number;
};
type State = {
  hosted?: boolean;
  connected?: boolean;
  registered?: boolean;
  signIn?: string;
  signOut?: string;
  cities: string[];
  vehicles: Vehicle[];
  favorites: number[];
  user: [string, string] | null;
  orders: Order[];
  builds: Saved[];
  demo: boolean;
  ai: boolean;
  users?: { email: string; role: string }[];
  colors: string[];
  rims: string[];
  trim: string[];
};
const initial = (v: Vehicle): Build => ({
  id: v.id,
  paint: v.paint,
  city: v.city,
  wheel: "Graphite",
  seat: "Black",
  satin: false,
  extra: false,
});
async function api<T = unknown>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(
    "/api/" + path,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Motorverse": "1" },
          body: JSON.stringify(body),
        },
  );
  if (!r.ok) {
    const d = (await r.json().catch(() => ({}))) as { detail?: unknown };
    throw Error(
      typeof d.detail === "string"
        ? d.detail
        : "Check your entries and server connection.",
    );
  }
  return r.json() as Promise<T>;
}
function Photo({ id }: { id: number }) {
  return (
    <Finish
      thumb
      b={{
        id,
        paint: String(catalog[id][5]),
        wheel: "Graphite",
        satin: false,
        seat: "Black",
        extra: false,
      }}
    />
  );
}
const brand = (v: Vehicle) => String(catalog[v.id][0]);
const normalize = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]/g, "");
function matches(v: Vehicle, q: string) {
  const full = normalize(
    v.name +
      v.spec +
      v.kind +
      " " +
      (brand(v) === "Royal Enfield" ? "RE bullet" : "") +
      " " +
      (v.kind === "Bikes" ? "motorcycle" : ""),
  );
  return q
    .trim()
    .split(/\s+/)
    .every((part) => full.includes(normalize(part)));
}
function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 64 32" width="52" aria-hidden>
        <path
          fill="#ff6600"
          d="M0 2L32 15 64 2 44 28 48 16 32 30 16 16 20 28Z"
        />
      </svg>
      MOTORVERSE
    </span>
  );
}
function GarageImage({ build }: { build: Saved }) {
  return <Finish b={build} thumb />;
}
function Lines({ b }: { b: Saved }) {
  return (
    <div className="lines">
      <div>
        Base price <b>{money(b.price)}</b>
      </div>
      {Object.entries(b.items).map(([k, v]) => (
        <div key={k}>
          {k}
          <span>{v ? money(v) : "Included"}</span>
        </div>
      ))}
      <div className="total">
        Estimated total <strong>{money(b.total)}</strong>
      </div>
    </div>
  );
}
function Options({
  list,
  value,
  select,
}: {
  list: string[];
  value: string;
  select: (s: string) => void;
}) {
  return (
    <div className="row choices">
      {list.map((s) => (
        <button
          key={s}
          className={s === value ? "on" : ""}
          onClick={() => select(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
function Scanner({ found }: { found: (s: string) => void }) {
  const ref = useRef<HTMLVideoElement>(null),
    [error, set] = useState("");
  useEffect(() => {
    let live = true,
      stream: MediaStream,
      loop: number;
    async function start() {
      try {
        const detector = new (window as any).BarcodeDetector({
          formats: ["qr_code"],
        });
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (!live) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        ref.current!.srcObject = stream;
        loop = window.setInterval(async () => {
          if (!ref.current?.videoWidth) return;
          const hits = await detector.detect(ref.current).catch(() => []);
          if (hits.length && live) {
            clearInterval(loop);
            found(hits[0].rawValue);
          }
        }, 400);
      } catch {
        set("Camera scanning unavailable. Paste the build link or ID below.");
      }
    }
    start();
    return () => {
      live = false;
      clearInterval(loop);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  return error ? (
    <p>{error}</p>
  ) : (
    <video ref={ref} autoPlay muted playsInline style={{ width: "100%" }} />
  );
}
export default function Home() {
  const [returnTo, back] = useState("");

  const [intro, Intro] = useState(true),
    [make, Make] = useState("All brands"),
    [three, Three] = useState(false),
    [suggest, Suggest] = useState(false);
  const [details, Details] = useState("Paint");
  const searchRef = useRef<HTMLInputElement>(null);
  const [pending, Pending] = useState("");
  const [authError, AE] = useState("");
  const [data, D] = useState<State>(),
    [city, C] = useState("Noida"),
    [filter, F] = useState("All"),
    [search, S] = useState(""),
    [sort, Sort] = useState("Featured"),
    [filters, Filters] = useState(false),
    [stock, Stock] = useState(false);
  const [screen, show] = useState(""),
    [modal, M] = useState(""),
    [toast, T] = useState(""),
    [busy, B] = useState(false);
  const [build, U] = useState<Build>(),
    [price, P] = useState<Saved>(),
    [idea, I] = useState<Saved>(),
    [prompt, Prompt] = useState(
      "Emerald green with bronze wheels under ₹1 lakh",
    ),
    [tab, Tab] = useState("Paint"),
    [scene, Scene] = useState("Studio"),
    [original, O] = useState(false);
  const [pass, Pass] = useState<Saved>(),
    [qr, Q] = useState(""),
    [section, Section] = useState("Requests"),
    [selected, Select] = useState(""),
    [kind, K] = useState("Quote");
  const [compare, Compare] = useState<number[]>([]);
  const user = data?.user,
    staff = user && user[1] !== "customer";
  const refresh = async () => D(await api<State>("state"));
  function warn(e: unknown) {
    T(e instanceof Error ? e.message : String(e));
  }
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    B(true);
    try {
      await fn();
    } catch (e) {
      warn(e);
    } finally {
      B(false);
    }
  }
  function auth(fn: () => void, intent = "") {
    if (user) fn();
    else {
      Pending(intent);
      AE("");
      M(data?.hosted && !data?.registered ? "Sign up" : "Log in");
    }
  }
  function open(v: Build) {
    if (screen !== "Studio") back(screen);
    U({
      id: v.id,
      city: v.city,
      paint: v.paint,
      wheel: v.wheel,
      seat: v.seat,
      extra: v.extra,
      satin: v.satin,
    });
    P(undefined);
    I(undefined);
    O(false);
    Tab("Paint");
    Three(false);
    Details("Paint");
    Suggest(false);
    Scene("Studio");
    show("Studio");
    M("");
  }
  function lookup(s: string) {
    run(async () => {
      const key = s.trim().split("pass=").pop()!;
      if (!/^[\w-]{20,30}$/.test(key)) throw Error("Enter a valid build ID");
      const got = await api<Saved>("pass/" + key);
      Pass({ ...got, key });
      M("Dealer pass");
    });
  }
  useEffect(() => {
    const k = new URLSearchParams(location.search).get("pass");
    api<State>("state")
      .then((d) => {
        D(d);
        if (k && /^[\w-]{20,30}$/.test(k)) {
          Intro(false);
          if (d.hosted && !d.user) {
            Pending("pass/" + k);
            M(d.registered ? "Log in" : "Sign up");
          } else lookup(k);
        }
      })
      .catch(warn);
  }, []);
  useEffect(() => {
    if (
      intro ||
      !data ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const ctx = gsap.context(() => {
      gsap.from(".heroart", {
        scale: 1.055,
        duration: 1.7,
        ease: "power2.out",
      });
      gsap.from(".intro>*", {
        y: 24,
        opacity: 0,
        duration: 0.65,
        stagger: 0.11,
      });
      gsap.from(".card", { y: 24, opacity: 0, delay: 0.35, stagger: 0.023 });
    });
    return () => ctx.revert();
  }, [!!data, intro]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => T(""), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!build) return;
    let alive = true;
    P(undefined);
    api<Saved>("price", build)
      .then((v) => {
        if (alive) P(v);
      })
      .catch(warn);
    return () => {
      alive = false;
    };
  }, [build]);
  useEffect(() => {
    if (pass)
      QR.toDataURL(location.origin + "/?pass=" + pass.key, {
        width: 260,
        margin: 2,
      }).then(Q);
  }, [pass]);
  useEffect(() => {
    document.body.style.overflow = screen || modal ? "hidden" : "";
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (modal) {
          M("");
          Pending("");
        } else show("");
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [screen, modal]);
  if (!data)
    return (
      <>
        {intro && <Entry done={() => Intro(false)} />}
        <main className="loading">
          <Logo />
          <p>{toast || "Connecting to showroom…"}</p>
          <button onClick={() => refresh().catch(warn)}>Reconnect</button>
        </main>
      </>
    );
  const rank = [
    4, 12, 9, 16, 5, 10, 17, 0, 1, 6, 11, 13, 7, 8, 14, 15, 18, 19, 20, 21, 22,
    23, 2, 3,
  ];
  const vehicles = data.vehicles
    .filter((v) => v.city === city)
    .sort((a, b) => rank.indexOf(a.id) - rank.indexOf(b.id));
  const brands = [...new Set(vehicles.map(brand))].sort();
  function clearFilters() {
    S("");
    Make("All brands");
    F("All");
    Stock(false);
    Sort("Featured");
    Suggest(false);
  }
  const authOpen = (m: string) => {
    AE("");
    Pending("");
    M(m);
  };

  const shown = vehicles
    .filter(
      (v) =>
        (filter === "All" ||
          filter === v.kind ||
          (filter === "Saved" && data.favorites.includes(v.id))) &&
        (!stock || v.qty) &&
        (make === "All brands" || brand(v) === make) &&
        matches(v, search),
    )
    .sort((a, b) =>
      sort === "Featured"
        ? 0
        : (a.price - b.price) * (sort === "Price ↑" ? 1 : -1),
    );
  const vehicle = data.vehicles.find(
    (v) => v.city === build?.city && v.id === build.id,
  );
  const order =
    data.orders.find((o) => o.ticket === selected) || data.orders[0];
  const updated = (a: Partial<Build>) => {
    U({ ...build!, ...a });
    if (tab === "Seat" || tab === "Extras") Three(false);
    Details(tab);
    O(false);
    I(undefined);
  };
  function home(f = "All") {
    show("");
    M("");
    clearFilters();
    F(f);
    if (f !== "All") document.getElementById("fleet")?.scrollIntoView();
  }
  function garage() {
    auth(() => {
      M("");
      show("Garage");
      run(refresh);
    }, "garage");
  }
  function login(
    email: string,
    password: string,
    register = false,
    name?: string,
    role?: string,
  ) {
    run(async () => {
      try {
        if (role) await api("demo/" + role, {});
        else await api("login", { email, password, register, name });
        let d = await api<State>("state");
        if (!d.user) throw Error("Please log in again.");
        D(d);
        AE("");
        let nextDialog = "";
        if (d.user[1] !== "customer") show("Portal");
        else if (pending === "garage") show("Garage");
        else if (pending === "saved") F("Saved");
        else if (pending.startsWith("pass/")) {
          const key = pending.slice(5);
          const got = await api<Saved>(pending);
          Pass({ ...got, key });
          nextDialog = "Dealer pass";
        } else if (pending === "save" && build && price) {
          const key = await api<string>("save", build);
          Pass({ ...price, key });
          nextDialog = "Dealer pass";
          d = await api<State>("state");
        } else if (pending === "Quote" || pending === "Test drive") {
          K(pending);
          nextDialog = "Request";
        } else if (pending.startsWith("favorite/")) {
          await api(pending, {});
          d = await api<State>("state");
        }
        D(d);
        M(nextDialog);
        Pending("");
        T(register ? "Account created" : "Logged in");
      } catch (e) {
        AE((e as Error).message);
      }
    });
  }
  function save() {
    auth(
      () =>
        run(async () => {
          const key = await api<string>("save", build);
          await refresh();
          Pass({ ...price!, key });
          M("Dealer pass");
        }),
      "save",
    );
  }
  function booking(k: string) {
    auth(() => {
      K(k);
      M("Request");
    }, k);
  }
  const display =
    vehicle && build
      ? original
        ? initial(vehicle)
        : idea || build
      : undefined;
  const nav = (
    <>
      <button
        onClick={() => {
          home();
          window.scrollTo(0, 0);
        }}
      >
        Showroom
      </button>
      <button onClick={() => home("Cars")}>Cars</button>
      <button onClick={() => home("Bikes")}>Bikes</button>
      <button onClick={garage}>My garage</button>
      {staff && (
        <button
          onClick={() => {
            M("");
            show("Portal");
            run(refresh);
          }}
        >
          Portal
        </button>
      )}
    </>
  );
  return (
    <>
      {intro && <Entry done={() => Intro(false)} />}
      <header className="topbar">
        <button
          aria-label="Motorverse home"
          onClick={() => {
            home();
            window.scrollTo(0, 0);
          }}
        >
          <Logo />
        </button>
        <nav>{nav}</nav>
        <div className="row">
          {user ? (
            <button className="pill acct" onClick={() => authOpen("Account")}>
              Account
            </button>
          ) : (
            <>
              <button className="loginLink" onClick={() => authOpen("Log in")}>
                Log in
              </button>
              <button
                className="primary signup"
                onClick={() => authOpen("Sign up")}
              >
                Sign up
              </button>
            </>
          )}
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => M("Menu")}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="heroart" />
          <div className="intro">
            <div className="eyebrow">Virtual showroom</div>
            <h1>
              Make it <br />
              yours<span>.</span>
            </h1>
            <div className="row">
              <a href="#fleet" className="primary">
                Explore vehicles <ArrowDown size={18} />
              </a>
              <button onClick={garage}>
                Open garage <ArrowUpRight size={18} />
              </button>
            </div>
          </div>
        </section>
        <section id="fleet">
          <div className="spread fleetTop">
            <h2>Explore vehicles</h2>
            <label className="location">
              <MapPin size={16} />
              <select
                aria-label="City"
                value={city}
                onChange={(e) => C(e.target.value)}
              >
                {data.cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="finder">
            <div
              className="searchZone"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) Suggest(false);
              }}
            >
              <label>
                <Search size={19} />
                <input
                  ref={searchRef}
                  type="search"
                  placeholder="Search brand, model or fuel"
                  aria-label="Search vehicles"
                  value={search}
                  onFocus={() => Suggest(true)}
                  onChange={(e) => {
                    S(e.target.value);
                    Suggest(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === "Escape") {
                      e.stopPropagation();
                      Suggest(false);
                      searchRef.current?.blur();
                    }
                  }}
                />
              </label>
              {suggest && search.trim() && shown.length > 0 && (
                <div className="suggestions">
                  {shown.slice(0, 4).map((v) => (
                    <button
                      key={v.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        S(v.name);
                        Suggest(false);
                        open(initial(v));
                      }}
                    >
                      <Photo id={v.id} />
                      <span>
                        {v.name}
                        <small>
                          {v.kind} · {money(v.price)}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <select
              aria-label="Brand"
              value={make}
              onChange={(e) => {
                Make(e.target.value);
              }}
            >
              {["All brands", ...brands].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <Options
              list={["All", "Cars", "Bikes", "Saved"]}
              value={filter}
              select={(f) => {
                if (f === "Saved" && !user) auth(() => {}, "saved");
                else F(f);
              }}
            />
            <button
              className="filter"
              onClick={() => Filters(!filters)}
              aria-expanded={filters}
            >
              <SlidersHorizontal size={18} /> Filters
            </button>
          </div>
          {filters && (
            <div className="row filters">
              <Options
                value={sort}
                select={Sort}
                list={["Featured", "Price ↑", "Price ↓"]}
              />
              <label>
                <input
                  type="checkbox"
                  checked={stock}
                  onChange={() => Stock(!stock)}
                />
                In stock only
              </label>
            </div>
          )}
          <div className="spread matchCount">
            <small aria-live="polite">
              {shown.length} {shown.length === 1 ? "vehicle" : "vehicles"} ·
              Sample stock and prices
            </small>
            {(search ||
              make !== "All brands" ||
              stock ||
              filter !== "All" ||
              sort !== "Featured") && (
              <button className="link" onClick={clearFilters}>
                Clear all
              </button>
            )}
          </div>
          <div className="grid">
            {shown.map((v) => (
              <article className="card" key={v.id}>
                <button className="cardtop" onClick={() => open(initial(v))}>
                  <Photo id={v.id} />
                  <span className={"availability " + (!v.qty ? "empty" : "")}>
                    {v.qty ? "In stock" : "Out of stock"}
                  </span>
                  <strong>{v.name}</strong>
                  <span>{money(v.price)}</span>
                  <small>{v.spec}</small>
                </button>
                <button
                  className="heart"
                  aria-label={"Favourite " + v.name}
                  onClick={() =>
                    auth(
                      () =>
                        run(async () => {
                          await api("favorite/" + v.id, {});
                          await refresh();
                        }),
                      "favorite/" + v.id,
                    )
                  }
                >
                  <Heart
                    fill={data.favorites.includes(v.id) ? "#ff6700" : "none"}
                  />
                </button>
                <div className="spread">
                  <button className="link" onClick={() => open(initial(v))}>
                    Customize <ArrowUpRight size={17} />
                  </button>
                  <button
                    onClick={() =>
                      Compare(
                        compare.includes(v.id)
                          ? compare.filter((i) => i !== v.id)
                          : [...compare, v.id],
                      )
                    }
                  >
                    {compare.includes(v.id) ? "✓ Added" : "+ Compare"}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!shown.length && (
            <p>No matches. Try another category or clear the filters.</p>
          )}
          {compare.length > 0 && (
            <div className="compare row">
              <button className="primary" onClick={() => M("Compare vehicles")}>
                Compare ({compare.length})
              </button>
              <button onClick={() => Compare([])}>Clear</button>
            </div>
          )}
        </section>
        <footer className="spread">
          <Logo />
          <small>
            Illustrative renders · Sample inventory and INR estimates
          </small>
          <button
            onClick={() =>
              authOpen(user ? "Account" : data.demo ? "Demo roles" : "Log in")
            }
          >
            Dealer & admin access <ArrowUpRight size={16} />
          </button>
        </footer>
      </main>
      {screen && (
        <section className="overlay">
          <header>
            <button onClick={() => show(screen === "Studio" ? returnTo : "")}>
              <ArrowLeft size={18} />{" "}
              {screen === "Studio" && returnTo ? returnTo : "Showroom"}
            </button>
            <Logo />
            <button onClick={garage}>My garage</button>
          </header>
          {screen === "Studio" && build && vehicle && (
            <div className="studio">
              <div className={"stage " + scene}>
                <div className="spread">
                  <div>
                    <div className="eyebrow">
                      {vehicle.kind === "Cars" ? "Car" : "Bike"} studio
                    </div>
                    <h2>{vehicle.name}</h2>
                  </div>
                  <button
                    className="pill"
                    onClick={() => {
                      Tab("Designer");
                      Three(false);
                      Details("Paint");
                      O(false);
                    }}
                  >
                    <Sparkles size={17} /> AI Designer
                  </button>
                </div>
                {three ? (
                  <Viewer
                    build={{ ...display!, id: styleOf(vehicle.id) }}
                    scene={scene}
                  />
                ) : (
                  <>
                    <div className="imageStage">
                      <Finish b={display!} focus={details} />
                    </div>
                    <FinishLabel b={display!} focus={details} />
                  </>
                )}
                <div className="stagefoot">
                  {three ? (
                    <>
                      <small>Illustrative 3D body style · Drag to rotate</small>
                      <Options
                        list={["Studio", "City", "Daylight"]}
                        value={scene}
                        select={Scene}
                      />
                    </>
                  ) : (
                    <small>
                      {details === "Seat" ||
                      (details === "Extras" && display!.extra)
                        ? "Illustrative component close-up"
                        : "Illustrative model preview"}
                    </small>
                  )}
                  {!three && details !== "Paint" && (
                    <button className="pill" onClick={() => Details("Paint")}>
                      Exterior
                    </button>
                  )}
                  <button
                    className="pill"
                    onClick={() => {
                      Three(!three);
                      Details("Paint");
                    }}
                  >
                    {three ? "Model preview" : "3D & drive"}
                  </button>
                  <button onClick={() => O(!original)}>
                    {original ? "Show custom" : "View original"}
                  </button>
                </div>
              </div>
              <aside>
                <div className="spread">
                  <h2>{tab === "Designer" ? "AI Designer" : "Customize"}</h2>
                  <button onClick={() => open(initial(vehicle))}>Reset</button>
                </div>
                <Options
                  list={["Paint", "Wheels", "Seat", "Extras"]}
                  value={tab}
                  select={(s) => {
                    Tab(s);
                    Details(s);
                    Three(false);
                    I(undefined);
                    O(false);
                  }}
                />
                {tab === "Paint" && (
                  <>
                    <h3>{build.paint}</h3>
                    <div className="swatches">
                      {data.colors.map((c, i) => (
                        <button
                          aria-label={c}
                          title={c}
                          key={c}
                          className={c === build.paint ? "picked" : ""}
                          style={{ backgroundColor: paints[i] }}
                          onClick={() => updated({ paint: c })}
                        />
                      ))}
                    </div>
                    <Options
                      list={["Metallic", "Satin"]}
                      value={build.satin ? "Satin" : "Metallic"}
                      select={(s) => updated({ satin: s === "Satin" })}
                    />
                  </>
                )}
                {tab === "Wheels" && (
                  <Options
                    list={data.rims}
                    value={build.wheel}
                    select={(wheel) => updated({ wheel })}
                  />
                )}
                {tab === "Seat" && (
                  <Options
                    list={data.trim}
                    value={build.seat}
                    select={(seat) => updated({ seat })}
                  />
                )}
                {tab === "Extras" && (
                  <label className="extraPick">
                    <input
                      type="checkbox"
                      checked={build.extra}
                      onChange={() => updated({ extra: !build.extra })}
                    />
                    {extraFor(build.id)}
                  </label>
                )}
                {tab === "Designer" && (
                  <>
                    <small>
                      {data.ai
                        ? "AI suggestions enabled"
                        : "Offline mode · Match paint and wheel names, seats and finish"}
                    </small>
                    <textarea
                      aria-label="Design prompt"
                      value={prompt}
                      onChange={(e) => {
                        Prompt(e.target.value);
                        I(undefined);
                      }}
                    />
                    <button
                      className="pill"
                      disabled={busy || !prompt}
                      onClick={() =>
                        run(async () => {
                          if (!user && !data.hosted) {
                            authOpen("Log in");
                            return;
                          }
                          const proposal = await api<Saved>("design", {
                            ...build,
                            prompt,
                          });
                          I(proposal);
                          Three(false);
                          Details(
                            proposal.extra !== build.extra
                              ? "Extras"
                              : proposal.seat !== build.seat
                                ? "Seat"
                                : "Paint",
                          );
                          O(false);
                        })
                      }
                    >
                      Preview changes <Sparkles size={16} />
                    </button>
                    {idea && (
                      <>
                        <p>
                          {idea.mode}{" "}
                          {idea.budget != null &&
                            " · " +
                              money(
                                Math.abs(idea.budget - idea.total + idea.price),
                              ) +
                              (idea.total - idea.price > idea.budget
                                ? " over budget"
                                : " within budget")}
                        </p>
                        <button
                          className="primary"
                          onClick={() => {
                            updated({
                              paint: idea.paint,
                              seat: idea.seat,
                              wheel: idea.wheel,
                              extra: idea.extra,
                              satin: idea.satin,
                            });
                            Tab("Paint");
                            Details("Paint");
                          }}
                        >
                          Apply changes
                        </button>
                      </>
                    )}
                  </>
                )}
                <h3>
                  {idea ? "Preview" : "Your build"} · {vehicle.city}
                </h3>
                {price && <Lines b={idea || price} />}
                {!idea && (
                  <>
                    <button
                      className="primary wide"
                      disabled={!price || busy}
                      onClick={save}
                    >
                      Save to garage <ArrowUpRight size={18} />
                    </button>
                    <div className="spread">
                      <button
                        disabled={!vehicle.qty}
                        onClick={() => booking("Quote")}
                      >
                        Request quote
                      </button>
                      <button
                        disabled={!vehicle.qty}
                        onClick={() => booking("Test drive")}
                      >
                        Book test drive
                      </button>
                    </div>
                    {!vehicle.qty && <p>Out of stock in {vehicle.city}</p>}
                  </>
                )}
              </aside>
            </div>
          )}
          {screen === "Garage" && (
            <div className="workspace">
              <div className="spread">
                <h2>My garage</h2>
                <button className="pill" onClick={() => run(refresh)}>
                  Refresh
                </button>
              </div>
              <div className="grid">
                {data.builds.map((b) => (
                  <article className="card pad" key={b.key}>
                    <GarageImage build={b} />
                    <h3>{b.name}</h3>
                    <p>
                      {b.paint} · {b.wheel} wheels · {money(b.total)}
                    </p>
                    <div className="spread">
                      <button
                        className="primary"
                        onClick={() => {
                          Pass(b);
                          M("Dealer pass");
                        }}
                      >
                        Dealer pass <QrCode size={17} />
                      </button>
                      <button onClick={() => open(b)}>Edit copy</button>
                      <button
                        aria-label="Remove build"
                        onClick={() => {
                          if (
                            confirm("Delete build and disable its shared pass?")
                          )
                            run(async () => {
                              await api("remove/" + b.key, {});
                              await refresh();
                            });
                        }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              {!data.builds.length && (
                <p>Customize a vehicle and save it here.</p>
              )}
              <h2>Requests</h2>
              {!data.orders.length && <p>No requests yet.</p>}
              {data.orders.map((o) => (
                <div className="box" key={o.ticket}>
                  <b>
                    {o.name} · {o.kind} {o.day} · {o.status}
                  </b>
                  <p>
                    {o.city} · {o.ticket} · {money(o.amount)} · {o.note}
                  </p>
                </div>
              ))}
            </div>
          )}
          {screen === "Portal" && staff && (
            <div className="workspace">
              <div className="spread">
                <h2>{user[1]} portal</h2>
                <button className="pill" onClick={() => M("Scan dealer pass")}>
                  <ScanLine /> Scan dealer pass
                </button>
              </div>
              <div className="spread">
                <Options
                  list={[
                    "Requests",
                    "Inventory",
                    ...(data.users ? ["Accounts"] : []),
                  ]}
                  value={section}
                  select={Section}
                />
                <button onClick={() => run(refresh)}>Refresh</button>
                <button onClick={() => M("Account")}>Account</button>
              </div>
              {section === "Requests" && (
                <div className="columns">
                  <div>
                    <h3>{data.orders.length} requests</h3>
                    {data.orders.map((o) => (
                      <button
                        key={o.ticket}
                        className={
                          "box item " +
                          (o.ticket === order.ticket ? "active" : "")
                        }
                        onClick={() => Select(o.ticket)}
                      >
                        <Finish b={o} thumb />
                        <span>
                          {o.name} · {o.kind}
                          <small>
                            {o.ticket} · {o.status}
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                  {order ? (
                    <form
                      className="box"
                      key={order.ticket}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        run(async () => {
                          await api(
                            "review/" + order.ticket,
                            Object.fromEntries(f),
                          );
                          await refresh();
                          T("Updated in customer garage");
                        });
                      }}
                    >
                      <h2>{order.name}</h2>
                      <p>
                        {order.owner} · {order.city} · {order.kind} {order.day}
                      </p>
                      <button
                        type="button"
                        className="pill"
                        onClick={() => open(order)}
                      >
                        Inspect 3D build <Box size={16} />
                      </button>
                      <Lines b={order} />
                      <label>
                        Status
                        <select name="status" defaultValue={order.status}>
                          {[
                            "Pending",
                            "Quoted",
                            "Confirmed",
                            "Declined",
                            "Completed",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Dealer total ₹
                        <input
                          name="amount"
                          type="number"
                          min="1"
                          defaultValue={order.amount}
                          required
                        />
                      </label>
                      <textarea
                        name="note"
                        placeholder="Delivery time and dealer notes"
                        defaultValue={order.note}
                      />
                      <button className="primary">Send update</button>
                    </form>
                  ) : (
                    <p>New customer requests will appear here.</p>
                  )}
                </div>
              )}
              {section === "Inventory" &&
                data.vehicles.map((v) => (
                  <form
                    key={v.city + v.id}
                    className="box spread"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      run(async () => {
                        await api("stock", { ...v, ...Object.fromEntries(f) });
                        await refresh();
                        T("Inventory saved");
                      });
                    }}
                  >
                    <b>
                      {v.city} · {v.name}
                    </b>
                    <label>
                      Qty
                      <input
                        name="qty"
                        type="number"
                        min="0"
                        max="999"
                        required
                        defaultValue={v.qty}
                      />
                    </label>
                    <label>
                      Price ₹
                      <input
                        name="price"
                        type="number"
                        min="1"
                        required
                        defaultValue={v.price}
                      />
                    </label>
                    <button className="pill">Save</button>
                  </form>
                ))}
              {section === "Accounts" &&
                data.users?.map((u) => (
                  <div className="box spread" key={u.email}>
                    {u.email}
                    <b>{u.role}</b>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}
      {modal && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.currentTarget === e.target) M("");
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={modal}
            className="box modal"
          >
            <div className="spread">
              <h2>{modal === "Request" ? kind : modal}</h2>
              <button aria-label="Close" onClick={() => M("")}>
                <X />
              </button>
            </div>
            {modal === "Menu" && (
              <div className="stack">
                {nav}
                <button
                  onClick={() =>
                    authOpen(
                      user ? "Account" : data.demo ? "Demo roles" : "Log in",
                    )
                  }
                >
                  {user ? "Account" : data.demo ? "Demo roles" : "Log in"}
                </button>
              </div>
            )}
            {modal === "Account" && (
              <>
                <p>{user?.join(" · ")}</p>
                {data.demo && (
                  <button
                    className="pill"
                    onClick={() => authOpen("Demo roles")}
                  >
                    Switch demo role
                  </button>
                )}
                {staff && (
                  <button
                    className="pill"
                    onClick={() => {
                      show("Portal");
                      M("");
                    }}
                  >
                    Open portal
                  </button>
                )}
                <button
                  className="primary wide"
                  onClick={() =>
                    run(async () => {
                      await api("logout", {});
                      show("");
                      M("");
                      Section("Requests");
                      Pass(undefined);
                      await refresh();
                    })
                  }
                >
                  {data.hosted ? "Log out of Motorverse" : "Sign out"}
                </button>
                {data.hosted && (
                  <a target="_top" href={data.signOut}>
                    Sign out of ChatGPT
                  </a>
                )}
              </>
            )}
            {["Log in", "Sign up"].includes(modal) && (
              <>
                <AccountForm
                  key={modal}
                  register={modal === "Sign up"}
                  hosted={data.hosted}
                  connected={data.connected}
                  registered={data.registered}
                  signIn={data.signIn}
                  busy={busy}
                  submit={login}
                  toggle={() => {
                    AE("");
                    M(modal === "Log in" ? "Sign up" : "Log in");
                  }}
                />
                {authError && <p role="alert">{authError}</p>}
                {data.demo && (!data.hosted || data.connected) && (
                  <button className="demoLink" onClick={() => M("Demo roles")}>
                    Explore demo roles
                  </button>
                )}
              </>
            )}
            {modal === "Demo roles" &&
              data.demo &&
              (data.hosted && !data.connected ? (
                <a target="_top" href={data.signIn} className="primary">
                  Sign in with ChatGPT
                </a>
              ) : (
                <>
                  <p>Explore the sample showroom in a different role.</p>
                  <div className="stack">
                    {["customer", "dealer", "admin"].map((r) => (
                      <button
                        className="pill"
                        key={r}
                        onClick={() => login("", "", false, "", r)}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  {authError && <p role="alert">{authError}</p>}
                </>
              ))}
            {modal === "Compare vehicles" &&
              vehicles
                .filter((v) => compare.includes(v.id))
                .map((v) => (
                  <div className="box" key={v.id}>
                    <Photo id={v.id} />
                    <h3>
                      {v.name} · {money(v.price)}
                    </h3>
                    <p>
                      {v.spec} · {v.qty} available
                    </p>
                    <button className="pill" onClick={() => open(initial(v))}>
                      Customize
                    </button>
                  </div>
                ))}
            {modal === "Request" && price && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const day = new FormData(e.currentTarget).get("day") || "";
                  run(async () => {
                    const key = await api<string>("request", {
                      ...build,
                      kind,
                      day,
                    });
                    await refresh();
                    M("");
                    show("Garage");
                    T("Request received · " + key);
                  });
                }}
              >
                <p>
                  {price.name} · {price.city}
                </p>
                <Lines b={price} />
                {kind === "Test drive" && (
                  <label>
                    Preferred date within 90 days
                    <input required name="day" type="date" />
                  </label>
                )}
                <p>Demo request. Check your garage for a dealer response.</p>
                <button className="primary" disabled={busy}>
                  Submit request
                </button>
              </form>
            )}
            {modal === "Dealer pass" && pass && (
              <>
                <p>
                  {pass.name} · {pass.city}
                </p>
                <Finish b={pass} thumb />
                <Lines b={pass} />
                <div className="ticket">
                  {qr && <img alt="Build QR" width="166" src={qr} />}
                  <small>{pass.key}</small>
                </div>
                <small>
                  {data.hosted
                    ? "This pass opens in your private showroom."
                    : "Anyone with this link can view this configuration."}{" "}
                  Prices are saved estimates.
                </small>
                <button className="primary wide" onClick={() => open(pass)}>
                  Open build & check price
                </button>
                <button
                  onClick={() =>
                    run(async () => {
                      await navigator.clipboard.writeText(
                        location.origin + "/?pass=" + pass.key,
                      );
                      T("Link copied");
                    })
                  }
                >
                  Copy build link
                </button>
              </>
            )}
            {modal === "Scan dealer pass" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  lookup(String(new FormData(e.currentTarget).get("key")));
                }}
              >
                <Scanner found={lookup} />
                <input name="key" placeholder="Build link or ID" required />
                <button className="primary">Look up build</button>
              </form>
            )}
          </section>
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </>
  );
}
