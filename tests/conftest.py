"""Gemensamma fixturer: en lokal webbserver för appen och en ny webbläsarsida per test.

Externa tjänster byts ut så att testerna inte beror på nätet: Supabase stängs av via
config.js (eller simuleras i sina egna tester) och Open Food Facts får ett fast svar.
"""
import functools
import http.server
import os
import threading
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session")
def base_url():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a: None
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}/"
    server.shutdown()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        # Lokalt kan en befintlig Chromium användas via CHROMIUM_PATH; i CI installeras den av Playwright
        path = os.environ.get("CHROMIUM_PATH")
        b = p.chromium.launch(
            executable_path=path or None,
            args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
        )
        yield b
        b.close()


OFF_PRODUCT = {
    "product": {
        "product_name": "Mellanmjölk", "brands": "Testgården",
        "nutriments": {"energy-kcal_100g": 46, "proteins_100g": 3.5}, "serving_quantity": 250,
    }
}


@pytest.fixture
def page(browser, base_url):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, permissions=["camera"], accept_downloads=True)
    ctx.route("**/config.js", lambda r: r.fulfill(body="window.DRIV_CONFIG = {};", content_type="application/javascript"))
    ctx.route("https://world.openfoodfacts.org/**", lambda r: r.fulfill(
        json=OFF_PRODUCT if "7310000000001" in r.request.url else {"status": 0}))
    ctx.add_init_script("window.__directStart = true")   # startarket (plats.js) testas för sig
    pg = ctx.new_page()
    pg.set_default_timeout(int(os.environ.get("PW_TIMEOUT", "30000")))
    pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    pg.base_url = base_url
    yield pg
    assert not pg.errors, f"Fel i sidan: {pg.errors}"
    ctx.close()


def open_app(page, init_script=None):
    if init_script:
        page.add_init_script(init_script)
    page.goto(page.base_url)
    return page


def finish_setup(page, todo=False, schema=True):
    """Kom igång: rakt in i appen. schema=True väljer standardschemat; Kom igång-listan på Hem döljs om inte todo=True."""
    page.click("[data-peek]")
    page.evaluate(f"S.todo.schema = {'true' if schema else 'false'}; S.todo.hidden = {'false' if todo else 'true'}; save(); render()")


def used(page, n=1):
    """Lägger in n gjorda pass bakåt i tiden, så att det som visas efter första passen syns (vaxer.js)."""
    page.evaluate(f"""for (let i = 1; i <= {n}; i++) {{ const d = shift(TODAY, -7 * i - 1);
      S.log[d] = S.log[d] || {{ workouts: [], dailies: {{}}, food: [] }};
      S.log[d].workouts.push({{ dayId: 'tidigare', done: true, sets: {{}} }}); }} save(); render()""")


def schema_page(page, prog=None):
    """Sidan Träningsschema från Träna (Mer → Schema). Med prog byts programmet."""
    go(page, "pass")
    page.click('.tr-more [data-tab="upplagg"]')
    if prog:
        page.click("[data-progtoggle]")
        page.click(f'[data-prog="{prog}"]')


def to_step(page, n):
    """Stegen i den tidigare starten (1 hur, 2 pass och dagar, 3 mål). De nås inte längre från välkomstsidan,
    men vyn finns kvar och testas direkt."""
    page.evaluate(f"onb = {n}; render()")


def start(page, init_script=None, dailys=True):
    """Öppnar appen och slutför starten med standardvalen (Push/Pull/Legs, 3 pass).
    Nya användare börjar utan dailys; de flesta tester utgår från förslaget (plankan m.fl.), så det läggs till här."""
    open_app(page, init_script)
    finish_setup(page)
    if dailys:
        page.evaluate("if (!S.daily.length) { S.daily = DEFAULT_DAILY.map(exEntry); save(); render(); }")
    return page


def go(page, tab):
    # Står man redan i vyn finns ingen knapp till den (Profil saknar profilknapp)
    # Inställningar nås från Hem (profilbilden), Kost och Historik; annars direkt
    page.evaluate(f"tab === '{tab}' && !focus && !editDate || (document.querySelector('[data-tab={tab}]') || {{ click() {{ passDone = null; editDate = null; tab = '{tab}'; render(); }} }}).click()")


def pick(page, day_id=None):
    """Öppnar ett pass från Träna: välj det bland veckans pass och tryck på det."""
    if day_id is None:
        day_id = page.evaluate("S.plan.days[0].id")
    if page.locator(f'[data-trsel="{day_id}"]').count():
        page.click(f'[data-trsel="{day_id}"]')
    page.click(f'[data-pick="{day_id}"]')


def open_daily_add(page):
    """Dailys: övningar läggs till under Mina dailys → Varje dag → Lägg till övning."""
    page.click("[data-rutpage] >> nth=0")
    page.click('[data-openpick="daily"]')


def back_to_day(page):
    """Från Mina dailys tillbaka till Dailys, på dagens datum."""
    while page.locator("[data-rutback]").count():
        page.click("[data-rutback]")
    page.evaluate("dlSel = null; render()")


def tick(page, ex, scope=""):
    """Bockar av en daily helt: ett tryck per set tills den är klar."""
    sel = f'{scope}[data-dcheck="{ex}"]'
    for _ in range(10):
        if page.evaluate("id => dailyDone(logDate(), id)", ex):
            return
        # Dailys visar en övning i taget: välj den i raden under kortet först
        if not page.locator(sel).count() and page.locator(f'[data-dlfocus="{ex}"]').count():
            page.click(f'[data-dlfocus="{ex}"]')
        page.click(sel)
