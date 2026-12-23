"""Motorverse single-dealer service. SQLite for local use, PostgreSQL for hosting."""

import hashlib, hmac, json, os, re, secrets, sqlite3, time, smtplib, ssl
from email.message import EmailMessage
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, Request, Response, HTTPException, Depends
from pydantic import BaseModel, Field
import httpx

app = FastAPI(title="Motorverse")
URL = os.getenv("DATABASE_URL")
DEMO = os.getenv("DEMO_MODE") == "1" and not URL

catalog = json.loads(
    (Path(__file__).resolve().parents[1] / "app" / "catalog.json").read_text(
        encoding="utf-8"
    )
)
models = [
    (f"{brand} {name}", kind, price, spec, paint)
    for brand, name, kind, price, spec, paint, _ in catalog
]
demo_secret = secrets.token_urlsafe(32)
colors = [
    "Titanium Silver",
    "Solar Orange",
    "Olive",
    "Crimson",
    "Emerald",
    "Sapphire",
    "Black",
    "White",
]
rims = ["Graphite", "Bronze", "Chrome"]
trim = ["Black", "Tan", "Red"]
cities = [
    loc[0]
    for loc in json.loads(
        (Path(__file__).resolve().parents[1] / "app" / "network.json").read_text(
            encoding="utf-8"
        )
    )
]
MAIL = not DEMO and all(
    os.getenv(k) for k in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM")
)
PUBLIC_EMAIL = os.getenv("SHOWROOM_EMAIL", "") if not DEMO else ""
PUBLIC_PHONE = os.getenv("SHOWROOM_PHONE", "") if not DEMO else ""
SITE_ORIGIN = os.getenv("SITE_ORIGIN", "").rstrip("/")
ACCOUNT_MAIL = MAIL and SITE_ORIGIN.startswith("https://")


def send_mail(to, title, body, reply=None):
    if not MAIL or not to:
        return False
    try:
        msg = EmailMessage()
        msg["From"] = os.environ["MAIL_FROM"]
        msg["To"] = to
        msg["Subject"] = title
        if reply:
            msg["Reply-To"] = reply
        msg.set_content(body)
        with smtplib.SMTP_SSL(
            os.environ["SMTP_HOST"],
            int(os.getenv("SMTP_PORT", "465")),
            context=ssl.create_default_context(),
            timeout=8,
        ) as mail:
            mail.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
            mail.send_message(msg)
        return True
    except (OSError, ValueError, smtplib.SMTPException):
        return False


@contextmanager
def database():
    if URL:
        import psycopg

        conn = psycopg.connect(URL, prepare_threshold=None)
        conn.execute("SET search_path TO motorverse")
    else:
        conn = sqlite3.connect(
            os.getenv("DB_PATH", "motorverse-demo.db" if DEMO else "motorverse.db"),
            timeout=10,
        )
    try:
        with conn:
            yield lambda sql, *args: conn.execute(
                sql.replace("?", "%s") if URL else sql, args
            )
    finally:
        conn.close()


def digest(password, salt):
    return hashlib.scrypt(
        password.encode(), salt=salt.encode(), n=16384, r=8, p=1
    ).hex()


with database() as q:
    if URL:
        q("CREATE SCHEMA IF NOT EXISTS motorverse")
    for table in [
        "users(email text primary key, pass text, salt text, role text)",
        "sessions(token text primary key, email text, expires bigint)",
        "stock(city text, model integer, qty integer, price integer, primary key(city,model))",
        "builds(id text primary key, owner text, data text, stamp bigint)",
        "orders(id text primary key, owner text, data text, status text, note text, amount integer, stamp bigint)",
        "inbox(id text primary key, owner text, data text, status text, stamp bigint)",
        "feedback(id text primary key, owner text, data text, status text, stamp bigint)",
        "confirmations(token text primary key, email text, purpose text, expires bigint)",
        "verified(email text primary key)",
        "favorites(email text, model integer, primary key(email,model))",
    ]:
        q("CREATE TABLE IF NOT EXISTS " + table)
    for i, m in enumerate(models):
        for j, city in enumerate(cities):
            q(
                "INSERT INTO stock VALUES(?,?,?,?) ON CONFLICT DO NOTHING",
                city,
                i,
                (i + j + 2) % 6 if i < 4 else (i + j) % 5 + 1,
                m[2],
            )
    for role in ("dealer", "admin", "customer"):
        pw = demo_secret if DEMO else os.getenv(role.upper() + "_PASSWORD")
        if pw and len(pw) >= 10:
            salt = secrets.token_hex(16)
            q(
                "INSERT INTO users VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET pass=excluded.pass,salt=excluded.salt WHERE users.role=excluded.role",
                role + "@motorverse.test",
                digest(pw, salt),
                salt,
                role,
            )


