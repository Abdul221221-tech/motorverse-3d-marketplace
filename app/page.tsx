"use client";
import { useEffect, useState, useRef } from "react";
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
const extras = ["Wing", "Top box", "Roof rack", "Top box"];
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
async function api(path: string, body?: unknown) {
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
    const d = await r.json().catch(() => ({}));
    throw Error(
      typeof d.detail === "string"
        ? d.detail
        : "Check your entries and server connection.",
    );
  }
  return r.json();
}
function Photo({ id }: { id: number }) {
  return (
    <div
      className={"photo v" + id}
      role="img"
      aria-label={
        ["Silver coupe", "Orange sport bike", "Olive SUV", "Red roadster"][id]
      }
    />
  );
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
  const [src, set] = useState("");
  useEffect(() => {
    try {
      set(localStorage.getItem("preview-" + build.key) || "");
    } catch {}
  }, [build.key]);
  return src ? (
    <img className="preview" src={src} alt={build.paint + " " + build.name} />
  ) : (
    <>
      <Photo id={build.id} />
      <small>Base model</small>
    </>
  );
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

  function capture() {
    try {
      return (
        document
          .querySelector<HTMLCanvasElement>(".canvas canvas")
          ?.toDataURL("image/webp", 0.8) || ""
      );
    } catch {
      return "";
    }
  }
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
  const refresh = async () => D(await api("state"));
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
  function auth(fn: () => void) {
    if (user) fn();
    else M("Sign in");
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
    Scene("Studio");
    show("Studio");
    M("");
  }
  function lookup(s: string) {
    run(async () => {
      const key = s.trim().split("pass=").pop()!;
      if (!/^[\w-]{20,30}$/.test(key)) throw Error("Enter a valid build ID");
      const got = await api("pass/" + key);
      Pass({ ...got, key });
      M("Dealer pass");
    });
  }
  useEffect(() => {
    refresh().catch(warn);
    const k = new URLSearchParams(location.search).get("pass");
    if (k) lookup(k);
  }, []);
  useEffect(() => {
    if (!data || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
      gsap.from(".card", { y: 24, opacity: 0, delay: 0.35, stagger: 0.08 });
    });
    return () => ctx.revert();
  }, [!!data]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => T(""), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!build) return;
    let alive = true;
    P(undefined);
    api("price", build)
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
        if (modal) M("");
        else show("");
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [screen, modal]);
  if (!data)
    return (
      <main className="loading">
        <Logo />
        <p>{toast || "Connecting to showroom…"}</p>
        <button onClick={() => refresh().catch(warn)}>Reconnect</button>
      </main>
    );
  const vehicles = data.vehicles.filter((v) => v.city === city);
  const shown = vehicles
    .filter(
      (v) =>
        (filter === "All" ||
          filter === v.kind ||
          (filter === "Saved" && data.favorites.includes(v.id))) &&
        (!stock || v.qty) &&
        [v.name, v.spec].join(" ").toLowerCase().includes(search.toLowerCase()),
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
    O(false);
    I(undefined);
  };
  function home(f = "All") {
    show("");
    M("");
    F(f);
    S("");
    if (f !== "All") document.getElementById("fleet")?.scrollIntoView();
  }
  function garage() {
    auth(() => {
      M("");
      show("Garage");
      run(refresh);
    });
  }
  function login(email: string, password: string, register = false) {
    run(async () => {
      await api("login", { email, password, register });
      const d = await api("state");
      D(d);
      M("");
      if (d.user[1] !== "customer") show("Portal");
      T("Signed in");
    });
  }
  function save() {
    auth(() =>
      run(async () => {
        const img = original ? "" : capture();
        const key = await api("save", build);
        try {
          if (img) localStorage.setItem("preview-" + key, img);
        } catch {}
        await refresh();
        Pass({ ...price!, key });
        M("Dealer pass");
      }),
    );
  }
  function booking(k: string) {
    auth(() => {
      K(k);
      M("Request");
    });
  }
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
      <header>
        <button aria-label="Motorverse home" onClick={() => home()}>
          <Logo />
        </button>
        <nav>{nav}</nav>
        <div className="row">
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
          <button
            className="pill login"
            onClick={() => M(user ? "Account" : "Sign in")}
          >
            {user ? "Account" : "Sign in"}
          </button>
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
          <div className="spread">
            <h2>Available in {city}</h2>
            <div className="row">
              <Options
                list={["All", "Cars", "Bikes", "Saved"]}
                value={filter}
                select={F}
              />
              <button className="filter" onClick={() => Filters(!filters)}>
                <SlidersHorizontal size={18} /> Filters
              </button>
            </div>
          </div>
          {filters && (
            <div className="row filters">
              <label>
                <Search size={18} />
                <input
                  placeholder="Model, fuel or specs"
                  value={search}
                  onChange={(e) => S(e.target.value)}
                />
              </label>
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
                    auth(() =>
                      run(async () => {
                        await api("favorite/" + v.id, {});
                        await refresh();
                      }),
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
          <small>Concept vehicles · Sample inventory and INR estimates</small>
          <button onClick={() => M(user ? "Account" : "Sign in")}>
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
                      O(false);
                    }}
                  >
                    <Sparkles size={17} /> AI Designer
                  </button>
                </div>
                <Viewer
                  build={original ? initial(vehicle) : idea || build}
                  scene={scene}
                />
                <div className="stagefoot">
                  <small>3D concept · Drag to rotate · Pinch to zoom</small>
                  <Options
                    list={["Studio", "City", "Daylight"]}
                    value={scene}
                    select={Scene}
                  />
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
                  <label>
                    <input
                      type="checkbox"
                      checked={build.extra}
                      onChange={() => updated({ extra: !build.extra })}
                    />
                    {extras[build.id]}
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
                          I(await api("design", { ...build, prompt }));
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
                        <Photo id={o.id} />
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
                <button onClick={() => M(user ? "Account" : "Sign in")}>
                  {user ? "Account" : "Sign in"}
                </button>
              </div>
            )}
            {modal === "Account" && (
              <>
                <p>{user?.join(" · ")}</p>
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
                  Sign out
                </button>
              </>
            )}
            {["Sign in", "Register"].includes(modal) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  login(
                    String(f.get("email")),
                    String(f.get("password")),
                    modal === "Register",
                  );
                }}
              >
                <input name="email" placeholder="Email" type="email" required />
                <input
                  name="password"
                  placeholder="Password · 8+ characters"
                  type="password"
                  minLength={8}
                  required
                />
                <button disabled={busy} className="primary wide">
                  {modal}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    M(modal === "Register" ? "Sign in" : "Register")
                  }
                >
                  {modal === "Register"
                    ? "Already registered? Sign in"
                    : "Create account"}
                </button>
                {data.demo && (
                  <>
                    <p>Local demo access</p>
                    <div className="row">
                      {["customer", "dealer", "admin"].map((r) => (
                        <button
                          className="pill"
                          type="button"
                          key={r}
                          onClick={() =>
                            login(r + "@motorverse.test", "motorverse-demo")
                          }
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </form>
            )}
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
                    const key = await api("request", { ...build, kind, day });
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
                <Lines b={pass} />
                <div className="ticket">
                  {qr && <img alt="Build QR" width="166" src={qr} />}
                  <small>{pass.key}</small>
                </div>
                <small>
                  Anyone with this link can view this configuration. Prices are
                  saved estimates.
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
