"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  CarFront,
  CalendarDays,
  Compass,
  Clock3,
  Filter,
  MapPin,
  LocateFixed,
  Search,
  Star,
  Plus,
  Minus,
  Mail,
  Phone,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Hero, Tour } from "./Experience";
import {
  pages,
  topics,
  carName,
  vehiclePath,
  money,
  slots,
  appointmentDay,
} from "./routes";
import { api, initial, type Context, type Review, type Vehicle } from "./core";
import catalog from "./catalog.json";
import network from "./network.json";
import { Finish } from "./Finish";

const query = (s: string) =>
  typeof window === "undefined"
    ? ""
    : new URLSearchParams(location.search).get(s) || "";
const examples: Review[] = [
  {
    key: "ex1",
    name: "Arjun M.",
    city: "Mumbai",
    model: 5,
    rating: 5,
    text: "I was set on black wheels until I saw the bronze next to the blue paint. I saved both versions and took them to my appointment.",
    sample: true,
    status: "Published",
  },
  {
    key: "ex2",
    name: "Kavya R.",
    city: "Bengaluru",
    model: 12,
    rating: 4,
    text: "I could see how much each change added to the price. I kept the new seat and put the rest of my budget towards a helmet.",
    sample: true,
    status: "Published",
  },
  {
    key: "ex3",
    name: "Kabir S.",
    city: "Lucknow",
    model: 9,
    rating: 5,
    text: "I compared the Thar with a couple of compact SUVs on my phone. Picking the two I wanted to see in person took one evening.",
    sample: true,
    status: "Published",
  },
];
export const services = [
  [
    "Vehicle advice",
    "Shortlist a car or motorcycle",
    "Tell us what you carry, where you drive and what you want to spend. We’ll help you make a short list for a test drive.",
  ],
  [
    "Customization",
    "Paint, wheels and trim",
    "Try finishes in the studio. Save your build and bring its pass to discuss materials, compatibility and fit.",
  ],
  [
    "Paint protection",
    "Detailing and paint protection",
    "Ask for a surface inspection, a ceramic coating estimate or a film coverage plan for high-wear areas.",
  ],
  [
    "Finance",
    "Finance and exchanges",
    "Explore a monthly payment estimate or ask for an exchange evaluation. Final terms depend on a lender and inspection.",
  ],
  [
    "Insurance",
    "Insurance enquiries",
    "Ask which details a quote needs and request a comparison of policies and optional cover.",
  ],
  [
    "Home delivery",
    "Delivery and handover",
    "Check whether a local team can arrange collection or delivery for your PIN code and preferred date.",
  ],
  [
    "After-sales service",
    "Service and ownership",
    "Ask about routine service, part availability, maintenance scheduling or the warranty for your exact variant.",
  ],
];
const brandStory =
  "Motorverse started with a question. Why should you have to visit a showroom to see how a car or motorcycle would look in your colours?";
