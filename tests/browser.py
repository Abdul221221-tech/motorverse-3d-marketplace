"""Exercise a fresh local Motorverse demo with throwaway accounts and stock."""

from datetime import datetime, timezone, timedelta
import os, secrets
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path("test-output")
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        headless=True, executable_path=os.getenv("CHROMIUM_PATH") or None
    )
    p = browser.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(20000)

    def hit(s):
        p.get_by_role("button", name=s, exact=True).last.click()

    def visit(path):
        response = p.goto("http://127.0.0.1:3000" + path, wait_until="domcontentloaded")
        assert response.ok, path
        p.locator(".mast").wait_for()
        p.evaluate("document.fonts.ready")

    def shot(name):
        p.wait_for_timeout(420)
        p.screenshot(path=out / (name + ".png"))
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), name

    def changed():
        p.wait_for_timeout(240)
        return p.locator(".finishCanvas").first.evaluate("c=>c.toDataURL()")

    visit("/")
    p.locator(".premiere.running").wait_for()
    p.wait_for_function("document.querySelector('video')?.currentTime > 0.2")
    p.locator(".premiere").wait_for(state="hidden")
    p.wait_for_timeout(1050)
    shot("home")
    p.reload()
    hit("Skip intro")
    p.locator(".premiere").wait_for(state="hidden")
    p.emulate_media(reduced_motion="reduce")
    print("Intro, playback and skip passed")

    for width in (320, 390, 768, 1024, 1440):
        p.set_viewport_size({"width": width, "height": 840})
        visit("/")
        assert not p.locator(".premiere").count()
        title = p.locator(".heroType h1")
        assert title.inner_text() == "MOTORVERSE"
        assert title.evaluate(
            "e=> e.offsetWidth + 2 >= e.scrollWidth && e.getBoundingClientRect().right <= innerWidth"
        ), width
        shot("phone" if width == 390 else "layout-" + str(width))
    visit("/showrooms")
    p.get_by_role("searchbox").fill("400001")
    expect(p.locator(".places button")).to_have_count(1)
    p.locator(".places button").click()
    expect(p.locator(".branch3 h2")).to_have_text("Mumbai")
    visit("/test-drive")
    expect(p.locator("select[name=city]")).to_have_value("Mumbai")
    visit("/vehicles")
    p.locator("select[aria-label=City]").select_option("Noida")
    expect(p.locator(".card")).to_have_count(24)
    for card in p.locator(".cardtop").all():
        card.scroll_into_view_if_needed()
        p.wait_for_function(
            "el => el.width === 460 && el.height === 288",
            arg=card.locator("canvas").element_handle(),
        )
    search = p.get_by_role("searchbox")
    search.fill("BMW")
    search.press("Enter")
    expect(p.locator(".card")).to_have_count(2)
    p.locator("select[aria-label=Brand]").select_option("BMW")
    hit("Bikes")
    p.wait_for_url("**/motorcycles?*")
    expect(p.locator(".card")).to_have_count(1)
    expect(search).to_have_value("BMW")
    expect(p.locator("select[aria-label=Brand]")).to_have_value("BMW")
    hit("Clear all")
    search.fill("zx10r")
    p.locator(".suggestions button").first.click()
    expect(p.locator("h1")).to_have_text("Kawasaki Ninja ZX-10R")
    visit("/studio/yamaha-r15-v4")
    shot("bike")
    visit("/studio/porsche-911-carrera")
    p.locator(".finishCanvas").wait_for()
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
    hit("Compare finish")
    p.get_by_label("Before and after").fill("70")
    hit("End comparison")
    saved_url = p.url
    print("Catalogue, location, search and previews passed")
    visit("/signup")
    shot("signup")
    email = "test-" + secrets.token_hex(6) + "@example.test"
    password = secrets.token_urlsafe(14)

    def credentials():
        p.locator("[name=email]").fill(email)
        p.locator("[name=password]").fill(password)

    credentials()
    p.locator("[name=confirmation]").fill(password)
    hit("Create account")
    p.wait_for_url("**/garage")
    hit("Account")
    hit("Sign out")
    p.locator(".members .signup3").wait_for()
    visit("/login")
    credentials()
    hit("Log in")
    p.wait_for_url("**/garage")
    p.goto(saved_url)
    p.locator(".lines .total").wait_for()
    hit("Save to garage")
    p.locator(".ticket img").wait_for()
    hit("Open build & check price")
    hit("Request quote")
    hit("Submit request")
    p.wait_for_url("**/garage")
    p.get_by_text("Requests", exact=True).wait_for()
    p.get_by_text("Dealer pass", exact=True).first.wait_for()
    print("Account, saved pass and quote passed")
    visit("/test-drive?model=4")
    day = datetime.now(timezone(timedelta(hours=5, minutes=30))).date() + timedelta(
        days=2
    )
    if day.weekday() == 6:
        day += timedelta(days=1)
    p.locator("input[name=day]").fill(str(day))
    p.locator("[name=slot]").select_option("2 PM")
    hit("Request test drive")
    expect(p.locator(".panel3[role=status]")).to_contain_text("MV-")
    visit("/reviews")
    p.locator("input[name=name]").fill("Guest")
    p.locator("textarea").fill("The material preview worked well.")
    hit("Submit review")
    expect(p.locator(".panel3[role=status]")).to_contain_text("moderation")
    visit("/contact")
    p.locator("input[name=name]").fill("Guest")
    p.locator("input[name=email]").fill(email)
    p.locator("textarea").fill("Are bronze wheels available?")
    hit("Send enquiry")
    expect(p.locator(".panel3[role=status]")).to_contain_text("EN-")
    hit("Account")
    hit("Switch demo role")
    hit("dealer")
    p.wait_for_url("**/portal")
    p.locator("[name=status]").select_option("Confirmed")
    p.locator("[name=note]").fill("We have the vehicle ready.")
    hit("Send update")
    expect(p.locator(".columns")).to_contain_text("Confirmed")
    assert not errors, errors
    browser.close()
    print("Test drives, feedback, enquiries and dealer response passed")
