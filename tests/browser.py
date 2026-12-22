"""Exercise a local, isolated demo with sample pricing and throwaway accounts."""

import os, secrets
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("test-output")
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(
        headless=True, executable_path=os.getenv("CHROMIUM_PATH") or None
    )
    p = b.new_page(viewport={"width": 1360, "height": 850})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(19000)

    def hit(s):
        p.get_by_role("button", name=s, exact=True).last.click()

    def shot(s):
        p.wait_for_timeout(450)
        p.screenshot(path=out / (s + ".png"))
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), s

    def loaded():
        p.locator(".card").first.wait_for()
        p.locator(".ignition").wait_for(state="hidden")
        p.wait_for_timeout(1100)

    def changed():
        p.wait_for_timeout(150)
        return p.locator(".finishCanvas").evaluate("c=>c.toDataURL()")

    p.goto("http://127.0.0.1:3000")
    p.wait_for_selector(".ignition")
    loaded()
    assert p.locator(".card").count() == 24
    shot("home")
    p.reload()
    p.wait_for_selector(".ignition")
    hit("Skip intro")
    loaded()
    hit("Sign up")
    shot("signup")
    email = "test-" + secrets.token_hex(6) + "@example.test"
    password = secrets.token_urlsafe(14)

    def credentials():
        p.locator("[name=email]").fill(email)
        p.locator("[name=password]").fill(password)

    credentials()
    p.locator("[name=confirmation]").fill(password)
    hit("Create account")
    p.wait_for_selector(".modal", state="hidden")
    hit("Account")
    hit("Sign out")
    hit("Log in")
    credentials()
    hit("Log in")
    p.wait_for_selector(".modal", state="hidden")
    search = p.get_by_role("searchbox")
    search.fill("BMW")
    search.press("Enter")
    assert p.locator(".card").count() == 2
    p.locator("select[aria-label=Brand]").select_option("BMW")
    hit("Bikes")
    assert p.locator(".card").count() == 1
    assert search.input_value() == "BMW"
    hit("Clear all")
    search.fill("zx10r")
    p.locator(".suggestions button").first.click()
    p.wait_for_selector(".finishCanvas")
    p.get_by_text("Kawasaki Ninja ZX-10R", exact=True).last.wait_for()
    hit("Showroom")
    hit("Clear all")
    p.locator("select[aria-label=Brand]").select_option("Porsche")
    p.locator(".cardtop").first.click()
    p.wait_for_selector(".finishCanvas")
    p.locator(".toast").wait_for(state="hidden")
    shot("studio")
    base = changed()
    hit("Sapphire")
    blue = changed()
    hit("Satin")
    satin = changed()
    hit("Wheels")
    hit("Bronze")
    bronze = changed()
    p.get_by_role("img", name="Bronze wheel close-up").wait_for()
    shot("wheel")
    hit("Seat")
    black = changed()
    hit("Tan")
    tan = changed()
    shot("seat")
    hit("Extras")
    p.locator(".extraPick input").check()
    wing = changed()
    assert len(set([base, blue, satin, bronze, black, tan, wing])) == 7
    hit("Save to garage")
    p.wait_for_selector(".ticket img")
    key = p.locator(".ticket small").inner_text()
    hit("Open build & check price")
    hit("Request quote")
    hit("Submit request")
    p.get_by_text("Requests", exact=True).wait_for()
    hit("Showroom")
    p.reload()
    loaded()
    hit("My garage")
    p.get_by_text("Dealer pass", exact=True).first.wait_for()
    hit("Showroom")
    hit("Account")
    hit("Switch demo role")
    hit("dealer")
    p.wait_for_selector(".columns")
    p.locator("[name=status]").select_option("Quoted")
    p.locator("[name=note]").fill("Wheels in 5 days")
    hit("Send update")
    p.get_by_text("Updated in customer garage").wait_for()
    p.goto("http://127.0.0.1:3000/?pass=" + key)
    p.wait_for_selector(".ticket")
    hit("Close")
    hit("Account")
    hit("Sign out")
    p.wait_for_selector(".modal", state="hidden")
    p.goto("http://127.0.0.1:3000")
    loaded()
    for w in [320, 390, 768, 1024, 1440]:
        p.set_viewport_size({"width": w, "height": 844})
        shot("width" + str(w))
        assert p.get_by_role("button", name="Log in", exact=True).first.is_visible()
    p.set_viewport_size({"width": 390, "height": 844})
    hit("Bikes")
    assert p.locator(".card").count() == 12
    p.locator(".cardtop").first.click()
    p.wait_for_selector(".finishCanvas")
    shot("bike")
    hit("Seat")
    hit("Red")
    shot("saddle")
    hit("3D & drive")
    hit("Drive")
    p.keyboard.down("ArrowUp")
    p.wait_for_timeout(900)
    p.keyboard.up("ArrowUp")
    shot("drive")
    hit("Stop")
    p.emulate_media(reduced_motion="reduce")
    p.goto("http://127.0.0.1:3000")
    loaded()
    assert not p.locator(".ignition").count()
    p.set_viewport_size({"width": 1360, "height": 850})
    for card in p.locator(".cardtop").all():
        card.scroll_into_view_if_needed()
        p.wait_for_function("el => el.width === 460 && el.height === 288", arg=card.locator("canvas").element_handle())
    assert not errors, errors
    print("Browser checks passed")
