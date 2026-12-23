"use client";
import { useEffect, useState, useRef } from "react";
import { AccountForm } from "./Entry";
import { Finish, styleOf, extraFor, FinishLabel } from "./Finish";
import catalog from "./catalog.json";
import { Ignition } from "./Experience";
import { Bar, Foot } from "./Structure";
import { Content, Inbox } from "./Content";
import { vehiclePath, pages, slots, appointmentDay } from "./routes";
import {
  type Vehicle,
  type State,
  type Saved,
  type Build,
  initial,
  api,
} from "./core";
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
export default function Showroom({
  page,
  model,
}: {
  page: string;
  model: number;
}) {
  const sectionKind =
    page === "cars" ? "Cars" : page === "motorcycles" ? "Bikes" : "All";
  const listing = ["vehicles", "studio", "cars", "motorcycles"].includes(page);
  const authPage = ["login", "signup"].includes(page);
  const choose = (v: string) => {
    C(v);
    try {
      localStorage.setItem("mv-city", v);
    } catch {}
  };
  const replay = () => {
    window.scrollTo(0, 0);
    Intro(true);
  };
  const screen =
    page === "build"
      ? "Studio"
      : page === "garage"
        ? "Garage"
        : page === "portal"
          ? "Portal"
          : "";
  function show(view: string) {
    if (view === "Portal") location.assign("/portal");
    else if (view === "Garage") location.assign("/garage");
    else if (view === "") location.assign("/");
  }
  const navTo = (url: string) => location.assign(url);
  const [slide, split] = useState<number | null>(null);
  const [accountMode, mode] = useState(page === "signup");

  const [intro, Intro] = useState(false),
    [make, Make] = useState("All brands"),
    [suggest, Suggest] = useState(false);
  const [details, Details] = useState("Paint");
  const searchRef = useRef<HTMLInputElement>(null);
  const [pending, Pending] = useState("");
  const [authError, AE] = useState("");
  const [data, D] = useState<State>(),
    [city, C] = useState("Noida"),
    [filter, F] = useState<string>(sectionKind),
    [search, S] = useState(""),
    [sort, Sort] = useState("Featured"),
    [filters, Filters] = useState(false),
    [stock, Stock] = useState(false);
  const [modal, M] = useState(""),
    [toast, T] = useState(""),
    [busy, B] = useState(false);
  const [build, U] = useState<Build>(),
    [price, P] = useState<Saved>(),
    [idea, I] = useState<Saved>(),
    [prompt, Prompt] = useState(
      "Emerald green with bronze wheels under ₹1 lakh",
    ),
    [tab, Tab] = useState("Paint"),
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
    if (page !== "build" || model !== v.id) {
      const { paint, seat, wheel, satin, extra, city } = v;
      navTo(
        vehiclePath(v.id, true) +
          "?" +
          new URLSearchParams({
            paint,
            seat,
            wheel,
            city,
            satin: String(+satin),
            extra: String(+extra),
          }),
      );
      return;
    }
    split(null);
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

    Details("Paint");
    Suggest(false);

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
    const params = new URLSearchParams(location.search),
      k = params.get("pass");
    if (
      page === "home" &&
      !k &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const nav = (
        performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming
      )?.type;
      if (
        nav === "reload" ||
        (!document.referrer.startsWith(location.origin + "/") &&
          nav !== "back_forward")
      )
        Intro(true);
    }
    let stored = "";
    try {
      stored = localStorage.getItem("mv-city") || "";
    } catch {}
    if (listing) {
      S(params.get("q") || "");
      const wanted = params.get("brand"),
        by = params.get("sort");
      if (wanted && catalog.some((v) => v[0] === wanted)) Make(wanted);
      if (by && ["Price ↑", "Price ↓"].includes(by)) Sort(by);
      Stock(params.get("stock") === "1");
    }
    if (params.has("dealer")) M("Demo roles");

    api<State>("state")
      .then((d) => {
        const cityName = [params.get("city"), stored, "Noida"].find(
          (c) => c && d.cities.includes(c),
        )!;
        choose(cityName);
        if (page === "build") {
          const v = initial(
            d.vehicles.find((v) => v.id === model && v.city === cityName)!,
          );
          const opt = (key: string, opts: string[], def: string) =>
            opts.includes(params.get(key)!) ? params.get(key)! : def;
          open({
            ...v,
            paint: opt("paint", d.colors, v.paint),
            wheel: opt("wheel", d.rims, v.wheel),
            seat: opt("seat", d.trim, v.seat),
            satin: params.get("satin") === "1",
            extra: params.get("extra") === "1",
          });
        }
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
    if (!data || intro || matchMedia("(prefers-reduced-motion:reduce)").matches)
      return;
    const ctx = gsap.context(() => {
      if (document.querySelector(".heroType"))
        gsap.from(".heroType, .heroBelow", {
          opacity: 0,
          y: 18,
          duration: 0.72,
          stagger: 0.12,
          clearProps: "all",
        });
      if (document.querySelector(".reveal3"))
        gsap.from(".reveal3", {
          opacity: 0,
          y: 12,
          duration: 0.45,
          clearProps: "all",
        });
    });
    return () => ctx.revert();
  }, [!!data, intro]);
  useEffect(() => {
    if (!build || page !== "build") return;
    const { city, paint, seat, wheel, satin, extra } = build;
    history.replaceState(
      history.state,
      "",
      vehiclePath(build.id, true) +
        "?" +
        new URLSearchParams({
          city,
          paint,
          seat,
          wheel,
          satin: String(+satin),
          extra: String(+extra),
        }),
    );
  }, [build, page]);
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
    document.body.style.overflow = intro || modal ? "hidden" : "";
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (modal) {
          M("");
          Pending("");
        }
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [intro, modal]);
  if (!data)
    return (
      <>
        {intro && <Ignition done={() => Intro(false)} />}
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
    F(sectionKind);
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
    split(null);
    Details(tab);
    O(false);
    I(undefined);
  };
  function garage() {
    location.assign("/garage");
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
        if (d.user[1] !== "customer") {
          show("Portal");
          return;
        } else if (authPage) {
          const go = new URLSearchParams(location.search).get("next") || "";
          location.assign(
            ["/garage", "/reviews", "/test-drive"].includes(go)
              ? go
              : "/garage",
          );
          return;
        } else if (pending === "garage") show("Garage");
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
  const ctx = {
    page,
    model,
    data,
    city,
    choose,
    refresh,
    notify: T,
    replay,
    signin: () =>
      authOpen(data.hosted && !data.registered ? "Sign up" : "Log in"),
  };
  const protectedPage =
    (!user && ["garage", "portal"].includes(page)) ||
    (page === "portal" && !staff);
  return (
    <>
      {intro && <Ignition done={() => Intro(false)} />}
      <Bar
        page={page}
        user={user || null}
        account={() => authOpen("Account")}
      />
      <main>
        {listing && (
          <>
            <div className="collectionTop reveal3">
              <span className="kicker">Motorverse collection</span>
              <h1>{pages[page]}</h1>
              {page === "studio" ? (
                <p>
                  Pick a vehicle to try paint, rims, upholstery and accessories.
                </p>
              ) : (
                <p>Find a model, compare prices and choose your finish.</p>
              )}
            </div>
            <section id="fleet">
              <div className="spread fleetTop">
                <h2>Browse models</h2>
                <label className="location">
                  <MapPin size={16} />
                  <select
                    aria-label="City"
                    value={city}
                    onChange={(e) => choose(e.target.value)}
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
                    if (!e.currentTarget.contains(e.relatedTarget))
                      Suggest(false);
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
                            navTo(vehiclePath(v.id, page === "studio"));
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
                    else if (f === "Saved") F(f);
                    else if (f === sectionKind) F(f);
                    else
                      navTo(
                        (f === "Cars"
                          ? "/cars"
                          : f === "Bikes"
                            ? "/motorcycles"
                            : "/vehicles") +
                          "?" +
                          new URLSearchParams({
                            q: search,
                            brand: make,
                            sort,
                            stock: stock ? "1" : "0",
                            city,
                          }),
                      );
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
                  filter !== sectionKind ||
                  sort !== "Featured") && (
                  <button className="link" onClick={clearFilters}>
                    Clear all
                  </button>
                )}
              </div>
              <div className="grid">
                {shown.map((v) => (
                  <article className="card" key={v.id}>
                    <button
                      className="cardtop"
                      onClick={() =>
                        navTo(vehiclePath(v.id, page === "studio"))
                      }
                    >
                      <Photo id={v.id} />
                      <span
                        className={"availability " + (!v.qty ? "empty" : "")}
                      >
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
                        fill={
                          data.favorites.includes(v.id) ? "#ff6700" : "none"
                        }
                      />
                    </button>
                    <div className="spread">
                      <button className="link" onClick={() => open(initial(v))}>
                        Customize
                      </button>
                      <button
                        onClick={() =>
                          !compare.includes(v.id) && compare.length >= 4
                            ? T("Compare up to four models.")
                            : Compare(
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
                  <button
                    className="primary"
                    onClick={() => navTo("/compare?ids=" + compare.join(","))}
                  >
                    Compare ({compare.length})
                  </button>
                  <button onClick={() => Compare([])}>Clear</button>
                </div>
              )}
            </section>
          </>
        )}
        {!listing && !screen && !authPage && <Content {...ctx} />}
        {(authPage || protectedPage) && (
          <section className="accessPage">
            <div className="accessArt">
              <div className="kicker">Motorverse</div>
              <h2>
                Keep your
                <br />
                builds together.
              </h2>
            </div>
            <div className="accessForm">
              <h1>
                {user ? "Your account" : accountMode ? "Sign up" : "Log in"}
              </h1>
              {user ? (
                <>
                  <p>
                    {user[0]} · {user[1]}
                  </p>
                  <a className="mainAction" href="/garage">
                    Open garage
                  </a>
                  <button onClick={() => authOpen("Account")}>
                    Account options
                  </button>
                </>
              ) : (
                <>
                  <p>Save configurations, request a quote and track visits.</p>
                  <AccountForm
                    key={String(accountMode)}
                    register={accountMode}
                    hosted={data.hosted}
                    connected={data.connected}
                    registered={data.registered}
                    signIn={data.signIn}
                    busy={busy}
                    toggle={() => {
                      AE("");
                      if (authPage)
                        location.assign(
                          (accountMode ? "/login" : "/signup") +
                            location.search,
                        );
                      else mode(!accountMode);
                    }}
                    submit={login}
                  />
                  {authError && <p role="alert">{authError}</p>}
                  {!data.hosted && data.mail && !accountMode && (
                    <a href="/recovery">Forgot your password?</a>
                  )}
                </>
              )}
              {data.demo && (!data.hosted || data.connected) && (
                <button
                  className="demoLink"
                  onClick={() => authOpen("Demo roles")}
                >
                  Explore demo roles
                </button>
              )}
            </div>
          </section>
        )}
        {screen && !protectedPage && (
          <section className="screen3">
            {screen === "Studio" && build && vehicle && (
              <div className="studio">
                <div className="stage">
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
                        split(null);

                        Details("Paint");
                        O(false);
                      }}
                    >
                      <Sparkles size={17} /> Design assistant
                    </button>
                  </div>
                  <div className="imageStage">
                    <Finish
                      b={display!}
                      focus={slide == null ? details : "Paint"}
                    />
                    {slide != null && (
                      <>
                        <div
                          className="splitShot"
                          style={{
                            clipPath: "inset(0 " + (100 - slide) + "% 0 0)",
                          }}
                        >
                          <Finish b={initial(vehicle)} />
                        </div>
                        <div
                          className="divider3"
                          style={{ left: slide + "%" }}
                        />
                        <input
                          className="slider3"
                          aria-label="Before and after"
                          type="range"
                          value={slide}
                          min="0"
                          max="100"
                          onChange={(e) => split(+e.target.value)}
                        />
                      </>
                    )}
                  </div>
                  {slide != null ? (
                    <p className="finishLabel">
                      Original · Drag to compare · Custom
                    </p>
                  ) : (
                    <FinishLabel b={display!} focus={details} />
                  )}
                  <div className="stagefoot">
                    <small>
                      Illustrative preview · Seats and accessories shown as
                      examples
                    </small>
                    <a className="pill" href={vehiclePath(vehicle.id)}>
                      Vehicle details
                    </a>
                    {details !== "Paint" && (
                      <button className="pill" onClick={() => Details("Paint")}>
                        Exterior
                      </button>
                    )}
                    <button
                      className="pill"
                      onClick={() => {
                        split(slide == null ? 50 : null);
                        O(false);
                      }}
                    >
                      {slide == null ? "Compare finish" : "End comparison"}
                    </button>
                    <button
                      onClick={() => {
                        split(null);
                        O(!original);
                      }}
                    >
                      {original ? "Show custom" : "View original"}
                    </button>
                  </div>
                </div>
                <aside>
                  <div className="spread">
                    <h2>
                      {tab === "Designer" ? "Design assistant" : "Customize"}
                    </h2>
                    <button onClick={() => open(initial(vehicle))}>
                      Reset
                    </button>
                  </div>
                  <Options
                    list={["Paint", "Wheels", "Seat", "Extras"]}
                    value={tab}
                    select={(s) => {
                      Tab(s);
                      split(null);
                      Details(s);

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
                                  Math.abs(
                                    idea.budget - idea.total + idea.price,
                                  ),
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
                        Save to garage
                      </button>
                      <button
                        className="pill"
                        onClick={() =>
                          navigator.clipboard
                            .writeText(location.href)
                            .then(() => T("Configuration link copied"))
                            .catch(() =>
                              T("Copy the URL from your address bar."),
                            )
                        }
                      >
                        Copy configuration link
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
                  <a className="pill" href="/vehicles">
                    Browse vehicles
                  </a>
                  {data.mail && !data.verified && (
                    <a className="pill" href="/verify">
                      Verify email
                    </a>
                  )}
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
                              confirm(
                                "Delete build and disable its shared pass?",
                              )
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
                <h2>Favourites</h2>
                <div className="row wrap3">
                  {vehicles
                    .filter((v) => data.favorites.includes(v.id))
                    .map((v) => (
                      <a className="pill" key={v.id} href={vehiclePath(v.id)}>
                        {v.name}
                      </a>
                    ))}
                  {!data.favorites.length && (
                    <p>Tap a heart in the collection to save a vehicle.</p>
                  )}
                </div>
                <h2>Requests</h2>
                {!data.orders.length && <p>No requests yet.</p>}
                {data.orders.map((o) => (
                  <div className="box" key={o.ticket}>
                    <b>
                      {o.name} · {o.kind} {o.day} {o.slot} · {o.status}
                    </b>
                    <p>
                      {o.city} · {o.ticket} · {money(o.amount)} · {o.note}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {screen === "Garage" && (
              <div className="workspace">
                <Inbox {...ctx} review={false} staff={false} />
              </div>
            )}
            {screen === "Portal" && staff && (
              <div className="workspace">
                <div className="spread">
                  <h2>{user[1]} portal</h2>
                  <button
                    className="pill"
                    onClick={() => M("Scan dealer pass")}
                  >
                    <ScanLine /> Scan dealer pass
                  </button>
                </div>
                <div className="spread">
                  <Options
                    list={[
                      "Requests",
                      "Inventory",
                      "Enquiries",
                      "Reviews",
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
                          {order.owner} · {order.city} · {order.kind}{" "}
                          {order.day} {order.slot}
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
                {["Enquiries", "Reviews"].includes(section) && (
                  <Inbox {...ctx} staff review={section === "Reviews"} />
                )}
                {section === "Inventory" && (
                  <label>
                    City
                    <select
                      value={city}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {data.cities.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                )}
                {section === "Inventory" &&
                  vehicles.map((v) => (
                    <form
                      key={v.city + v.id}
                      className="box spread"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        run(async () => {
                          await api("stock", {
                            ...v,
                            ...Object.fromEntries(f),
                          });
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
      </main>
      <Foot staff={!!staff} />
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
            {modal === "Account" && (
              <>
                <p>{user?.join(" · ")}</p>
                <a className="pill" href="/garage">
                  My garage
                </a>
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
            {modal === "Request" && price && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fields = new FormData(e.currentTarget);
                  const day = fields.get("day") || "",
                    slot = fields.get("slot") || "";
                  run(async () => {
                    const key = await api<string>("request", {
                      ...build,
                      kind,
                      day,
                      slot,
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
                    <input
                      required
                      name="day"
                      type="date"
                      min={appointmentDay(1)}
                      max={appointmentDay(90)}
                    />
                  </label>
                )}
                {kind === "Test drive" && (
                  <label>
                    Time
                    <select required name="slot">
                      {slots.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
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
                <button className="pill" onClick={() => window.print()}>
                  Print or save PDF
                </button>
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
