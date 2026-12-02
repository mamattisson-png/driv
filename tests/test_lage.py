"""Förenklat och avancerat läge: nya börjar förenklat, befintliga behåller allt, inget raderas vid byte."""
from conftest import start, go, open_app


def test_ny_anvandare_borjar_forenklat_och_kan_byta(page):
    start(page, simple=True)
    assert page.evaluate("S.mode") == "enkel"
    # Hem och Träna är samma sida: menyn har bara Hem, Kost och Historik
    assert page.evaluate("[...document.querySelectorAll('#nav [data-tab]')].map(b => b.dataset.tab)") == ["idag", "kost", "historik"]
    assert page.inner_text('#nav').split() == ["Träning", "Kost", "Historik"]
    page.evaluate("S.tourAsked = true; tab = 'idag'; render()")
    assert page.locator('.en-start').count() == 1
    # Ett annat pass idag: ett tryck startar det
    page.click('[data-enpick]')
    other = page.evaluate("S.plan.days[1].id")
    page.click(f'.en-others [data-focusstart="{other}"]')
    assert page.evaluate("focus.dayId") == other
    # Under passet: inga superset eller uppvärmning
    page.click('[data-fmore]')
    txt = page.inner_text('.fmoresheet')
    assert "Byt övning" in txt and "superset" not in txt and "Uppvärmning" not in txt
    # Avslutat pass leder tillbaka till startsidan, inte till en Träna-sida
    page.evaluate("endFocus(); focusMore = false; tab = 'pass'; render()")
    assert page.evaluate("tab") == "idag" and page.locator('.en-hem').count() == 1
    # Avancerat under Inställningar: Träna och dailys kommer tillbaka med det som fanns
    go(page, 'profil')
    page.click('[data-modeset="avancerad"]')
    assert page.evaluate("S.mode") == "avancerad"
    assert page.locator('#nav [data-tab="pass"]').count() == 1 and page.locator('#nav [data-tab="dailys"]').count() == 1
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