def require(ok, msg="Access denied", code=403):
    if not ok:
        raise HTTPException(code, msg)


@app.middleware("http")
async def origin(request: Request, call_next):
    if request.method == "POST" and request.headers.get("x-motorverse") != "1":
        return Response(status_code=403)
    out = await call_next(request)
    out.headers["Cache-Control"] = "no-store"
    return out


def current(request: Request):
    with database() as q:
        return q(
            "SELECT u.email,role FROM sessions s JOIN users u ON u.email=s.email WHERE token=? AND expires>?",
            request.cookies.get("mv", ""),
            int(time.time()),
        ).fetchone()


def member(user=Depends(current)):
    require(user, "Please sign in", 401)
    return user


class Login(BaseModel):
    email: str = Field(max_length=150)
    password: str = Field(min_length=8, max_length=128)
    signup: bool = Field(False, alias="register")


@app.post("/api/login")
def login(body: Login, response: Response, request: Request):
    email = body.email.lower().strip()
    require(
        re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email), "Enter a valid email", 400
    )
    with database() as q:
        if not DEMO and email.endswith("@motorverse.test"):
            role = email.split("@")[0]
            require(
                role in ("admin", "dealer")
                and os.getenv(role.upper() + "_PASSWORD")
                and hmac.compare_digest(
                    body.password.encode(),
                    os.getenv(role.upper() + "_PASSWORD", "").encode(),
                ),
                "Incorrect email or password",
                401,
            )
        if body.signup:
            require(not email.endswith("@motorverse.test"), "Reserved address", 400)
            salt = secrets.token_hex(16)
            require(
                q(
                    "INSERT INTO users VALUES(?,?,?,?) ON CONFLICT DO NOTHING",
                    email,
                    digest(body.password, salt),
                    salt,
                    "customer",
                ).rowcount,
                "Account already exists",
                409,
            )
        row = q("SELECT pass,salt FROM users WHERE email=?", email).fetchone()
        require(
            row and hmac.compare_digest(row[0], digest(body.password, row[1])),
            "Incorrect email or password",
            401,
        )
        q(
            "DELETE FROM sessions WHERE token=? OR expires<=?",
            request.cookies.get("mv", ""),
            int(time.time()),
        )
        token = secrets.token_urlsafe(32)
        q("INSERT INTO sessions VALUES(?,?,?)", token, email, int(time.time()) + 86400)
        response.set_cookie(
            "mv",
            token,
            max_age=86400,
            httponly=True,
            samesite="lax",
            secure=os.getenv("HTTPS_ONLY") == "1",
        )
    return True


@app.post("/api/demo/{role}")
def demo(role: str, response: Response, request: Request):
    require(DEMO and role in ("customer", "dealer", "admin"))
    return login(
        Login(email=role + "@motorverse.test", password=demo_secret), response, request
    )


@app.post("/api/logout")
def logout(request: Request, response: Response):
    with database() as q:
        q("DELETE FROM sessions WHERE token=?", request.cookies.get("mv", ""))
    response.delete_cookie("mv")
    return True


