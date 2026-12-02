"""Förenklat och avancerat läge: nya börjar förenklat, befintliga behåller allt, inget raderas vid byte."""
from conftest import start, go, open_app


def test_ny_anvandare_borjar_forenklat_och_kan_byta(page):
    start(page, simple=True)
    assert page.evaluate("S.mode") == "enkel"
    # Dailys-fliken, platsen och Mer-funktionerna syns inte
    assert page.locator('#nav [data-tab="dailys"]').count() == 0
    go(page, 'pass')
    assert page.locator('[data-plopen], [data-pshort], [data-phopen]').count() == 0
    assert page.locator('.mode-more').count() == 1
    # Under passet: inga superset eller uppvärmning
    page.click('.tp-acts [data-focusstart]')
    page.click('[data-fmore]')
    txt = page.inner_text('.fmoresheet')
    assert "Byt övning" in txt and "superset" not in txt and "Uppvärmning" not in txt
    page.evaluate("endFocus(); focusMore = false; render()")
    # Fler funktioner slår på avancerat; dailys kommer tillbaka med det som fanns
    go(page, 'pass')
    page.click('.mode-more')
    assert page.evaluate("S.mode") == "avancerad"
    assert page.locator('#nav [data-tab="dailys"]').count() == 1
    assert page.evaluate("S.daily.length") == 3


def test_befintlig_anvandare_behaller_avancerat(page):
    # Data sparad innan lägen fanns, utan mode: allt syns som förut
    open_app(page, "localStorage.setItem('driv-test-dummy','1')")
    page.evaluate("""() => { const s = freshState(); delete s.mode; s.setupDone = true; s.plan = { program: 'ppl', count: 3, mode: 'flex', weekdays: [0,2,4], days: makeDays('ppl', 3) };
      localStorage.setItem(KEY, JSON.stringify(s)); }""")
    page.reload()
    assert page.evaluate("simpleMode()") is False


def test_forslag_om_avancerat_efter_tio_pass(page):
    start(page, simple=True)
    page.evaluate("S.tourAsked = true; save(); tab = 'idag'; render()")
    assert page.locator('.mode-offer').count() == 0
    page.evaluate("for (let k = 1; k <= 10; k++) S.log[shift(TODAY, -k)] = {workouts: [{dayId: S.plan.days[0].id, done: true, sets: {}}], dailies: {}, food: []}; save(); render()")
    assert page.locator('.mode-offer').count() == 1
    page.click('.mode-offer [data-modelater]')
    assert page.locator('.mode-offer').count() == 0 and page.evaluate("S.mode") == "enkel"