function Sections({
  items,
  links = false,
}: {
  items: string[][];
  links?: boolean;
}) {
  return (
    <div className="accordions">
      {items.map(([code, name, copy], i) => (
        <details key={name} open={links && i === 0}>
          <summary>
            {name}
            <Plus className="expand" />
            <Minus className="fold" />
          </summary>
          <p>{copy}</p>
          {links && (
            <a
              className="flatlink"
              href={"/contact?topic=" + encodeURIComponent(code)}
            >
              Enquire about {code.toLowerCase()}
            </a>
          )}
        </details>
      ))}
    </div>
  );
}
function Heading({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body: string;
}) {
  return (
    <div className="title3 reveal3">
      <span className="kicker">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{body}</p>
    </div>
  );
}
function Feature({
  img,
  title,
  tag,
  children,
  flip = false,
}: {
  img: number;
  title: string;
  tag: string;
  children: ReactNode;
  flip?: boolean;
}) {
  return (
    <section className={"feature3 " + (flip ? "reverse" : "")}>
      <div
        role="img"
        aria-label={
          [
            "Silver sports coupe on the road",
            "Orange sport motorcycle",
            "Sketching an original car design",
            "Showroom at dusk",
          ][img]
        }
        className={"editor edi" + img}
      />
      <div>
        <span className="kicker">{tag}</span>
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}
function Voices({
  data,
  compact = false,
  model = -1,
}: {
  data: Context["data"];
  compact?: boolean;
  model?: number;
}) {
  const [offset, turn] = useState(0),
    [min, set] = useState(0);
  const reviews = [
    ...data.feedback.filter((r) => r.status === "Published"),
    ...examples,
  ].filter((r) => (model < 0 || r.model === model) && r.rating >= min);
  const n = reviews.length;
  return (
    <div className="voices">
      <div className="spread">
        <div>
          <span className="kicker">Owner stories</span>
          <h2>{model < 0 ? "From the driver’s seat" : "Model reviews"}</h2>
        </div>
        {compact && (
          <div className="roundControls">
            <button
              aria-label="Previous review"
              onClick={() => turn((offset + n - 1) % n)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next review"
              onClick={() => turn((offset + 1) % n)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
        {!compact && model < 0 && (
          <select
            aria-label="Minimum rating"
            value={min}
            onChange={(e) => set(+e.target.value)}
          >
            <option value={0}>All ratings</option>
            <option value={4}>4 stars and up</option>
            <option value={5}>5 stars</option>
          </select>
        )}
      </div>
      <div className="reviewGrid">
        {(compact
          ? [...reviews.slice(offset), ...reviews.slice(0, offset)].slice(0, 3)
          : reviews
        ).map((r) => (
          <article key={r.key} className="review3">
            <div className="spread">
              <span
                aria-label={r.rating + " out of 5 stars"}
                className="stars3"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    size={17}
                    key={n}
                    fill={n <= r.rating ? "currentColor" : "none"}
                  />
                ))}
              </span>
              <small>{r.sample ? "Sample review" : "Community review"}</small>
            </div>
            <blockquote>“{r.text}”</blockquote>
            <strong>
              {r.name} · {r.city}
            </strong>
            <a href={vehiclePath(r.model)}>{carName(r.model)}</a>
          </article>
        ))}
      </div>
      {!n && <p>No reviews here yet.</p>}
      {(compact || model >= 0) && (
        <a
          className="minorAction"
          href={model >= 0 ? "/reviews?model=" + model + "#write" : "/reviews"}
        >
          {model >= 0 ? "Write a review" : "All reviews"}
        </a>
      )}
    </div>
  );
}
function Home(c: Context) {
  return (
    <>
      <Hero replay={c.replay} />
      <div className="wrap3">
        <Feature
          tag="About Motorverse"
          title="From first sketch to showroom."
          img={2}
          flip
        >
          <p>{brandStory}</p>
          <p>
            We bring cars and motorcycles into one design studio. Compare
            models, try a finish and take the exact choices you made to a
            showroom with a single saved pass.
          </p>
          <a className="minorAction" href="/about">
            Our story
          </a>
        </Feature>
      </div>
      <Tour />
      <div className="wrap3">
        <section className="block3">
          <div className="spread">
            <div>
              <span className="kicker">The collection</span>
              <h2>Two ways to move.</h2>
            </div>
            <a className="flatlink" href="/concierge">
              Find my vehicle
            </a>
          </div>
          <div className="split3">
            {["Cars", "Motorcycles"].map((n, i) => (
              <a
                className="category3"
                key={n}
                href={i ? "/motorcycles" : "/cars"}
              >
                <div className={"editor edi" + i} />
                <div>
                  <h3>{n}</h3>
                  <span>Explore 12 models</span>
                </div>
              </a>
            ))}
          </div>
        </section>
        <section className="serviceBand">
          <div>
            <span className="kicker">Our services</span>
            <h2>Make it yours.</h2>
            <a href="/services" className="minorAction">
              Explore services
            </a>
          </div>
          <Sections items={services.slice(0, 4)} links />
        </section>
        <Voices data={c.data} compact />
        <Feature tag="Across India" title="Plan a visit." img={3}>
          <p>
            Browse {network.length} example locations across six regions, check
            model availability and request a time to drive or ride.
          </p>
          <div className="row wrapBtns">
            <a className="mainAction" href="/showrooms">
              Find a showroom
            </a>
            <a className="flatlink" href="/test-drive">
              Book a test drive
            </a>
          </div>
        </Feature>
      </div>
    </>
  );
}
function Network(c: Context) {
  const [filter, F] = useState(""),
    [region, R] = useState("All regions"),
    [here, locate] = useState<number[]>(),
    [notice, notify] = useState("");
  const point = network.find((n) => n[0] === c.city) || network[0];
  function distance(p: (string | number)[], from: number[]) {
    const rad = Math.PI / 180,
      lat = +p[3],
      lon = +p[4],
      a =
        Math.sin((rad * (lat - from[0])) / 2) ** 2 +
        Math.cos(rad * lat) *
          Math.cos(rad * from[0]) *
          Math.sin((rad * (lon - from[1])) / 2) ** 2;
    return Math.round(12742 * Math.asin(Math.sqrt(a)));
  }
  const matches = network
    .filter((n) => {
      const t = filter
        .toLowerCase()
        .trim()
        .replaceAll("bangalore", "bengaluru")
        .replaceAll("gurgaon", "gurugram")
        .replaceAll("bombay", "mumbai")
        .replaceAll("new delhi", "delhi");
      return (
        (region === "All regions" || n[5] === region) &&
        (/^\d+$/.test(t)
          ? t.length <= 6 && String(n[2]).startsWith(t.slice(0, 3))
          : n.slice(0, 2).join(" ").toLowerCase().includes(t))
      );
    })
    .sort((a, b) => (here ? distance(a, here) - distance(b, here) : 0));
  const geo = () => {
    notify("Finding your nearest sample location…");
    if (!navigator.geolocation) {
      notify("Location is unavailable. Search for your city.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = [p.coords.latitude, p.coords.longitude];
        locate(pos);
        R("All regions");
        F("");
        c.choose(
          String(
            [...network].sort(
              (a, b) => distance(a, pos) - distance(b, pos),
            )[0][0],
          ),
        );
        notify(
          "Approximate distance to each city centre. Your position stays on this device.",
        );
      },
      () => notify("Location unavailable. Search by city or PIN instead."),
      { timeout: 10000 },
    );
  };
  const [display, map] = useState(false);
  return (
    <>
      <Heading
        eyebrow="Pan-India network"
        title="Find a showroom"
        body="Explore our demonstration network in 27 cities. PIN matches use the first three digits. Map pins show city centres. Physical dealer addresses are unconfirmed."
      />
      <div className="networkFilters">
        <label>
          <Search size={19} />
          <input
            type="search"
            placeholder="City, state or PIN code"
            aria-label="Search locations"
            value={filter}
            onChange={(e) => F(e.target.value)}
          />
        </label>
        <select
          aria-label="Region"
          value={region}
          onChange={(e) => R(e.target.value)}
        >
          {["All regions", ...new Set(network.map((n) => String(n[5])))].map(
            (r) => (
              <option key={r}>{r}</option>
            ),
          )}
        </select>
        <button className="minorAction" onClick={geo}>
          <LocateFixed size={18} />
          Near me
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
      <div className="networkGrid">
        <div className="places">
          <small>{matches.length} sample service areas</small>
          {matches.map((n) => (
            <button
              key={n[0]}
              aria-pressed={c.city === n[0]}
              onClick={() => c.choose(String(n[0]))}
            >
              <MapPin />
              <span>
                <b>{n[0]}</b>
                <small>
                  {n[1]} · {n[2]}xxx{" "}
                  {here ? " · " + distance(n, here) + " km" : ""}
                </small>
              </span>
              {n[0] === c.city && <Check size={18} />}
            </button>
          ))}
          {!matches.length && (
            <p>
              No demo branch in this area.{" "}
              <a href="/contact">Ask about delivery</a>
            </p>
          )}
        </div>
        <article className="branch3">
          {display ? (
            <iframe
              loading="lazy"
              key={c.city}
              title={c.city + " map"}
              referrerPolicy="no-referrer"
              src={
                "https://www.openstreetmap.org/export/embed.html?bbox=" +
                [
                  +point[4] - 0.14,
                  +point[3] - 0.075,
                  +point[4] + 0.14,
                  +point[3] + 0.075,
                ].join("%2C") +
                "&layer=mapnik&marker=" +
                point[3] +
                "%2C" +
                point[4]
              }
            />
          ) : (
            <div className="editor edi3" />
          )}
          <div>
            <span className="kicker">Selected city · Demo</span>
            <h2>{c.city}</h2>
            <p>Mon–Sat · 10 AM to 7 PM IST · Closed Sunday</p>
            <p>Test drives, design consultations and service enquiries.</p>
            <div className="row wrapBtns">
              <button className="flatlink" onClick={() => map(!display)}>
                {display ? "Show image" : "Load city map"}
              </button>
              <a
                target="_blank"
                rel="noopener noreferrer"
                className="flatlink"
                href={
                  "https://www.google.com/maps/search/?api=1&query=" +
                  point[3] +
                  "," +
                  point[4]
                }
              >
                View city in Maps
              </a>
            </div>
            <div className="row wrapBtns">
              <a
                className="mainAction"
                href={"/test-drive?city=" + encodeURIComponent(c.city)}
              >
                Book a visit
              </a>
              <a
                className="minorAction"
                href={"/vehicles?city=" + encodeURIComponent(c.city)}
              >
                See vehicles
              </a>
            </div>
          </div>
        </article>
      </div>
    </>
  );
}
function City({ c }: { c: Context }) {
  return (
    <label>
      City
      <select
        name="city"
        value={c.city}
        onChange={(e) => c.choose(e.target.value)}
      >
        {c.data.cities.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
function SelectModel({
  id,
  pick,
  allowed,
}: {
  id: number;
  pick: (i: number) => void;
  allowed?: number[];
}) {
  return (
    <label>
      Vehicle
      <select name="model" value={id} onChange={(e) => pick(+e.target.value)}>
        {catalog.map(
          (_, i) =>
            (!allowed || allowed.includes(i)) && (
              <option key={i} value={i}>
                {carName(i)}
              </option>
            ),
        )}
      </select>
    </label>
  );
}
function Forms(c: Context) {
  const review = c.page === "reviews",
    drive = c.page === "test-drive",
    news = c.page === "subscriptions";
  const ix = Number(query("model")),
    [id, pick] = useState(query("model") && catalog[ix] ? ix : 4);
  const [ack, A] = useState(""),
    [err, E] = useState(""),
    [posting, busy] = useState(false);
  const v = c.data.vehicles.find((t) => t.id === id && t.city === c.city)!;
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    E("");
    if ((review || drive) && !c.data.user) {
      c.signin();
      return;
    }
    busy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (drive) {
        let ref = await api<string>("request", {
          ...initial(v),
          ...data,
          kind: "Test drive",
        });
        A(
          "Your test drive request " +
            ref +
            " is in My garage. A time is confirmed only after dealer review.",
        );
      } else if (review) {
        await api("feedback", { ...data, model: id, rating: +data.rating });
        A("Thank you. Your review is waiting for moderation.");
      } else {
        const r = await api<{ key: string; sent: boolean }>(
          "contact",
          news
            ? {
                ...data,
                city: c.city,
                topic: "Newsletter",
                name: "Subscriber",
                text: "I would like to receive the Motorverse newsletter.",
              }
            : data,
        );
        A(
          (news ? "Subscription request" : "Enquiry") +
            " saved as " +
            r.key +
            ". " +
            (r.sent
              ? "The team has been notified by email."
              : "Saved in the showroom inbox. External email is off."),
        );
      }
      await c.refresh();
    } catch (x) {
      E((x as Error).message);
    } finally {
      busy(false);
    }
  }
  const subject = topics.includes(query("topic"))
    ? query("topic")
    : "Vehicle advice";
  return (
    <>
      <Heading
        eyebrow={
          drive ? "Experience" : review ? "Community" : "Motorverse support"
        }
        title={pages[c.page]}
        body={
          review
            ? "Read community reviews and add your own. Sample stories are fictional."
            : drive
              ? "Pick a vehicle, a city and a preferred time for your visit. All requests in this demo are simulated."
              : news
                ? "Register your interest in new models and studio updates."
                : "Ask about a build, a service or an upcoming visit. Keep the reference to follow up."
        }
      />
      {review && <Voices data={c.data} />}
      <div className="forms3" id="write">
        <div>
          {drive ? (
            <>
              <Finish b={initial(v)} />
              <h2>{v.name}</h2>
              <p>
                {c.city} · {v.qty ? "In stock" : "Out of stock"} ·{" "}
                {money(v.price)}
              </p>
              <a className="flatlink" href={vehiclePath(id)}>
                View details
              </a>
            </>
          ) : review ? (
            <>
              <span className="kicker">Your experience</span>
              <h2>Write a review</h2>
              <p>
                Use a display name. Leave addresses, phone numbers and private
                details out of your review.
              </p>
            </>
          ) : (
            <>
              <div className={"editor " + (news ? "edi0" : "edi3")} />
              <h2>{news ? "Studio notes" : "Contact the team"}</h2>
              {!news && (
                <>
                  <p>
                    Sample service hours · Monday to Saturday, 10 AM to 7 PM IST
                  </p>
                  {c.data.businessEmail ? (
                    <a href={"mailto:" + c.data.businessEmail}>
                      <Mail size={17} />
                      {c.data.businessEmail}
                    </a>
                  ) : (
                    <p>
                      <Mail size={16} /> In-app enquiries only. No public email
                      configured.
                    </p>
                  )}
                  {c.data.businessPhone && (
                    <div className="row">
                      <a href={"tel:" + c.data.businessPhone}>
                        <Phone size={17} />
                        {c.data.businessPhone}
                      </a>
                      <a
                        href={
                          "https://wa.me/" +
                          c.data.businessPhone.replace(/\D/g, "")
                        }
                      >
                        WhatsApp
                      </a>
                    </div>
                  )}
                  <a href="/showrooms" className="flatlink">
                    Find your nearest city
                  </a>
                </>
              )}
            </>
          )}
        </div>
        {ack ? (
          <section role="status" className="panel3">
            <Check size={36} />
            <h2>Request received</h2>
            <p>{ack}</p>
            {c.data.user && (
              <a href="/garage" className="minorAction">
                My garage
              </a>
            )}
            <button onClick={() => A("")}>Start another</button>
          </section>
        ) : (
          <form className="panel3" onSubmit={send}>
            {!news && (drive || review) && <SelectModel id={id} pick={pick} />}
            {!drive && !news && (
              <label>
                {review ? "Display name" : "Name"}
                <input
                  name="name"
                  autoComplete={review ? "nickname" : "name"}
                  placeholder={review ? "First name or nickname" : "Your name"}
                  required
                  minLength={2}
                  maxLength={45}
                />
              </label>
            )}
            {!drive && !review && (
              <label>
                Email address
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={150}
                  placeholder="you@example.com"
                />
              </label>
            )}
            {!news && <City c={c} />}
            {drive ? (
              <>
                <label>
                  Preferred day
                  <input
                    type="date"
                    name="day"
                    required
                    min={appointmentDay(1)}
                    max={appointmentDay(90)}
                  />
                </label>
                <label>
                  Preferred time (IST)
                  <select name="slot">
                    {slots.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              !news && (
                <>
                  {review ? (
                    <label>
                      Rating
                      <select name="rating">
                        {[5, 4, 3, 2, 1].map((s) => (
                          <option value={s} key={s}>
                            {s} / 5
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label>
                      Topic
                      <select name="topic" defaultValue={subject}>
                        {topics.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label>
                    {review ? "Your review" : "Message"}
                    <textarea
                      name="text"
                      required
                      minLength={review ? 12 : 5}
                      maxLength={review ? 600 : 1500}
                      rows={4}
                      placeholder={
                        review
                          ? "What did you like? What could be better?"
                          : "How can we help?"
                      }
                    />
                  </label>
                </>
              )
            )}
            {err && <p role="alert">{err}</p>}
            <button
              className="mainAction"
              disabled={posting || (drive && !v.qty)}
            >
              {posting
                ? "Saving…"
                : drive
                  ? "Request test drive"
                  : news
                    ? "Request updates"
                    : review
                      ? "Submit review"
                      : "Send enquiry"}
            </button>
            <small>
              {(drive || review) && !c.data.user ? "Sign in to submit. " : ""}
              Use fictional contact details in this demo.{" "}
              <a href="/privacy">Privacy</a>
            </small>
          </form>
        )}
      </div>
    </>
  );
}
export function Inbox(c: Context & { review: boolean; staff: boolean }) {
  const { data, staff, review } = c;
  async function update(key: string, status: string) {
    try {
      await api("moderate/" + key, { status });
      await c.refresh();
    } catch (e) {
      c.notify((e as Error).message);
    }
  }
  return (
    <div className="inbox3">
      <h2>{review ? "Reviews" : "Enquiries"}</h2>
      {review
        ? data.feedback.map((r) => (
            <article key={r.key} className="box">
              <b>
                {carName(r.model)} · {r.name} · {r.rating} / 5 · {r.status}
              </b>
              <p>{r.text}</p>
              <div className="row">
                {["Published", "Hidden"].map((s) => (
                  <button
                    className="pill"
                    key={s}
                    onClick={() => update(r.key, s)}
                  >
                    {s === "Published" ? "Publish" : "Hide"}
                  </button>
                ))}
              </div>
            </article>
          ))
        : data.messages.map((m) => (
            <article key={m.key} className="box">
              <b>
                {m.topic} · {m.key} · {m.status}
              </b>
              <p>
                {m.name} · {m.city} · {m.email}
              </p>
              <p>{m.text}</p>
              {staff && (
                <div className="row">
                  <a
                    href={
                      "mailto:" +
                      encodeURIComponent(m.email) +
                      "?subject=" +
                      encodeURIComponent("Motorverse " + m.key)
                    }
                  >
                    Reply by email
                  </a>
                  <button
                    className="pill"
                    onClick={() =>
                      update(m.key, m.status === "Open" ? "Closed" : "Open")
                    }
                  >
                    {m.status === "Open" ? "Close enquiry" : "Reopen"}
                  </button>
                </div>
              )}
            </article>
          ))}
      {!(review ? data.feedback : data.messages).length && (
        <p>No {review ? "reviews" : "enquiries"} yet.</p>
      )}
    </div>
  );
}
function Detail(c: Context) {
  const v = c.data.vehicles.find((t) => t.id === c.model && t.city === c.city)!;
  const [paint, select] = useState(v.paint),
    [focus, set] = useState("Paint");
  const [percent, deposit] = useState(20),
    [months, duration] = useState(48),
    [rate, interest] = useState(9),
    [charges, fees] = useState(0);
  const base = v.price + charges,
    principal = base * (1 - percent / 100),
    monthly = rate / 1200,
    payment = monthly
      ? (principal * monthly) / (1 - (1 + monthly) ** -months)
      : principal / months;
  const [fuel, ...spec] = v.spec.split(" · ");
  return (
    <>
      <div className="detail3 reveal3">
        <section>
          <a
            className="flatlink"
            href={v.kind === "Cars" ? "/cars" : "/motorcycles"}
          >
            All {v.kind.toLowerCase()}
          </a>
          <div className="detailPic">
            <Finish b={{ ...initial(v), paint }} focus={focus} />
          </div>
          <div className="row wrapBtns">
            {["Paint", "Wheels", "Seat"].map((f) => (
              <button
                key={f}
                className={"pill " + (focus === f ? "selected3" : "")}
                onClick={() => set(f)}
              >
                {f === "Paint" ? "Exterior" : f}
              </button>
            ))}
          </div>
          <small>Illustrative model · Seating shown as a sample detail</small>
        </section>
        <article>
          <span className="kicker">
            {v.kind} · {v.qty ? "In stock" : "Out of stock"}
          </span>
          <h1>{v.name}</h1>
          <p>{v.spec}</p>
          <h2>{money(v.price)}</h2>
          <small>Sample base price · Before fees and customizations</small>
          <City c={c} />
          <p>
            {v.qty} available in {v.city}
          </p>
          <label>
            Preview colour
            <select
              value={paint}
              onChange={(e) => {
                select(e.target.value);
                set("Paint");
              }}
            >
              {c.data.colors.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <div className="row wrapBtns">
            <a
              className="mainAction"
              href={
                vehiclePath(v.id, true) +
                "?paint=" +
                encodeURIComponent(paint) +
                "&city=" +
                encodeURIComponent(v.city)
              }
            >
              Customize
            </a>
            <a className="minorAction" href={"/test-drive?model=" + v.id}>
              Book a test drive
            </a>
          </div>
          <div className="row wrapBtns">
            <a className="flatlink" href={"/compare?ids=" + v.id}>
              Compare
            </a>
            <button className="flatlink" onClick={() => window.print()}>
              Print details
            </button>
          </div>
        </article>
      </div>
      <div className="split3 spec3">
        <article>
          <span className="kicker">Model overview</span>
          <h2>Specifications</h2>
          {[
            ["Make", String(catalog[v.id][0])],
            ["Model", String(catalog[v.id][1])],
            ["Type", v.kind === "Cars" ? "Car" : "Motorcycle"],
            ["Power source", fuel],
            ["Configuration", spec.join(" · ")],
            ["Standard colour", v.paint],
            ["Seat options", c.data.trim.join(", ")],
            ["Wheel finishes", c.data.rims.join(", ")],
          ].map(([n, d]) => (
            <div key={n} className="spread">
              <span>{n}</span>
              <b>{d}</b>
            </div>
          ))}
          <p>
            Ask about exact variant, safety equipment, warranty and maintenance
            before choosing.
          </p>
          <a className="flatlink" href="/contact">
            Request a specification sheet
          </a>
        </article>
        <article className="panel3">
          <h2>Price &amp; EMI</h2>
          <label>
            Registration, insurance and fees (₹)
            <input
              type="number"
              min={0}
              max={99999999}
              value={charges || ""}
              placeholder="Enter your estimate"
              onChange={(e) =>
                fees(Math.min(99999999, Math.max(0, +e.target.value)))
              }
            />
          </label>
          <label>
            Down payment · {percent}%
            <input
              type="range"
              min={0}
              max={100}
              value={percent}
              onChange={(e) => deposit(+e.target.value)}
            />
          </label>
          <label>
            Annual rate · {rate}%
            <input
              type="range"
              min={0}
              max={25}
              step={0.25}
              value={rate}
              onChange={(e) => interest(+e.target.value)}
            />
          </label>
          <label>
            Term · {months} months
            <input
              type="range"
              min={12}
              max={84}
              step={12}
              value={months}
              onChange={(e) => duration(+e.target.value)}
            />
          </label>
          <p>Estimated on-road total · {money(base)}</p>
          <h3>{money(payment)} / month</h3>
          <small>
            Illustration using the base model and your inputs. Actual costs and
            lending terms vary.
          </small>
          <a className="flatlink" href="/contact?topic=Finance">
            Finance enquiry
          </a>
        </article>
      </div>
      <Voices data={c.data} model={v.id} />
    </>
  );
}
function Pick(c: Context) {
  const [ids, pick] = useState<number[]>(() => {
    let ids = [
      ...new Set(
        query("ids")
          .split(",")
          .filter(Boolean)
          .map(Number)
          .filter((i) => catalog[i]),
      ),
    ].slice(0, 4);
    return ids.length ? ids : [4, 5];
  });
  const [kind, filter] = useState("Cars"),
    [amount, limit] = useState(""),
    [purpose, set] = useState("Any"),
    [phrase, ask] = useState("");
  const list = c.data.vehicles.filter((v) => v.city === c.city);
  if (c.page === "compare")
    return (
      <>
        <Heading
          eyebrow="Side by side"
          title="Compare vehicles"
          body="Select up to four models to compare specifications, price and availability in the same city."
        />
        <div className="row wrapBtns">
          <City c={c} />
          {ids.length < 4 && (
            <button
              className="minorAction"
              onClick={() =>
                pick([...ids, catalog.findIndex((_, i) => !ids.includes(i))])
              }
            >
              Add vehicle
            </button>
          )}
        </div>
        <div className="compGrid">
          {ids.map((id, i) => {
            const v = list.find((v) => v.id === id)!;
            return (
              <article className="panel3" key={id}>
                <SelectModel
                  id={id}
                  allowed={list
                    .filter((t) => t.id === id || !ids.includes(t.id))
                    .map((t) => t.id)}
                  pick={(j) => pick(ids.map((x) => (x === id ? j : x)))}
                />
                <Finish thumb b={initial(v)} />
                <h3>{money(v.price)}</h3>
                <p>{v.spec}</p>
                <p>
                  {v.paint} · {v.qty} in stock
                </p>
                <a className="mainAction" href={vehiclePath(id)}>
                  Details
                </a>
                {ids.length > 1 && (
                  <button onClick={() => pick(ids.filter((x) => x !== id))}>
                    Remove
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </>
    );
  function search() {
    const q = phrase.toLowerCase().replaceAll(",", "");
    const value = q.match(/([\d.]+)\s*(lakh|lac|crore|k)?/);
    limit(
      value
        ? String(
            +value[1] *
              (value[2] === "crore"
                ? 1e7
                : value[2] === "k"
                  ? 1000
                  : value[2]
                    ? 1e5
                    : 1),
          )
        : "",
    );
    filter(/bike|motorcycle|ride|scooter/.test(q) ? "Bikes" : "Cars");
    set(
      /electric|\bev\b/.test(q)
        ? "Electric"
        : /suv|family|off.road/.test(q)
          ? "SUV"
          : /sport|track/.test(q)
            ? "Sport"
            : /diesel/.test(q)
              ? "Diesel"
              : "Any",
    );
  }
  const choices = list
    .filter(
      (v) =>
        v.qty &&
        v.kind === kind &&
        (!+amount || +amount >= v.price) &&
        (purpose === "Any" ||
          v.spec.toLowerCase().includes(purpose.toLowerCase())),
    )
    .sort((a, b) => a.price - b.price);
  return (
    <>
      <Heading
        eyebrow="Vehicle finder"
        title="Find your match"
        body="Tell us what you’re looking for or set the filters yourself. Local keyword matching checks the current collection."
      />
      <form
        className="panel3"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <label>
          What do you need?
          <input
            value={phrase}
            onChange={(e) => ask(e.target.value)}
            placeholder="A family SUV under 15 lakh"
          />
        </label>
        <button className="mainAction" disabled={!phrase.trim()}>
          Match my request
        </button>
        <div className="row wrapBtns">
          <label>
            Type
            <select value={kind} onChange={(e) => filter(e.target.value)}>
              <option>Cars</option>
              <option>Bikes</option>
            </select>
          </label>
          <label>
            Max price (₹)
            <input
              type="number"
              min="0"
              value={amount}
              onChange={(e) => limit(e.target.value)}
              placeholder="Any"
            />
          </label>
          <label>
            Preference
            <select value={purpose} onChange={(e) => set(e.target.value)}>
              {["Any", "Sport", "SUV", "Electric", "Diesel", "Petrol"].map(
                (p) => (
                  <option key={p}>{p}</option>
                ),
              )}
            </select>
          </label>
          <City c={c} />
        </div>
      </form>
      <div className="grid">
        {choices.map((v) => (
          <a href={vehiclePath(v.id)} key={v.id} className="panel3">
            <Finish thumb b={initial(v)} />
            <h3>{v.name}</h3>
            <p>{v.spec}</p>
            <b>{money(v.price)}</b>
          </a>
        ))}
      </div>
      {!choices.length && (
        <p>No matches in {c.city}. Try a different budget or preference.</p>
      )}
    </>
  );
}
const articles: Record<string, [string, string, string[][], string, string]> = {
  about: [
    "The idea behind Motorverse",
    brandStory,
    [
      [
        "",
        "How it started",
        "The first version put cars and bikes in the same digital showroom. Picking a different finish changed the price, but a number alone couldn’t explain how the result would look. We built the studio so a buyer could actually see the change.",
      ],
      [
        "",
        "What makes us different",
        "Start with either two wheels or four. Try a colour, magnify a rim or compare the original finish with your own. Save the choices as a build and show the pass to a dealer. There’s no need to describe a shade from memory.",
      ],
      [
        "",
        "Where we’re going",
        "We want every decision made online to travel with you into a showroom. That means clearer prices, more detailed previews and more control over what you share.",
      ],
      [
        "",
        "The people behind the project",
        "Motorverse is an independent automotive design and software project by Abdul Waheed. The stock, branches and appointments here are demonstrations.",
      ],
    ],
    "/vortex",
    "Experience the Vortex X1",
  ],
  innovation: [
    "Inside the studio",
    "Our most useful design tools bring small differences into view.",
    [
      [
        "",
        "Inspect the finish",
        "The configurator changes the paint while keeping the light and reflections of the original illustration. A split view lets you compare two finishes.",
      ],
      [
        "",
        "Step inside the concept",
        "The X1 studio uses a real 3D mesh. Rotate the body, raise the doors and move from the wheel to the cockpit.",
      ],
      [
        "",
        "Carry the build with you",
        "A saved build includes each option and a price breakdown. Reopen it before your visit to check the latest estimate.",
      ],
    ],
    "/studio",
    "Start a build",
  ],
  sustainability: [
    "Choosing for the long run",
    "Compare how each vehicle fits the journeys you take most often.",
    [
      [
        "",
        "Start with daily distance",
        "Consider the space, seating and range you use in a normal week. Compare a compact option alongside a larger one.",
      ],
      [
        "",
        "Explore electric models",
        "Search for electric vehicles and check how you would charge at home, at work and along longer routes.",
      ],
      [
        "",
        "Look after your vehicle",
        "Ask about replacement parts, service intervals and battery cover. Published prices alone do not describe ownership costs.",
      ],
    ],
    "/vehicles?q=electric",
    "Explore electric vehicles",
  ],
  partners: [
    "Work with Motorverse",
    "We welcome interest from dealerships, workshops and automotive creators.",
    [
      [
        "",
        "Showrooms",
        "Tell us your service area, brands and which models are available to experience.",
      ],
      [
        "",
        "Workshop partners",
        "Describe your fitting capabilities, typical installation time and warranty process.",
      ],
      [
        "",
        "Digital artists",
        "We’re interested in accurately modelled vehicles with clearly documented commercial rights. Please describe the work and your licensing terms.",
      ],
    ],
    "/contact?topic=Partnership",
    "Partnership enquiry",
  ],
  careers: [
    "Join the studio",
    "Explore the work behind Motorverse and share your interest in future openings.",
    [
      [
        "",
        "Product and engineering",
        "Our work covers accessible interfaces, interactive graphics, vehicle data and customer tools.",
      ],
      [
        "",
        "Design and automotive content",
        "Our studio brings together editorial photography, 3D modelling, animation and product storytelling.",
      ],
      [
        "",
        "Open positions",
        "There are no confirmed vacancies listed. Use the careers enquiry to register your area of interest.",
      ],
    ],
    "/contact?topic=Careers",
    "Register interest",
  ],
  journal: [
    "The studio journal",
    "Practical ideas for choosing a vehicle and planning a visit.",
    [
      [
        "",
        "How to compare two paint finishes",
        "Pick a base colour and leave the wheels unchanged. Switch from metallic to satin, then drag the comparison bar across the bonnet. Confirm your choice with a physical swatch in daylight.",
      ],
      [
        "",
        "What to bring to a showroom",
        "Save your preferred build and one alternative. Keep a short list of questions about delivery, parts and the price of each accessory. Show the dealer your pass to start with the right configuration.",
      ],
      [
        "",
        "Choosing a motorcycle for the city",
        "Compare riding position, seat height and the ease of steering at low speeds during a supervised visit. Check that you can reach the controls comfortably.",
      ],
    ],
    "/studio",
    "Try the studio",
  ],
  newsroom: [
    "Motorverse 3.0",
    "See what has changed in our latest showroom release.",
    [
      [
        "",
        "Vortex X1 concept experience",
        "Our new interactive flagship explores exterior lighting, wheel detail, door movement and the cockpit.",
      ],
      [
        "",
        "A showroom for each journey",
        "Cars, motorcycles and individual models now have their own pages. You can share a model without losing it in the collection.",
      ],
      [
        "",
        "An expanded service directory",
        "The demonstration now spans 27 cities across six regions. Explore a location, then request a visit in the same city.",
      ],
    ],
    "/showrooms",
    "Explore the network",
  ],
  help: [
    "How can we help?",
    "Find an answer or contact the showroom team.",
    [
      [
        "",
        "Can I buy a vehicle here?",
        "This is a demonstration. You can configure a vehicle and request a sample quote. No payment or binding reservation is taken.",
      ],
      [
        "",
        "Where did my build go?",
        "Log in with the same account and open My garage. Select Edit copy to try a new version without overwriting the original.",
      ],
      [
        "",
        "How do I bring my choices to a dealer?",
        "Open a saved build and show its pass on your device. A private preview pass works inside that same private showroom.",
      ],
      [
        "",
        "Are these exact colours?",
        "The studio illustrates finishes. Camera lighting and your display can change the appearance. Check a physical sample before ordering.",
      ],
      [
        "",
        "How can I track my test drive?",
        "Open My garage and look under Requests. The dealer can review the city, requested date and time and update the status.",
      ],
    ],
    "/contact",
    "Contact support",
  ],
  privacy: [
    "Privacy notice",
    "Use fictional contact details while exploring the demo.",
    [
      [
        "",
        "What we store",
        "Your account, favourites, configurations, appointment requests, messages and review submissions are stored to provide the showroom. Signed-in customers can see their own garage. Staff can manage requests and moderation.",
      ],
      [
        "",
        "Location and browser preferences",
        "Your selected city is saved in this browser. Near me calculates distances locally after permission. Loading the optional map contacts OpenStreetMap. The map shows a city centre.",
      ],
      [
        "",
        "Sharing",
        "Published reviews display the submitted name, rating, vehicle and city. Contact messages are private to the showroom team and the signed-in sender. In the standalone app, anyone with a dealer pass link can view that build until you delete it. Private preview passes stay in your account.",
      ],
      [
        "",
        "Removing information",
        "Delete a saved build in My garage or use the contact form to request account or message removal. The standalone app can send design prompts to an AI provider if enabled.",
      ],
    ],
    "/contact?topic=Customer%20support",
    "Contact support",
  ],
  terms: [
    "Terms of use",
    "Motorverse is a demonstration marketplace and design studio.",
    [
      [
        "",
        "Catalogue and bookings",
        "Prices, stock, services, showroom coverage, appointment times and examples are illustrative. A request does not create an order or reserve a physical vehicle. Verify specifications, fit and actual pricing with an authorised dealer.",
      ],
      [
        "",
        "Content and copyright",
        "© " +
          new Date().getFullYear() +
          " Motorverse. All rights reserved for original content. Vehicle names and trademarks belong to their respective owners. No manufacturer affiliation is implied. Catalogue and hero images are generated illustrations. Sample reviews are fictional.",
      ],
      [
        "",
        "Contributions",
        "Submit only content you have permission to share. Do not include confidential information or contact details in reviews. Moderators can withhold or remove reviews.",
      ],
    ],
    "/privacy",
    "Privacy notice",
  ],
};
function AccountMail(c: Context) {
  const [done, D] = useState(""),
    [error, E] = useState(""),
    recover = c.page === "recovery";
  const [token, set] = useState("");
  useEffect(() => {
    set(new URLSearchParams(location.hash.slice(1)).get("token") || "");
  }, []);
  return (
    <>
      <Heading
        eyebrow="Account"
        title={pages[c.page]}
        body={
          c.data.mail
            ? "Account links expire in 15 minutes."
            : c.data.hosted
              ? "Your identity is managed through ChatGPT."
              : "Email delivery is disabled in this demo."
        }
      />
      {done ? (
        <p role="status">
          {done} <a href="/login">Log in</a>
        </p>
      ) : !c.data.mail ? (
        <a href="/login" className="mainAction">
          Log in
        </a>
      ) : (
        <form
          className="panel3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            try {
              await api("account-link", { ...f, purpose: c.page, token });
              D(
                token
                  ? "Account updated."
                  : "If eligible, you’ll receive a link by email.",
              );
            } catch (x) {
              E((x as Error).message);
            }
          }}
        >
          {recover &&
            (token ? (
              <label>
                New password
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                />
              </label>
            ) : (
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
            ))}
          {error && <p role="alert">{error}</p>}
          <button className="mainAction">
            {token ? "Confirm" : "Send link"}
          </button>
        </form>
      )}
    </>
  );
}
export function Content(c: Context) {
  const p = c.page;
  if (p === "home") return <Home {...c} />;
  if (p === "vortex")
    return (
      <>
        <div className="wrap3">
          <Heading
            eyebrow="Motorverse original concept"
            title="Vortex X1"
            body="Explore the design study in three dimensions. Scroll through the camera angles or take control of the car yourself."
          />
        </div>
        <Tour full />
        <div className="wrap3">
          <Feature tag="From light to leather" title="A closer look." img={2}>
            <p>
              Orbit the silhouette, open the doors and switch on the lights.
              Compare orange paint under the studio lights with cool graphite at
              dusk.
            </p>
            <p>
              The interactive study is adapted from Car Concept by Eric
              Chadwick. It illustrates the X1 design direction. The cinematic
              artwork shows a separate interpretation.
            </p>
            <a className="mainAction" href="/studio">
              Customize a production model
            </a>
          </Feature>
        </div>
      </>
    );
  const article = articles[p];
  return (
    <div className="wrap3 inner3">
      {p === "showrooms" ? (
        <Network {...c} />
      ) : ["test-drive", "reviews", "contact", "subscriptions"].includes(p) ? (
        <Forms {...c} />
      ) : p === "detail" ? (
        <Detail {...c} />
      ) : p === "compare" || p === "concierge" ? (
        <Pick {...c} />
      ) : p === "recovery" || p === "verify" ? (
        <AccountMail {...c} />
      ) : p === "services" ? (
        <>
          <Heading
            eyebrow="Our services"
            title="Beyond the showroom"
            body="From a first test drive to an after-sales question, choose the service you need and send the team your brief."
          />
          <div className="split3 servicePage">
            <div>
              <div className="editor edi3" />
              <p>
                Service options and visit times in this preview are
                illustrative.
              </p>
              <div className="row wrapBtns">
                <a className="mainAction" href="/test-drive">
                  Book a test drive
                </a>
                <a className="minorAction" href="/showrooms">
                  Find a location
                </a>
              </div>
            </div>
            <Sections items={services} links />
          </div>
        </>
      ) : (
        article && (
          <>
            <Heading
              eyebrow={"Motorverse · " + pages[p]}
              title={article[0]}
              body={article[1]}
            />
            <div className="split3 story3">
              <div
                className={
                  "editor edi" +
                  (p === "about" || p === "careers"
                    ? 2
                    : p === "journal"
                      ? 1
                      : p === "partners" || p === "help"
                        ? 3
                        : 0)
                }
              />
              <div>
                {p === "help" ? (
                  <Sections items={article[2]} />
                ) : (
                  article[2].map(([, t, d]) => (
                    <article key={t}>
                      <h2>{t}</h2>
                      <p>{d}</p>
                    </article>
                  ))
                )}
                {p === "terms" && (
                  <article id="credits">
                    <h2>Asset credits</h2>
                    <p>
                      <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept">
                        Car Concept
                      </a>{" "}
                      by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH,{" "}
                      <a href="https://creativecommons.org/licenses/by/4.0/">
                        CC BY 4.0
                      </a>
                      . Compressed for the web, with logo textures removed,
                      revised paint, lighting and door animations. Studio Small
                      09 from{" "}
                      <a href="https://polyhaven.com/a/studio_small_09">
                        Poly Haven
                      </a>{" "}
                      (CC0).
                    </p>
                  </article>
                )}
                <a className="mainAction" href={article[3]}>
                  {article[4]}
                </a>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