@app.get("/api/state")
def state(user=Depends(current)):
    with database() as q:
        vehicles = [
            dict(
                id=i,
                name=models[i][0],
                kind=models[i][1],
                spec=models[i][3],
                paint=models[i][4],
                city=c,
                qty=n,
                price=p,
            )
            for c, i, n, p in q("SELECT * FROM stock ORDER BY model,city")
        ]
        data = dict(
            vehicles=vehicles,
            cities=cities,
            colors=colors,
            rims=rims,
            trim=trim,
            demo=DEMO,
            user=user,
            ai=bool(os.getenv("OPENAI_API_KEY")),
            businessEmail=PUBLIC_EMAIL,
            businessPhone=PUBLIC_PHONE,
            mail=bool(ACCOUNT_MAIL),
            verified=False,
            messages=[],
            feedback=[],
            favorites=[],
            builds=[],
            orders=[],
        )
        is_staff = bool(user and user[1] != "customer")
        visitor = user[0] if user else ""
        data["feedback"] = [
            dict(json.loads(body), key=k, status=st, mine=(visitor == owner))
            for k, body, st, owner in q(
                "SELECT id,data,status,owner FROM feedback WHERE status='Published' OR owner=? OR ?=1 ORDER BY stamp DESC LIMIT 120",
                visitor,
                int(is_staff),
            )
        ]
        if user:
            email, role = user
            data["verified"] = bool(
                q("SELECT email FROM verified WHERE email=?", email).fetchone()
            )
            data["messages"] = [
                dict(json.loads(body), key=k, status=st)
                for k, body, st in q(
                    "SELECT id,data,status FROM inbox WHERE owner=? OR ?=1 ORDER BY stamp DESC LIMIT 150",
                    email,
                    int(is_staff),
                )
            ]
            data["favorites"] = [
                r[0] for r in q("SELECT model FROM favorites WHERE email=?", email)
            ]
            data["builds"] = [
                dict(json.loads(b), key=k)
                for k, b in q(
                    "SELECT id,data FROM builds WHERE owner=? ORDER BY stamp DESC",
                    email,
                )
            ]
            customer = role == "customer"
            data["orders"] = [
                dict(json.loads(b), ticket=k, owner=e, status=s, note=n, amount=a)
                for k, e, b, s, n, a in q(
                    "SELECT id,owner,data,status,note,amount FROM orders "
                    + ("WHERE owner=?" if customer else "")
                    + " ORDER BY stamp DESC",
                    *([email] if customer else []),
                )
            ]
            if role == "admin":
                data["users"] = [
                    dict(email=e, role=r)
                    for e, r in q("SELECT email,role FROM users ORDER BY role")
                ]
        return data


class Build(BaseModel):
    id: int = Field(ge=0, lt=len(models))
    city: str
    paint: str
    wheel: str = "Graphite"
    seat: str = "Black"
    satin: bool = False
    extra: bool = False


def priced(b, q):
    require(
        b.city in cities and b.paint in colors and b.wheel in rims and b.seat in trim,
        "Unsupported option",
        400,
    )
    qty, price = q(
        "SELECT qty,price FROM stock WHERE city=? AND model=?", b.city, b.id
    ).fetchone()
    m = models[b.id]
    car = m[1] == "Cars"
    items = {
        b.paint: 0 if b.paint == m[4] else (35000 if car else 8000),
        b.wheel + " wheels": rims.index(b.wheel) * (55000 if car else 12000),
        b.seat + " seat": 0 if b.seat == "Black" else (18000 if car else 3500),
    }
    if b.satin:
        items["Satin finish"] = 10000 if car else 3000
    if b.extra:
        style = catalog[b.id][-1]
        items[["Wing", "Top box", "Roof rack", "Top box"][style]] = [
            25000,
            6000,
            15000,
            6000,
        ][style]
    return dict(
        **b.model_dump(),
        price=price,
        qty=qty,
        name=m[0],
        items=items,
        total=price + sum(items.values()),
    )


@app.post("/api/price")
def price(b: Build):
    with database() as q:
        return priced(b, q)


@app.post("/api/save")
def save(b: Build, user=Depends(member)):
    key = secrets.token_urlsafe(16)
    with database() as q:
        q(
            "INSERT INTO builds VALUES(?,?,?,?)",
            key,
            user[0],
            json.dumps(priced(b, q)),
            time.time_ns(),
        )
    return key


@app.get("/api/pass/{key}")
def lookup(key: str):
    with database() as q:
        row = q("SELECT data FROM builds WHERE id=?", key).fetchone()
        require(row, "Build unavailable", 404)
        return json.loads(row[0])


@app.post("/api/remove/{key}")
def remove(key: str, user=Depends(member)):
    with database() as q:
        q("DELETE FROM builds WHERE id=? AND owner=?", key, user[0])


@app.post("/api/favorite/{i}")
def favorite(i: int, user=Depends(member)):
    require(i in range(len(models)))
    with database() as q:
        if not q(
            "DELETE FROM favorites WHERE email=? AND model=?", user[0], i
        ).rowcount:
            q("INSERT INTO favorites VALUES(?,?) ON CONFLICT DO NOTHING", user[0], i)


class Booking(Build):
    slot: Literal["10 AM", "12 PM", "2 PM", "4 PM", "6 PM", ""] = ""
    kind: Literal["Quote", "Test drive"]
    day: str = ""


