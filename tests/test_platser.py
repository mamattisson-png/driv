"""Platser: välj var du tränar bredvid Kort pass; dagens pass anpassas för utrustningen, bara idag."""
from conftest import start, go, used


def legs_first(page):
    used(page)   # Anpassa-raden på Träna visas efter första passet
    page.evaluate("S.tourAsked = true; const L = S.plan.days.find(d => d.type === 'legs'); S.plan.days = [L, ...S.plan.days.filter(d => d !== L)]; save()")
    go(page, 'pass')


def test_utan_vikter_byter_ovningar_bara_idag(page):
    start(page)
    legs_first(page)
    orig = page.evaluate("currentPassDay().ex.map(e => e.id)")
    page.click('[data-plopen]')
    assert page.locator('[data-plpick]').count() == 3
    page.click('[data-plpick="bw"]')
    assert page.evaluate("S.place") == "bw"
    assert "i stället för Knäböj" in page.inner_html('.tp-ex')
    now = page.evaluate("currentPassDay().ex.map(e => e.id)")
    assert now != orig and page.evaluate("currentPassDay().ex.filter(e => !(workoutOn(TODAY, currentPassDay().id).pnofit || []).includes(e.id)).every(e => placeFits(e.id, placeById('bw')))")
    # Tillbaka till Gym: passet som i schemat
    page.click('[data-plopen]')
    page.click('[data-plpick="gym"]')
    assert page.evaluate("currentPassDay().ex.map(e => e.id)") == orig
    # Platsen minns och anpassar passet först vid start; när passet sparas är mallen orörd
    page.evaluate("S.place = 'bw'; save(); render()")
    assert page.evaluate("currentPassDay().ex.map(e => e.id)") == orig
    assert "i stället för" in page.inner_html('.tp-ex')   # förhandsvisning
    page.click('.tp-acts [data-focusstart]')
    assert page.evaluate("focus && currentPassDay().ex.map(e => e.id)") != orig
    page.evaluate("restoreSwaps(currentPassDay(), workoutOn(TODAY, currentPassDay().id))")
    assert page.evaluate("currentPassDay().ex.map(e => e.id)") == orig


def test_plats_med_eget_pass_och_ny_plats_utan_utrustning(page):
    start(page)
    page.evaluate("S.tpls = [{id:'tpl-jobb', type:'full', name:'Jobbets gym', named:true, own:true, ex:['benpress','latsdrag'].map(exEntry)}]; save()")
    legs_first(page)
    page.click('[data-plopen]')
    page.click('.plsheet [data-plpage]')
    page.click('[data-pledit="ny"]')
    page.fill('[data-plname]', 'Jobbet')
    page.click('[data-plpass="tpl-jobb"]')
    page.click('[data-plsave]')
    jobb = page.evaluate("places().find(p => p.name === 'Jobbet')")
    assert jobb["gear"] == "alla" and jobb["pass"] == "tpl-jobb"   # ingen utrustning vald räknas som Allt
    page.click('[data-plback]')
    page.click('[data-plopen]')
    assert "Kör ditt pass Jobbets gym" in page.inner_text('.plsheet')
    page.click(f'[data-plpick="{jobb["id"]}"]')
    assert "Starta Jobbets gym" in page.inner_text('.tp-acts')
    page.click('.tp-acts [data-focusstart]')
    assert page.evaluate("focus.dayId") == "tpl-jobb"


def test_inte_installd_plats_fragar_och_ovning_som_inte_gar(page):
    start(page)
    page.evaluate("S.places = [...places(), {id: 'stuga', name: 'Stugan', gear: null, ic: 'hem'}]; save()")
    legs_first(page)
    page.click('[data-plopen]')
    assert "Inte inställd" in page.inner_text('.plsheet')
    page.click('[data-plpick="stuga"]')
    page.click('[data-plaskgear="bw"]')
    page.click('[data-plaskdone]')
    assert page.evaluate("placeById('stuga').gear") == ["bw"] and page.evaluate("S.place") == "stuga"
    # Liggande bencurl har ingen ersättare utan vikter: den står kvar och går att hoppa över idag
    nofit = page.evaluate("workoutOn(TODAY, currentPassDay().id).pnofit || []")
    assert nofit and "Går kanske inte här" in page.inner_text('.tp-ex')
    n = page.evaluate("currentPassDay().ex.length")
    page.click(f'[data-plskip="{nofit[0]}"]')
    assert page.evaluate("currentPassDay().ex.length") == n - 1


def test_hem_visar_platsen_och_startar_ratt_pass(page):
    start(page)
    page.evaluate("""S.tourAsked = true; S.tpls = [{id:'tpl-jobb', type:'full', name:'Jobbets gym', named:true, own:true, ex:['benpress','latsdrag'].map(exEntry)}];
      S.places = [...places(), {id:'jobb', name:'Jobbet', gear:'alla', pass:'tpl-jobb', ic:'trana'}]; S.place = 'bw'; save(); tab = 'idag'; render()""")
    assert "Utan vikter" in page.inner_text('.h3-place') and "byts" in page.inner_text('.h3-place')
    page.click('.h3-place')
    page.click('[data-plpick="jobb"]')
    assert page.evaluate("tab") == "idag"
    assert "Starta Jobbets gym" in page.inner_text('.h3-passcard')
    page.click('.h3-passcard [data-focusstart]')
    assert page.evaluate("focus.dayId") == "tpl-jobb"
