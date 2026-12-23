"use client";
import { useEffect, useState } from "react";
import { Menu, X, ChevronDown, UserRound, Heart, Search } from "lucide-react";
import { Mark } from "./Experience";
import { pages } from "./routes";
const groups = [
  [
    "Vehicles",
    "vehicles",
    "cars",
    "motorcycles",
    "studio",
    "compare",
    "concierge",
  ],
  [
    "Company",
    "about",
    "innovation",
    "sustainability",
    "journal",
    "newsroom",
    "reviews",
    "careers",
    "partners",
  ],
];
export function Word() {
  return (
    <a className="logo3" aria-label="Motorverse home" href="/">
      <Mark />
      <b>MOTORVERSE</b>
    </a>
  );
}
export function Bar({
  page,
  user,
  account,
}: {
  page: string;
  user: string[] | null;
  account: () => void;
}) {
  const [menu, set] = useState(""),
    [mobile, toggle] = useState(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        set("");
        toggle(false);
      }
    };
    const exit = (e: Event) => {
      if (!(e.target as Element)?.closest(".mast")) {
        set("");
        toggle(false);
      }
    };
    document.addEventListener("keydown", esc);
    document.addEventListener("pointerdown", exit);
    return () => {
      document.removeEventListener("keydown", esc);
      document.removeEventListener("pointerdown", exit);
    };
  }, []);
  function link(route: string, title = pages[route]) {
    return (
      <a
        key={route}
        aria-current={page === route ? "page" : undefined}
        href={route === "home" ? "/" : "/" + route}
      >
        {title}
      </a>
    );
  }
  function drop(i: number) {
    const [name, ...links] = groups[i];
    return (
      <div className="drop">
        <button
          aria-expanded={menu === name}
          onClick={() => set(menu === name ? "" : name)}
        >
          {name}
          <ChevronDown size={15} />
        </button>
        {menu === name && (
          <div className="poplist">{links.map((p) => link(p))}</div>
        )}
      </div>
    );
  }
  return (
    <header className="mast">
      <Word />
      <nav className={mobile ? "visible" : ""} aria-label="Main">
        {link("home", "Home")}
        {drop(0)}
        {link("vortex", "Vortex X1")}
        {link("services")}
        {link("showrooms")}
        {drop(1)}
        {link("contact", "Contact")}
        <div className="onlyMobile">
          {link("garage")}
          {link("test-drive")}
          {link("help")}
          {link("about")}
        </div>
      </nav>
      <div className="members">
        {user ? (
          <>
            <a href="/garage" aria-label="My garage">
              <Heart size={19} />
            </a>
            <button className="accountRound" onClick={account}>
              <UserRound size={18} />
              Account
            </button>
          </>
        ) : (
          <>
            <a href="/login">Log in</a>
            <a className="signup3" href="/signup">
              Sign up
            </a>
          </>
        )}
        <button
          className="mobile3"
          aria-label={mobile ? "Close navigation" : "Open navigation"}
          aria-expanded={mobile}
          onClick={() => toggle(!mobile)}
        >
          {mobile ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
export function Foot({ staff }: { staff: boolean }) {
  const rows = [
    [
      "Collection",
      "cars",
      "motorcycles",
      "vortex",
      "studio",
      "compare",
      "concierge",
    ],
    [
      "Motorverse",
      "about",
      "innovation",
      "sustainability",
      "careers",
      "partners",
      "newsroom",
    ],
    [
      "Ownership",
      "services",
      "showrooms",
      "test-drive",
      "garage",
      "reviews",
      "journal",
    ],
    ["Support", "contact", "help", "subscriptions", "terms", "privacy"],
  ];
  return (
    <footer className="foot3">
      <div className="footercols">
        <div className="footLead">
          <Word />
          <p>
            Explore cars and motorcycles. Bring your own build to the showroom.
          </p>
          <a className="minorAction" href="/test-drive">
            Book a test drive
          </a>
        </div>
        {rows.map(([name, ...links]) => (
          <div key={name}>
            <h3>{name}</h3>
            {links.map((p) => (
              <a href={"/" + p} key={p}>
                {pages[p]}
              </a>
            ))}
            {name === "Support" && (
              <a href={staff ? "/portal" : "/login?dealer=1"}>Dealer access</a>
            )}
          </div>
        ))}
      </div>
      <div className="copyright">
        <span>
          © {new Date().getFullYear()} Motorverse. All rights reserved.
        </span>
        <span>
          Demonstration showroom · Sample stock and prices ·{" "}
          <a href="/terms#credits">Asset credits</a>
        </span>
      </div>
    </footer>
  );
}