@app.post("/api/request")
def book(b: Booking, user=Depends(member)):
    if b.kind == "Test drive":
        try:
            d = date.fromisoformat(b.day)
        except ValueError:
            raise HTTPException(400, "Choose a date")
        today = datetime.now(timezone(timedelta(hours=5, minutes=30))).date()
        require(
            d.weekday() != 6,
            "Showrooms close on Sundays. Choose Monday to Saturday.",
            400,
        )
        require(
            today < d <= today + timedelta(days=90),
            "Choose a day in the next 90 days",
            400,
        )
    with database() as q:
        info = priced(b, q)
        info["slot"] = b.slot
        require(info["qty"] > 0, "Vehicle out of stock", 409)
        key = "MV-" + secrets.token_hex(4).upper()
        q(
            "INSERT INTO orders VALUES(?,?,?,?,?,?,?)",
            key,
            user[0],
            json.dumps(info),
            "Pending",
            "",
            info["total"],
            time.time_ns(),
        )
    return key


class Update(BaseModel):
    status: Literal["Pending", "Quoted", "Confirmed", "Declined", "Completed"]
    note: str = Field(max_length=500)
    amount: int = Field(gt=0, le=100000000)


@app.post("/api/review/{key}")
def review(key: str, b: Update, user=Depends(member)):
    require(user[1] in ["dealer", "admin"])
    with database() as q:
        require(
            q(
                "UPDATE orders SET status=?,note=?,amount=? WHERE id=?",
                b.status,
                b.note,
                b.amount,
                key,
            ).rowcount,
            "Unknown request",
            404,
        )


class Stock(BaseModel):
    id: int
    city: str
    qty: int = Field(ge=0, le=999)
    price: int = Field(gt=0, le=90000000)


@app.post("/api/stock")
def stock(b: Stock, user=Depends(member)):
    require(user[1] in ["dealer", "admin"])
    with database() as q:
        require(
            q(
                "UPDATE stock SET price=?,qty=? WHERE city=? AND model=?",
                b.price,
                b.qty,
                b.city,
                b.id,
            ).rowcount,
            "Unknown model",
            404,
        )


class Prompt(Build):
    prompt: str = Field(min_length=1, max_length=400)


@app.post("/api/design")
def design(body: Prompt, user=Depends(member)):
    b = Build(**body.model_dump())
    s = body.prompt.lower().replace(",", "")
    limit = re.search(r"(\d+(?:\.\d+)?)\s*(lakh|lac|k)?", s)
    budget = (
        int(
            float(limit[1])
            * {"k": 1000, "lakh": 100000, "lac": 100000, None: 1}[limit[2]]
        )
        if limit
        else None
    )
    key = os.getenv("OPENAI_API_KEY")
    mode = "Local suggestions"
    if key:
        try:
            instructions = f"Return JSON containing only requested changes. paint from {colors}, wheel from {rims}, seat from {trim}, satin and extra booleans. No other fields."
            res = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": "Bearer " + key},
                json={
                    "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": instructions},
                        {"role": "user", "content": body.prompt},
                    ],
                },
                timeout=12,
            )
            changes = json.loads(res.json()["choices"][0]["message"]["content"])
            b = Build(
                **{
                    **b.model_dump(),
                    **{
                        k: v
                        for k, v in changes.items()
                        if k in ("paint", "seat", "wheel", "satin", "extra")
                    },
                }
            )
            mode = "AI suggestions"
        except Exception:
            pass
    if mode.startswith("Local"):
        for word, col in {
            "green": "Emerald",
            "blue": "Sapphire",
            "orange": "Solar Orange",
            "silver": "Titanium Silver",
            "red": "Crimson",
            **{c.lower(): c for c in colors},
        }.items():
            if word in s and word + " seat" not in s:
                b.paint = col
        for rim in rims:
            if rim.lower() in s:
                b.wheel = rim
        for seat in trim:
            if seat.lower() + " seat" in s:
                b.seat = seat
        if "satin" in s or "matte" in s:
            b.satin = True
        if any(w in s for w in ["wing", "rack", "box"]):
            b.extra = True
    with database() as q:
        out = priced(b, q)
        return dict(**out, mode=mode, budget=budget)


class Enquiry(BaseModel):
    name: str = Field(min_length=2, max_length=70)
    email: str = Field(min_length=5, max_length=150)
    city: str
    topic: str = Field(min_length=2, max_length=60)
    text: str = Field(min_length=5, max_length=1500)


