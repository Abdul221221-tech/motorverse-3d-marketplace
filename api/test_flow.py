import os, tempfile, unittest, secrets
from datetime import date, timedelta
from unittest.mock import patch
from fastapi.testclient import TestClient


class Flow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.env = patch.dict(
            os.environ,
            {
                "DB_PATH": cls.tmp.name + "/test.db",
                "DATABASE_URL": "",
                "DEMO_MODE": "1",
                "OPENAI_API_KEY": "",
            },
        )
        cls.env.start()
        from api.main import app

        cls.app = app

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()
        cls.env.stop()

    def client(self, role):
        c = TestClient(self.app, headers={"X-Motorverse": "1"})
        self.assertEqual(
            c.post("/api/demo/" + role).status_code,
            200,
        )
        return c

    def test_customer_dealer(self):
        c = self.client("customer")
        d = self.client("dealer")
        b = dict(id=0, city="Noida", paint="Emerald", wheel="Bronze", price=1, total=1)
        self.assertEqual(c.post("/api/price", json=b).json()["total"], 4980000)
        self.assertEqual(c.post("/api/stock", json=dict(b, qty=5)).status_code, 403)
        key = c.post("/api/save", json=b).json()
        shared = d.get("/api/pass/" + key).json()
        self.assertNotIn("owner", shared)
        self.assertEqual(shared["total"], 4980000)
        d.post("/api/remove/" + key)
        self.assertEqual(c.get("/api/pass/" + key).status_code, 200)
        ticket = c.post("/api/request", json=dict(b, kind="Quote")).json()
        update = dict(status="Quoted", note="Ready", amount=4970000)
        self.assertEqual(c.post("/api/review/" + ticket, json=update).status_code, 403)
        self.assertEqual(d.post("/api/review/" + ticket, json=update).status_code, 200)
        self.assertEqual(c.get("/api/state").json()["orders"][0]["amount"], 4970000)
        c.post("/api/remove/" + key)
        self.assertEqual(d.get("/api/pass/" + key).status_code, 404)

    def test_bike(self):
        c = self.client("customer")
        b = dict(
            id=1, city="Delhi", paint="Sapphire", wheel="Bronze", kind="Test drive"
        )
        self.assertEqual(c.post("/api/price", json=b).json()["total"], 340000)
        self.assertEqual(
            c.post("/api/request", json=dict(b, day="2020-01-01")).status_code, 400
        )
        day = date.today() + timedelta(days=2)
        sunday = day + timedelta(days=(6 - day.weekday()) % 7)
        self.assertEqual(
            c.post("/api/request", json=dict(b, day=str(sunday))).status_code, 400
        )
        tomorrow = str(day if day.weekday() != 6 else day + timedelta(days=1))
        self.assertEqual(
            c.post("/api/request", json=dict(b, day=tomorrow)).status_code, 200
        )
        self.assertEqual(
            c.post("/api/price", json=dict(b, wheel="invalid")).status_code, 400
        )

    def test_isolation(self):
        c = TestClient(self.app, headers={"X-Motorverse": "1"})
        self.assertEqual(
            c.post(
                "/api/login",
                json=dict(
                    email="abc@example.com",
                    password=secrets.token_urlsafe(16),
                    register=True,
                    role="admin",
                ),
            ).status_code,
            200,
        )
        state = c.get("/api/state").json()
        self.assertEqual(state["user"][1], "customer")
        self.assertEqual(state["orders"], [])
        self.assertNotIn("users", state)
        self.assertIn("users", self.client("admin").get("/api/state").json())
        c.post("/api/logout")
        self.assertIsNone(c.get("/api/state").json()["user"])

    def test_whole_catalog(self):
        c = self.client("customer")
        cars = c.get("/api/state").json()["vehicles"]
        self.assertEqual(len(cars), 24 * 27)
        for v in cars:
            b = dict(
                id=v["id"],
                city=v["city"],
                paint=v["paint"],
                wheel="Chrome",
                seat="Tan",
                extra=True,
                satin=True,
            )
            price = c.post("/api/price", json=b).json()
            self.assertEqual(price["total"], v["price"] + sum(price["items"].values()))
            self.assertEqual(len(price["items"]), 5)
            self.assertEqual(c.post("/api/favorite/" + str(v["id"])).status_code, 200)
        self.assertEqual(c.post("/api/price", json=dict(b, id=24)).status_code, 422)

    def test_register_and_return(self):
        c = TestClient(self.app, headers={"X-Motorverse": "1"})
        fields = dict(
            email="returning@example.test", password=secrets.token_urlsafe(16)
        )
        self.assertEqual(
            c.post("/api/login", json=dict(fields, register=True)).status_code, 200
        )
        c.post("/api/logout")
        self.assertEqual(
            c.post(
                "/api/login", json=dict(fields, password=secrets.token_urlsafe(12))
            ).status_code,
            401,
        )
        self.assertEqual(c.post("/api/login", json=fields).status_code, 200)

    def test_enquiries_and_review_moderation(self):
        c, d = self.client("customer"), self.client("dealer")
        anonymous = TestClient(self.app, headers={"X-Motorverse": "1"})
        row = dict(
            name="Sample rider", city="Mumbai", text="What is the service window?"
        )
        key = c.post(
            "/api/contact", json=dict(row, email="owner@example.test", topic="Service")
        ).json()["key"]
        self.assertIn(key, [m["key"] for m in d.get("/api/state").json()["messages"]])
        self.assertFalse(anonymous.get("/api/state").json()["messages"])
        review = c.post("/api/feedback", json=dict(row, model=12, rating=4)).json()
        self.assertFalse(anonymous.get("/api/state").json()["feedback"])
        url = "/api/moderate/" + review
        self.assertEqual(c.post(url, json={"status": "Published"}).status_code, 403)
        self.assertEqual(d.post(url, json={"status": "Published"}).status_code, 200)
        public = anonymous.get("/api/state").json()["feedback"][0]
        self.assertEqual(public["rating"], 4)
        self.assertNotIn("email", public)

    def test_account_links_are_single_use(self):
        c = TestClient(self.app, headers={"X-Motorverse": "1"})
        fields = dict(
            email="mail-flow@example.test", password=secrets.token_urlsafe(14)
        )
        self.assertEqual(
            c.post("/api/login", json=dict(fields, register=True)).status_code, 200
        )
        with patch("api.main.ACCOUNT_MAIL", True), patch(
            "api.main.send_mail", return_value=True
        ) as sender:
            for purpose in ("verify", "recovery"):
                request = {"email": fields["email"], "purpose": purpose}
                self.assertEqual(
                    c.post("/api/account-link", json=request).status_code, 200
                )
                token = sender.call_args.args[2].split("#token=")[1].splitlines()[0]
                new_password = secrets.token_urlsafe(14)
                redeem = dict(purpose=purpose, token=token, password=new_password)
                self.assertEqual(
                    c.post("/api/account-link", json=redeem).status_code, 200
                )
                self.assertEqual(
                    c.post("/api/account-link", json=redeem).status_code, 400
                )
                if purpose == "verify":
                    self.assertTrue(c.get("/api/state").json()["verified"])
            self.assertIsNone(c.get("/api/state").json()["user"])
            self.assertEqual(c.post("/api/login", json=fields).status_code, 401)
            self.assertEqual(
                c.post(
                    "/api/login", json=dict(fields, password=new_password)
                ).status_code,
                200,
            )
