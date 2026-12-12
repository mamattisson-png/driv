"""Platser: var du tränar väljs när passet startas; dagens pass anpassas för utrustningen, bara idag."""
from conftest import start, go


def legs_first(page):
    page.evaluate("window.__directStart = false; S.tourAsked = true; const L = S.plan.days.find(d => d.type === 'legs'); S.plan.days = [L, ...S.plan.days.filter(d => d !== L)]; save()")
    go(page, 'pass')


def open_start(page):
    page.click('.tp-acts [data-focusstart]')
    assert page.locator('.stsheet').count() == 1


def test_utan_vikter_byter_ovningar_bara_idag(page):
    start(page)
    legs_first(page)
    orig = page.evaluate("currentPassDay().ex.map(e => e.id)")
    open_start(page)
    assert page.locator('[data-plpick]').count() == 3
    page.click('[data-plpick="bw"]')
    assert page.evaluate("S.place") == "bw" and page.locator('.stsheet').count() == 1   # arket står kvar
    now = page.evaluate("currentPassDay().ex.map(e => e.id)")
    assert now != orig and page.evaluate("currentPassDay().ex.filter(e => !(workoutOn(TODAY, currentPassDay().id).pnofit || []).includes(e.id)).every(e => placeFits(e.id, placeById('bw')))")
    # Tillbaka till Gym: passet som i schemat
    page.click('[data-plpick="gym"]')
    assert page.evaluate("currentPassDay().ex.map(e => e.id)") == orig
    page.click('.stsheet [data-plclose]')
    # Platsen minns och anpassar passet först vid start; när passet sparas är mallen orörd
    page.evaluate("S.place = 'bw'; save(); render()")
    assert page.evaluate("currentPassDay().ex.map(e => e.id)") == orig
    assert "i stället för" in page.inner_html('.tp-ex')   # förhandsvisning
    open_start(page)
    page.click('[data-go]')
    assert page.evaluate("focus && currentPassDay().ex.map(e => e.id)") != orig
    page.evaluate("restoreSwaps(currentPassDay(), workoutOn(TODAY, currentPassDay().id))")
    assert page.evaluate("currentPassDay().ex.map(e => e.id)") == orig


def test_eget_pass_valjs_vid_start_och_ny_plats(page):
    start(page)
    page.evaluate("S.tpls = [{id:'tpl-jobb', type:'full', name:'Jobbets gym', named:true, own:true, ex:['benpress','latsdrag'].map(exEntry)}]; save()")
    legs_first(page)
    open_start(page)
    page.click('[data-stpick="tpl-jobb"]')
    # Ett eget pass har ingen tid eller plats att välja
    assert page.locator('[data-plpick]').count() == 0 and "Starta Jobbets gym" in page.inner_text('.st-go')
    page.click('[data-stpick=""]')
    assert page.locator('[data-plpick]').count() == 3
    # Ändra platser: en ny plats utan utrustning räknas som Allt
    page.click('.plsheet [data-plpage]')
    page.click('[data-pledit="ny"]')
    page.fill('[data-plname]', 'Jobbet')
    assert page.locator('[data-plpass]').count() == 0
    page.click('[data-plsave]')
    assert page.evaluate("places().find(p => p.name === 'Jobbet').gear") == "alla"
    page.click('[data-plback]')
    open_start(page)
    page.click('[data-stpick="tpl-jobb"]')
    page.click('[data-go]')
    assert page.evaluate("focus.dayId") == "tpl-jobb"


def test_inte_installd_plats_fragar_och_ovning_som_inte_gar(page):
    start(page)
    page.evaluate("S.places = [...places(), {id: 'stuga', name: 'Stugan', gear: null, ic: 'hem'}]; save()")
    legs_first(page)
    open_start(page)
    assert "Inte inställd" in page.inner_text('.plsheet')
    page.click('[data-plpick="stuga"]')
    page.click('[data-plaskgear="bw"]')
    page.click('[data-plaskdone]')
    assert page.evaluate("placeById('stuga').gear") == ["bw"] and page.evaluate("S.place") == "stuga"
    page.click('.stsheet [data-plclose]')
    # Liggande bencurl har ingen ersättare utan vikter: den står kvar och går att hoppa över idag
    nofit = page.evaluate("workoutOn(TODAY, currentPassDay().id).pnofit || []")
    assert nofit and "Går kanske inte här" in page.inner_text('.tp-ex')
    n = page.evaluate("currentPassDay().ex.length")
    page.click(f'[data-plskip="{nofit[0]}"]')
    assert page.evaluate("currentPassDay().ex.length") == n - 1


def test_hem_startar_via_startarket(page):
    start(page)
    page.evaluate("""window.__directStart = false; S.tourAsked = true; S.tpls = [{id:'tpl-jobb', type:'full', name:'Jobbets gym', named:true, own:true, ex:['benpress','latsdrag'].map(exEntry)}];
      save(); tab = 'idag'; render()""")
    assert page.locator('.h3-place').count() == 0   # ingen Anpassa-rad längre
    page.click('.h3-passcard [data-focusstart]')
    page.click('[data-stpick="tpl-jobb"]')
    page.click('[data-go]')
    assert page.evaluate("focus.dayId") == "tpl-jobb"