@app.post("/api/contact")
def contact(note: Enquiry, user=Depends(current)):
    require(
        note.city in cities
        and re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", note.email)
        and len(note.name.strip()) >= 2
        and len(note.text.strip()) >= 5,
        "Check your contact details.",
        400,
    )
    key = "EN-" + secrets.token_hex(5).upper()
    with database() as q:
        q(
            "INSERT INTO inbox VALUES(?,?,?,?,?)",
            key,
            user[0] if user else "",
            json.dumps(note.model_dump()),
            "Open",
            time.time_ns(),
        )
    sent = send_mail(
        PUBLIC_EMAIL,
        "Motorverse enquiry " + key,
        f"{note.name}\n{note.city}\n{note.topic}\n\n{note.text}",
        note.email,
    )
    return dict(key=key, sent=sent)


class Feedback(BaseModel):
    name: str = Field(min_length=2, max_length=45)
    model: int = Field(ge=0, lt=len(models))
    city: str
    rating: int = Field(ge=1, le=5)
    text: str = Field(min_length=12, max_length=600)


@app.post("/api/feedback")
def feedback(note: Feedback, user=Depends(member)):
    require(
        note.city in cities
        and len(note.name.strip()) >= 2
        and len(note.text.strip()) >= 12,
        "Check the review.",
        400,
    )
    key = secrets.token_hex(12)
    with database() as q:
        q(
            "INSERT INTO feedback VALUES(?,?,?,?,?)",
            key,
            user[0],
            json.dumps(note.model_dump()),
            "Pending",
            time.time_ns(),
        )
    return key


class Decision(BaseModel):
    status: str


@app.post("/api/moderate/{key}")
def moderate(key: str, body: Decision, user=Depends(member)):
    require(user[1] in ("dealer", "admin"))
    require(
        body.status in ["Published", "Hidden", "Closed", "Open"],
        "Invalid decision.",
        400,
    )
    with database() as q:
        if body.status in ["Published", "Hidden"]:
            changed = q("UPDATE feedback SET status=? WHERE id=?", body.status, key)
        else:
            changed = q("UPDATE inbox SET status=? WHERE id=?", body.status, key)
        require(changed.rowcount, "Unknown reference.", 404)
    return True


class AccountLink(BaseModel):
    email: str = Field(default="", max_length=150)
    purpose: Literal["verify", "recovery"]
    token: str = Field(default="", max_length=100)
    password: str = Field(default="", max_length=128)


@app.post("/api/account-link")
def account_link(body: AccountLink, user=Depends(current)):
    require(ACCOUNT_MAIL, "Account mail is not configured.", 503)
    now = int(time.time())
    if body.token:
        checksum = hashlib.sha256(body.token.encode()).hexdigest()
        with database() as q:
            row = q(
                "DELETE FROM confirmations WHERE token=? AND purpose=? AND expires>? RETURNING email",
                checksum,
                body.purpose,
                now,
            ).fetchone()
            require(row, "Expired or invalid link.", 400)
            email = row[0]
            if body.purpose == "verify":
                q("INSERT INTO verified VALUES(?) ON CONFLICT DO NOTHING", email)
            else:
                require(len(body.password) >= 8, "Use at least 8 characters.", 400)
                salt = secrets.token_hex(16)
                q(
                    "UPDATE users SET pass=?,salt=? WHERE email=?",
                    digest(body.password, salt),
                    salt,
                    email,
                )
                q("DELETE FROM sessions WHERE email=?", email)
            q(
                "DELETE FROM confirmations WHERE email=? AND purpose=?",
                email,
                body.purpose,
            )
        return True
    if body.purpose == "verify":
        require(user, "Please log in.", 401)
        email = user[0]
    else:
        email = body.email.lower().strip()
    with database() as q:
        if not q(
            "SELECT email FROM users WHERE email=? AND role='customer'", email
        ).fetchone() or email.endswith("@motorverse.test"):
            return True
        if q(
            "SELECT token FROM confirmations WHERE email=? AND purpose=? AND expires>?",
            email,
            body.purpose,
            now + 840,
        ).fetchone():
            return True
        token = secrets.token_urlsafe(32)
        q("DELETE FROM confirmations WHERE expires<=?", now)
        q(
            "INSERT INTO confirmations VALUES(?,?,?,?)",
            hashlib.sha256(token.encode()).hexdigest(),
            email,
            body.purpose,
            now + 900,
        )
    send_mail(
        email,
        "Motorverse account link",
        f"Open this link within 15 minutes to continue.\n{SITE_ORIGIN}/{body.purpose}#token={token}\nIf you did not request it, ignore this email.",
    )
    return True
