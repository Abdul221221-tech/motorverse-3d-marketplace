import { useState, useEffect } from "react";
export function Entry({ done }: { done: () => void }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    const t = setTimeout(done, 2200);
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" || e.key === "Tab") done();
    }
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <div className="ignition" onClick={done}>
      <div className="motorIntro">
        <div className="introLights" />
        <svg viewBox="0 0 64 32" width="100" aria-hidden="true">
          <path d="M0 2L32 15 64 2 44 28 48 16 32 30 16 16 20 28Z" />
        </svg>
        <strong>MOTORVERSE</strong>
        <div className="lightBar" />
      </div>
      <button onClick={done}>Skip intro</button>
    </div>
  );
}
type AuthProps = {
  register: boolean;
  hosted?: boolean;
  connected?: boolean;
  registered?: boolean;
  signIn?: string;
  busy: boolean;
  toggle: () => void;
  submit: (
    email: string,
    password: string,
    register: boolean,
    name?: string,
  ) => void;
};
export function AccountForm({
  register,
  hosted,
  connected,
  registered,
  signIn,
  busy,
  toggle,
  submit,
}: AuthProps) {
  const [reveal, revealPassword] = useState(false),
    [error, E] = useState("");
  return (
    <form
      className="accountForm"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const value = (k: string) => String(data.get(k) || "");
        if (
          !hosted &&
          register &&
          value("password") !== value("confirmation")
        ) {
          E("Passwords do not match.");
          return;
        }
        E("");
        submit(
          value("email").trim(),
          value("password"),
          register,
          value("name").trim(),
        );
      }}
    >
      {hosted ? (
        <>
          {!connected ? (
            <a target="_top" href={signIn} className="primary">
              Sign in with ChatGPT
            </a>
          ) : register && registered ? (
            <p>
              Your Motorverse account already exists. Log in to reopen your
              garage.
            </p>
          ) : !register && !registered ? (
            <p>
              Your ChatGPT identity is verified. Create your Motorverse profile
              to save vehicles and request quotes.
            </p>
          ) : (
            <>
              <p>
                {register
                  ? "Create your garage using your signed-in ChatGPT account."
                  : "Use your signed-in ChatGPT account to open your saved garage."}
              </p>
              {register && (
                <label>
                  Display name
                  <input
                    name="name"
                    autoComplete="nickname"
                    required
                    autoFocus
                    minLength={2}
                    maxLength={36}
                    placeholder="Your name"
                  />
                </label>
              )}
              <button disabled={busy} className="primary">
                {register ? "Create account" : "Continue with ChatGPT"}
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="username"
              placeholder="you@example.com"
              required
              autoFocus
              maxLength={150}
            />
          </label>
          <label>
            Password
            <span className="password">
              <input
                type={reveal ? "text" : "password"}
                name="password"
                autoComplete={register ? "new-password" : "current-password"}
                placeholder={
                  register ? "At least 8 characters" : "Your password"
                }
                required
                minLength={8}
                maxLength={128}
              />
              <button type="button" onClick={() => revealPassword(!reveal)}>
                {reveal ? "Hide" : "Show"}
              </button>
            </span>
          </label>
          {register && (
            <label>
              Confirm password
              <input
                type={reveal ? "text" : "password"}
                name="confirmation"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                placeholder="Repeat your password"
                onChange={() => E("")}
              />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary wide" disabled={busy}>
            {register ? "Create account" : "Log in"}
          </button>
        </>
      )}
      <button type="button" className="link" onClick={toggle}>
        {register ? "Already registered? Log in" : "New to Motorverse? Sign up"}
      </button>
    </form>
  );
}
