"""Webbläsartester för Driv. Kör med: python -m pytest tests"""
import pytest
from conftest import finish_setup, go, open_app, start, to_step, pick, open_daily_add, back_to_day, tick, used, schema_page

KONTO = '.mepage2'   # profilsidan visar kontot längst ned (e-post, logga ut)


def open_ex(page, ex_id):
    """Öppnar en övning i passet i fokusläget, från listan i Träna eller från en annan övning."""
    if page.locator(".pastlog").count():
        return   # i efterhand syns alla övningar och set direkt
    if not page.locator(".focus, [data-focusex]").count():
        pick(page, page.evaluate("todaysPass().d.id"))   # från Träna: dagens pass
    i = page.evaluate(f"currentPassDay().ex.findIndex(x => x.id === '{ex_id}')")
    page.click(f'[data-focusgo="{i}"]' if page.locator(".focus").count() else f'[data-focusex="{i}"]')


def to_list(page):
    """Lämnar fokusläget och visar listan med passets övningar."""
    if page.locator(".focus").count():
        page.click("[data-fend]")
        page.click("[data-focusexit]")


def add_to(page, meal):
    """Öppnar fönstret för att lägga till mat och väljer måltid."""
    page.click("[data-addto]")
    page.click(f'[data-sheetmeal="{meal}"]')


def prof(page, sec):
    """Öppnar Profil och fäller ut en rad (om den inte redan är utfälld). Vänner har en egen sida."""
    go(page, "profil")
    if page.evaluate("profOpen") != sec:
        page.evaluate("profOpen = null; render()")
    if sec == "vanner":
        page.click('#p-vanner [data-tab="vanner"]')
        return
    if sec == "vikt":
        page.click('#p-vikt [data-tab="vagning"]')
        return
    # Kontot finns på profilsidan; utan inloggning öppnas inloggningen därifrån
    if sec == "konto":
        page.click(".pcardbtn")
        if page.locator("#acctemail").count():   # inloggningen är redan öppen
            return
        # Konto och data ligger längst ned på profilsidan; utan inloggning öppnas inloggningen därifrån
        if page.locator("[data-melogin]").count():
            page.click("[data-melogin]")
        return
    # Varje rad öppnar en egen sida; Utseende och Figur ändras direkt i listan
    if page.evaluate("profOpen") != sec and page.locator(f'[data-psec="{sec}"]').count():
        page.click(f'[data-psec="{sec}"] >> nth=0')


def seed(page, js):
    """Lägger in historik direkt i appens data och laddar om."""
    page.evaluate(f"() => {{ {js}; save(); }}")
    page.reload()


# ---------- Upplägg ----------

def test_alla_upplagg_har_giltiga_standardovningar(page):
    open_app(page)
    assert page.evaluate("Object.values(DEFAULT_EX).flat().map(x => x.split('@')[0]).filter(id => !EX[id])") == []
    for prog in page.evaluate("Object.keys(PROGRAMS)"):
        assert page.evaluate(f"counts('{prog}')") == [1, 2, 3, 4, 5, 6, 7]
        for c in range(1, 8):
            days = page.evaluate(f"planDays('{prog}', {c}, []).map(d => !!(d.ex.length || d.type === 'custom' || d.type === 'act'))")
            assert len(days) == c and all(days), (prog, c)
    # Alla program går att välja på sidan Träningsschema
    finish_setup(page)
    schema_page(page)
    page.click("[data-progtoggle]")
    for prog in page.evaluate("Object.keys(PROGRAMS).filter(p => p !== 'aktiviteter')"):
        assert page.locator(f'[data-prog="{prog}"]').count() == 1, prog


def test_eget_upplagg_med_egna_namn_och_ovningar(page):
    start(page)
    schema_page(page, "eget")
    while page.evaluate("draft.days.length") > 2:
        page.click(f'[data-count="{page.evaluate("draft.days.length") - 1}"]')
    page.click("[data-savesetup]")
    # Passen döps och får övningar i Träna
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    assert "inga övningar" in page.inner_text(".empty")
    page.click(".empty [data-edit]")
    page.fill("[data-passname]", "Bröst & triceps")
    page.press("[data-passname]", "Tab")
    page.click("[data-openpick]")
    page.select_option("[data-mskcat]", "alla")
    page.fill("#mskq", "bänkpress")
    page.click(".msk-row [data-libpick] >> nth=0")
    page.click("button.primary[data-edit]")
    assert page.evaluate("[S.plan.days[0].name, S.plan.days[0].ex.length, S.plan.days.length]") == ["Bröst & triceps", 1, 2]
    page.click("[data-passback]")
    assert "BRÖST & TRICEPS" in page.inner_text(".wkcards").upper()


def test_hem_visar_dagens_pass(page):
    start(page)
    seed(page, "S.log[shift(TODAY,-7)] = {workouts:[{dayId:S.plan.days[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true}]}}],dailies:{},food:[]}")
    assert page.inner_text("#nav [data-tab=idag]").endswith("Hem")
    # Hem visar bara dagens pass och om det är gjort; allt om passen finns under Träna
    d = page.evaluate("({name: todaysPass().d.name, n: todaysPass().d.ex.length, title: passMuscles(todaysPass().d)})")
    tile = page.inner_text(".h3-passcard")
    assert d["name"].upper() in tile.upper() and "Starta" in tile and d["title"] in tile
    assert page.locator(".h3-sub").count() == 0 and page.locator(".sv").count() == 1
    page.click(".h3-passcard .h3-head")
    # Kortet öppnar passet på Träna, där det startas
    assert page.evaluate("[tab, passOpen]") == ["pass", True]
    assert d["title"] in page.inner_text(".pvsub") and f'{d["n"]} övningar' in page.inner_text(".pvsub")
    page.click("#app [data-focusstart]")
    assert page.locator(".focus").count() == 1

def test_kort_start_och_paminnelse_om_kalorimal(page):
    open_app(page)
    # Första gången: program, antal och dagar, och mål; övningar och dailys ändras sen
    to_step(page, 3)
    # Kroppsvärdena är ihopfällda; målet räcker för att komma vidare
    assert page.locator(".goalfields").count() == 0 and "Gör kalorimålet exakt" in page.inner_text(".goalmore")
    page.click("[data-goalmore]")
    assert page.locator(".goalfields [data-rul]").count() == 3 and page.locator(".goalfields .vactrow").count() == 4
    assert page.locator("[data-openpick^=draft]").count() == 0
    page.click("[data-savesetup]")
    go(page, "kost")
    assert "standardvärden" in page.inner_text(".dayring")
    page.click(".dayring [data-tab=varden]")
    page.evaluate("""() => { const el = document.querySelector('[data-rul=height]'); el.scrollLeft -= 8 * RULERS.height.px; el.dispatchEvent(new Event('scroll')); }""")
    page.wait_for_function("S.profile.height === 172")
    go(page, "kost")
    assert "standardvärden" not in page.inner_text(".dayring")

def test_mal_i_starten_ger_eget_kalorimal(page):
    open_app(page)
    standard = page.evaluate("kcalGoal()")
    to_step(page, 3)
    page.click('[data-goalpick="cut"]')
    page.click("[data-goalmore]")
    page.evaluate("""() => { const el = document.querySelector('[data-rul=weight]'); el.scrollLeft = (70 - RULERS.weight.min) * RULERS.weight.px; el.dispatchEvent(new Event('scroll')); }""")
    page.wait_for_function("S.profile.weight === 70")
    assert page.evaluate("S.profile.goal") == "cut" and page.evaluate("kcalGoal()") < standard
    assert "140 g" in page.inner_text(".goalres .gprot")
    page.click("[data-savesetup]")
    go(page, "kost")
    assert "standardvärden" not in page.inner_text(".dayring")

def test_guide_for_hemskarmen_pa_iphone(page):
    page.add_init_script("Object.defineProperty(navigator, 'userAgent', {get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'})")
    start(page)
    assert page.locator(".nudge").count() == 0
    seed(page, "S.log[shift(TODAY,-1)] = {workouts:[],dailies:{},food:[{name:'Ägg',kcal:150,protein:12}]}")
    assert "Lägg till på hemskärmen" in page.inner_text(".nudge")
    page.click("[data-installlater]")
    assert page.locator(".nudge").count() == 0
    go(page, "profil")
    page.click(".pcardbtn")
    assert "Lägg till på hemskärmen" in page.inner_text(".mepage2")

def test_fasta_dagar_kraver_ratt_antal(page):
    start(page)
    schema_page(page)
    page.click('[data-count="4"]')
    page.click("[data-daysopen]")
    page.click('[data-mode="fixed"]')
    page.evaluate("draft.weekdays = [1, 3, 4]; render()")
    assert page.is_disabled("[data-savesetup]")
    page.click('[data-wd="6"]')
    page.click("[data-savesetup]")
    assert page.evaluate("S.plan.weekdays") == [1, 3, 4, 6]


# ---------- Pass och veckojämförelse ----------

def test_vikt_jamfors_med_forra_veckan(page):
    start(page)
    seed(page, "S.log[shift(TODAY,-7)] = {workout:{dayId:S.plan.days[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true}]}},dailies:{},food:[]}")
    go(page, "pass")
    pick(page)
    open_ex(page, "bankpress")
    page.fill('[data-set=bankpress][data-i="0"][data-f=kg]', "82.5")
    page.press('[data-set=bankpress][data-i="0"][data-f=kg]', "Tab")
    page.fill('[data-set=bankpress][data-i="0"][data-f=reps]', "8")
    page.press('[data-set=bankpress][data-i="0"][data-f=reps]', "Tab")
    page.click('[data-ok=bankpress][data-i="0"]')
    go(page, "historik")
    row = page.locator(".exrow", has_text="Bänkpress").inner_text()
    assert "82,5 kg × 8" in row and "+2,5 kg" in row


def test_kroppsvikt_ovningar_raknas_i_reps_och_sekunder(page):
    start(page)
    schema_page(page, "cali")
    page.click("[data-savesetup]")
    seed(page, """const d = S.plan.days[0]; S.log[shift(TODAY,-7)] = {workout:{dayId:d.id,done:true,sets:{
        armhavningar:[{reps:12,ok:true}], plankan:[{reps:45,ok:true}]}},dailies:{},food:[]}""")
    go(page, "pass")
    pick(page)
    for ex, val in [("armhavningar", "15"), ("plankan", "60")]:
        open_ex(page, ex)
        sel = f'[data-set={ex}][data-i="0"][data-f=reps]'
        page.fill(sel, val)
        page.press(sel, "Tab")
    go(page, "historik")
    assert "+3 reps" in page.locator(".exrow", has_text="Armhävningar").inner_text()
    assert "+15 s" in page.locator(".exrow", has_text="Plankan").inner_text()


def test_dagens_mal_fylls_i_och_pers_firas(page):
    start(page)
    seed(page, "S.log[shift(TODAY,-7)] = {workout:{dayId:S.plan.days[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true}],dips:[{reps:10,ok:true}]}},dailies:{},food:[]}")
    go(page, "pass")
    pick(page)
    # Listan visar förra gången; förslaget för idag står i fokusläget
    assert "Förra gången\n80 kg · 8 reps" in page.locator(".exlist .exrow2", has_text="Bänkpress").inner_text()
    assert "Förra gången\n10 reps" in page.locator(".exlist .exrow2", has_text="Dips").inner_text()
    assert "4 set · 6–8 reps" in page.locator(".exlist .exrow2", has_text="Bänkpress").inner_text()
    open_ex(page, "bankpress")
    assert "Bänkpress" in page.inner_text(".focus h2")
    assert "Förra gången 80 kg · 8 reps. Prova 82,5 kg · 6 reps." in page.inner_text(".ftip")
    page.click('[data-ok=bankpress][data-i="0"]')
    assert page.evaluate("JSON.stringify(day().workouts[0].sets.bankpress[0])") == '{"ok":true,"reps":6,"kg":82.5}'
    assert "Nytt PB" in page.inner_text(".toast")


def test_spara_pass_och_oppna_igen(page):
    start(page)
    go(page, "pass")
    open_ex(page, "bankpress")
    for i in range(4):
        page.click(f'[data-ok=bankpress][data-i="{i}"]')
    to_list(page)
    assert page.locator('.exlist .exrow2:has-text("Bänkpress") .setcount.ok').count() == 1
    assert "1 av 6 klara" in page.inner_text("button[data-finish]")
    page.click("button[data-finish]")
    go(page, "pass")
    pick(page)
    assert "passet är sparat" in page.inner_text(".done-card")
    page.click(".done-card [data-finish]")
    assert page.inner_text("button[data-finish]").startswith("Spara passet")


WAKELOCK_MOCK = """window.__wake = []; Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => {
  window.__wake.push('på'); const l = new EventTarget(); l.release = async () => { window.__wake.push('av'); }; return l; } } });"""


def test_fokuslage_en_ovning_i_taget(page):
    start(page, WAKELOCK_MOCK)
    seed(page, "S.log[shift(TODAY,-7)] = {workouts:[{dayId:S.plan.days[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true},{kg:80,reps:7,ok:true}]}}],dailies:{},food:[]}")
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    assert page.evaluate("tab") == "pass" and page.locator(".focus").count() == 1
    assert "Bänkpress" in page.inner_text(".focus h2")
    assert "Förra gången: 80 kg · 8 reps" in page.inner_text(".fset >> nth=0")
    page.wait_for_function("window.__wake.includes('på')")
    # Stegen utgår från dagens mål (82,5 × 6) som syns i de tomma fälten
    page.click('[data-step=kg][data-i="0"][data-dir="1"]')
    assert page.evaluate("workoutsOn(TODAY)[0].sets.bankpress[0].kg") == 85
    page.click('[data-step=kg][data-i="0"][data-dir="1"]')
    page.click('[data-step=reps][data-i="0"][data-dir="-1"]')
    assert page.evaluate("JSON.stringify(workoutsOn(TODAY)[0].sets.bankpress[0])") == '{"kg":87.5,"reps":5}'
    # Alla set avbockade: fokus går vidare till nästa övning
    for i in range(4):
        page.click(f'[data-ok=bankpress][data-i="{i}"]')
    assert page.evaluate("focus.idx") == 1
    assert "Lutande hantelpress" in page.inner_text(".focus h2")
    # Till sista övningen och spara passet
    page.click(f'[data-focusgo="{page.evaluate("S.plan.days[0].ex.length - 1")}"]')
    page.click("[data-fend]")
    page.click("[data-focusend]")
    assert page.evaluate("focus") is None and page.evaluate("tab") == "idag"
    assert "Passet klart!" in page.inner_text(".passdone") and page.locator("#nav.hidden").count() == 1
    page.click(".passdone .wide[data-passdoneclose]")
    assert page.locator(".passdone").count() == 0
    assert page.evaluate("workoutsOn(TODAY)[0].done") is True
    assert page.evaluate("window.__wake") == ["på", "av"]


def test_ovningar_visar_utrustning_och_hur_vikten_skrivs(page):
    open_app(page)
    assert page.evaluate("Object.keys(EX).filter(id => !['cardio', 'stretch'].includes(EX[id].cat) && !GEAR[gearOf(id)])") == []
    assert page.evaluate("Object.keys(EX).filter(id => !EX[id].A || !EX[id].cues.length)") == []
    assert page.evaluate("Object.keys(EX).length") >= 75
    page.evaluate("modal = { info: 'bencurl' }; render()")
    assert "Maskin" in page.inner_text(".gearbox") and "sprinten" in page.inner_text(".gearbox")
    page.evaluate("modal = { info: 'bankpress' }; render()")
    assert "stången (oftast 20 kg)" in page.inner_text(".gearbox")


def test_upplagg_har_tillbaka_till_trana(page):
    start(page)
    go(page, "pass")
    page.click('.tr-more [data-tab="upplagg"]')
    page.click(".backlink")
    assert page.evaluate("tab") == "pass" and page.evaluate("draft") is None
    # Träningsschemat nås också från Inställningar, under Träning
    go(page, "profil")
    assert page.locator('.pgroup [data-tab="upplagg"]').count() == 1


def test_utseende_kan_valjas(page):
    start(page)
    prof(page, "utseende")
    page.click('[data-theme-set="dark"]')
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    page.reload()
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    assert page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(13, 14, 16)"
    prof(page, "utseende")
    page.click('[data-theme-set="auto"]')
    assert page.evaluate("document.documentElement.dataset.theme") is None


def test_upplagg_och_ovningar_andras_pa_ett_stalle(page):
    start(page)
    # Upplägget nås från Träna och är bara program, antal pass och dagar
    go(page, "pass")
    page.click('.tr-more [data-tab="upplagg"]')
    assert page.evaluate("tab") == "upplagg" and "Träna" in page.inner_text(".backlink")
    assert page.locator("[data-openpick^=draft], [data-prof], [data-dedit]").count() == 0
    page.click('[data-count="4"]')
    page.click("[data-daysopen]")
    page.click('[data-mode="fixed"]')
    page.click("[data-savesetup]")
    assert page.evaluate("tab") == "pass" and page.evaluate("[S.plan.count, S.plan.mode]") == [4, "fixed"]
    # Övningarna ändras i passet: ett blad per övning, Avbryt ångrar och Spara sparar
    pick(page, page.evaluate("todaysPass().d.id"))
    d = page.evaluate("currentPassDay().id")
    ex = page.evaluate(f"dayById('{d}').ex.map(x => [x.id, x.sets, x.reps])")
    page.click("[data-edit]")
    page.click('[data-exsheet="0"]')
    page.click(".sheet [data-xdel]")
    assert page.locator("[data-exsheet]").count() == len(ex) - 1
    page.click("[data-editcancel]")
    assert not page.evaluate("editing") and page.evaluate(f"dayById('{d}').ex.map(x => [x.id, x.sets, x.reps])") == ex
    page.click("[data-edit]")
    page.click('[data-exsheet="0"]')
    page.click('.sheet [data-exstep="sets"][data-dir="1"]')
    page.click('.sheet [data-exstep="warm"][data-dir="1"]')
    page.click('.sheet [data-exstep="reps"][data-dir="1"]')
    page.click(".sheet [data-exsheetclose]")
    page.click('[data-exsheet="1"]')
    page.click(".sheet [data-xdel]")
    page.click("button.primary[data-edit]")
    got = page.evaluate(f"dayById('{d}').ex")
    assert not page.evaluate("editing") and len(got) == len(ex) - 1
    assert [got[0]["sets"], got[0]["warm"], got[0]["reps"]] == [ex[0][1] + 1, 1, page.evaluate(f"stepReps('{ex[0][2]}', 1, '{ex[0][0]}')")]


def test_eget_pass_kan_doptas_i_trana(page):
    start(page)
    schema_page(page, "eget")
    page.click("[data-savesetup]")
    go(page, "pass")
    pick(page)
    page.click("[data-edit]")
    page.fill("[data-passname]", "Rygg & armar")
    page.press("[data-passname]", "Tab")
    assert page.evaluate("S.plan.days[0].name") == "Rygg & armar"


def test_logga_hela_passet_i_efterhand(page):
    start(page)
    d = page.evaluate("S.plan.days[0].id")
    # Passet efter dagen man loggar har vikter som blir förslag
    seed(page, f"S.log[TODAY] = {{workouts:[{{dayId:'{d}',done:true,sets:{{bankpress:[{{kg:80,reps:8,ok:true}}]}}}}],dailies:{{}},food:[]}}")
    page.evaluate(f"editDate = shift(TODAY, -3); tab = 'pass'; chosenDay = '{d}'; render()")
    assert page.locator("[data-focusstart]").count() == 0 and page.locator(".pastlog").count() == 1
    assert page.get_attribute('[data-set=bankpress][data-f=kg][data-i="0"]', "placeholder") == "80"
    page.click("[data-fillall]")
    w = page.evaluate("workoutsOn(shift(TODAY, -3))[0]")
    assert w["sets"]["bankpress"][0] == {"kg": 80, "reps": 8, "ok": True} and w["done"] is True
    # Ett eget värde skrivs direkt i vyn
    page.fill('[data-set=bankpress][data-f=kg][data-i="1"]', "85")
    page.press('[data-set=bankpress][data-f=kg][data-i="1"]', "Tab")
    assert page.evaluate("workoutsOn(shift(TODAY, -3))[0].sets.bankpress[1].kg") == 85


def test_utveckling_visar_personbasta_och_okning(page):
    start(page)
    d = page.evaluate("S.plan.days[0].id")
    seed(page, f"""S.log[shift(TODAY, -30)] = {{workouts:[{{dayId:'{d}',done:true,sets:{{bankpress:[{{kg:60,reps:8,ok:true}}]}}}}],dailies:{{}},food:[]}};
      S.log[shift(TODAY, -2)] = {{workouts:[{{dayId:'{d}',done:true,sets:{{bankpress:[{{kg:72.5,reps:6,ok:true}},{{kg:70,reps:8,ok:true}}]}}}}],dailies:{{}},food:[]}}""")
    go(page, "historik")
    page.click('[data-hview="utveckling"]')
    row = page.locator('.hstr[data-chart="bankpress"]')
    assert "72,5 kg × 6" in row.inner_text() and "+12,5 kg" in row.inner_text()
    # Framsteg: den största ökningen, med var man började
    win = page.inner_text(".hwins")
    assert "Bänkpress +12,5 kg" in win and "60 kg × 8" in win
    assert "2" in page.inner_text(".hstat >> nth=0")
    row.click()
    assert page.locator(".sheet .ch-bars").count() == 1


def test_recept_byggs_och_loggas_per_portion(page):
    start(page)
    go(page, "kost")
    add_to(page, 3)
    page.click(".addpage [data-rlist]")
    page.click("[data-rnew]")
    page.fill("#rname", "Lasagne")
    page.fill("#ring", "500 g nötfärs, 2 dl grädde, okändgrej")
    page.click("[data-ringadd]")
    assert page.evaluate("recipeEdit.items.length") == 2
    assert "okändgrej" in page.inner_text(".recpage") and page.input_value("#ring") == "okändgrej"
    page.click('[data-rport="1"]')   # 5 portioner
    total = page.evaluate("recipeTotal(recipeEdit).kcal")
    page.click("[data-rsave]")
    assert page.evaluate("S.recipes.map(r => [r.name, r.portions])") == [["Lasagne", 5]]
    # Recepten är en egen sida; det sparade receptet visas öppet
    assert page.evaluate("tab") == "recept" and "Lasagne" in page.inner_text("h1")
    page.click('[data-ruse="0"]')
    f = page.evaluate("day().food.at(-1)")
    assert f["name"] == "Lasagne" and f["meal"] == 3 and abs(f["kcal"] - total / 5) <= 1
    # Knappen svarar själv, sedan tillbaka i Kost på middagens sida; receptet syns bland förslagen i andra måltider
    assert "Tillagt i middag" in page.inner_text('[data-ruse="0"].flashed') and page.locator(".toast").count() == 0
    page.wait_for_function("tab === 'kost' && mealPage === 3")
    assert "Lasagne" in page.inner_text(".kitems")
    page.click('[data-sheetmeal="1"]')
    assert page.locator('.qadd:has-text("Lasagne")').count() == 1


def test_forslag_sorteras_efter_maltiden_och_har_tak(page):
    start(page)
    many = ",".join(f"{{name:'Sak {i}', kcal:{100 + i}, protein:1, meal:2}}" for i in range(40))
    seed(page, f"""S.log[shift(TODAY, -1)] = {{workouts:[], dailies:{{}}, food:[{{name:'Gröt', kcal:300, protein:10, meal:0}}, {many}]}};
      S.log[shift(TODAY, -2)] = {{workouts:[], dailies:{{}}, food:[{{name:'Gröt', kcal:300, protein:10, meal:0}}]}};
      S.favs = [{{name:'Kaffe', kcal:20, protein:1}}]""")
    go(page, "kost")
    add_to(page, 0)
    # Senast använda har ett tak, och det man brukar äta till frukost visas för sig: Gröt, inte mellanmålen
    assert page.evaluate("quickCache.length") <= 20
    text = page.inner_text("#app")
    vanliga = text.split("VANLIGA FÖR FRUKOST")[1] if "VANLIGA FÖR FRUKOST" in text else text.split("Vanliga för frukost")[1]
    vanliga = vanliga.split("SENAST ANVÄNDA")[0].split("Senast använda")[0]
    assert vanliga.strip().startswith("Gröt") and "Sak 39" not in vanliga


def test_superset_vaxlar_och_vilar_efter_varvet(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-edit]")
    page.click('[data-exsheet="0"]')
    page.click('.sheet [data-ss][data-idx="0"]')   # bänkpress + lutande hantelpress
    assert page.evaluate("S.plan.days[0].ex[0].ss") is True
    page.click(".sheet [data-exsheetclose]")
    assert "SUPERSET" in page.inner_text(".ssgroup").upper()
    page.click("button.primary[data-edit]")
    assert "A1" in page.inner_text('.exlist .exrow2 >> nth=0') and "A2" in page.inner_text('.exlist .exrow2 >> nth=1')
    page.click("[data-focusstart]")
    page.click('[data-ok=bankpress][data-i="0"]')
    # Direkt till nästa övning i varvet, utan vila
    assert page.evaluate("focus.idx") == 1 and page.locator(".rest:not(.hidden)").count() == 0
    page.click('[data-ok=lutande_hantelpress][data-i="0"]')
    # Varvet klart: vila och tillbaka till bänkpress
    assert page.evaluate("focus.idx") == 0 and page.evaluate("rest.end > Date.now()") is True


def test_hem_visar_dagens_kalorier(page):
    start(page)
    seed(page, "logFood({name: 'Gröt', kcal: 300, protein: 10}, 0)")
    go(page, "idag")
    goal = page.evaluate("macros().kcal")
    card = page.inner_text('.h3-card[data-tab="kost"]')
    assert "300" in card and f"{goal:,}".replace(",", "\xa0") in card
    page.click('.h3-card[data-tab="kost"]')
    assert page.evaluate("tab") == "kost"


def test_aktivitet_loggas_och_raknas_som_pass(page):
    start(page)
    go(page, "pass")
    assert page.locator("text=Kommande").count() == 0
    page.click('.tr-tile[data-actnew]')
    page.click('[data-actpick="Padel"]')
    page.click('[data-actset="60"]')
    page.click('[data-actmin="5"]')
    page.click('[data-actmin="5"]')
    page.click('[data-actmin="5"]')   # 75 min
    page.click('[data-actint="3"]')
    page.click("[data-actsave]")
    assert page.evaluate("S.log[TODAY].acts.map(({name,min,int}) => ({name,min,int}))") == [{"name": "Padel", "min": 75, "int": 3}]
    assert page.evaluate("weekSummary(weekStart(TODAY)).passes") == 1
    # En egen aktivitet, och dagens aktiviteter syns under rutorna i Träna
    page.click('.tr-tile[data-actnew]')
    page.fill("#actq", "Kanotpaddling")
    page.click("[data-actown]")
    page.click('[data-actset="15"]')   # 15 min: räknas inte som pass
    page.click("[data-actsave]")
    assert page.evaluate("S.log[TODAY].acts.length") == 2 and page.evaluate("weekSummary(weekStart(TODAY)).passes") == 1
    go(page, "pass")
    assert "Kanotpaddling" in page.inner_text("main") and "15 min" in page.inner_text("main")
    # Förbrända kcal läggs bara till när man valt det
    goal = page.evaluate("macros().kcal")
    prof(page, "aktiviteter")
    page.click("[data-actkcal]")
    go(page, "kost")
    assert page.evaluate("macros().kcal + burnedOn(TODAY)") > goal
    assert f"{goal + page.evaluate('burnedOn(TODAY)'):,}".replace(",", "\xa0") in page.inner_text(".dayring")
    # Ändra och ta bort
    go(page, "pass")
    page.click('[data-actedit="1"]')
    page.click("[data-actdel]")
    assert page.evaluate("S.log[TODAY].acts.length") == 1


def test_vanliga_livsmedel_tolkas_ratt(page):
    open_app(page)
    assert page.evaluate("FOODS.length > CURATED + 1000")   # Livsmedelsverkets lista har laddats efter appen
    got = page.evaluate("""() => ['100 g krossade tomater', '1 cappuccino', '1 cola zero', '1 läsk', '100 g spenat',
      '1 smörgås', '1 dl granola', '2 frukostägg', '250 g lasagneplattor'].map(t => { const i = parseFood(t).items[0]; return [i.name, i.kcal]; })""")
    assert got == [["Krossade tomater", 24], ["Cappuccino", 81], ["Cola zero", 1], ["Läsk", 139], ["Spenat", 23],
                   ["Smörgås", 150], ["Granola", 184], ["Ägg", 154], ["Lasagneplattor", 900]]


def test_dailys_under_passet(page):
    start(page)
    seed(page, "S.daily = [{id:'plankan',sets:3,reps:'45 sek'},{id:'lop',sets:1,reps:''}]")
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    page.click("[data-fmore]")
    assert "Dailys 0/2" in page.inner_text("[data-fdopen]")
    page.click("[data-fdopen]")
    assert page.locator(".overlay [data-dedit]").count() == 0
    tick(page, 'plankan', '.overlay ')
    assert page.evaluate("dailyDone(TODAY, 'plankan')") is True
    assert page.locator(".overlay").count() == 1   # fönstret står kvar tills man stänger
    page.click(".overlay button.wide[data-fdclose]")
    assert page.locator(".overlay").count() == 0 and page.locator(".focus").count() == 1
    page.click("[data-fmore]")
    assert "Dailys 1/2" in page.inner_text("[data-fdopen]")


def test_vikten_foljer_med_och_orimliga_tal_begransas(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    page.click('[data-focusgo="1"]')   # Lutande hantelpress, första gången
    kg = lambda i: page.locator(f'[data-set=lutande_hantelpress][data-f=kg][data-i="{i}"]')
    kg(0).fill("1000000")
    kg(0).press("Enter")
    assert kg(0).input_value() == "500"
    assert "Högst 500 kg" in page.inner_text(".toast")
    kg(0).fill("24")
    kg(0).press("Enter")
    page.click('[data-ok=lutande_hantelpress][data-i="0"]')
    # Nästa set visar samma vikt som förslag
    assert kg(1).get_attribute("placeholder") == "24"
    page.click('[data-ok=lutande_hantelpress][data-i="1"]')
    assert kg(2).get_attribute("placeholder") == "24"
    assert page.evaluate("workoutsOn(TODAY)[0].sets.lutande_hantelpress[1].kg") == 24
    # Stegen utgår också från vikten i setet före
    page.click('[data-step=kg][data-i="2"][data-dir="1"]')
    assert page.evaluate("workoutsOn(TODAY)[0].sets.lutande_hantelpress[2].kg") == 26


def test_bilder_ar_stilla_i_listor_men_animeras_ensamma(page):
    start(page)
    go(page, "pass")
    assert page.locator(".thumb animate").count() == 0
    pick(page, page.evaluate("todaysPass().d.id"))
    page.click('[data-focusex="0"]')
    page.click(".focus .thumb")
    assert page.locator(".sheet .fig animate").count() > 0


def test_forslag_i_efterhand_tar_narmaste_gangen(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 10, 22, 12, 0))
    start(page)
    seed(page, """const D = S.plan.days;
      S.log['2026-10-15'] = {workouts:[{dayId:D[0].id,done:true,sets:{militarpress:[{kg:40,reps:8,ok:true}]}}],dailies:{},food:[]};
      S.log['2026-10-01'] = {workouts:[{dayId:D[0].id,done:true,sets:{bankpress:[{kg:70,reps:8,ok:true}]}}],dailies:{},food:[]}""")
    # Ett pass den 8 oktober i efterhand: militärpress gjordes först efteråt, bänkpress före
    go(page, "historik")
    page.click('[data-histday="2026-10-08"]')
    page.click("[data-hpass='']")
    pick(page, page.evaluate("S.plan.days[0].id"))
    open_ex(page, "militarpress")
    assert page.get_attribute('[data-set=militarpress][data-f=kg][data-i="0"]', "placeholder") == "40"
    # Förslagen är det som faktiskt lyftes närmast före (eller efter), inte en höjning
    assert page.get_attribute('[data-set=bankpress][data-f=kg][data-i="0"]', "placeholder") == "70"

def test_vilotimer(page):
    start(page, "window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; };")
    go(page, "pass")
    open_ex(page, "bankpress")
    page.click('[data-ok=bankpress][data-i="0"]')
    assert page.inner_text(".rest-time") == "1:30"
    page.click('.frestctl [data-restadd="15"]')
    assert page.inner_text(".frest-time") == "1:45"
    # En dialog i fokusläget når ända ned; timern ligger i fokuslistan och inte ovanpå
    open_ex(page, "militarpress")
    page.click('[data-info=militarpress]')
    page.wait_for_timeout(100)
    assert page.locator(".sheet").bounding_box()["y"] + page.locator(".sheet").bounding_box()["height"] >= page.viewport_size["height"] - 1
    page.click(".sheet [data-close]")
    open_ex(page, "sidolyft")
    page.click('[data-ok=sidolyft][data-i="0"]')
    assert page.inner_text(".rest-time") == "1:00"
    page.evaluate("rest.end = Date.now() + 500")
    page.wait_for_function("rest.el && rest.el.classList.contains('ding')")
    # Kort vibration när setet bockas av (25 ms), och mönstret när vilan är slut
    assert page.evaluate("window.__vib")[-1] == [200, 100, 200] and page.evaluate("window.__vib.filter(v => Array.isArray(v)).length") == 1
    page.click(".frestctl [data-restskip]")
    assert page.locator(".rest").count() == 0


# ---------- Dailys, vikt och påminnelser ----------

def test_dailys_flyttas_over_fran_gammalt_format(page):
    open_app(page)
    page.evaluate("""() => { localStorage.setItem('ppl-traning-v2', JSON.stringify({v:2, setupDone:true, meals:[],
      plan:{program:'ppl',count:3,mode:'flex',weekdays:[0,2,4],days:makeDays('ppl',3)},
      dailies:{mage:{on:true,ex:[{id:'plankan',sets:3,reps:'45 s'}]},lop:{on:true},steg:{on:true}},
      log:{'2026-01-05':{workout:null,dailies:{mage:{plankan:true},lop:{km:5,min:30},steg:true},food:[]}}})); }""")
    page.reload()
    assert page.evaluate("S.daily.map(e => e.id)") == ["plankan", "lop", "promenad"]
    assert page.evaluate("S.log['2026-01-05'].dailies") == {"lop": {"km": 5, "min": 30}, "plankan": True, "promenad": True}
    # Löpning med km och minuter finns i dailys-panelen
    go(page, "pass")
    page.evaluate("trSheet = 'dailys'; render()")
    tick(page, 'plankan')
    assert page.evaluate("dailyDone(TODAY, 'plankan')")
    # Löpningen får samma bock när km är ifyllt
    run_ok = "document.querySelector('[data-runcheck=lop]').classList.contains('on')"
    assert page.evaluate(run_ok) is False
    page.click("[data-runcheck=lop]")
    assert page.evaluate("document.activeElement.dataset.f") == "km"
    page.fill("[data-run=lop][data-f=km]", "5")
    page.press("[data-run=lop][data-f=km]", "Tab")
    assert page.evaluate(run_ok) is True
    # Inga pilar i sifferfälten som tar plats från siffrorna
    assert page.evaluate("getComputedStyle(document.querySelector('[data-run=lop]')).appearance") == "textfield"


def test_kroppsvikt_en_gang_i_veckan_och_kalorimal(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 10, 22, 8, 0))   # torsdag
    open_app(page)
    to_step(page, 3)
    page.click('[data-goalpick="cut"]')
    page.click("[data-savesetup]")
    seed(page, "S.weights['2026-10-15'] = 82; S.weights['2026-10-16'] = 81.8")
    # Vägningen görs på sidan Vikt (inte från Hem)
    prof(page, "vikt")
    page.evaluate("wDraft = 70")
    page.click("[data-wsave]")
    assert page.evaluate("S.weights['2026-10-22']") == 70 and page.evaluate("S.profile.weight") == 70
    assert page.evaluate("kcalGoal()") < 2360
    go(page, "idag")
    assert page.locator('[data-tab="vagning"]').count() == 0
    # Vikten kan döljas och visas igen
    prof(page, "vikt")
    page.click("[data-showweight]")
    go(page, "historik")
    assert page.locator('.card:has(h2:text-is("Vikt"))').count() == 0
    prof(page, "vikt")
    page.click("[data-showweight]")


def test_paminnelse_i_kalendern(page):
    start(page)
    prof(page, "paminnelse")
    page.fill("#remtime", "06:30")
    page.press("#remtime", "Tab")
    with page.expect_download() as dl:
        page.click("[data-remcal]")
    ics = open(dl.value.path(), newline="").read()
    assert "RRULE:FREQ=DAILY" in ics and "T063000" in ics and "\r\n" in ics


# ---------- Kost ----------

def test_fritext_forslag_och_felstavning(page):
    start(page)
    go(page, "kost")
    add_to(page, 1)
    assert page.evaluate("parseFood('2 dl mjölk och 2 ägg').kcal") == 246
    assert page.evaluate("parseFood('ryggbif').items[0].corrected") == "Ryggbiff"
    # Ord som inte går att tolka blir en fråga med förslag; ett val ersätter ordet och behåller mängden
    page.type("#fname", "150 g ryggbf")
    page.click('[data-fpick="0:0"]')
    assert page.input_value("#fname") == "150 g ryggbiff"
    assert "195 kcal" in page.inner_text("#fpreview")
    page.focus("#fname"); page.keyboard.press("End"); page.keyboard.type(" och kottbu")
    assert "Köttbull" in page.inner_text(".fask")
    assert page.locator("#faddbtn").is_disabled()   # inget läggs till förrän allt är tolkat
    page.click('.fask [data-fpick$=":0"]')
    assert "Lägg till i lunch ·" in page.inner_text("#faddbtn")
    page.click("[data-addfood]")
    assert page.evaluate("day().food.length") == 2 and page.evaluate("mealPage") == 1 and page.locator(".addpage").count() == 1


def test_kost_maltider_forslag_mangd_och_upprepa(page):
    start(page)
    seed(page, """S.log[shift(TODAY, -1)] = {workouts:[], dailies:{}, food:[
      {name:'Gröt', kcal:300, protein:10, meal:0}, {name:'Ägg', kcal:154, protein:13, meal:0, qty:2, per:{kcal:77, protein:6.5}},
      {name:'Pasta', kcal:700, protein:25, meal:1}]}""")
    go(page, "kost")
    amounts = lambda meal: page.evaluate(f"day().food.filter(f => f.meal === {meal}).map(f => [f.name, f.kcal, f.amt ? f.amt.n + ' ' + f.amt.unit : ''])")
    # Översikten visar bara måltiderna; att lägga till sker på en egen sida per måltid
    assert page.locator("#fname").count() == 0
    # Som igår: gammalt "Ägg × 2" har fått mängden 2 st
    add_to(page, 0)
    page.click('[data-repeat="0"]')
    page.click('#faddbtn')
    assert page.evaluate("mealPage") is None
    assert amounts(0) == [["Gröt", 300, ""], ["Ägg", 154, "2 st"]]
    # Fritext i lunch
    add_to(page, 1)
    page.fill("#fname", "1 banan")
    assert page.inner_text("#faddbtn") == "Lägg till i lunch · 108 kcal"
    page.click("[data-addfood]")
    assert page.evaluate("day().food.at(-1).meal") == 1
    # Ett förslag läggs bland valda livsmedel med senaste mängden, och kommer in i måltiden med Klar
    page.click('.qadd:has-text("Ägg") [data-stagequick], .qadd:has-text("Ägg") [data-stagecommon] >> nth=0')
    assert "Valda livsmedel (1)" in page.inner_text(".staged-foods")
    # Det som redan finns i lunchen syns överst
    assert "I LUNCHEN · 1" in page.inner_text(".current-meal").upper() and page.locator(".current-meal .kirow").count() == 1
    # Klar syns även i ett lågt fönster
    page.set_viewport_size({"width": 1200, "height": 500})
    klar = page.locator("#faddbtn").bounding_box()
    assert klar["y"] + klar["height"] <= 500
    page.set_viewport_size({"width": 390, "height": 844})
    page.click('#faddbtn')
    assert page.evaluate("mealPage") is None and page.locator(".addpage").count() == 0
    assert amounts(1)[-1] == ["Ägg", 154, "2 st"]
    page.click('[data-addto="1"] >> nth=0')
    assert "262 KCAL" in page.inner_text(".current-meal h2").upper()
    assert "Ägg" in page.inner_text(".kitems") and "2 st" in page.inner_text(".kitems")
    # Livsmedlets sida: mängd, favorit med sin mängd, ta bort
    i = page.evaluate("day().food.findIndex(f => f.meal === 1 && f.name === 'Ägg')")
    page.click(f'[data-fooditem="{i}"]')
    page.click('.itempage [data-astep="-1"]')
    assert amounts(1)[-1] == ["Ägg", 77, "1 st"]
    page.click('.itempage [data-astep="1"]')
    page.click('.itempage [data-astep="1"]')
    assert amounts(1)[-1] == ["Ägg", 231, "3 st"]
    page.click("[data-itemfav]")
    assert page.evaluate("S.favs.map(f => [f.name, f.amt.n, f.amt.unit])") == [["Ägg", 3, "st"]]
    page.click(".itempage [data-delfood]")
    assert page.locator(".itempage").count() == 0 and page.evaluate("mealPage") == 1
    assert page.evaluate("day().food.some(f => f.meal === 1 && f.name === 'Ägg')") is False
    # Frukosten sparad som måltid: föreslås bara till frukost och loggas del för del
    page.click("[data-mealback]")
    page.click('[data-addto="0"] >> nth=0')
    page.click('[data-savegroup="0"]')
    page.click("[data-mealback]")
    add_to(page, 3)
    assert page.locator('.saved-meals [data-usemeal]').count() == 0
    page.click('#faddbtn')
    page.evaluate("day().food = day().food.filter(f => f.meal !== 0); mealPage = null; save(); render()")
    add_to(page, 0)
    page.click('.saved-meals [data-usemeal]')
    assert amounts(0) == [["Gröt", 300, ""], ["Ägg", 154, "2 st"]]
    page.click('#faddbtn')


def test_hela_garadagen_och_sparad_maltid_med_ett_tryck(page):
    start(page)
    seed(page, """S.log[shift(TODAY, -1)] = {workouts:[], dailies:{}, food:[
      {name:'Gröt', kcal:300, protein:10, meal:0}, {name:'Pasta', kcal:700, protein:25, meal:1}]};
      S.meals = [{name:'Gröt, kaffe', kcal:320, protein:11, slot:0, items:[{name:'Gröt', kcal:300, protein:10}, {name:'Kaffe', kcal:20, protein:1}]}]""")
    go(page, "kost")
    assert "hela dagen, 1\xa0000 kcal" in page.inner_text("[data-repeatday]")
    # Sparad frukost syns direkt när frukost är vald, inte för lunch
    add_to(page, 1)
    assert page.locator("[data-usemeal]").count() == 0
    page.click('[data-sheetmeal="0"]')
    page.click('[data-usemeal][data-meal="0"]')
    page.click('#faddbtn')
    assert page.evaluate("day().food.map(f => [f.name, f.meal])") == [["Gröt", 0], ["Kaffe", 0]]
    assert page.locator('.kdnav').count() == 1
    assert page.locator("[data-repeatday]").count() == 0   # dagen är inte tom längre
    page.evaluate("day().food = []; save(); render()")
    page.click("[data-repeatday]")
    assert page.evaluate("day().food.map(f => [f.name, f.meal, f.kcal])") == [["Gröt", 0, 300], ["Pasta", 1, 700]]


def test_uppskattningar_raknas_inte_dubbelt(page):
    start(page)
    seed(page, "S.log[shift(TODAY, -1)] = {workouts:[], dailies:{}, food:[{name:'Pasta', kcal:700, protein:25, meal:1}]}")
    go(page, "kost")
    add_to(page, 2)
    page.click('[data-fpanel="kcal"]')
    page.fill("#fkcal", "300")
    assert page.inner_text("#faddbtn") == "Lägg till i mellanmål · 300 kcal"
    page.click("#faddbtn")
    assert page.evaluate("(({_id,_ts,...f}) => f)(day().food.at(-1))") == {"name": "Uppskattning", "kcal": 300, "protein": 17, "meal": 2, "est": True}
    # Uppskattningen är aldrig ett förslag eller en favorit
    assert page.locator('.qadd:has-text("Uppskattning")').count() == 0
    # Riktig mat i samma måltid: varning på måltidens sida och ett tryck för att ta bort uppskattningen
    page.click('.qadd:has-text("Pasta")')
    page.click('#faddbtn')
    page.click('[data-addto="2"] >> nth=0')
    assert "räknas dubbelt" in page.inner_text(".kitems")
    page.click(".kirow.est [data-mdel]")
    assert page.evaluate("day().food.filter(f => f.meal === 2).map(f => f.name)") == ["Pasta"]
    page.click("[data-mealback]")
    # En uppskattning visas som just det och kan inte bli favorit
    page.evaluate("day().food.push({name: 'Uppskattning', kcal: 600, protein: 30, meal: 3, est: true}); render()")
    page.click('[data-addto="3"] >> nth=0')
    assert "≈ Uppskattning" in page.inner_text(".kitems")
    page.click(f'[data-fooditem="{page.evaluate("day().food.length - 1")}"]')
    assert page.locator("[data-itemfav]").count() == 0


def test_gammal_mat_far_mangd_och_protein_ar_gront_over_malet(page):
    start(page)
    seed(page, """S.favs = [{name: 'Lunch (ca 830 kcal)', kcal: 830, protein: 48}, {name: 'ägg', kcal: 77, protein: 7}];
      S.log[shift(TODAY, -1)] = {workouts: [], dailies: {}, food: [
        {name: 'ägg', kcal: 385, protein: 35, meal: 0, qty: 5, per: {kcal: 77, protein: 7}},
        {name: 'Lunch (ca 830 kcal)', kcal: 830, protein: 48, meal: 1},
        {name: 'ägg', kcal: 100, protein: 9, meal: 2}]};
      day().food.push({name: 'Kvarg', kcal: 600, protein: 200, meal: 0})""")
    L = page.evaluate("S.log[shift(TODAY, -1)].food")
    assert [L[0]["name"], L[0]["amt"]["n"], L[0]["amt"]["unit"], L[0]["kcal"]] == ["Ägg", 5, "st", 385]
    assert L[1].get("est") is True
    assert L[2]["name"] == "ägg" and L[2]["kcal"] == 100 and L[2].get("plain") is True   # egna kcal skrivs aldrig över
    assert page.evaluate("S.favs.map(f => f.name)") == ["ägg"]
    go(page, "kost")
    assert page.evaluate("document.querySelector('.dayring .bar.prot').classList.contains('ok')") is True


def test_mangd_styr_kalorierna(page):
    start(page)
    go(page, "kost")
    add_to(page, 1)
    page.fill("#fname", "bolognese")
    page.click(".addpage h1")
    row = page.locator("[data-drow]").first
    assert "Spaghetti bolognese" in row.inner_text() and "675 kcal" in row.inner_text()
    assert row.locator(".famt").inner_text() == "1 portion"
    row.locator("[data-amtopen]").click()
    assert row.locator(".amt-u").input_value() == "portion"
    # Byt till gram och skriv 100 g; kcal räknas om
    row.locator(".amt-u").select_option("g")
    assert row.locator(".amt-n").input_value() == "450"
    row.locator(".amt-n").fill("100")
    assert "150 kcal" in row.inner_text()
    # − och + stegar mängden: 50 g åt gången
    row.locator('[data-astep="1"]').click()
    assert row.locator(".amt-n").input_value() == "150" and "225 kcal" in row.inner_text()
    row.locator('[data-astep="-1"]').click()
    assert row.locator(".amt-n").input_value() == "100"
    # Fälten för egna kcal syns inte när allt känns igen
    assert page.locator(".addpage .manual").is_hidden()
    page.click("[data-addfood]")
    f = page.evaluate("day().food[0]")
    assert [f["name"], f["kcal"], f["protein"], f["amt"]["n"], f["amt"]["unit"]] == ["Spaghetti bolognese", 150, 7, 100, "g"]
    # Ändra mängden i efterhand på det loggade
    page.click('[data-fooditem="0"]')
    page.locator('[data-iamt="n"]').fill("300")
    page.locator('[data-iamt="n"]').press("Enter")
    page.wait_for_function("day().food[0].kcal === 450")
    page.locator('[data-iamt="u"]').select_option("portion")
    page.wait_for_function("day().food[0].amt.unit === 'portion'")
    assert page.evaluate("[day().food[0].amt.n, day().food[0].kcal]") == [0.5, 338]
    page.click('.itempage [data-astep="1"]')
    assert page.evaluate("[day().food[0].amt.n, day().food[0].kcal]") == [1, 675]
    # Två ägg: flera rader i en text blir var sin rad med sin mängd
    page.click(".pagefoot [data-itemclose]")
    page.click("[data-mealback]")
    add_to(page, 0)
    page.fill("#fname", "2 ägg och 1 dl mjölk")
    page.click(".addpage h1")
    page.click("[data-addfood]")
    assert page.evaluate("day().food.filter(f => f.meal === 0).map(f => [f.name, f.amt.n, f.amt.unit, f.kcal])") == [["Ägg", 2, "st", 154], ["Mjölk", 1, "dl", 46]]


def test_streckkod_fran_open_food_facts(page):
    start(page, "window.BarcodeDetector = class { async detect() { return window.__code ? [{ rawValue: window.__code }] : []; } };")
    go(page, "kost")
    add_to(page, 0)
    page.click(".addpage [data-scan]")
    page.wait_for_function("scanner.stream !== null")
    page.evaluate("window.__code = '7310000000001'")
    page.wait_for_selector(".scan-product")
    page.fill("#scangrams", "200")
    assert "92 kcal" in page.inner_text("#scancalc")
    page.click("[data-scanlog]")
    assert page.evaluate("day().food[0].kcal") == 92
    page.click("[data-scan]")
    page.fill("#scancode", "0000000000017")
    page.click("[data-scanlookup]")
    page.wait_for_function("document.querySelector('#scanstatus').textContent.includes('finns inte')")


# ---------- Lagring ----------

FROZEN_CLOUD = r"""
(() => {
  const deepFreeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o); } return o; };
  const store = JSON.parse(sessionStorage.getItem('mockstore') || '{}');
  const col = {
    get: async () => { const docs = Object.entries(store).map(([id, d]) => ({ id, data: () => deepFreeze(JSON.parse(JSON.stringify(d))) })); return { empty: !docs.length, docs }; },
    doc: id => ({ set: async d => { store[id] = d; sessionStorage.setItem('mockstore', JSON.stringify(store)); }, delete: async () => { delete store[id]; sessionStorage.setItem('mockstore', JSON.stringify(store)); } }),
  };
  window.claude = { use: async n => n === 'db' ? { collection: () => col } : n === 'user' ? { id: async () => 'u1' } : null };
})();
"""


def test_claude_lagring_med_frysta_snapshots(page):
    start(page, FROZEN_CLOUD)
    page.wait_for_function("Object.keys(JSON.parse(sessionStorage.getItem('mockstore') || '{}')).length > 0")
    page.evaluate("localStorage.clear()")
    page.reload()
    page.wait_for_function("cloud.status === 'cloud'")
    go(page, "kost")
    add_to(page, 0)
    page.fill("#fname", "1 dl mjölk")
    page.click("[data-addfood]")
    assert page.evaluate("S.log[TODAY].food.length") == 1


SUPABASE_MOCK = r"""
window.__db = JSON.parse(sessionStorage.getItem('mockdb') || '{}');
const keep = () => sessionStorage.setItem('mockdb', JSON.stringify(window.__db));
window.supabase = { createClient: () => ({
  auth: {
    session: JSON.parse(sessionStorage.getItem('sess') || 'null'),
    async getSession() { return { data: { session: this.session } }; },
    async signInWithOtp({ email }) { window.__mailed = email; return { error: null }; },
    async verifyOtp({ email, token }) { if (token !== '123456') return { error: { message: 'fel' } };
      this.session = { user: { id: 'u1', email } }; sessionStorage.setItem('sess', JSON.stringify(this.session)); return { error: null }; },
    async signOut() { this.session = null; sessionStorage.removeItem('sess'); return { error: null }; },
  },
  // Funktionerna i supabase/vanner.sql, i minnet. Inloggad användare är u1.
  async rpc(name, a = {}) {
    const st = window.__social || (window.__social = { profiles: {}, friends: [], activity: [], kudos: [], calls: [] });
    st.calls.push(name);
    const me = this.auth.session && this.auth.session.user.id, prof = st.profiles[me];
    const fail = message => ({ data: null, error: { message } });
    const friendsOf = u => st.friends.filter(f => f[0] === u).map(f => f[1]);
    if (window.__noSocial) return fail("Funktionen saknas");
    if (!me) return fail("Inte inloggad");
    switch (name) {
      case "driv_profile_get": return { data: prof ? { ...prof } : null, error: null };
      case "driv_profile_save":
        st.profiles[me] = { name: a.p_name, code: prof ? prof.code : "ANNA01", sharing: a.p_sharing };
        return { data: { ...st.profiles[me] }, error: null };
      case "driv_add_friend": {
        if (!prof) return fail("Skapa en profil först");
        const id = Object.keys(st.profiles).find(k => st.profiles[k].code === a.p_code);
        if (!id) return fail("Hittade ingen med den koden");
        if (id === me) return fail("Det är din egen kod");
        st.friends.push([me, id], [id, me]);
        return { data: st.profiles[id].name, error: null };
      }
      case "driv_remove_friend": st.friends = st.friends.filter(f => !f.includes(a.p_friend) || !f.includes(me)); return { data: null, error: null };
      case "driv_friends": return { data: friendsOf(me).map(id => ({ id, name: st.profiles[id].name })), error: null };
      case "driv_log_activity": {
        if (!prof || !prof.sharing) return { data: null, error: null };
        st.activity = st.activity.filter(x => !(x.user_id === me && x.day === a.p_day && x.pass === a.p_pass));
        if (a.p_done) st.activity.push({ id: st.activity.length + 100, user_id: me, day: a.p_day, pass: a.p_pass, exercises: a.p_exercises });
        return { data: null, error: null };
      }
      case "driv_feed": return { data: st.activity.filter(x => (x.user_id === me || friendsOf(me).includes(x.user_id)) && st.profiles[x.user_id].sharing)
        .map(x => ({ ...x, name: st.profiles[x.user_id].name, mine: x.user_id === me,
          kudos: st.kudos.filter(k => k[0] === x.id).length, kudoed: st.kudos.some(k => k[0] === x.id && k[1] === me) }))
        .sort((x, y) => y.day.localeCompare(x.day)), error: null };
      case "driv_kudos": {
        const x = st.activity.find(y => y.id === a.p_activity);
        if (!x || !friendsOf(me).includes(x.user_id)) return fail("Inte en väns pass");
        const i = st.kudos.findIndex(k => k[0] === x.id && k[1] === me);
        if (i >= 0) st.kudos.splice(i, 1); else st.kudos.push([x.id, me]);
        return { data: null, error: null };
      }
      case "driv_delete_me": delete st.profiles[me]; st.deleted = me; return { data: null, error: null };
      case "driv_push_save": st.push = { ...a, user: me }; return { data: null, error: null };
      case "driv_push_delete": st.pushDeleted = a.p_endpoint; st.push = null; return { data: null, error: null };
    }
    return fail("okänd funktion " + name);
  },
  from: tableName => ({
    select: () => {
      const all = Object.entries(window.__db).map(([id, data]) => ({ id, data: JSON.parse(JSON.stringify(data)) }));
      const res = Promise.resolve({ data: all, error: null });
      res.in = (k, ids) => { const next = Promise.resolve({ data: all.filter(r => ids.includes(r.id)), error: null }); next.eq = () => next; return next; };
      res.eq = () => res;
      return res;
    },
    upsert: async row => { window.__db[row.id] = JSON.parse(JSON.stringify(row.data)); keep(); return { error: null }; },
    update: row => {
      const filters = [];
      const q = { eq(k, v) { filters.push([k, v]); return q; }, is(k, v) { filters.push([k,v]); return q; }, async select() {
        const id = filters.find(([k]) => k === 'id')[1];
        const expected = filters.find(([k]) => k === 'data->>_rev');
        if (!(id in window.__db) || (expected && (window.__db[id]._rev || null) !== expected[1])) return { data: [], error: null };
        window.__db[id] = JSON.parse(JSON.stringify(row.data)); keep();
        return { data: [{ id }], error: null };
      } };
      return q;
    },
    insert: async row => {
      if (tableName === 'driv_docs') {
        if (row.id in window.__db) return { error: { code: '23505' } };
        window.__db[row.id] = JSON.parse(JSON.stringify(row.data)); keep(); return { error: null };
      }
      if (window.__fbFail) return { error: { message: 'nere' } }; window.__fb = row; return { error: null }; },
    delete: () => {
      const filters = [];
      const q = { eq(k,v) { filters.push([k,v]); return q; }, is(k,v) { filters.push([k,v]); return q; },
        then(resolve) {
          const id = filters.find(([k]) => k === 'id')[1], rev = filters.find(([k]) => k === 'data->>_rev');
          if (id in window.__db && (!rev || (window.__db[id]._rev || null) === rev[1])) delete window.__db[id];
          keep(); return Promise.resolve({error:null}).then(resolve);
        } };
      return q;
    },
  }),
}) };
"""


def test_supabase_inloggning_synk_och_sammanslagning(page):
    page.context.route("**/config.js", lambda r: r.fulfill(
        body='window.DRIV_CONFIG = { supabaseUrl: "https://exempel.supabase.co", supabaseAnonKey: "nyckel" };',
        content_type="application/javascript"))
    start(page, SUPABASE_MOCK)
    page.evaluate("S.log['2026-01-05'] = {workout:null,dailies:{},food:[{name:'Macka',kcal:300,protein:10}]}; save()")
    prof(page, "konto")
    page.fill("#acctemail", "test@exempel.se")
    page.click("[data-sendcode]")
    page.wait_for_selector("#acctcode")
    page.fill("#acctcode", "000000")
    page.click("[data-verifycode]")
    page.wait_for_function("account.msg.includes('stämmer inte')")
    page.fill("#acctcode", "123456")
    page.click("[data-verifycode]")
    page.wait_for_function("account.step === 'in' && Object.keys(window.__db).length >= 2")
    assert "test@exempel.se" in page.inner_text(KONTO)
    # Rensad webbläsare: datan kommer tillbaka från kontot
    page.evaluate("localStorage.clear()")
    page.reload()
    page.wait_for_function("cloud.status === 'cloud'")
    assert page.evaluate("S.log['2026-01-05'].food[0].name") == "Macka"
    prof(page, "konto")
    page.click("[data-signout]")
    assert page.evaluate("cloud.status") == "local"



def test_logga_in_fran_startsidan(page):
    page.context.route("**/config.js", lambda r: r.fulfill(
        body='window.DRIV_CONFIG = { supabaseUrl: "https://exempel.supabase.co", supabaseAnonKey: "nyckel" };',
        content_type="application/javascript"))
    # Ett konto med färdigt upplägg och lite logg
    start(page, SUPABASE_MOCK)
    page.evaluate("S.log['2026-01-05'] = {workout:null,dailies:{},food:[{name:'Macka',kcal:300,protein:10}]}; save()")
    prof(page, "konto")
    page.fill("#acctemail", "test@exempel.se")
    page.click("[data-sendcode]")
    page.fill("#acctcode", "123456")
    page.click("[data-verifycode]")
    page.wait_for_function("account.step === 'in' && Object.keys(window.__db).length >= 2")
    # Ny enhet: tom webbläsare och utloggad, startsidan visas
    page.evaluate("localStorage.clear(); sessionStorage.removeItem('sess')")
    page.reload()
    assert page.locator('.welcome [data-peek]').count() == 1
    page.click('[data-welcomelogin="login"]')
    assert "Logga in" in page.inner_text(".login h1")
    assert "bara för att logga in" in page.inner_text(".login")
    page.fill("#acctemail", "test@exempel.se")
    page.click("[data-sendcode]")
    page.fill("#acctcode", "123456")
    page.click("[data-verifycode]")
    page.wait_for_function("account.step === 'in' && S.setupDone && tab === 'idag'")
    assert page.evaluate("S.log['2026-01-05'].food[0].name") == "Macka"
    assert page.locator("[data-savesetup]").count() == 0


def test_inloggad_utan_upplagg_far_besked(page):
    page.context.route("**/config.js", lambda r: r.fulfill(
        body='window.DRIV_CONFIG = { supabaseUrl: "https://exempel.supabase.co", supabaseAnonKey: "nyckel" };',
        content_type="application/javascript"))
    open_app(page, SUPABASE_MOCK)
    page.click("[data-welcomelogin]")
    page.fill("#acctemail", "ny@exempel.se")
    page.click("[data-sendcode]")
    page.fill("#acctcode", "123456")
    page.click("[data-verifycode]")
    page.wait_for_function("cloud.status === 'cloud'")
    text = page.inner_text("#app")
    assert "Inloggad som ny@exempel.se" in text and "inget sparat upplägg" in text
    assert page.locator("[data-welcomelogin]").count() == 0
    finish_setup(page)
    page.wait_for_function("window.__db.settings && window.__db.settings.setupDone")


def test_startsidan_utan_konto_visar_ingen_inloggning(page):
    open_app(page)
    assert page.locator("[data-welcomelogin]").count() == 0



SB_CONFIG = 'window.DRIV_CONFIG = { supabaseUrl: "https://exempel.supabase.co", supabaseAnonKey: "nyckel" };'


def login(page, email="test@exempel.se"):
    prof(page, "konto")
    page.fill("#acctemail", email)
    page.click("[data-sendcode]")
    page.fill("#acctcode", "123456")
    page.click("[data-verifycode]")
    page.wait_for_function("account.step === 'in' && cloud.status === 'cloud' && !cloud.pushing && window.__db.settings")


def month_doc(page):
    return page.evaluate("window.__db['m-' + TODAY.slice(0, 7)]")


def test_synk_tappar_inte_pass_som_loggats_offline(page):
    """Mat loggad på datorn och ett pass loggat på mobilen samma dag finns båda kvar."""
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    start(page, SUPABASE_MOCK)
    page.evaluate("day().food.push({name:'Gröt',kcal:300,protein:10}); save()")
    login(page)
    page.wait_for_function("(() => { const m = window.__db['m-' + TODAY.slice(0, 7)]; return m && m.days[TODAY]; })()")
    # Datorn loggar middag efter att mobilen senast synkade
    page.evaluate("""() => { const m = window.__db['m-' + TODAY.slice(0, 7)], L = m.days[TODAY];
      L.food.push({name:'Lax', kcal:500, protein:40}); L._t.food = Date.now() + 1000; }""")
    # Mobilen loggar ett set utan att ha sett middagen
    go(page, "pass")
    open_ex(page, "bankpress")
    page.click('[data-ok=bankpress][data-i="0"]')
    page.wait_for_function("""(() => { const L = window.__db['m-' + TODAY.slice(0, 7)].days[TODAY];
      return L.workouts && L.workouts.length && L.food.length === 2; })()""")
    L = month_doc(page)["days"][page.evaluate("TODAY")]
    assert [f["name"] for f in L["food"]] == ["Gröt", "Lax"]
    assert L["workouts"][0]["sets"]["bankpress"][0]["ok"] is True
    # Och mobilen visar middagen också
    assert page.evaluate("S.log[TODAY].food.length") == 2


def test_tom_dag_skriver_inte_over_annan_enhets_loggning(page):
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    start(page, SUPABASE_MOCK)
    login(page)
    # En annan enhet har loggat mat en dag som den här enheten bara har en tom post för
    page.evaluate("""() => { window.__D = TODAY.slice(0, 8) + (TODAY.endsWith('-01') ? '02' : '01');
      const m = window.__db['m-' + TODAY.slice(0, 7)] || (window.__db['m-' + TODAY.slice(0, 7)] = { days: {} });
      m.days[__D] = { workouts: [], dailies: {}, food: [{ name: 'Lax', kcal: 500, protein: 40 }], _t: { food: 1 } }; }""")
    page.evaluate("day(__D); S.letterSeen = 'x'; save()")
    page.wait_for_function("S.log[__D].food.length === 1 && !cloud.pushing")
    page.wait_for_function("window.__db['m-' + TODAY.slice(0, 7)].days[__D].food.length === 1")


def test_synk_vid_ateranslutning_valjer_nyaste_delen(page):
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    start(page, SUPABASE_MOCK)
    login(page)
    # Mobilen tappar kontakten och loggar ett pass medan datorn ändrar kalorimålet
    page.evaluate("cloud.col = null")
    go(page, "pass")
    open_ex(page, "bankpress")
    page.click('[data-ok=bankpress][data-i="0"]')
    page.evaluate("""() => { const st = window.__db.settings; st.kcalOverride = 2500; st._t = Object.assign({}, st._t, { kcalOverride: Date.now() + 1000 }); }""")
    page.evaluate("connectSupabase()")
    page.wait_for_function("S.kcalOverride === 2500 && !cloud.pushing")
    page.wait_for_function("""(() => { const m = window.__db['m-' + TODAY.slice(0, 7)];
      return m && m.days[TODAY] && m.days[TODAY].workouts.length === 1; })()""")
    assert page.evaluate("workoutsOn(TODAY)[0].sets.bankpress[0].ok") is True


def test_sammanslagning_del_for_del(page):
    open_app(page)
    r = page.evaluate("""() => {
      const a = { food: [1], dailies: { x: true }, _t: { food: 5, dailies: 1 } };
      const b = { food: [2], dailies: {}, workouts: [9], _t: { food: 3, dailies: 2 } };
      const lika = mergeParts({ food: [1] }, { food: [2] });
      const bortTagen = mergeParts({ _t: { note: 9 } }, { note: 'gammal', _t: { note: 1 } });
      return { m: mergeParts(a, b), lika, bortTagen };
    }""")
    # Dailys slås ihop bock för bock: x fanns bara på den ena sidan och ligger kvar
    assert r["m"]["food"] == [1] and r["m"]["dailies"] == {"x": True} and r["m"]["workouts"] == [9]
    assert r["lika"]["food"] == [2]          # lika gammalt: kontots version
    assert "note" not in r["bortTagen"]      # det som tagits bort senast förblir borttaget


def test_tva_pass_samma_dag_och_gammalt_format(page):
    start(page)
    seed(page, "S.log['2026-01-05'] = {workout:{dayId:S.plan.days[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true}]}},dailies:{},food:[]}")
    assert page.evaluate("S.log['2026-01-05'].workouts.length") == 1
    assert page.evaluate("'workout' in S.log['2026-01-05']") is False
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    open_ex(page, "bankpress")
    page.click('[data-ok=bankpress][data-i="0"]')
    to_list(page)
    page.click("[data-passback]")
    pick(page, page.evaluate("S.plan.days[1].id"))
    open_ex(page, "marklyft")
    page.click('[data-ok=marklyft][data-i="0"]')
    to_list(page)
    assert page.evaluate("workoutsOn(TODAY).map(w => Object.keys(w.sets)[0])") == ["bankpress", "marklyft"]
    page.click("[data-passback]")
    for d in page.evaluate("S.plan.days.slice(0, 2).map(d => d.id)"):
        pick(page, d)
        page.click(f'[data-finish="{d}"]')
        go(page, "pass")
    assert page.evaluate("weekSummary(weekStart(TODAY)).passes") == 2


def test_paminnelse_om_konto_efter_tre_dagar(page):
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    start(page, SUPABASE_MOCK)
    seed(page, "for (const i of [1, 2]) S.log[shift(TODAY, -i)] = {workouts:[],dailies:{},food:[{name:'Ägg',kcal:150,protein:12}]}")
    assert page.locator(".nudge").count() == 0
    seed(page, "S.log[shift(TODAY, -3)] = {workouts:[],dailies:{},food:[{name:'Ägg',kcal:150,protein:12}]}")
    page.click("[data-nudgelater]")
    assert page.locator(".nudge").count() == 0
    page.evaluate("S.nudgeUntil = null; render()")
    page.click("[data-gokonto]")
    assert page.evaluate("tab") == "minprofil"
    assert page.evaluate("document.activeElement.id") == "acctemail"
    login(page)
    go(page, "idag")
    assert page.locator(".nudge").count() == 0

def test_nytt_datum_efter_midnatt(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 10, 21, 23, 59, 0))
    start(page)
    assert page.evaluate("TODAY") == "2026-10-21"
    page.clock.fast_forward("02:00")
    page.evaluate("document.querySelector('[data-tab=kost]').click()")
    assert page.evaluate("TODAY") == "2026-10-22"
    page.evaluate("document.querySelector('[data-tab=kost]').click()")
    assert page.evaluate("tab") == "kost"


# ---------- Historik ----------

def test_fyra_flikar_och_profil_via_kugghjulet(page):
    start(page)
    assert page.evaluate("[...document.querySelectorAll('#nav [data-tab]')].map(b => b.dataset.tab)") == ["idag", "pass", "dailys", "kost", "historik"]
    # Flikarna ligger centrerat, även på en bred skärm
    page.set_viewport_size({"width": 1400, "height": 800})
    first, last = page.locator("#nav button").first.bounding_box(), page.locator("#nav button").last.bounding_box()
    assert abs((first["x"] - 0) - (1400 - last["x"] - last["width"])) < 2
    page.set_viewport_size({"width": 390, "height": 844})
    page.click(".gear.setbtn")
    assert page.evaluate("tab") == "profil" and "Inställningar" in page.inner_text("h1")
    # Dailys har en egen flik
    go(page, "dailys")
    tick(page, 'plankan')
    assert page.evaluate("dailyDone(TODAY, 'plankan')")


def test_historik_andra_en_tidigare_dag(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 10, 22, 12, 0))
    start(page)
    seed(page, "S.log['2026-10-20'] = {workouts:[{dayId:S.plan.days[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true}]}}],dailies:{},food:[]}")
    go(page, "historik")
    assert page.locator('[data-histday="2026-10-20"].pass').count() == 1 and page.locator(".cday.pass").count() == 1
    assert page.locator('[data-histday="2026-10-23"]').is_disabled()
    # Igår: dagen visar dailys och vikt; de ändras på sina egna ställen (Dailys och sidan Vikt)
    page.click('[data-histday="2026-10-21"]')
    assert "Igår" in page.inner_text(".sheet h2")
    page.click('.sheet [data-hdailys="2026-10-21"]')
    assert page.evaluate("[tab, dlSel]") == ["dailys", "2026-10-21"]   # dagen visas direkt
    page.click('[data-wkck="2026-10-21"][data-wkid="plankan"]')
    go(page, "historik")
    page.click('[data-histday="2026-10-21"]')
    assert "1 av" in page.inner_text('.sheet [data-hdailys]')
    page.click('.sheet [data-hvikt="2026-10-21"]')
    assert page.evaluate("[tab, wDay()]") == ["vagning", "2026-10-21"]
    page.evaluate("wDraft = 80.5")
    page.click("[data-wsave]")
    assert page.evaluate("S.log['2026-10-21'].dailies.plankan") is True
    assert page.evaluate("dailyDone('2026-10-22', 'plankan')") is False
    assert page.evaluate("S.weights['2026-10-21']") == 80.5
    go(page, "historik")
    page.click('[data-histday="2026-10-21"]')
    assert "80,5 kg" in page.inner_text('.sheet [data-hvikt]')
    # Mat i efterhand: Kost öppnas för den dagen och Klar leder tillbaka
    page.click("[data-hfood]")
    assert "igår" in page.inner_text(".editbar")
    add_to(page, 2)
    page.fill("#fname", "1 banan")
    page.click("[data-addfood]")
    page.click("[data-editdone]")
    assert page.evaluate("tab") == "historik" and "Igår" in page.inner_text(".sheet h2")
    assert page.evaluate("S.log['2026-10-21'].food.map(f => f.meal)") == [2]
    assert page.evaluate("(S.log['2026-10-22'] || {food: []}).food.length") == 0
    # Ett pass i efterhand
    page.click("[data-hpass='']")
    assert page.evaluate("[tab, logDate()]") == ["pass", "2026-10-21"]
    pick(page, page.evaluate("S.plan.days[1].id"))
    open_ex(page, "marklyft")
    page.click('[data-ok=marklyft][data-i="0"]')
    to_list(page)
    page.click(f'[data-finish="{page.evaluate("S.plan.days[1].id")}"]')
    assert page.evaluate("[tab, histDay]") == ["historik", "2026-10-21"]
    assert page.evaluate("workoutsOn('2026-10-21').map(w => w.done)") == [True]
    assert page.evaluate("workoutsOn('2026-10-22').length") == 0
    # Till en annan flik: tillbaka till idag
    go(page, "idag")
    assert page.evaluate("logDate()") == "2026-10-22"


SOCIAL_SEED = """window.__social = { profiles: { u2: { name: 'Bo', code: 'BO1234', sharing: true } }, friends: [], kudos: [], calls: [],
  activity: [{ id: 1, user_id: 'u2', day: '2026-10-21', pass: 'Push', exercises: 6 }] };"""


def test_vanner_kod_flode_och_peppning(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 10, 22, 12, 0))
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    start(page, SUPABASE_MOCK + SOCIAL_SEED)
    # Utan konto: vänner kräver ett konto
    prof(page, "vanner")
    assert "Kräver ett konto" in page.inner_text("#vanner")
    login(page)
    prof(page, "vanner")
    page.wait_for_selector("#sname")
    assert "aldrig vikter, mat eller kroppsvikt" in page.inner_text("#vanner")
    page.fill("#sname", "Anna")
    page.click("[data-profsave]")
    # Utan vänner: en inbjudan, och koden finns i bladet "Bjud in eller lägg till"
    page.wait_for_selector(".invitecard")
    page.click('.flinks [data-fsheet="bjud"]')
    assert page.inner_text(".vcode") == "ANNA01"
    # Lägg till Bo med kod; fel kod ger ett begripligt besked
    page.fill("#vcode", "XXXXXX")
    page.click("[data-addfriend]")
    page.wait_for_function("social.msg.includes('Hittade ingen')")
    page.fill("#vcode", "bo1234")
    page.click("[data-addfriend]")
    page.wait_for_function("social.friends.length === 1")
    assert page.locator(".fsheet").count() == 0 and "Bo" in page.inner_text("#app")
    # Hem visar Bos senaste pass på raden Vänner, som leder till vänsidan
    go(page, "idag")
    page.wait_for_function("document.querySelector('.homehead .frdot') && document.querySelector('.frbtn').getAttribute('aria-label').includes('Bo har tränat')")
    page.click('.homehead .frbtn')
    # Vänsidan: igår hopfällt, fälls ut med ett tryck; peppningen sparas
    assert page.evaluate("tab") == "vanner" and "Igår · 1 pass" in page.text_content("#app")
    page.click('[data-fday="2026-10-21"]')
    assert "Bo körde Push" in page.inner_text(".flist")
    page.click(".flist [data-kudos='1']")
    page.wait_for_function("window.__social.kudos.length === 1")
    # Veckans topp: Bo har ett pass den här veckan
    assert "Veckans topp" in page.text_content(".ftop") and "Bo" in page.inner_text(".ftop")
    # Ett sparat pass delas med antal övningar, inget annat
    go(page, "pass")
    open_ex(page, "bankpress")
    page.click('[data-ok=bankpress][data-i="0"]')
    to_list(page)
    page.click("button[data-finish]")
    page.wait_for_function("window.__social.activity.some(x => x.user_id === 'u1')")
    mine = page.evaluate("window.__social.activity.find(x => x.user_id === 'u1')")
    assert {k: mine[k] for k in ("day", "pass", "exercises")} == {"day": "2026-10-22", "pass": "Push", "exercises": 1}
    # Pass klart: med en vän visas ingen inbjudan, och passet kan tas bort ur vännernas flöde
    assert "Passet klart!" in page.inner_text(".passdone") and page.locator(".invitecard").count() == 0
    page.click("[data-pdshare]")
    page.wait_for_function("!window.__social.activity.some(x => x.user_id === 'u1')")
    page.click("[data-pdshare]")
    page.wait_for_function("window.__social.activity.some(x => x.user_id === 'u1')")
    page.click(".passdone .wide[data-passdoneclose]")
    # Slutar man dela sparas inga fler pass
    prof(page, "vanner")
    page.click('[data-fsheet="dela"]')
    page.click("[data-sharing]")
    page.wait_for_function("social.profile && social.profile.sharing === false")
    # Radera konto kräver två tryck
    prof(page, "konto")
    page.click("[data-delacct]")
    assert page.evaluate("window.__social.deleted") is None
    page.click("[data-delacct]")
    page.wait_for_function("window.__social.deleted === 'u1' && account.step === 'email'")


PUSH_MOCK = r"""
// Webbläsarens push-tjänst finns inte i testerna: prenumerationen låtsas finnas
window.__swTest = true;
PushManager.prototype.getSubscription = async function () { return window.__sub || null; };
PushManager.prototype.subscribe = async function () {
  return (window.__sub = { endpoint: 'https://push.example/abc', unsubscribe: async () => { window.__sub = null; return true; },
    toJSON: () => ({ endpoint: 'https://push.example/abc', keys: { p256dh: 'P', auth: 'A' } }) });
};
Object.defineProperty(Notification, 'permission', { get: () => window.__perm || 'default' });
Notification.requestPermission = async () => (window.__perm = 'granted');
"""


def test_notiser_slas_pa_och_av(page):
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG.replace(" };", ', vapidPublicKey: "BHM13dgfWzzKV4NL9-b37Q0bkn2xOHwGUU6UYkGpbs1OdH1btJsNwBNQZI2-5Fv7uNDZyH7Knp2fYL5kDlRtzuA" };'),
        content_type="application/javascript"))
    start(page, SUPABASE_MOCK + PUSH_MOCK)
    login(page)
    prof(page, "notiser")
    page.click("[data-pushtoggle]")
    page.wait_for_function("push.on && window.__social.push")
    saved = page.evaluate("window.__social.push")
    assert saved["p_endpoint"] == "https://push.example/abc" and saved["p_time"] == "18:00" and saved["p_kudos"] is True
    assert "På · kl. 18:00" in page.inner_text(".ppage")
    page.fill("#pushtime", "07:30")
    page.press("#pushtime", "Tab")
    page.wait_for_function("window.__social.push && window.__social.push.p_time === '07:30'")
    page.click("[data-pushtoggle]")
    page.wait_for_function("!push.on && window.__social.pushDeleted")


def test_notislogiken_i_edge_function(page):
    # Samma regler som Supabase-funktionen kör (supabase/functions/driv-push/regler.js)
    import pathlib
    fn = pathlib.Path(__file__).parent.parent.joinpath("supabase/functions/driv-push/regler.js").read_text().replace("export ", "")
    open_app(page)
    res = page.evaluate("() => {" + fn + """
      const s = { plan: { mode: 'flex', count: 3, days: [] }, daily: [{ id: 'plankan' }, { id: 'lop' }] };
      const log = { '2026-10-19': { workouts: [{ done: true, sets: {} }], dailies: {} },
                    '2026-10-22': { workouts: [], dailies: { plankan: true } } };
      const a = dailyMessage(s, log, '2026-10-22', 3);
      log['2026-10-22'].workouts.push({ done: false, sets: { x: [{ ok: true }] } });
      const b = dailyMessage(s, log, '2026-10-22', 3);
      log['2026-10-22'].dailies.lop = { km: 5 };
      const c = dailyMessage(s, log, '2026-10-22', 3);
      const fixed = { plan: { mode: 'fixed', count: 2, weekdays: [0, 3], days: [{ name: 'Push' }, { name: 'Pull' }] }, daily: [] };
      const d = dailyMessage(fixed, {}, '2026-10-22', 3), e = dailyMessage(fixed, {}, '2026-10-21', 2);
      const paused = dailyMessage({ ...fixed, pauses: [{ from: '2026-10-20', to: null, why: 'sjuk' }] }, {}, '2026-10-22', 3);
      return [a, b, c, d, e, paused]; }""")
    assert res[0] == {"title": "Dags att träna 💪", "body": "1 av 3 pass den här veckan. 1 av 2 dailys kvar idag."}
    assert res[1] == {"title": "Dailys kvar ✓", "body": "1 av 2 dailys kvar idag."}
    assert res[2] is None
    assert res[3]["body"] == "Pull står på schemat idag." and res[4] is None
    assert res[5] is None   # pausad: ingen påminnelse


def test_vanner_utan_funktioner_i_supabase(page):
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    start(page, SUPABASE_MOCK + "window.__noSocial = true;")
    login(page)
    prof(page, "vanner")
    page.wait_for_function("social.loaded")
    assert "går inte att nå just nu" in page.inner_text("#vanner")


def test_vanlank_visar_forfragan(page):
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    page.add_init_script(SUPABASE_MOCK)
    page.goto(page.base_url + "?v=BO1234")
    finish_setup(page)
    assert "BO1234" in page.inner_text(".nudge")
    page.click("[data-gofriends]")
    assert page.evaluate("tab") == "vanner" and "Kräver ett konto" in page.inner_text("#vanner")
    page.evaluate("document.querySelector('[data-tab=idag]').click()")
    page.click("[data-dropcode]")
    assert page.locator(".nudge").count() == 0

# ---------- Veckobrev ----------

def test_veckobrev_pa_sondag(page):
    import datetime
    page.clock.set_fixed_time(datetime.datetime(2026, 10, 25, 18, 0))  # söndag
    start(page)
    seed(page, """const d = S.plan.days;
      S.log['2026-10-13'] = {workout:{dayId:d[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true}]}},dailies:{},food:[]};
      S.log['2026-10-20'] = {workout:{dayId:d[0].id,done:true,sets:{bankpress:[{kg:82.5,reps:8,ok:true}]}},dailies:{},food:[]}""")
    # Veckans sammanfattning finns under Historik
    go(page, "historik")
    page.click("[data-letter]")
    assert "1 av 3 pass" in page.inner_text(".sheet")
    pb = page.inner_text(".sheet .lpb")
    assert "Bänkpress" in pb and "82,5 kg × 8" in pb
    page.click(".sheet [data-close]")
    assert page.locator(".sheet").count() == 0


# ---------- Tyck till ----------

def test_tyck_till_skickar_synpunkt(page):
    page.context.route("**/config.js", lambda r: r.fulfill(
        body='window.DRIV_CONFIG = { supabaseUrl: "https://exempel.supabase.co", supabaseAnonKey: "nyckel" };',
        content_type="application/javascript"))
    start(page, SUPABASE_MOCK)
    prof(page, "tyck")
    page.click("[data-fbsend]")
    assert "Skriv något" in page.inner_text('.fbcard')
    page.evaluate("window.__fbFail = true")
    page.fill("#fbtext", "Vilotimern är toppen")
    page.click("[data-fbsend]")
    page.wait_for_function("feedback.msg.includes('Kunde inte')")
    assert page.input_value("#fbtext") == "Vilotimern är toppen"
    page.evaluate("window.__fbFail = false")
    # Typen läggs först i texten; texten finns kvar när man väljer typ
    page.click('[data-fbkind="gillar"]')
    assert page.input_value("#fbtext") == "Vilotimern är toppen"
    page.fill("#fbemail", "jag@exempel.se")
    page.click("[data-fbsend]")
    page.wait_for_function("feedback.sent")
    assert page.evaluate("window.__fb") == {"message": "Jag gillar: Vilotimern är toppen", "email": "jag@exempel.se", "page": "profil"}
    assert "Tack" in page.inner_text('.fbcard')
    assert page.locator('.fbcard [data-tab="kommande"]').count() == 1
    # Inloggad: ingen e-postruta, kontot visar vem det kommer från
    page.evaluate("feedback.sent = false; account.step = 'in'; account.email = 'a@b.se'; render()")
    assert page.locator("#fbemail").count() == 0


def test_testlage_har_egen_data(page):
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    start(page)
    seed(page, "S.log[TODAY] = {workouts:[],dailies:{},food:[{name:'Riktig mat',kcal:500,protein:20}]}")
    real = page.evaluate("localStorage.getItem('ppl-traning-v2')")
    # Utan kod är ?test den vanliga appen
    page.goto(page.base_url + "?test")
    assert page.locator(".testbar").count() == 0 and page.evaluate("day().food[0].name") == "Riktig mat"
    page.goto(page.base_url + "?test=fel")
    assert page.locator(".testbar").count() == 0
    # Enheten som har öppnat med rätt kod minns det (koden finns inte i koden, bara i webbläsaren)
    page.evaluate("localStorage.setItem('driv-dev', '1')")
    # Testläget börjar med en kopia av den riktiga datan, utan konto, och sparar under en egen nyckel
    page.goto(page.base_url + "?test")
    assert page.locator(".testbar").count() == 1 and page.evaluate("sbEnabled") is False
    assert page.evaluate("day().food[0].name") == "Riktig mat"
    page.evaluate("day().food[0].name = 'Testmat'; save()")
    assert page.evaluate("localStorage.getItem('ppl-traning-v2')") == real
    page.reload()
    assert page.evaluate("day().food[0].name") == "Testmat"
    # Tom ger en ny app från början (valen ligger bakom den flytande testknappen)
    page.click("[data-testpill]")
    page.click("[data-testreset]")
    page.wait_for_function("document.readyState === 'complete' && S.setupDone === false")
    assert page.get_attribute('link[rel="manifest"]', "href") == "manifest-test.webmanifest"
    page.click("[data-testpill]")
    page.click("[data-testseed]")
    assert page.evaluate("Object.keys(S.log).length") >= 20 and page.evaluate("S.setupDone") is True
    assert page.evaluate("localStorage.getItem('ppl-traning-v2')") == real
    assert page.evaluate("JSON.parse(localStorage.getItem('driv-test')).setupDone") is True
    # Ny kopia tar den riktiga datan igen; den riktiga är orörd
    page.click("[data-testpill]")
    page.click("[data-testcopy]")
    page.wait_for_function("document.readyState === 'complete' && S.setupDone === true && day().food.length === 1")
    assert page.evaluate("day().food[0].name") == "Riktig mat"
    assert page.evaluate("localStorage.getItem('ppl-traning-v2')") == real
    # Fyll på med testdata finns även med en kopia: luckorna fylls, det som fanns ligger kvar, den riktiga datan orörd
    page.click("[data-testpill]")
    page.click("[data-testseed]")
    assert page.evaluate("day().food.length === 1 && day().food[0].name") == "Riktig mat"
    assert page.evaluate("Object.keys(S.log).filter(d => d < TODAY && S.log[d].food.length).length") >= 20
    assert page.evaluate("localStorage.getItem('ppl-traning-v2')") == real
    page.click("[data-testpill]")
    page.click("[data-testexit]")
    page.wait_for_function("!new URLSearchParams(location.search).has('test') && document.readyState === 'complete'")
    assert page.locator(".testbar").count() == 0 and page.evaluate("day().food[0].name") == "Riktig mat"


def test_stretch_som_daily(page):
    start(page)
    go(page, "dailys")
    open_daily_add(page)
    page.click('[data-mskmode="st"]')
    count = page.evaluate("Object.values(EX).filter(e => e.cat === 'stretch').length")
    assert f"{count} stretchövningar" in page.inner_text(".sg-head")
    page.fill("#mskq", "duvan")
    page.click('[data-libpick="duvan"]')
    assert page.evaluate("tab") == "dailys" and page.evaluate("libCtx") is None
    assert "Duvan" in page.inner_text("#app")
    back_to_day(page)
    page.click('[data-dlfocus="duvan"]')
    assert "2 × 45 s/sida" in page.inner_text(".fz-card")
    tick(page, 'duvan')
    assert page.evaluate("dailyDone(TODAY, 'duvan')") is True
    # Stretch hålls en tid: i ett pass syns bara sekunder, ingen vikt
    assert page.evaluate("isTimed('duvan') && gearOf('duvan') === null && restFor('duvan') === restSettings().iso") is True


def test_valj_ovning_till_superset_och_se_passet(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    # Raden överst visar alla övningar med namn, den aktuella markerad
    names = page.evaluate("S.plan.days[0].ex.map(x => EX[x.id].name)")
    assert page.locator(".fsteps button").count() == len(names) and names[2] in page.inner_text(".fsteps")
    assert names[0] in page.inner_text(".fsteps .on")
    # Superset med en valfri övning: den flyttas till direkt efter
    third = page.evaluate("S.plan.days[0].ex[2].id")
    page.click("[data-fmore]")  # under Mer
    page.click("[data-sspick]")
    page.click('[data-sspair="2"]')
    assert page.evaluate("S.plan.days[0].ex[1].id") == third and page.evaluate("S.plan.days[0].ex[0].ss") is True
    assert page.locator(".sstabs button").count() == 2
    page.click('.fsteps [data-focusgo="4"]')
    assert page.evaluate("focus.idx") == 4 and names[4] in page.inner_text(".fsteps .on")


def test_alla_ovningar_syns_och_ordningen_kan_andras(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    # Alla övningar ryms i bredd utan att raden rullar
    assert page.evaluate("(r => r.scrollWidth <= r.clientWidth)(document.querySelector('.fsteps'))") is True
    ids = page.evaluate("S.plan.days[0].ex.map(x => x.id)")
    page.click("[data-fmore]")  # under Mer
    page.click("[data-forder]")
    page.click('[data-fmove="0"][data-dir="1"]')
    assert page.evaluate("S.plan.days[0].ex.map(x => x.id)")[:2] == [ids[1], ids[0]]
    # Fokus följer med övningen man står på
    assert page.evaluate("focus.idx") == 1
    page.click('[data-fmove="1"][data-dir="-1"]')
    assert page.evaluate("S.plan.days[0].ex.map(x => x.id)") == ids
    assert page.locator('[data-fmove="0"][data-dir="-1"]').is_disabled()
    page.click(".forder ~ [data-forderclose]")
    assert page.locator(".forder").count() == 0
    # Med många övningar visas sju runt den aktuella, resten bakom +N
    page.evaluate("for (const id of ['hantelflyes','kabelflyes','arnoldpress','framlyft','skullcrushers','kickbacks']) S.plan.days[0].ex.push({ id, sets: 3, reps: '10' }); render()")
    assert page.locator(".fsteps [data-focusgo]").count() == 7
    assert page.inner_text(".fsteps .fmore") == "+5"
    page.click(".fsteps .fmore")
    assert page.locator(".fsteps [data-focusgo]").count() == 12


def test_strombrytaren_ser_ut_som_en_strombrytare(page):
    start(page)
    page.evaluate("""document.getElementById('app').insertAdjacentHTML('beforeend', '<input type="checkbox" role="switch" class="switch" id="sw">')""")
    box = page.locator("#sw").bounding_box()
    assert round(box["width"]) == 52 and round(box["height"]) == 32


def test_valj_ovning_efter_kroppsdel_och_utrustning(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-edit]")
    page.click('[data-openpick]')
    # Biblioteket öppnas för passet, med passets typ förvald
    assert "Lägg till i" in page.inner_text(".msk h1")
    assert page.eval_on_selector("[data-mskcat]", "e => e.value") == "t:push"
    shown = lambda: page.evaluate("[...document.querySelectorAll('.msk-row [data-info]')].map(b => b.dataset.info)")
    cats = lambda: {page.evaluate(f"EX['{i}'].cat") for i in shown()}
    assert shown() and cats() == {"push"}
    # Övningar som redan finns i passet är markerade och kan inte läggas till igen
    first = page.evaluate("S.plan.days[0].ex[0].id")
    page.fill("#mskq", page.evaluate(f"EX['{first}'].name"))
    assert page.locator(f'.msk-row.have:has([data-info="{first}"]) .sg-add.have').count() == 1
    assert page.locator(f'[data-libpick="{first}"]').count() == 0
    # Sökningen förstår passtyper: "pull" ger dragövningar
    page.select_option("[data-mskcat]", "alla")
    page.fill("#mskq", "pull")
    assert "pull" in cats()
    # Passtyp och utrustning filtrerar tillsammans
    page.fill("#mskq", "")
    page.select_option("[data-mskcat]", "t:push")
    page.click('.gearchips [data-mskgearset="hemma"]')
    assert shown() and all(page.evaluate(f"EX['{i}'].cat === 'push' && ['db', 'kb', 'bw'].includes(gearOf('{i}') || 'bw')") for i in shown())
    # Instruktionen öppnas från listan och har en väg tillbaka
    page.click(".msk-row [data-info] >> nth=0")
    link = page.locator(".mwlink")
    assert link.get_attribute("href").startswith("https://musclewiki.com/")
    assert link.get_attribute("target") == "_blank"
    page.click(".sheet [data-close]")
    assert page.locator(".msk-ctx").count() == 1
    # Tillbaka till passet utan att något läggs till
    page.click("[data-libclose]")
    assert page.locator(".msk").count() == 0 and page.evaluate("libCtx") is None


def test_lagg_till_fran_pass_och_dailys(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-edit]")
    page.click("[data-openpick]")
    page.select_option("[data-mskcat]", "alla")
    page.fill("#mskq", "latsdrag")
    page.click('[data-libpick="latsdrag"]')
    # Tillbaka i passet; övningen sparas med passet
    assert page.locator(".msk").count() == 0
    page.click("button.primary[data-edit]")
    assert page.evaluate("S.plan.days[0].ex.at(-1).id") == "latsdrag"
    # Från Dailys: samma bibliotek, tillbaka till Dailys, befintliga dailys orörda
    go(page, "dailys")
    before = page.evaluate("JSON.stringify(S.daily)")
    open_daily_add(page)
    assert "Lägg till daily" in page.inner_text(".msk h1")
    page.fill("#mskq", "bänkpress")
    page.click('[data-libpick="bankpress"]')
    assert page.evaluate("tab") == "dailys" and page.locator(".msk").count() == 0
    assert page.evaluate("JSON.stringify(S.daily.slice(0, -1))") == before
    assert page.evaluate("S.daily.at(-1).id") == "bankpress"
    # Redan tillagd: markeras i biblioteket
    page.click('[data-openpick="daily"]')
    page.fill("#mskq", "bänkpress")
    assert page.locator('[data-libpick="bankpress"]').count() == 0 and page.locator(".msk-row.have").count() >= 1
    # Menyn lämnar biblioteket, både till en annan flik och till fliken man kom från
    page.click('#nav [data-tab="kost"]')
    assert page.locator(".msk").count() == 0 and page.evaluate("tab") == "kost"
    go(page, "dailys")
    open_daily_add(page)
    page.click('#nav [data-tab="dailys"]')
    assert page.locator(".msk").count() == 0 and page.evaluate("libCtx") is None


def test_byt_ovning_under_passet(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    first = page.evaluate("S.plan.days[0].ex[0].id")
    # Bara i dag är förvalt; passet får tillbaka övningen när det sparas
    page.click("[data-fmore]"); page.click("[data-fswap]")
    assert "Byt ut" in page.inner_text(".msk h1")
    # Övningen som byts ut finns inte bland valen
    assert page.locator(f'[data-libpick="{first}"]').count() == 0
    assert page.locator('[data-libtoday="true"].on').count() == 1
    page.click('.msk-row [data-libpick] >> nth=0')
    new = page.evaluate("S.plan.days[0].ex[0].id")
    assert new != first and page.locator(".msk").count() == 0
    assert page.evaluate("focus && focus.idx") == 0
    page.evaluate(f"restoreSwaps(S.plan.days[0], workoutFor(S.plan.days[0]))")
    assert page.evaluate("S.plan.days[0].ex[0].id") == first
    # Även framåt: bytet ligger kvar
    page.evaluate("render()")
    page.click("[data-fmore]"); page.click("[data-fswap]")
    page.click('[data-libtoday="false"]')
    page.click('.msk-row [data-libpick] >> nth=0')
    kept = page.evaluate("S.plan.days[0].ex[0].id")
    page.evaluate("restoreSwaps(S.plan.days[0], workoutFor(S.plan.days[0]))")
    assert page.evaluate("S.plan.days[0].ex[0].id") == kept != first


def test_gamla_byten_laggs_tillbaka(page):
    start(page)
    page.evaluate("""() => { const d = S.plan.days[0], orig = d.ex[0];
      d.ex[0] = { id: 'goblet', sets: 3, reps: '10' };
      S.log['2020-01-01'] = { workouts: [{ dayId: d.id, sets: {}, done: false, swap: [{ id: 'goblet', orig }] }], dailies: {}, food: [] };
      window.__orig = orig.id; restoreOldSwaps(); }""")
    assert page.evaluate("S.plan.days[0].ex[0].id === window.__orig && !S.log['2020-01-01'].workouts[0].swap") is True


def test_profilbildens_farg_ar_stabil(page):
    start(page)
    assert page.evaluate("nameHue('Anna') === nameHue('Anna') && nameHue('Anna') !== nameHue('Bo')") is True
    assert page.evaluate("avatar('anna')").count(">A<") == 1


def test_pass_klart_visar_set_och_nytt_pb(page):
    start(page)
    seed(page, "S.log[shift(TODAY,-7)] = {workouts:[{dayId:S.plan.days[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true}]}}],dailies:{},food:[]}")
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.evaluate("const w = workoutFor(S.plan.days[0]); w.sets.bankpress = [{kg: 82.5, reps: 8, ok: true}, {kg: 80, reps: 8, ok: true}]; save(); render()")
    page.click("button[data-finish]")
    text = page.inner_text(".passdone")
    assert "Passet klart!" in text and "1 av 3 pass den här veckan" in text
    assert "2\nset" in text and "1\nnytt PB" in text and "1,3 t\ntotal vikt" in text
    pb = page.inner_text(".pdpbs")
    assert "Bänkpress" in pb and "82,5 kg · 8 reps" in pb and "PB +2,5 kg" in pb
    # Med en starttid visas också hur länge passet tog
    page.click(".passdone [data-passdoneclose]")
    page.evaluate("const w = workoutsOn(TODAY)[0]; w.start = Date.now() - 47 * 60000; w.end = Date.now(); passDone = { dayId: w.dayId, date: TODAY }; render()")
    assert "47\nminuter" in page.inner_text(".passdone")


def test_inbjudan_efter_passet_utan_vanner(page):
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    start(page, SUPABASE_MOCK + SOCIAL_SEED)
    login(page)
    page.evaluate("social.profile = { name: 'Anna', code: 'ANNA01', sharing: true }; social.friends = []; social.loaded = true")
    # Utan vänner finns ingen vänruta på Hem
    go(page, "idag")
    assert page.locator(".friendsrow").count() == 0
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.evaluate("const w = workoutFor(S.plan.days[0]); w.sets.bankpress = [{kg: 80, reps: 8, ok: true}]; save(); render()")
    page.click("button[data-finish]")
    assert "Vill en kompis se när du tränar?" in page.inner_text(".invitecard")
    assert page.locator(".invitecard [data-sharecode]").count() == 1
    # Inte nu: inbjudan visas inte igen på två veckor
    page.click("[data-invitelater]")
    assert page.evaluate("S.inviteUntil === shift(TODAY, 14)") is True
    assert page.locator(".invitecard").count() == 0


# ---------- Muskelkartan ----------

def test_muskelkarta_med_delvis_saknas(page):
    start(page)
    st = lambda ids: page.evaluate(f"muscleStatus('push', {ids}.map(id => ({{ id }}))).map(s => s.key + ':' + s.state)")
    adv = lambda ids: page.evaluate(f"muscleAdvice('push', muscleStatus('push', {ids}.map(id => ({{ id }}))))")
    # Lutande hantelpress: bröst som huvudmuskel, axlar som hjälp, triceps inte alls
    assert st(["lutande_hantelpress", "kabelflyes"]) == ["brost:ok", "axlar:part", "triceps:part"]
    assert st(["kabelflyes"]) == ["brost:ok", "axlar:miss", "triceps:miss"]
    assert adv(["kabelflyes"]) == "Lägg till en övning för axlar och triceps."
    assert adv(["kabelflyes", "lutande_hantelpress"]) == "Axlar och triceps tränas bara indirekt. En egen övning ger mer effekt."
    assert adv(["sidolyft", "kabelflyes"]) == "Lägg till en övning för triceps."
    assert adv(["kabelflyes", "framlyft", "bankpress"]) == "Triceps tränas bara indirekt. En egen övning ger mer effekt."
    assert adv(["sidolyft", "kabelflyes", "lutande_bankpress"]) == "Triceps tränas bara indirekt. En egen övning ger mer effekt."
    assert adv(["kabelflyes", "hantelflyes", "bankdips"]) == "Lägg till en övning för axlar."
    assert adv(["dips", "sidolyft"]) == "Bra! Passet täcker allt Push ska träna."
    # Röda och orange tillsammans
    assert adv(["hantelflyes", "smal_bankpress"]) == "Lägg till en övning för axlar."
    assert adv(["hantelflyes", "kabelflyes", "armhavningar_bank"]) == "Lägg till en övning för axlar. Triceps tränas bara indirekt."


def test_muskelkarta_forslag_roda_forst_och_lagg_till(page):
    start(page)
    sugg = page.evaluate("(() => { const l = [{ id: 'hantelflyes' }, { id: 'armhavningar_bank' }]; return muscleSuggestions('push', l, muscleStatus('push', l)); })()")
    # Axlar saknas (röd) och triceps är delvis: axelövningar först, högst tre, inget som redan finns
    assert len(sugg) == 3 and all("axlar" in page.evaluate(f"EX['{s}'].prim") for s in sugg[:1])
    assert "hantelflyes" not in sugg and "armhavningar_bank" not in sugg
    # Calisthenics föreslår bara kroppsviktsövningar
    cal = page.evaluate("(() => { const l = [{ id: 'armhavningar' }]; return muscleSuggestions('cpush', l, muscleStatus('cpush', l)); })()")
    assert cal and all(page.evaluate(f"!!EX['{s}'].bw") for s in cal)
    # Kortet syns när man ändrar övningar, och ett förslag läggs till med standardset
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.evaluate("S.plan.days[0].ex = [{ id: 'kabelflyes', sets: 3, reps: '12' }]; editing = true; render()")
    assert "Push tränar" in page.text_content(".mcard")
    assert "Lägg till en övning för axlar och triceps." in page.inner_text(".mrec")
    assert "Framsida: bröst med, axlar saknas" in page.get_attribute(".mfig svg >> nth=0", "aria-label")
    first = page.get_attribute(".msugg [data-mcadd] >> nth=0", "data-mcadd")
    page.click(".msugg [data-mcadd] >> nth=0")
    assert page.evaluate("S.plan.days[0].ex.at(-1)") == {"id": first, "sets": page.evaluate(f"EX['{first}'].sets"), "reps": page.evaluate(f"EX['{first}'].reps")}
    # Musklerna står under övningens namn i bladet
    page.click('[data-exsheet="0"]')
    assert "Bröst" in page.inner_text(".sheet .mline")
    page.click(".sheet [data-exsheetclose]")
    # Inte under själva passet
    page.evaluate("editing = false; render()")
    page.click("[data-focusstart]")
    assert page.locator(".mcard").count() == 0


def test_eget_pass_har_ingen_muskelkarta(page):
    start(page)
    assert page.evaluate("muscleCard('x', 'custom', [])") == ""


def test_uppvarmning_fore_arbetsseten(page):
    start(page)
    seed(page, "S.log[shift(TODAY,-7)] = {workouts:[{dayId:S.plan.days[0].id,done:true,sets:{bankpress:[{kg:80,reps:8,ok:true}]}}],dailies:{},food:[]}; S.plan.days[0].ex[0].warm = 2")
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    assert "+2 uppv." in page.inner_text(".exlist .exrow2 >> nth=0")
    page.click("[data-focusstart]")
    # Uppvärmningen kommer först, med ett förslag under arbetsvikten (82,5 kg idag)
    assert "Uppvärmning 1" in page.inner_text(".fset.active") and "Förslag: 32,5 kg · 8 reps" in page.inner_text(".fset.active")
    page.click(".fbar .fdone")
    page.click('.fset.active [data-step=kg][data-w][data-dir="1"]')
    page.click(".fbar .fdone")
    assert "Set 1" in page.inner_text(".fset.active")
    w = page.evaluate("workoutsOn(TODAY)[0]")
    assert w["warm"]["bankpress"] == [{"ok": True, "reps": 8, "kg": 32.5}, {"kg": 67.5, "ok": True, "reps": 5}]
    # Uppvärmningen räknas inte som set, och ingen vila startar
    assert w["sets"] == {} and page.evaluate("!!rest.el") is False


def test_alla_ovningar_ar_kompletta(page):
    start(page)
    bad = page.evaluate("""() => { const names = new Set(), out = [];
      for (const [id, e] of Object.entries(EX)) {
        if (names.has(e.name.toLowerCase())) out.push(id + ': namnet finns redan');
        names.add(e.name.toLowerCase());
        if (!e.A || !figure(id).includes('<svg')) out.push(id + ': ingen figur');
        if (!['stretch', 'cardio'].includes(e.cat) && !(e.prim && e.prim.length)) out.push(id + ': saknar huvudmuskel');
        if (!e.cues || e.cues.length < 2) out.push(id + ': för få instruktioner');
        if (!AREAS[areaOf(id)]) out.push(id + ': ingen kroppsdel');
      }
      return out; }""")
    assert bad == []
    assert page.evaluate("Object.keys(EX).length") >= 180


def test_fett_och_fibrer_fran_livsmedelsverket(page):
    start(page)
    page.wait_for_function("FOODS.some(f => f.lmv)")
    # Livsmedelsverkets livsmedel har fett och fibrer per 100 g; egna livsmedel ärver dem från närmaste namn
    assert page.evaluate("FOODS.filter(f => f.lmv).every(f => f.fat != null && f.fib != null)") is True
    assert page.evaluate("findFood('havregryn').fib") > 5
    r = page.evaluate("parseFood('1 banan och 2 dl mjölk')")
    assert r["fiber"] >= 1 and r["fat"] >= 2
    # Loggat med mängd: fett och fibrer följer mängden
    go(page, "kost")
    add_to(page, 0)
    page.fill("#fname", "100 g havregryn")
    page.click("[data-addfood]")
    f = page.evaluate("day().food[0]")
    assert f["fat"] > 3 and f["fiber"] > 5
    page.evaluate("const f = day().food[0]; f.amt.n = 200; applyAmt(f)")
    assert round(page.evaluate("day().food[0].fiber"), 1) == round(f["fiber"] * 2, 1)
    page.evaluate("closeMealEditor(); render()")
    text = page.inner_text(".dayring")
    assert "Fett" in text and "Fibrer" in text and "/ 35 g" in text
    assert page.evaluate("eaten().fiber") > 0


def test_kost_veckan_maltider_och_recept_med_uppskattade_mangder(page):
    start(page)
    seed(page, """S.log[shift(TODAY, -1)] = {workouts:[], dailies:{}, food:[{name:'Pasta', kcal:4000, protein:25, meal:1}]};
      day().food.push({name:'Gröt', kcal:300, protein:10, meal:0}, {name:'Kaffe', kcal:10, protein:1, meal:0})""")
    go(page, "kost")
    # Datumraden: pilar till dagen före, och ett tryck på datumet visar veckan med en stapel per dag
    assert "IDAG" in page.inner_text(".kdtitle").upper() and page.locator(".kdnav [data-kday]:last-child").is_disabled()
    page.click("[data-kweekopen]")
    if page.evaluate("weekdayOf(TODAY) > 0"):
        assert page.locator(f'.kweek [data-kday="{page.evaluate("shift(TODAY, -1)")}"] .ktr i.over').count() == 1
    # Ringen: ätit, kvar och målet
    assert "KVAR IDAG" in page.inner_text(".ksum").upper() and "310" in page.inner_text(".kside") and "av 2" in page.inner_text(".kringc")
    # Måltiderna är rader; ett tryck öppnar måltidens sida
    # Måltidskortet visar bara summan; maträtterna syns på måltidens sida
    card = page.inner_text('.kmrow:has([data-overviewmeal="0"])')
    assert "310 kcal · 11 g protein" in card and "Gröt" not in card and page.locator("[data-fooditem]").count() == 0
    page.click('[data-addto="0"] >> nth=0')
    assert page.locator("[data-fooditem]").count() == 2 and "Gröt" in page.inner_text(".kitems")
    page.click("[data-mealback]")
    # En enda knapp lägger till; recept utan mängder får uppskattade mängder för antalet portioner
    page.click(".kmadd >> nth=0")
    page.click(".addpage [data-rlist]")
    page.click("[data-rnew]")
    page.fill("#rname", "Köttfärssås")
    page.fill("#ring", "nötfärs, lök, 2 dl grädde")
    page.click("[data-ringadd]")
    items = page.evaluate("recipeEdit.items.map(i => [i.name, i.amt.n, i.amt.unit, !!i.est])")
    assert items == [["Nötfärs", 500, "g", True], ["Lök", 1, "st", True], ["Vispgrädde", 2, "dl", False]]
    page.click('[data-rport="1"]')   # 5 portioner: bara de uppskattade växer
    assert page.evaluate("recipeEdit.items.map(i => i.amt.n)")[0] == 625 and page.evaluate("recipeEdit.items[2].amt.n") == 2
    page.click('[data-ristep="1"][data-dir="-1"]')
    page.click("[data-rsave]")
    # Ett öppnat recept: fett och fibrer per portion, välj antal portioner och lägg till
    assert "fett" in page.inner_text(".rstats") and "fibrer" in page.inner_text(".rstats")
    page.click('[data-rn][data-dir="1"]')
    kcal = page.evaluate("perPortion(S.recipes[0]).kcal")
    page.click(".pagefoot [data-ruse]")
    f = page.evaluate("day().food.at(-1)")
    assert f["name"] == "Köttfärssås" and f["qty"] == 1.5 and abs(f["kcal"] - kcal * 1.5) <= 1


def test_recept_ar_en_sida_med_sok_och_sortering(page):
    start(page)
    seed(page, """S.recipes = ['Tacos', 'Lasagne', 'Ärtsoppa', 'Chili', 'Laxpasta'].map((name, i) => ({ name, portions: 4, used: shift(TODAY, -i),
      items: [{ name: 'Nötfärs', text: '500 g nötfärs', kcal: 875, protein: 100 }] }))""")
    go(page, "kost")
    page.click(".krecept")
    assert page.evaluate("tab") == "recept" and page.locator("#nav [data-tab=kost].on").count() == 1
    names = lambda: [n for n in page.evaluate("[...document.querySelectorAll('.rrow:not([hidden]) .rname b')].map(b => b.textContent)")]
    assert names() == ["Tacos", "Lasagne", "Ärtsoppa", "Chili", "Laxpasta"]   # senast använda först
    page.click('[data-rsort="namn"]')
    assert names() == ["Chili", "Lasagne", "Laxpasta", "Tacos", "Ärtsoppa"]
    page.fill("#rsearch", "la")
    assert names() == ["Lasagne", "Laxpasta"]
    page.fill("#rsearch", "nötfärs")   # ingredienser hittas också
    assert len(names()) == 5
    page.click("[data-rclose]")
    assert page.evaluate("tab") == "kost"


def test_fett_och_fibrer_raknas(page):
    start(page)
    go(page, "kost")
    page.click(".kmadd >> nth=0")
    page.fill("#fname", "2 dl havregryn och 1 banan")
    page.click("#faddbtn")
    f = page.evaluate("day().food.map(x => [x.name, x.fat, x.fiber])")
    assert f[0][0] == "Havregryn" and f[0][1] > 0 and f[0][2] > 5 and f[1][2] > 1
    meal = page.inner_text(".mealpage .kmacros")
    assert "Fett" in meal and "Fibrer" in meal
    page.click("[data-mealback]")
    text = page.inner_text(".kmacros")
    assert "Fett" in text and "Fibrer" in text
    # Mat utan värden (Livsmedelsverkets lista) räknas och visas som saknad
    page.evaluate("day().food.push({ name: 'Okänt', kcal: 100, protein: 1, meal: 1 }); render()")
    assert "saknas för 1 av 3" in page.inner_text(".ksum")


def test_bekraftelse_dar_man_tittar_utan_besked(page):
    start(page)
    seed(page, "S.log[shift(TODAY, -1)] = {workouts:[], dailies:{}, food:[{name:'Gröt', kcal:300, protein:10, meal:1}]}")
    go(page, "kost")
    add_to(page, 1)
    page.fill("#fname", "1 banan")
    page.click("[data-addfood]")
    # Inget besked; måltidens sida visas och det nya lyser till, och i översikten raden med hur mycket som kom till
    assert page.locator(".toast").count() == 0
    assert page.locator(".kirow.fresh").count() == 1
    page.click("[data-mealback]")
    assert page.locator('.kmrow.fresh [data-overviewmeal="1"]').count() == 1 and "+108" in page.inner_text(".kmrow.fresh")
    # Ett förslag: bara den tillagda maten markeras, inte hela måltiden
    add_to(page, 1)
    page.click('.qadd:has-text("Gröt") [data-stagequick], .qadd:has-text("Gröt") [data-stagecommon] >> nth=0')
    page.click("#faddbtn")
    page.click('[data-addto="1"] >> nth=0')
    page.wait_for_selector('.kirow.fresh:has-text("Gröt")')
    assert page.locator('.current-meal.fresh').count() == 0
    assert page.locator(".toast").count() == 0
    # Fel visas vid fältet
    page.evaluate("modal = { prof: true }; render()")
    page.fill("#pname", "")
    page.click("[data-pnamesave]")
    assert page.locator(".ferr").count() == 1 and page.locator(".toast").count() == 0
    assert page.get_attribute("#pname", "aria-invalid") == "true"
    page.fill("#pname", "A")
    assert page.locator(".ferr").count() == 0


MANY_NAMES = ["Adam", "Alva", "Amir", "Bella", "Bo", "Calle", "Cecilia", "Daniel", "David", "Ebba", "Elin", "Erik", "Filip", "Frida", "Gustav",
              "Hanna", "Hugo", "Ida", "Isak", "Jonas", "Julia", "Karin", "Leo", "Lisa", "Maja", "Nils", "Olle", "Sara", "Tove", "Ville"]


def test_manga_vanner(page):
    import datetime, json
    page.clock.install(time=datetime.datetime(2026, 10, 22, 12, 0))
    page.context.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    ids = [f"u{i + 2}" for i in range(len(MANY_NAMES))]
    profiles = {"u1": {"name": "Anna", "code": "ANNA01", "sharing": True}}
    profiles.update({u: {"name": n, "code": f"C{i:05d}", "sharing": True} for i, (u, n) in enumerate(zip(ids, MANY_NAMES))})
    friends = [p for u in ids for p in (["u1", u], [u, "u1"])]
    act = [{"id": i + 1, "user_id": u, "day": "2026-10-22", "pass": "Ben", "exercises": 5} for i, u in enumerate(ids[:10])]
    act += [{"id": 100 + i, "user_id": u, "day": "2026-10-20", "pass": "Push", "exercises": 5} for i, u in enumerate(ids[:5])]
    seed = f"window.__social = {{ profiles: {json.dumps(profiles)}, friends: {json.dumps(friends)}, kudos: [], calls: [], activity: {json.dumps(act)} }};"
    start(page, SUPABASE_MOCK + seed)
    login(page)
    prof(page, "vanner")
    page.wait_for_selector(".ftop")
    # Idag: fyra pass syns, resten bakom en knapp
    assert "Idag · 10 pass" in page.text_content("#app") and page.locator(".flist .fevent").count() == 4
    page.click("[data-ftoday]")
    assert page.locator(".flist .fevent").count() == 10
    # Topplistan: tre först, sedan ens egen plats
    assert page.locator(".ftop .trow").count() == 4 and page.locator(".ftop .trow.me").count() == 1
    assert "av 31" in page.inner_text(".ftop")
    page.click("[data-ftop]")
    assert page.locator(".ftop .trow").count() == 31
    # Hela vänlistan på en egen sida: sök, sortering, bokstäver
    page.click("[data-flist]")
    assert page.locator(".frrow").count() == 30 and page.locator(".fletters button").count() > 5
    page.fill("#fsearch", "jul")
    assert page.locator(".frrow:visible").count() == 1 and "Julia" in page.inner_text(".frrow:visible")
    page.fill("#fsearch", "")
    page.click('[data-fsort="aktiva"]')
    assert "2 pass den här veckan" in page.inner_text(".frrow >> nth=0")
    # Ta bort en vän via ··· och ett blad
    page.click('.frrow:has-text("Ville") .fmenu')
    assert "Ta bort Ville som vän" in page.inner_text(".fsheet")
    page.click("[data-unfriend]")
    page.wait_for_function("social.friends.length === 29")
    assert page.locator(".fsheet").count() == 0


def test_annan_sort_och_kryddor(page):
    start(page)
    go(page, "kost")
    add_to(page, 0)
    # Ett allmänt ord ger en vanlig sort och förslag på andra sorter; mängden står kvar vid byte
    page.fill("#fname", "2 msk grädde")
    assert "Vispgrädde" in page.inner_text("#fpreview")
    page.click('.fvars button:has-text("Matlagningsgrädde")')
    assert page.input_value("#fname") == "2 msk matlagningsgrädde"
    assert "Matlagningsgrädde" in page.inner_text("#fpreview") and "45 kcal" in page.inner_text("#fpreview")
    # Även när ett livsmedel valts visas fler träffar på det man skrivit: köttfärs → köttfärssås, köttfärslåda …
    page.fill("#fname", "köttfärs")
    more = page.inner_text("#fpreview .fvars")
    assert "Köttfärssås" in more and "Köttfärslåda" in more
    page.click('.fvars button:has-text("Köttfärslåda")')
    assert page.input_value("#fname").lower() == "köttfärslåda"
    # Kryddor och salt känns igen, i små mängder
    names = page.evaluate("['1 tsk salt', 'peppar', 'oregano', 'kryddor', 'chilipulver', 'buljongtärning'].map(w => { const i = parseFood(w).items[0]; return [i.known && i.name, i.kcal]; })")
    assert [n for n, _ in names] == ["Salt", "Svartpeppar", "Oregano", "Kryddor", "Chilipulver", "Buljongtärning"]
    assert all(k <= 30 for _, k in names)
    # "ris" föreslår inte sparris
    assert "Sparris" not in page.evaluate("(() => { const i = parseFood('ris').items[0]; return variantFoods(i.typed, i.food).map(x => x.label); })()")


def test_kost_far_plats_utan_att_scrolla(page):
    start(page)
    seed(page, "logFood({name:'Gröt', kcal: 300, protein: 10, fat: 6, fiber: 5}, 0); logFood({name:'Pyttipanna', kcal: 560, protein: 20}, 1); S.profileSet = true")
    go(page, "kost")
    for w, h in [(390, 844), (412, 840)]:
        page.set_viewport_size({"width": w, "height": h})
        assert page.evaluate("document.documentElement.scrollHeight - innerHeight") <= 0


def test_menyn_gols_nar_man_skriver_pa_telefon(browser, base_url):
    ctx = browser.new_context(viewport={"width": 412, "height": 520}, has_touch=True, is_mobile=True)
    ctx.route("**/config.js", lambda r: r.fulfill(body="window.DRIV_CONFIG = {};", content_type="application/javascript"))
    page = ctx.new_page()
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.base_url = base_url
    start(page)
    go(page, "kost")
    page.click("[data-rlist]")
    page.click("[data-rnew]")
    assert page.locator("#nav").is_visible()
    # Tangentbordet uppe: menyn ligger inte i vägen
    page.focus("input")
    assert not page.locator("#nav").is_visible()
    page.evaluate("document.activeElement.blur()")
    page.wait_for_function("!document.body.classList.contains('typing')")
    assert page.locator("#nav").is_visible() and not page.errors
    ctx.close()


def test_ingrediens_kan_tas_bort(page):
    start(page)
    page.evaluate("tab = 'recept'; recipeEdit = { idx: null, name: 'Mitt recept', portions: 4, items: [], msg: '' }; render()")
    page.fill("#ring", "ägg, lök, banan")
    page.click("[data-ringadd]")
    page.click('[data-rdel="2"]')
    assert page.evaluate("recipeEdit.items.map(i => i.name)") == ["Ägg", "Lök"]


def test_hem_steg_och_ovrigt_idag(page):
    start(page)
    seed(page, "S.daily = [{id:'plankan',sets:3,reps:'45 s'}]; day().dailies.plankan = true")
    # Tre steg; klara steg får en bock i stället för siffran
    assert page.locator(".h3-no").count() == 3 and page.locator(".h3-no.ok").count() == 1
    assert "Dailys klara" in page.inner_text("#app")
    # Klara steg hamnar sist; Stretch och Annan träning finns under Träna, Vänner bara när en vän har tränat
    assert "Dailys klara" in page.locator(".home3 .h3-card").last.inner_text()
    assert page.locator(".h3-list .h3-row").count() == 0 and page.locator('.home3 [data-tab="stretchguide"]').count() == 0
    # Passkortet startar passet direkt
    page.click(".h3-btn[data-focusstart]")
    assert page.locator(".focus").count() == 1


def test_ovningsbiblioteket(page):
    start(page)
    go(page, "pass")
    assert page.locator(".wkcard").count() == 3
    page.click("[data-exlib]")
    # Sök på muskel: Bröst visar bröstövningar; ett tryck på en etikett byter muskel
    assert "Övningar" in page.inner_text("h1")
    page.click('.an-lab[data-mus="biceps"] rect')
    assert "Biceps" in page.inner_text(".sg-head") and page.locator('.an-reg.on[data-mus="biceps"]').count() == 1
    # Baksidans muskler visar baksidan
    page.click('[data-mskview="b"]')
    page.click('.an-lab[data-mus="lar_bak"] rect')
    assert page.locator('.an-reg.on[data-mus="lar_bak"]').count() == 1
    # Sökning letar bland alla övningar, även passtyper
    page.fill("#mskq", "rodd")
    assert "Sökresultat" in page.inner_text(".sg-head") and page.evaluate("document.activeElement.id") == "mskq"
    page.click(".msk-row [data-mskdetail] >> nth=0")
    assert page.locator(".msk .fig").count() > 0
    page.click('.backbtn[data-mskdetail=""]')
    page.click("[data-exlibclose]")
    assert page.locator(".wkcard").count() == 3


def test_stretchguide_omraden_och_lagg_till(page):
    start(page)
    go(page, "pass")
    page.click("[data-exlib]")
    page.click('[data-mskmode="st"]')
    # Stretch-läget, och alla stretchövningar hör till minst en muskel
    assert page.locator('[data-mskmode="st"][aria-selected="true"]').count() == 1
    assert page.evaluate("Object.keys(EX).filter(id => EX[id].cat === 'stretch').every(id => stretchMuscles(id).length)")
    page.click('[data-mskview="b"]')
    page.click('.an-lab[data-mus="lar_bak"] rect')
    assert "Baksida lår" in page.inner_text(".sg-head")
    first = page.get_attribute(".msk-row [data-sgadd] >> nth=0", "data-sgadd")
    page.click(".msk-row [data-sgadd] >> nth=0")
    page.click('[data-sgto="daily"]')
    assert page.evaluate(f"S.daily.some(e => e.id === '{first}')")
    # Stretchens egen sida: vad som töjs och Starta
    page.click(".msk-row [data-mskdetail] >> nth=0")
    assert page.locator(".msk-tchip.on").count() == 1 and page.locator(".an-reg.on").count() >= 1
    page.click("[data-dclockstart]")
    assert page.evaluate("dailyClock && dailyClock.id") == first
    assert not page.errors


def test_kroppskartan_i_biblioteket(page):
    start(page)
    go(page, "pass")
    page.click("[data-exlib]")
    page.click('.an-lab[data-mus="brost"] rect')
    ids = page.evaluate("[...document.querySelectorAll('.msk-row [data-sgadd]')].map(b => b.dataset.sgadd)")
    assert ids and page.evaluate(f"{ids!r}.every(id => EX[id].prim.includes('brost'))")
    # Hela kroppen: alla muskler tänds och alla övningar visas
    page.click(".an-all rect")
    assert page.evaluate("msk.sel") is None and page.locator(".an-all.on").count() == 1
    assert page.locator(".an-reg.on").count() == page.locator(".an-reg").count()
    n = page.evaluate("Object.keys(EX).filter(id => EX[id].cat !== 'stretch').length")
    assert f"{n} övningar" in page.inner_text(".sg-head")


def test_alla_ovningar_kan_laggas_till(page):
    start(page)
    go(page, "pass")
    page.click("[data-exlib]")
    page.fill("#mskq", "hantelrodd")
    page.click(".msk-row [data-sgadd] >> nth=0")
    day1 = page.evaluate("S.plan.days[1].id")
    page.click(f'[data-sgto="{day1}"]')
    assert page.evaluate("S.plan.days[1].ex.some(e => e.id === 'hantelrodd')")
    # Även från övningens sida, som ser ut som stretchens
    page.click(".msk-row [data-mskdetail] >> nth=0")
    assert "Tränas mest" in page.inner_text(".msk") and page.get_attribute(".msk .mwlink", "href").startswith("https://musclewiki.com/")
    page.click('.pagefoot [data-sgadd]')
    page.click('[data-sgto="daily"]')
    assert page.evaluate("S.daily.some(e => e.id === 'hantelrodd')") and not page.errors


def test_passet_blir_inte_klart_av_sista_ovningen(page):
    start(page)
    go(page, "pass")
    d = page.evaluate("S.plan.days[0].id")
    page.click(f'[data-focusstart="{d}"]')
    # Bara sista övningen gjord: knappen leder till första övningen som inte är klar
    page.evaluate(f"""(() => {{ const d = dayById('{d}'), last = d.ex.at(-1);
      for (let i = 0; i < last.sets; i++) {{ const st = setAt(d, last.id, i); st.reps = 10; st.kg = 10; st.ok = true; }}
      focus.idx = d.ex.length - 1; render(); }})()""")
    first = page.evaluate(f"EX[dayById('{d}').ex[0].id].name")
    assert f"Nästa: {first}" in page.inner_text(".fbar") and "Spara och avsluta" not in page.inner_text(".fbar")
    assert page.evaluate(f"!workoutOn(TODAY, '{d}').done")


def test_angra_genomfort_pass(page):
    start(page)
    go(page, "pass")
    d = page.evaluate("S.plan.days[0].id")
    page.evaluate(f"""(() => {{ const dd = dayById('{d}'); for (const x of dd.ex) for (let i = 0; i < x.sets; i++) {{ const st = setAt(dd, x.id, i); st.reps = 8; st.kg = 20; st.ok = true; }}
      workoutFor(dd).done = true; passDone = {{ dayId: '{d}', date: TODAY }}; save(); render(); }})()""")
    # Från Pass klart: ångra gör passet oklart igen och visar passet
    page.click(f'[data-passreopen="{d}"]')
    assert page.evaluate(f"!workoutOn(TODAY, '{d}').done") and page.evaluate("passOpen && tab === 'pass'")
    # Ett sparat pass kan tas bort helt, med två tryck
    page.evaluate(f"workoutFor(dayById('{d}')).done = true; render()")
    page.click(f'[data-passundo="{d}"]')
    assert "Tryck igen" in page.inner_text(f'[data-passundo="{d}"]')
    page.click(f'[data-passundo="{d}"]')
    assert page.evaluate(f"!workoutOn(TODAY, '{d}')") and not page.errors


def test_appguiden_gar_igenom_alla_flikar(page):
    start(page)
    # Startar aldrig av sig själv
    assert page.locator(".tour").count() == 0
    used(page)   # Anpassa-raden på Träna visas efter första passet
    go(page, "profil")
    page.evaluate("document.querySelector('[data-tourstart]').click()")
    tabs = []
    for _ in range(page.evaluate("TOUR.length")):
        sel = page.evaluate("TOUR[tour].sel")
        assert page.locator(sel).count() > 0, sel   # varje steg pekar på något som finns
        tabs.append(page.evaluate("tab"))
        page.click("[data-tournext]")
    # Få steg, bara det som är svårt att hitta: dagens pass, under passet, mat och dailys
    assert len(tabs) <= 5 and {"pass", "kost", "dailys"} <= set(tabs)
    assert page.evaluate("tour") is None and page.locator(".tour").count() == 0
    # Hem har ingen egen guideknapp; guiden startas igen från Inställningar och kan avslutas när som helst
    assert page.locator(".homehead [data-tourstart]").count() == 0
    go(page, "profil")
    page.click(".prow [data-tourstart]")
    assert page.evaluate("tour") == 0
    page.click("[data-tourend] >> nth=0")
    assert page.evaluate("tour") is None and not page.errors


def test_nollstall_allt_borjar_pa_valkomstsidan(page):
    start(page)
    # Även inloggad hamnar man på välkomstsidan, precis som en ny användare
    page.evaluate("account.step = 'in'; account.email = 'a@b.se'; cloud.status = 'cloud'")
    go(page, "profil")
    page.click(".pcardbtn")
    page.click("[data-reset]")
    page.click("[data-reset]")
    assert page.evaluate("[tab, onb, S.setupDone]") == ["upplagg", 0, False]
    assert page.locator('[data-peek]').count() == 1 and "Hur vill du träna" not in page.inner_text("#app")
    assert page.locator("[data-welcomelogin]").count() == 0
    page.click('[data-peek]')
    assert page.evaluate("[tab, S.setupDone]") == ["idag", True]


def test_valkomstsidan_kom_igang_och_logga_in(page):
    page.context.route("**/config.js", lambda r: r.fulfill(
        body='window.DRIV_CONFIG = { supabaseUrl: "https://exempel.supabase.co", supabaseAnonKey: "nyckel" };',
        content_type="application/javascript"))
    open_app(page, SUPABASE_MOCK)
    assert "Varför Driv? Det är enkelt." in page.inner_text(".welcome")
    # Har man ett konto loggar man in direkt; Skapa konto nås från inloggningen
    page.click('[data-welcomelogin="login"]')
    assert "Logga in" in page.inner_text(".login h1")
    page.click('.login [data-welcomelogin="create"]')
    assert "Skapa konto" in page.inner_text(".login h1")
    page.click('.login .backbtn')
    # Kom igång: rakt in på Hem utan frågor och utan förvalt schema, med Kom igång-listan och utan rundtur
    finish_setup(page, todo=True, schema=False)
    assert page.evaluate("tab") == "idag"
    assert page.locator(".tour-offer").count() == 0
    # Inget pass att starta förrän schemat är valt: man tar hjälp eller väljer själv
    assert page.locator(".h3-passcard").count() == 0 and "Välj ditt schema" in page.inner_text(".schemachoice")
    assert page.locator(".schemachoice [data-phopen]").count() == 1
    todo = page.inner_text(".todo")
    assert "Ställ in ditt mål" in todo and "Spara dina framsteg" in todo and "schema" not in todo
    go(page, "pass")
    assert "Välj ditt schema" in page.inner_text(".schemachoice") and page.locator(".tp-acts").count() == 0
    # Jag väljer själv: schemat sparas och passet står på Hem
    page.click('.schemachoice [data-tab="upplagg"]')
    page.click("[data-savesetup]")
    go(page, "idag")
    assert page.locator(".schemachoice").count() == 0 and page.locator(".h3-passcard").count() == 1
    assert page.locator(".todo-row.ok").count() == 0
    page.click('.todo [data-tab="varden"]')
    page.click('[data-goalpick="cut"]')
    go(page, "idag")
    assert page.locator(".todo-row.ok").count() == 1
    page.click("[data-todohide]")
    assert page.locator(".todo").count() == 0


def test_kvinnlig_figur_efter_kon_och_installning(page):
    start(page)
    go(page, "pass")
    page.click("[data-exlib]")
    assert "anatomi.webp" in page.get_attribute(".anat image", "href")
    # Kvinna i profilen: kvinnlig figur, samma muskler att trycka på
    page.evaluate("S.profile.sex = 'f'; render()")
    assert "anatomi-kvinna.webp" in page.get_attribute(".anat image", "href")
    page.click('.an-lab[data-mus="mage"] rect')
    assert page.evaluate("msk.sel") == "mage" and page.locator('.an-reg.on[data-mus="mage"]').count() == 1
    # Går att byta i Inställningar
    go(page, "profil")
    page.click('[data-figure-set="m"]')
    assert page.evaluate("[S.figure, figK()]") == ["m", False]
    page.reload()
    assert page.evaluate("figK()") is False


def test_ett_namn_och_en_tillbakaknapp(page):
    start(page)
    # Samma kugghjul till Inställningar på Hem och övriga flikar
    assert "M12 8.5" in page.inner_html('.homehead [data-tab="profil"]')
    for t in ("pass", "dailys", "kost", "historik"):
        go(page, t)
        g = page.locator("#app > .gear")
        assert g.count() == 1
        box = g.bounding_box()
        assert box["x"] + box["width"] <= page.viewport_size["width"] - 8
    # Samma namn på knappen som överst i vyn
    go(page, "pass")
    page.click("[data-exlib]")
    assert page.inner_text(".msk h1") == "Övningar"
    go(page, "idag")
    assert page.locator('[data-tab="vagning"]').count() == 0
    # Tillbaka säger vart: ‹ Hem
    page.evaluate("tab = 'vanner'; render()")
    assert page.inner_text(".backbtn").strip() == "Hem"



def test_allt_om_vikten_pa_ett_stalle(page):
    start(page)
    seed(page, "S.weights['2026-01-05'] = 82; S.weights['2026-01-12'] = 81.4")
    # Från Inställningar: raden leder till Vikt, och tillbaka går till Inställningar
    prof(page, "vikt")
    assert page.inner_text("#app h1") == "Vikt" and page.inner_text(".backbtn").strip() == "Inställningar"
    assert "81,4 kg" in page.inner_text(".vk-hist")
    # Vägningsdagen och visningen ställs in här
    page.select_option("[data-weighday]", "3")
    assert page.evaluate("weighDay()") == 3
    page.evaluate("wDraft = 80.5")
    page.click("[data-wsave]")
    assert page.evaluate("S.weights[TODAY]") == 80.5
    page.click(".backbtn")
    assert page.evaluate("tab") == "profil"
    # Från Historik → Utveckling leder vikten hit och tillbaka
    go(page, "historik")
    page.click('[data-hview="utveckling"]') if page.locator('[data-hview="utveckling"]').count() else page.evaluate("histView = 'utveckling'; render()")
    page.click('.wlink[data-tab="vagning"]')
    assert page.inner_text("#app h1") == "Vikt" and page.inner_text(".backbtn").strip() == "Historik"


def test_halsningen_efter_tid_och_pass(page):
    start(page)
    import json
    g = lambda hr, **k: page.evaluate(f"homeGreeting({hr}, {{ done: false, dailysOk: false, started: false, rest: false, passes: 0, goal: 3, ...{json.dumps(k)} }})")
    assert g(1) == "God natt" and g(7) == "God morgon" and g(13) == "God dag" and g(19) == "God kväll" and g(22) == "Dags att varva ner"
    assert g(1, started=True) == "Fortsätt där du var"
    assert g(9, done=True) == "Passet är gjort" and g(15, done=True) == "Bra jobbat idag"
    assert g(16, done=True, dailysOk=True) == "Allt klart för idag" and g(23, done=True, dailysOk=True) == "Allt klart, sov gott"
    # Kosten återstår: aldrig "Allt klart", men gärna sov gott på kvällen
    assert g(16, done=True, dailysOk=True, foodOk=False) == "Bra jobbat idag!" and g(23, done=True, dailysOk=True, foodOk=False) == "Bra jobbat, sov gott"
    assert g(14, passes=3) == "Veckans pass är klara"
    assert g(8, rest=True) == "God morgon" and g(14, rest=True) == "Ta det lugnt idag"
    # Hem visar hälsningen för klockan just nu
    hr = page.evaluate("new Date().getHours()")
    assert page.inner_text(".h3-greet") == g(hr)


def test_firande_nar_alla_dailys_ar_klara(page):
    start(page)
    go(page, "dailys")
    ids = page.evaluate("S.daily.map(e => e.id)")
    page.evaluate("S.supplements = []; render()")
    for i in ids[:-1]:
        tick(page, i)
        assert page.locator(".burst").count() == 0
    tick(page, ids[-1])
    assert page.locator(".burst").count() == 1 and page.locator(".ds-burst.pulse").count() == 1
    # Öppnas appen igen med allt klart blir det inget nytt firande
    page.reload()
    go(page, "dailys")
    assert page.locator(".burst").count() == 0


def test_reps_foljer_med_till_nasta_set(page):
    start(page)
    go(page, "pass")
    page.click(f'[data-focusstart="{page.evaluate("S.plan.days[0].id")}"]')
    ex = page.evaluate("S.plan.days[0].ex[0].id")
    page.fill(f'[data-set="{ex}"][data-i="0"][data-f="kg"]', "20")
    page.fill(f'[data-set="{ex}"][data-i="0"][data-f="reps"]', "8")
    page.press(f'[data-set="{ex}"][data-i="0"][data-f="reps"]', "Tab")
    page.click(f'.fdone[data-ok="{ex}"][data-i="0"]')
    # Set 2 föreslår samma vikt och samma reps, och listan visar dem för senare set
    assert page.get_attribute(f'[data-set="{ex}"][data-i="1"][data-f="reps"]', "placeholder") == "8"
    assert page.get_attribute(f'[data-set="{ex}"][data-i="1"][data-f="kg"]', "placeholder") == "20"
    assert "8 reps" in page.get_attribute(".fseg:not(.on):not(.ok) >> nth=0", "aria-label")
    # Ett set man själv ställt in behåller sitt värde
    page.evaluate(f"setAt(S.plan.days[0], '{ex}', 3).reps = 5; render()")
    page.click(f'.fdone[data-ok="{ex}"][data-i="1"]')
    page.click(f'.fdone[data-ok="{ex}"][data-i="2"]')
    assert page.evaluate(f"workoutsOn(TODAY)[0].sets['{ex}'][2].reps") == 8
    assert page.evaluate(f"workoutsOn(TODAY)[0].sets['{ex}'][3].reps") == 5


def test_uppvarmning_under_passet(page):
    start(page)
    go(page, "pass")
    page.click(f'[data-focusstart="{page.evaluate("S.plan.days[0].id")}"]')
    ex = page.evaluate("S.plan.days[0].ex[0].id")
    # Ett arbetsset är redan gjort; uppvärmningen läggs före och blir det man står på
    page.click(f'[data-ok="{ex}"][data-i="0"]:not([data-w])')
    page.click("[data-fmore]")  # under Mer
    page.click(f'[data-warmadd="{ex}"]')
    assert page.evaluate("S.plan.days[0].ex[0].warm") == 1
    assert page.locator(".fset.warm.active").count() == 1
    page.click(f'[data-ok="{ex}"][data-i="0"][data-w="1"]')
    assert page.evaluate(f"workoutsOn(TODAY)[0].warm['{ex}'][0].ok") is True
    # Uppvärmningen räknas inte som arbetsset
    assert page.evaluate(f"workoutsOn(TODAY)[0].sets['{ex}'].filter(s => s && s.ok).length") == 1
    # Ett tillagt uppvärmningsset går att ta bort igen under Mer
    page.click("[data-fmore]")
    page.click(f'[data-warmdel="{ex}"]')
    assert page.evaluate("S.plan.days[0].ex[0].warm") is None
    assert page.evaluate(f"(workoutsOn(TODAY)[0].warm || {{}})['{ex}']") is None
    assert page.locator(".fset.warm").count() == 0
    assert page.evaluate(f"workoutsOn(TODAY)[0].sets['{ex}'].filter(s => s && s.ok).length") == 1
    # Eller direkt med × i uppvärmningsrutan
    page.click("[data-fmore]")
    page.click(f'[data-warmadd="{ex}"]')
    page.click(f'.fset.warm.active [data-warmdel="{ex}"]')
    assert page.evaluate("S.plan.days[0].ex[0].warm") is None and page.locator(".fset.warm").count() == 0


def test_okning_mellan_set_foljer_med(page):
    start(page)
    go(page, "pass")
    page.click(f'[data-focusstart="{page.evaluate("S.plan.days[0].id")}"]')
    ex = page.evaluate("S.plan.days[0].ex[0].id")
    page.evaluate(f"S.plan.days[0].ex[0].sets = 4; const d=S.plan.days[0]; Object.assign(setAt(d,'{ex}',0), {{kg: 4, reps: 12, ok: true}}); Object.assign(setAt(d,'{ex}',1), {{kg: 4.5, reps: 12, ok: true}}); focus.sel = null; render()")
    # Ökade med 0,5 från set 1 till set 2: set 3 föreslår 5 kg, och set 4 följer på samma sätt
    assert page.evaluate(f"liveHint(S.plan.days[0], S.plan.days[0].ex[0], 2).kg") == 5
    assert page.get_attribute(f'[data-set="{ex}"][data-i="2"][data-f="kg"]', "placeholder") == "5"
    # Samma vikt i två set: samma förslag, ingen ökning
    page.evaluate(f"setAt(S.plan.days[0],'{ex}',1).kg = 4; render()")
    assert page.evaluate(f"liveHint(S.plan.days[0], S.plan.days[0].ex[0], 2).kg") == 4


def test_byt_ovning_under_passet_gar_att_scrolla(page):
    start(page)
    go(page, "pass")
    page.click(f'[data-focusstart="{page.evaluate("S.plan.days[0].id")}"]')
    page.click("[data-fmore]"); page.click("[data-fswap]")
    # Passets skrollås släpps medan biblioteket är öppet, och kommer tillbaka efteråt
    assert page.evaluate("document.body.classList.contains('infocus')") is False
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    assert page.evaluate("scrollY") > 300
    page.click("[data-libclose]")
    assert page.evaluate("document.body.classList.contains('infocus')") is True


def test_vikt_kan_stallas_in_for_ovningen(page):
    start(page)
    go(page, "pass")
    d = page.evaluate("S.plan.days[0].id")
    page.click(f'[data-editpass="{d}"]')
    page.click('[data-exsheet="0"]')
    # Ingen vikt inställd: förslaget gäller. Plus ger en startvikt som blir passets förslag
    assert "Tomt" in page.inner_text(".exsheet")
    page.click('[data-exstep="kg"][data-dir="1"]')
    page.click('[data-exstep="kg"][data-dir="1"]')
    kg = page.evaluate("S.plan.days[0].ex[0].kg")
    assert kg == 5
    assert page.evaluate("setHint(S.plan.days[0].ex[0], 0).kg") == 5
    page.click('[data-exstep="kg"][data-dir="-1"]')
    page.click('[data-exstep="kg"][data-dir="-1"]')
    assert page.evaluate("S.plan.days[0].ex[0].kg") is None
    # Vikten kan också skrivas in
    page.fill("[data-exkg]", "62,5")
    page.press("[data-exkg]", "Tab")
    assert page.evaluate("S.plan.days[0].ex[0].kg") == 62.5


def test_dropset_och_max_reps_pa_sista_setet(page):
    start(page)
    go(page, "pass")
    d = page.evaluate("S.plan.days[0].id")
    page.click(f'[data-editpass="{d}"]')
    page.click('[data-exsheet="0"]')
    page.click('[data-exlast="drop"]')
    page.click('.exsheet .lightbtn[data-exsheetclose]')
    assert "dropset" in page.inner_text(".elist")
    page.evaluate("editing = false; editSnap = null; render()")
    page.click(f'[data-focusstart="{d}"]')
    ex = page.evaluate("S.plan.days[0].ex[0].id")
    n = page.evaluate("S.plan.days[0].ex[0].sets")
    page.evaluate(f"const D=S.plan.days[0]; for (let i=0;i<{n}-1;i++) Object.assign(setAt(D,'{ex}',i), {{kg:60, reps:8, ok:true}}); Object.assign(setAt(D,'{ex}',{n}-1), {{kg:60, reps:8}}); focus.sel=null; render()")
    # Sista setet går direkt till dropen: ingen vila, och dropen är ca 25 % lättare
    assert "direkt till drop" in page.inner_text(".fdone")
    page.click(f'.fdone[data-ok="{ex}"][data-i="{n-1}"]')
    assert page.evaluate("rest.end > Date.now()") is False
    assert page.get_attribute(f'[data-set="{ex}"][data-i="{n}"][data-f="kg"]', "placeholder") == "45"
    # En drop till efter den här, ytterligare lättare och fortfarande utan vila
    page.click(f'[data-dropmore="{ex}"]')
    page.fill(f'[data-set="{ex}"][data-i="{n}"][data-f="kg"]', "45")
    page.press(f'[data-set="{ex}"][data-i="{n}"][data-f="kg"]', "Tab")
    page.click(f'.fdone[data-ok="{ex}"][data-i="{n}"]')
    assert page.evaluate("rest.end > Date.now()") is False
    assert page.get_attribute(f'[data-set="{ex}"][data-i="{n+1}"][data-f="kg"]', "placeholder") in ("32.5", "35")
    page.click(f'.fdone[data-ok="{ex}"][data-i="{n+1}"]')
    assert page.evaluate("focus.idx") == 1
    # Max reps på sista setet i nästa övning
    page.evaluate("S.plan.days[0].ex[1].last = 'amrap'; focus.idx = 1; focus.sel = null; render()")
    ex1 = page.evaluate("S.plan.days[0].ex[1].id")
    n1 = page.evaluate("S.plan.days[0].ex[1].sets")
    page.evaluate(f"const D=S.plan.days[0]; for (let i=0;i<{n1}-1;i++) Object.assign(setAt(D,'{ex1}',i), {{kg:20, reps:9, ok:true}}); render()")
    assert "Max reps" in page.inner_text(".fset.active")
    assert page.get_attribute(f'[data-set="{ex1}"][data-i="{n1-1}"][data-f="reps"]', "placeholder") == "max"


def test_avslutat_pass_visar_vikter_och_pb(page):
    start(page)
    page.evaluate("""const d=S.plan.days[0], e=d.ex[0];
      S.log[shift(TODAY,-8)] = {workouts:[{dayId:d.id, done:true, sets:{[e.id]:[{kg:60,reps:8,ok:true}]}}], dailies:{}, food:[]};
      S.log[TODAY] = {workouts:[{dayId:d.id, done:true, start:Date.now()-45*60000, end:Date.now(), sets:{[e.id]:[{kg:62.5,reps:8,ok:true},{kg:65,reps:6,ok:true}]}}], dailies:{}, food:[]}; save()""")
    page.reload()
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    text = page.inner_text("#app")
    assert "Passet är klart" in text and "DET HÄR GJORDE DU" in text.upper()
    assert "62,5×8 · 65×6" in page.inner_text(".exlist li >> nth=0")
    assert page.locator(".exlist li >> nth=0").locator(".pbtag").count() == 1
    assert "45" in page.inner_text(".donesum") and "890" in page.inner_text(".donesum")


def test_sparat_pass_ar_last_tills_det_oppnas_igen(page):
    start(page)
    page.evaluate("""const d=S.plan.days[0], e=d.ex[0];
      S.log[TODAY] = {workouts:[{dayId:d.id, done:true, sets:{[e.id]:[{kg:60,reps:8,ok:true}]}}], dailies:{}, food:[]}; save()""")
    page.reload()
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    assert page.locator(".exlist [data-focusex]").count() == 0
    page.click('.done-card [data-finish]')
    assert page.locator(".exlist [data-focusex]").count() > 0



def test_alla_musclewiki_lankar_har_ratt_format(page):
    start(page)
    bad = page.evaluate("""Object.keys(MW).filter(id => !/^(exercise\\/[a-z0-9-]+|exercises\\/[a-z]+\\/(bodyweight|barbell|dumbbells|cables|kettlebells|machine|stretches))$/.test(MW[id]))""")
    assert bad == []


def test_lagg_till_ovning_under_passet(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    n = page.evaluate("S.plan.days[0].ex.length")
    page.click("[data-fmore]")  # under Mer
    page.click("[data-faddex]")
    assert "Lägg till i" in page.inner_text(".msk h1")
    assert page.locator('[data-libtoday="true"].on').count() == 1
    page.click('.msk-row [data-libpick] >> nth=0')
    # Övningen ligger sist i passet och fokus hoppar dit
    assert page.locator(".msk").count() == 0
    assert page.evaluate("S.plan.days[0].ex.length") == n + 1
    assert page.evaluate("focus.idx") == n
    added = page.evaluate(f"S.plan.days[0].ex[{n}].id")
    assert page.inner_text(".ftitle2 h2") == page.evaluate(f"EX['{added}'].name")
    # Bara i dag: tas bort ur passet nästa dag, setten ligger kvar i loggen
    page.evaluate("""() => { const w = workoutFor(S.plan.days[0]); S.log['2020-01-01'] = { workouts: [Object.assign({}, w, { sets: {} })], dailies: {}, food: [] }; delete w.added; restoreOldSwaps(); }""")
    assert page.evaluate("S.plan.days[0].ex.length") == n
    # Även framåt: övningen stannar
    page.evaluate("render()")
    page.click("[data-fmore]")  # under Mer
    page.click("[data-faddex]")
    page.click('[data-libtoday="false"]')
    page.click('.msk-row [data-libpick] >> nth=0')
    page.evaluate("restoreOldSwaps()")
    assert page.evaluate("S.plan.days[0].ex.length") == n + 1


def test_spara_pass_som_passmall(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    n = page.evaluate("S.plan.days[0].ex.length")
    page.evaluate("const w = workoutFor(S.plan.days[0]); w.sets.bankpress = [{kg: 80, reps: 8, ok: true}]; save(); render()")
    page.click("button[data-finish]")
    # Frivilligt: man kan avsluta utan att spara
    assert page.locator("[data-tplname]").count() == 1
    page.click("[data-tplname]")
    page.click("[data-tplcancel]")
    assert page.locator("[data-tplname]").count() == 1 and page.evaluate("tpls().length") == 0
    page.click("[data-tplname]")
    page.fill("#tplname", "Jobbet")
    page.click("[data-tplsave]")
    assert "Sparad som eget pass" in page.inner_text(".passdone")
    t = page.evaluate("tpls()[0]")
    assert t["name"] == "Jobbet" and len(t["ex"]) == n
    # Schemat är orört
    assert page.evaluate("S.plan.days.length") == 3
    page.click(".passdone .wide[data-passdoneclose]")
    # Mallen finns under Mer på Träna och kan startas
    go(page, "pass")
    page.click('[data-trsheet="tpls"]')
    assert "Jobbet" in page.inner_text(".tplsheet")
    page.click(f'.tplsheet [data-focusstart="{t["id"]}"]')
    assert page.evaluate("focus && focus.dayId") == t["id"]
    assert page.locator(".focus").count() == 1 and page.locator(".tplsheet").count() == 0
    # Ett pass från mallen flyttar inte schemat framåt
    page.evaluate("S.log[shift(TODAY,-1)] = { workouts: [{ dayId: S.plan.days[0].id, done: true, sets: {} }, { dayId: tpls()[0].id, done: true, sets: {} }], dailies: {}, food: [] }")
    assert page.evaluate("nextInRotation() === S.plan.days[1]") is True


def test_passmall_byt_namn_och_ta_bort(page):
    start(page)
    page.evaluate("S.tpls = [{ id: 'tpl-a', type: 'push', name: 'Hemma', named: true, ex: [{ id: 'bankpress', sets: 3, reps: '8' }] }]; save(); render()")
    go(page, "pass")
    page.click('[data-trsheet="tpls"]')
    page.click('[data-tplopen="tpl-a"]')
    assert "EGET PASS" in page.inner_text("#app").upper() and page.inner_text("h1.passname").upper() == "HEMMA"
    # Ta bort kräver två tryck
    page.click('[data-tpldel="tpl-a"]')
    assert page.evaluate("tpls().length") == 1
    page.click('[data-tpldel="tpl-a"]')
    assert page.evaluate("tpls().length") == 0
    assert page.locator('[data-trsheet="tpls"]').count() == 1   # Egna pass finns kvar för att skapa nya


def test_historik_dagen_visar_passet_med_set_pb_och_jamforelse(page):
    start(page)
    d = page.evaluate("S.plan.days[0].id")
    seed(page, f"""S.log[shift(TODAY, -9)] = {{workouts:[{{dayId:'{d}',done:true,sets:{{bankpress:[{{kg:60,reps:8,ok:true}}]}}}}],dailies:{{}},food:[]}};
      S.log[shift(TODAY, -2)] = {{workouts:[{{dayId:'{d}',done:true,start:1,end:1+52*60000,sets:{{bankpress:[{{kg:62.5,reps:8,ok:true}},{{kg:62.5,reps:7,ok:true}}]}}}}],dailies:{{}},food:[]}}""")
    go(page, "historik")
    page.evaluate("histDay = shift(TODAY, -2); render()")
    p = page.inner_text(".hpass")
    assert "52 min" in p and "2 set" in p
    assert "62,5 × 8 · 62,5 × 7" in p and "PB" in p and "+2,5 kg" in p
    assert "Jämfört med förra" in p
    # Raderna för dagen, och ändra passet går till Träna
    assert page.locator('.sheet [data-hfood]').count() == 1 and page.locator('.sheet [data-hpass="' + d + '"]').count() == 1


def test_utveckling_period_och_tom_period(page):
    start(page)
    d = page.evaluate("S.plan.days[0].id")
    seed(page, f"""S.log[shift(TODAY, -200)] = {{workouts:[{{dayId:'{d}',done:true,sets:{{bankpress:[{{kg:60,reps:8,ok:true}}]}}}}],dailies:{{}},food:[]}};
      S.log[shift(TODAY, -190)] = {{workouts:[{{dayId:'{d}',done:true,sets:{{bankpress:[{{kg:65,reps:8,ok:true}}]}}}}],dailies:{{}},food:[]}}""")
    go(page, "historik")
    page.click('[data-hview="utveckling"]')
    # 3 mån är förvalt: inget under perioden
    assert "Inga övningar loggade under perioden" in page.inner_text("#app")
    page.click('[data-hper="1y"]')
    assert "+5 kg" in page.inner_text('.hstr[data-chart="bankpress"]')
    assert page.evaluate("histPer") == "1y"


def test_kor_igen_startar_ett_nytt_pass(page):
    start(page)
    d = page.evaluate("S.plan.days[0].id")
    seed(page, f"S.log[TODAY] = {{workouts:[{{dayId:'{d}',done:true,start:Date.now()-3600e3,end:Date.now()-600e3,sets:{{bankpress:[{{kg:80,reps:8,ok:true}}]}}}}],dailies:{{}},food:[]}}")
    go(page, "pass")
    assert "Kör igen" in page.inner_text(f'.tpass [data-focusstart="{d}"]')
    page.click(f'.tpass [data-focusstart="{d}"]')
    # Ett nytt, tomt pass: första övningen, inga set klara, klockan börjar om
    assert page.evaluate("workoutsOn(TODAY).length") == 2
    assert page.evaluate("focus.idx") == 0 and page.locator(".fall").count() == 0
    assert page.evaluate("Date.now() - focus.start < 60000") is True
    # Det första passet ligger kvar som sparat, och båda räknas i veckan när det nya sparas
    assert page.evaluate("workoutsOn(TODAY)[0].done && workoutsOn(TODAY)[0].sets.bankpress[0].kg === 80") is True
    page.evaluate("const w = workoutFor(S.plan.days[0]); w.sets.bankpress = [{kg: 82.5, reps: 8, ok: true}]; save(); render()")
    page.evaluate(f"document.querySelector('[data-finish=\"{d}\"]') ? 0 : (focus = null, chosenDay = '{d}', passOpen = true, render())")
    page.click(f'button[data-finish="{d}"]')
    assert page.evaluate("workoutsOn(TODAY).map(w => w.done)") == [True, True]
    assert page.evaluate("weekSummary(weekStart(TODAY)).passes") == 2
def test_aterkoppling_nar_set_avslutas(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    page.evaluate("S.plan.days[0].ex[0].sets = 2; save(); render()")
    page.click(".fbar .fdone")
    page.wait_for_selector(".fxbanner")
    assert "Set klart" in page.inner_text(".fxbanner")
    assert page.locator(".focus .fset.active.arrive").count() == 1
    page.click(".fbar .fdone")
    page.wait_for_function("document.querySelector('.fxbanner') && document.querySelector('.fxbanner').innerText.includes('Nästa:')")
    t = page.inner_text(".fxbanner")
    assert "klar" in t and page.evaluate("EX[S.plan.days[0].ex[1].id].name") in t
    # Försvinner av sig själv
    page.wait_for_function("!document.querySelector('.fxbanner')", timeout=4000)


def test_vikt_paminnelse_foljer_veckodagen(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 10, 21, 9, 0))   # onsdag
    start(page)
    hint = lambda day: page.evaluate(f"S.weighDay = {day}; weighHint()")
    assert hint(4) == "Väg dig fredag"
    assert hint(2) == "Väg dig idag"
    assert hint(0) == "Inte vägd den här veckan · väg dig idag"


def test_paborjad_ovning_syns_i_raden_overst(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    page.evaluate("""() => { const d = S.plan.days[0], w = workoutFor(d);
      w.sets[d.ex[0].id] = [{kg: 60, reps: 8, ok: true}, {kg: 60, reps: 8, ok: true}]; focus.idx = 2; save(); render(); }""")
    first = page.locator('.fsteps [data-focusgo="0"]')
    assert "started" in first.get_attribute("class") and "påbörjad, 2 av" in first.get_attribute("aria-label")
    assert "50%" in first.locator(".fn").get_attribute("style")
    # Inte påbörjade och klara övningar har ingen ring
    assert page.locator('.fsteps [data-focusgo="1"].started').count() == 0
    page.evaluate("const d = S.plan.days[0]; workoutFor(d).sets[d.ex[0].id] = Array.from({length: d.ex[0].sets}, () => ({kg: 60, reps: 8, ok: true})); render()")
    assert page.locator('.fsteps [data-focusgo="0"].done:not(.started)').count() == 1


def test_kortare_vila_for_ett_ben_eller_en_arm(page):
    start(page)
    assert page.evaluate("restFor('bankpress')") == 90 and page.evaluate("restFor('sidolyft')") == 60
    # Ett ben eller en arm i taget (t.ex. 10/ben): en tredjedel kortare
    assert page.evaluate("restFor('utfall')") == 60
    uni = page.evaluate("Object.keys(EX).find(id => EX[id].cat !== 'stretch' && EX[id].cat !== 'core' && /ett ben/i.test(EX[id].name))")
    assert uni and page.evaluate(f"unilateral('{uni}')") is True
    # Egna inställningar följer med: 120 s blir 75 s (avrundat till 15 s)
    page.evaluate("S.rest = { on: true, compound: 120, iso: 60 }")
    assert page.evaluate("restFor('utfall')") == 75


@pytest.mark.parametrize("q,first", [("lg extension", "Bensparkar"), ("leg extension", "Bensparkar"), ("bench press", "Bänkpress"),
                                     ("deadlift", "Marklyft"), ("lat pulldown", "Latsdrag"), ("kneboj", "Knäböj"), ("bankpres", "Bänkpress")])
def test_sok_ovningar_pa_engelska_och_med_felstavning(page, q, first):
    start(page)
    page.click('#nav [data-tab="pass"]')
    page.click("[data-exlib]")
    page.fill("#mskq", q)
    assert page.inner_text(".msk-row >> nth=0").startswith(first)


def test_trana_listan_visar_klar_paborjad_och_superset(page):
    start(page)
    page.evaluate("""() => { const d = S.plan.days[0]; d.ex[4].ss = true; const w = workoutFor(d);
      w.sets[d.ex[0].id] = Array.from({length: d.ex[0].sets}, () => ({kg: 80, reps: 6, ok: true}));
      w.sets[d.ex[1].id] = [{kg: 20, reps: 10, ok: true}]; trSel = d.id; save(); }""")
    go(page, "pass")
    rows = page.locator(".tpass .tp-ex li")
    assert "done" in rows.nth(0).get_attribute("class")
    assert "started" in rows.nth(1).get_attribute("class") and page.inner_text(".tpass .tp-ex li >> nth=1").replace("\n", " ").count("1/") == 1
    assert "ss-first" in rows.nth(4).get_attribute("class") and "ss-last" in rows.nth(5).get_attribute("class")
    assert page.inner_text(".tpass .tp-ex li >> nth=4").startswith("A1")


@pytest.mark.parametrize("knapp", ["[data-edit].stickcta", "[data-editcancel]"])
def test_andra_fran_trana_listan_leder_tillbaka_till_listan(page, knapp):
    start(page)
    go(page, "pass")
    d = page.evaluate("S.plan.days[0].id")
    page.click(f'.tpass [data-editpass="{d}"]')
    assert page.evaluate("editing") is True
    page.click(knapp)
    # Tillbaka på Träna med listan, inte på passets egen sida
    assert page.evaluate("[editing, passOpen, chosenDay]") == [False, False, None]
    assert page.locator(".tpass").count() == 1


def test_korrigera_dagens_avslutade_pass_fran_trana(page):
    start(page)
    d = page.evaluate("S.plan.days[0].id")
    seed(page, f"S.log[TODAY] = {{workouts:[{{dayId:'{d}',done:true,start:Date.now()-3600e3,end:Date.now(),sets:{{bankpress:[{{kg:80,reps:8,ok:true}}]}}}}],dailies:{{}},food:[]}}")
    go(page, "pass")
    page.click(f'[data-trfix="{d}"]')
    # En enda sida med alla set; passet förblir sparat medan man ändrar
    assert "Korrigera" in page.inner_text("h1") and page.evaluate(f"workoutOn(TODAY, '{d}').done") is True
    page.fill('[data-set="bankpress"][data-i="0"][data-f="kg"]', '82.5')
    page.dispatch_event('[data-set="bankpress"][data-i="0"][data-f="kg"]', 'change')
    page.click('[data-ok="bankpress"][data-i="1"]')
    assert page.evaluate(f"workoutOn(TODAY, '{d}').sets.bankpress[0].kg") == 82.5
    assert page.evaluate(f"workoutOn(TODAY, '{d}').done") is True and page.evaluate("rest.el") is None   # ingen vila startas
    page.click('[data-fixdone] >> nth=-1')
    assert page.evaluate("[fixPass, workoutsOn(TODAY).length]") == [None, 1] and not page.errors


def test_ta_bort_ovning_under_passet_med_angra(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    ids = page.evaluate("S.plan.days[0].ex.map(e => e.id)")
    page.evaluate("focus.idx = 1; const w = workoutFor(S.plan.days[0]); w.sets[S.plan.days[0].ex[1].id] = [{kg: 20, reps: 10, ok: true}]; render()")
    page.click("[data-fmore]")  # under Mer
    page.click("[data-fremove]")
    assert page.evaluate("S.plan.days[0].ex.map(e => e.id)") == ids[:1] + ids[2:]
    assert page.evaluate(f"!workoutFor(S.plan.days[0]).sets['{ids[1]}']") is True
    assert "borttagen" in page.inner_text(".fundo")
    # Ångra lägger tillbaka övningen och setten
    page.click("[data-fundo]")
    assert page.evaluate("S.plan.days[0].ex.map(e => e.id)") == ids and page.evaluate("focus.idx") == 1
    assert page.evaluate(f"workoutFor(S.plan.days[0]).sets['{ids[1]}'].length") == 1
    # Bara i dag: borttagen övning kommer tillbaka i passet nästa dag
    page.click("[data-fmore]")  # under Mer
    page.click("[data-fremove]")
    page.evaluate("""() => { const w = workoutFor(S.plan.days[0]); S.log['2020-01-01'] = { workouts: [Object.assign({}, w)], dailies: {}, food: [] };
      delete w.removed; restoreOldSwaps(); }""")
    assert page.evaluate("S.plan.days[0].ex.map(e => e.id)") == ids


def test_hem_visar_vad_som_ar_klart_och_vad_som_aterstar(page):
    start(page)
    d = page.evaluate("S.plan.days[0].id")
    page.evaluate(f"""() => {{ S.supplements = []; S.log[TODAY] = {{ workouts: [{{ dayId: '{d}', done: true, sets: {{}} }}], dailies: {{}}, food: [] }};
      S.daily.forEach(e => S.log[TODAY].dailies[e.id] = true); save(); render(); }}""")
    # Det som återstår (kosten) står först med en siffra, det som är klart krymper till en rad med bock
    cards = page.locator(".home3 .h3-card")
    assert "Logga dagens mat" in cards.nth(0).inner_text() and page.locator(".h3-no.ok").count() == 2
    assert "klart" in cards.nth(1).inner_text() and page.locator(".h3-passcard").count() == 0
    assert "Allt klart" not in page.inner_text(".h3-greet")
    page.evaluate("logFood({ name: 'Middag', kcal: macros().kcal, protein: 100 }, 2); render()")
    assert page.locator(".h3-no.ok").count() == 3 and "Allt klart" in page.inner_text(".h3-greet")


def test_under_setet_en_rad_och_resten_under_mer(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    # Under setet bara en knapp; resten bakom ⋯ överst
    assert page.locator(".ftools").count() == 0 and page.locator(".fbar button:visible").count() == 1
    page.click("[data-fmore]")
    sheet = page.inner_text(".fmoresheet")
    for t in ["Ett set till", "Uppvärmningsset", "Byt övning", "Kör som superset", "Ta bort övning", "Lägg till övning", "Ändra ordning"]:
        assert t in sheet
    page.click(".fmoresheet [data-fmoreclose].iconbtn")
    assert page.locator(".fmoresheet").count() == 0


def test_dra_ovning_i_raden_overst_for_att_flytta(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    ids = page.evaluate("S.plan.days[0].ex.map(e => e.id)")
    a = page.locator('.fsteps [data-focusgo="0"]').bounding_box()
    c = page.locator('.fsteps [data-focusgo="2"]').bounding_box()
    page.mouse.move(a["x"] + a["width"] / 2, a["y"] + a["height"] / 2)
    page.mouse.down()
    page.mouse.move(a["x"] + a["width"] / 2 + 20, a["y"] + a["height"] / 2, steps=3)
    page.mouse.move(c["x"] + c["width"] * 0.6, c["y"] + c["height"] / 2, steps=8)
    # Under dragningen glider de andra undan och gör plats
    assert page.evaluate("getComputedStyle(document.querySelector('.fsteps [data-focusgo=\"1\"]')).transform") != "none"
    page.mouse.up()
    page.wait_for_timeout(300)
    # Första övningen ligger nu efter den tredje, och fokus följer med den man stod på
    assert page.evaluate("S.plan.days[0].ex.map(e => e.id)") == [ids[1], ids[2], ids[0]] + ids[3:]
    assert page.evaluate("S.plan.days[0].ex[focus.idx].id") == ids[0]
    # Ett vanligt tryck väljer fortfarande övningen
    page.click('.fsteps [data-focusgo="1"]')
    assert page.evaluate("focus.idx") == 1


def test_tips_om_att_dra_forsvinner_efter_forsta_dragningen(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    assert "Dra för att ändra ordning" in page.inner_text(".fhint")
    a = page.locator('.fsteps [data-focusgo="0"]').bounding_box()
    c = page.locator('.fsteps [data-focusgo="1"]').bounding_box()
    page.mouse.move(a["x"] + a["width"] / 2, a["y"] + a["height"] / 2)
    page.mouse.down()
    page.mouse.move(c["x"] + c["width"] * 0.7, c["y"] + c["height"] / 2, steps=8)
    page.mouse.up()
    page.wait_for_timeout(300)
    assert page.evaluate("S.dragLearned") is True and page.locator(".fhint").count() == 0


def test_passtyper_i_biblioteket_foljer_schemat(page):
    start(page)
    page.evaluate("S.plan = { program: 'overunder', count: 2, mode: 'flex', weekdays: [0, 3], days: makeDays('overunder', 2) }; save(); render()")
    go(page, "pass")
    page.click("[data-exlib]")
    opts = page.evaluate("[...document.querySelectorAll('[data-mskcat] option')].map(o => o.textContent)")
    assert opts == ["Alla passtyper", "Överkropp", "Underkropp"]
    page.select_option("[data-mskcat]", "t:upper")
    cats = page.evaluate("[...new Set([...document.querySelectorAll('.msk-row [data-mskdetail]')].map(b => EX[b.dataset.mskdetail].cat))]")
    assert set(cats) <= {"push", "pull"} and cats
    page.click('[data-mus=""]')   # Visa alla muskler: rubriken visar passtypen
    assert "Övningar för överkropp" in page.inner_text(".sg-head")


def test_trana_under_pagaende_pass_och_tillbaka(page):
    start(page)
    go(page, "pass")
    pick(page, page.evaluate("S.plan.days[0].id"))
    page.click("[data-focusstart]")
    assert page.locator(".focus").count() == 1 and page.locator("#nav .navdot").count() == 1
    # Träna under passet: översikten, med raden som tar en tillbaka
    page.click('#nav [data-tab="pass"]')
    assert page.locator(".focus").count() == 0 and page.locator(".tpass").count() == 1
    assert "pågår" in page.inner_text(".focusbar") and page.evaluate("!!focus") is True
    page.click(".focusbar")
    assert page.locator(".focus").count() == 1
    # Raden finns på de andra flikarna (Hem har kortet Fortsätt), och Träna tar en tillbaka till passet
    page.click('#nav [data-tab="kost"]')
    assert page.locator(".focusbar").count() == 1
    page.click('#nav [data-tab="idag"]')
    assert page.locator(".focusbar").count() == 0
    page.click('#nav [data-tab="pass"]')
    assert page.locator(".focus").count() == 1


def test_musclewiki_lankar_ar_kontrollerade_och_direkt_till_ovningen(page):
    start(page)
    # Bänkpress har en kontrollerad länk direkt till övningen
    assert page.evaluate("mwUrl('bankpress')").startswith("https://musclewiki.com/exercise/")
    # Inga länkar till listor med liknande övningar, och ingen länk där ingen kontrollerad finns
    urls = page.evaluate("Object.keys(EX).map(mwUrl).filter(Boolean)")
    assert urls and all("/exercise/" in u and "/exercises/" not in u for u in urls)
    assert page.evaluate("Object.keys(EX).filter(id => !MW_LANK[id]).every(id => mwUrl(id) === null)") is True
    # Alla länkade övningar finns i appen, och varianter säger att länken visar grundövningen
    assert page.evaluate("Object.keys(MW_LANK).filter(id => !EX[id])") == []
    assert page.evaluate("[...MW_GRUND].every(id => EX[id] && mwUrl(id) && mwBase(id))") is True
    assert page.evaluate("mwBase('stx_split_db')") is False and page.evaluate("mwUrl('stx_split_db')").endswith("dumbbell-split-squat")


def test_dubbletter_slas_ihop_och_gamla_id_byts(page):
    """Övningar som fanns dubbelt finns nu en gång; sparade val med det gamla id:t byts till det som finns kvar."""
    start(page)
    assert page.evaluate("['strg_single_knee', 'strg_couch', 'strg_toe_wall'].some(id => EX[id])") is False
    page.evaluate("""S.daily = [exEntry('kna_mot_brost')]; S.daily.push({id: 'strg_single_knee', sets: 2, reps: '30 s/ben'});
      S.plan.days[0].ex.push({id: 'strg_couch', sets: 2, reps: '30 s'});
      S.log[TODAY] = S.log[TODAY] || {workouts: [], dailies: {}, food: []}; S.log[TODAY].dailies.strg_toe_wall = true; save()""")
    page.reload()
    assert page.evaluate("S.daily.map(e => e.id)") == ['kna_mot_brost']
    assert page.evaluate("S.plan.days[0].ex.some(e => e.id === 'strx_couch') && !S.plan.days[0].ex.some(e => e.id === 'strg_couch')") is True
    assert page.evaluate("dailyDone(TODAY, 'strx_calf_toe_wall')") is True


def test_vanner_knapp_pa_hem(page):
    start(page)
    # Knappen syns först när man har vänner (appen växer med användningen)
    assert page.locator('.homehead [data-tab="vanner"]').count() == 0
    page.evaluate("social.friends = [{ id: 'x', name: 'Anna' }]; render()")
    # Vänner nås från en knapp uppe på Hem; en prick visar när en vän har tränat
    assert page.locator('.homehead [data-tab="vanner"]').count() == 1 and page.locator(".frdot").count() == 0
    page.evaluate("account.step = 'in'; social.loaded = true; social.feed = [{ name: 'Anna', pass: 'Pull', mine: false }]; render()")
    assert page.locator(".homehead .frdot").count() == 1 and page.locator('.home3 [data-tab="vanner"]').count() == 1
    page.evaluate("account.step = 'out'; social.feed = []; render()")
    page.click('.homehead [data-tab="vanner"]')
    assert page.evaluate("tab") == "vanner"


def test_vibration_nar_passet_ar_klart(page):
    start(page)
    page.evaluate("window.buzz = []; navigator.vibrate = p => { window.buzz.push(p); return true; }")
    d = page.evaluate("S.plan.days[0].id")
    page.evaluate(f"""() => {{ const w = workoutFor(dayById('{d}')); S.plan.days[0].ex.forEach(e => w.sets[e.id] = [{{ kg: 10, reps: 8, ok: true }}]); save(); }}""")
    page.evaluate(f"""() => {{ const b = document.createElement('button'); b.dataset.finish = '{d}'; document.body.appendChild(b); b.click(); }}""")
    assert [60, 50, 60, 50, 220] in page.evaluate("window.buzz")


def test_ovningsnamn_bryts_inte_mitt_i_ordet(page):
    start(page)
    page.evaluate("tab = 'pass'; startFocus(S.plan.days[0].id); render()")
    # Varje rad i rutan är hela ord; ett för långt ord slutar med … i stället för att brytas
    lines = page.evaluate("[...document.querySelectorAll('.fsteps .nm .l')].map(e => [e.textContent, getComputedStyle(e).whiteSpace])")
    assert lines and all(ws == "nowrap" for _, ws in lines)
    first = page.evaluate("[...document.querySelectorAll('.fsteps [data-focusgo=\"0\"] .nm .l')].map(e => e.textContent).join(' ')")
    assert first == page.evaluate("EX[S.plan.days[0].ex[0].id].name")
    # Dagknapparna i en extra grupp är minst 44 px höga
    page.evaluate("focus = null; tab = 'dailys'; S.dailyRoutines = [{id: 'ra', name: 'Mage', ex: []}]; rutPage = true; rutOpen = 'ra'; render()")
    assert page.evaluate("document.querySelector('.up-dc').getBoundingClientRect().height") >= 44


def test_progression_platå_och_backa(page):
    start(page)
    r = page.evaluate("""() => { const ex = { id: 'bankpress', reps: '6-8', sets: 3 };
      const t = (...tops) => progressTarget(ex, tops.map(([kg, reps]) => ({ kg, reps, ok: true })));
      return { up: t([60, 8]), rep: t([60, 7]), hold: t([60, 5]), down: t([60, 5], [60, 5]), deload: t([60, 6], [60, 6], [60, 6]), climbing: t([60, 7], [60, 6], [60, 6]) }; }""")
    assert r["up"]["kg"] == 62.5 and r["up"]["kind"] == "up"
    assert r["rep"]["reps"] == 8 and r["rep"]["kg"] == 60
    assert r["hold"]["kind"] == "hold" and r["hold"]["kg"] == 60
    assert r["down"]["kind"] == "down" and r["down"]["kg"] == 57.5
    assert r["deload"]["kind"] == "deload" and r["deload"]["kg"] == 55
    assert r["climbing"]["kind"] == "up"


def test_frys_sviten(page):
    start(page)
    r = page.evaluate("""() => { const ws = weekStart(TODAY), add = (w, n) => { for (let k = 0; k < n; k++) { const d = shift(shift(ws, -7 * w), k); S.log[d] = { workouts: [{ dayId: S.plan.days[0].id, done: true, sets: {} }], dailies: {}, food: [] }; } };
      S.plan.count = 3; [2, 3, 4].forEach(w => add(w, 3)); add(1, 1);
      const one = streakInfo();
      // Två missade veckor i rad bryter sviten
      Object.keys(S.log).forEach(d => { if (d >= shift(ws, -14) && d < shift(ws, -7)) delete S.log[d]; });
      return { one, two: streakInfo() }; }""")
    assert r["one"]["n"] == 3 and len(r["one"]["frozen"]) == 1
    assert r["two"]["n"] == 0


def test_isbrickan_forklarar_frysningen(page):
    start(page)
    page.evaluate("""() => { const ws = weekStart(TODAY); for (const w of [1, 2]) for (const k of [0, 2, 4]) { const d = shift(shift(ws, -7 * w), k);
      S.log[d] = { workouts: [{ dayId: S.plan.days[0].id, done: true, sets: {} }], dailies: {}, food: [] }; } S.plan.count = 3; save(); tab = 'idag'; render(); }""")
    assert page.locator(".sv-info").count() == 0
    page.click("[data-iceinfo]")
    assert "räddar en frysning sviten" in page.inner_text(".sv-info")
    page.click("[data-iceinfo]")
    assert page.locator(".sv-info").count() == 0


def test_styrka_visar_fran_och_till(page):
    start(page)
    page.evaluate("""() => { const d = S.plan.days[0];
      const mk = (k, sets) => { S.log[shift(TODAY, -k)] = { workouts: [{ dayId: d.id, done: true, sets }], dailies: {}, food: [] }; };
      mk(9, { bankpress: [{ kg: 60, reps: 6, ok: true }] }); mk(2, { bankpress: [{ kg: 62.5, reps: 6, ok: true }], dips: [{ kg: 0, reps: 8, ok: true }] });
      save(); tab = 'historik'; histView = 'utveckling'; render(); }""")
    row = page.inner_text('.hstr[data-chart="bankpress"]')
    assert "60 kg × 6" in row and "62,5 kg × 6" in row and "+2,5 kg" in row and "2 gånger" in row
    # En gång gjord: ingen egen rad, utan samlad med en förklaring
    assert page.locator('.hstr[data-chart="dips"]').count() == 0
    assert "Dips" in page.inner_text(".hstr-once") and "Kör dem igen" in page.inner_text(".hstr-once")


def test_rekordsidan(page):
    start(page)
    page.evaluate("""() => { const d = S.plan.days[0];
      const mk = (k, sets) => { S.log[shift(TODAY, -k)] = { workouts: [{ dayId: d.id, done: true, sets }], dailies: {}, food: [] }; };
      mk(40, { bankpress: [{ kg: 55, reps: 8, ok: true }] }); mk(3, { bankpress: [{ kg: 62.5, reps: 6, ok: true }] });
      save(); tab = 'historik'; histView = 'utveckling'; render(); }""")
    page.click('.hstatbtn[data-tab="rekord"]')
    assert page.evaluate("tab") == "rekord"
    row = page.inner_text('.rkrow[data-chart="bankpress"]')
    assert "62,5 kg × 6" in row and "Nytt" in row and "+7,5 kg" in row
    page.click('.rkrow[data-chart="bankpress"]')
    assert page.evaluate("modal && modal.chart") == "bankpress"


def test_manaden_i_siffror(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 12, 3, 9, 0))
    start(page)
    page.evaluate("""() => { const d = S.plan.days[0];
      ['2026-11-03', '2026-11-10', '2026-11-17'].forEach((x, i) => S.log[x] = { workouts: [{ dayId: d.id, done: true, sets: { bankpress: [{ kg: 60 + i * 2.5, reps: 6, ok: true }] } }], dailies: {}, food: [] });
      save(); tab = 'idag'; render(); }""")
    assert "november i siffror" in page.inner_text(".mcard").lower() and "3" in page.inner_text(".mcard-big")
    page.click(".mcard-open")
    assert page.evaluate("tab") == "manad" and "2\nnya rekord" in page.inner_text(".mtiles")
    # Bilden ritas i telefonen
    assert page.evaluate("monthImage('2026-11').then(b => b && b.size > 1000)") is True
    # Stängt kort kommer inte tillbaka samma månad
    page.evaluate("tab = 'idag'; render()")
    page.click(".mcard-x")
    assert page.locator(".mcard").count() == 0 and page.evaluate("S.monthSeen") == "2026-11"


def test_hem_veckans_pass_klara_visar_lugn_rad(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 11, 21, 10, 0))
    start(page)
    page.evaluate("""() => { const d = S.plan.days;
      ['2026-11-16', '2026-11-18', '2026-11-20'].forEach((x, i) => S.log[x] = { workouts: [{ dayId: d[i].id, done: true, sets: {} }], dailies: {}, food: [] });
      save(); tab = 'idag'; render(); }""")
    assert page.locator(".h3-passcard").count() == 0
    row = page.inner_text(".h3-card.done")
    assert "Veckans 3 pass klara" in row and "Extra pass?" in row
    # Raden öppnar passet, där det går att köra extra
    page.click(".h3-card.done")
    assert page.evaluate("tab") == "pass" and not page.errors


def test_paus_vid_sjukdom_och_semester(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 11, 25, 10, 0))   # onsdag
    start(page)
    # Tre veckor med målet nått, sedan två veckor utan pass
    page.evaluate("""() => { const d = S.plan.days[0];
      for (const w of ['2026-10-19', '2026-10-26', '2026-11-02']) for (let i = 0; i < 3; i++)
        S.log[shift(w, i * 2)] = { workouts: [{ dayId: d.id, done: true, sets: {} }], dailies: {}, food: [] };
      S.daily = [exEntry('plankan')]; ['2026-11-20', '2026-11-21'].forEach(x => S.log[x] = { workouts: [], dailies: { plankan: true }, food: [] });
      save(); render(); }""")
    assert page.evaluate("weekStreak()") == 0   # två missade veckor bryter sviten trots frysningen
    # Pausa från 9 november, tills vidare: inställningen ligger under Inställningar → Paus
    go(page, "profil")
    page.click('[data-psec="paus"]')
    page.click('[data-pauswhy="sjuk"]')
    page.fill('[data-pausfrom]', '2026-11-09'); page.dispatch_event('[data-pausfrom]', 'change')
    page.check('[data-pausopenend]')
    page.click('[data-pausstart]')
    assert page.evaluate("S.pauses.length") == 1 and page.evaluate("activePause().why") == "sjuk"
    # Pausade veckor bryter inte sviten, och veckans mål är 0 när hela veckan är pausad
    assert page.evaluate("weekStreak()") == 3 and page.evaluate("weekGoal('2026-11-23')") == 0
    # Dailys-sviten hoppar över pausade dagar
    assert page.evaluate("streakOf(allDailiesDone)") == 2
    # Hem visar pausen i stället för pass och dailys, med en länk till inställningen
    go(page, "idag")
    assert "Krya på dig" in page.inner_text(".h3-greet") and page.locator(".pz-card").count() == 1
    assert page.locator(".h3-passcard, [data-focusstart]").count() == 0
    go(page, "dailys")
    assert page.locator(".pz-card").count() == 1 and page.locator(".dl-sd.pz").count() >= 1
    # Avsluta: pausen slutar igår, idag räknas igen
    page.click(".pz-card [data-pausopen]")
    page.click("[data-pausend]")
    assert page.evaluate("S.pauses[0].to") == "2026-11-24" and page.evaluate("activePause()") is None
    assert page.evaluate("weekGoal('2026-11-23')") == 2   # två av sju dagar pausade: målet krymper från 3 till 2
    go(page, "idag")
    assert page.locator(".pz-card").count() == 0 and not page.errors


def test_paus_planerad_semester(page):
    import datetime
    page.clock.install(time=datetime.datetime(2026, 11, 25, 10, 0))
    start(page)
    go(page, "profil")
    page.click('[data-psec="paus"]')
    page.click('[data-pauswhy="semester"]')
    page.fill('[data-pausfrom]', '2026-12-20'); page.dispatch_event('[data-pausfrom]', 'change')
    page.fill('[data-pausto]', '2027-01-03'); page.dispatch_event('[data-pausto]', 'change')
    page.click('[data-pausstart]')
    assert page.evaluate("[activePause(), pauseOn('2026-12-24').why, pauseOn('2027-01-04')]") == [None, "semester", None]
    assert "Semester från 20 december" in page.evaluate("pauseSummary()")
    # En planerad paus kan tas bort
    page.click("[data-pausend]")
    assert page.evaluate("S.pauses.length") == 0


def test_dailys_kan_stangas_av(page):
    start(page)
    page.evaluate("S.daily = [exEntry('plankan')]; save()")
    go(page, "profil")
    assert page.locator('#nav [data-tab="dailys"]').count() == 1
    page.uncheck('[data-dailysav]')
    assert page.evaluate("S.noDailys") is True
    # Fliken, kortet på Hem och dailys under passet försvinner
    assert page.locator('#nav [data-tab="dailys"]').count() == 0
    go(page, "idag")
    assert page.locator('.h3-card[data-tab="dailys"]').count() == 0
    page.evaluate("tab = 'dailys'; render()")
    assert page.evaluate("tab") == "idag"
    # Guiden hoppar över stegen om Dailys
    page.evaluate("tourSteps()")
    assert not page.evaluate("TOUR.some(s => s.tab === 'dailys' || /fdopen/.test(s.sel))")
    # Påslaget igen: allt finns kvar
    go(page, "profil")
    page.check('[data-dailysav]')
    assert page.locator('#nav [data-tab="dailys"]').count() == 1 and page.evaluate("S.daily[0].id") == "plankan" and not page.errors


def test_egna_pass_filter_och_kort_pass(page):
    start(page)
    go(page, "pass")
    d = page.evaluate("todaysPass().d.id")
    before = page.evaluate(f"JSON.stringify(dayById('{d}').ex)")
    # Kort pass väljs när passet startas: basövningarna, två set var; Hela passet ger passet som innan
    page.evaluate("window.__directStart = false")
    page.click('.tp-acts [data-focusstart]')
    page.click('[data-pshortset="1"]')
    assert all(s <= 2 for s in page.evaluate(f"dayById('{d}').ex.map(e => +e.sets)"))
    assert not any(page.evaluate(f"dayById('{d}').ex.map(e => ISOLATION.has(e.id))"))
    page.click('[data-pshortset="0"]')
    assert page.evaluate(f"JSON.stringify(dayById('{d}').ex)") == before
    # Sparat eller avbrutet pass återställer mallen
    page.click('[data-pshortset="1"]')
    page.click(".plsheet [data-plclose]")
    page.evaluate(f"const w = workoutFor(dayById('{d}')); restoreSwaps(dayById('{d}'), w)")
    assert page.evaluate(f"JSON.stringify(dayById('{d}').ex)") == before
    # Eget pass för hemma utan vikter: biblioteket öppnas med filtret valt
    page.click('[data-trsheet="tpls"]')
    page.click('[data-tplnew]')
    page.fill('#tplnewname', 'Hemma')
    page.click('[data-tplcreate]')
    # Inget filter från början; Inga vikter slås på med ett tryck och minns av passet
    assert page.evaluate("tpls().at(-1).name") == 'Hemma' and page.locator('.gearchips .on').count() == 0
    page.click('.gearchips [data-mskgearset="bw"]')
    assert page.evaluate("tpls().at(-1).gearSet") == 'bw' and page.locator('[data-mskall]').count() == 1   # Visa alla på fast plats
    shown = page.evaluate("[...document.querySelectorAll('[data-libpick]')].map(b => b.dataset.libpick)")
    assert shown and all(page.evaluate(f"gearOf('{x}')") in ("bw", None) for x in shown)
    # Biblioteket står kvar: flera övningar i rad, och Klar visar passet
    page.click(f'[data-libpick="{shown[0]}"]')
    page.click(f'[data-libpick="{shown[1]}"]')
    assert page.evaluate("tpls().at(-1).ex.length") == 2 and "Klar · 2 övningar" in page.inner_text('[data-libdone]')
    page.click('[data-libdone]')
    assert page.evaluate("[libCtx, chosenDay === tpls().at(-1).id, passOpen]") == [None, True, True]
    # Filtret finns också när man ändrar sitt vanliga pass, och minns valet
    page.evaluate(f"openLibrary({{kind: 'workout', target: '{d}'}}); render()")
    assert page.locator('.gearchips .on').count() == 0
    page.click('.gearchips [data-mskgearset="hemma"]')
    shown = page.evaluate("[...document.querySelectorAll('[data-libpick]')].map(b => b.dataset.libpick)")
    assert all(page.evaluate(f"gearOf('{x}')") in ("bw", "db", "kb", None) for x in shown)
    # Ett tryck till slår av filtret
    page.click('.gearchips [data-mskgearset="hemma"]')
    assert page.locator('.gearchips .on').count() == 0 and page.locator('[data-mskall]').count() == 0
    # Visa alla nollställer både muskel och utrustning
    page.click('.gearchips [data-mskgearset="maskin"]')
    page.click('[data-mskall]')
    assert page.evaluate("[msk.sel, msk.gear]") == [None, ''] and page.locator('[data-mskall]').count() == 0 and not page.errors


def test_ovningsfiguren_kan_forstoras(page):
    start(page)
    page.evaluate("tab = 'pass'; exLib = {q: '', f: 'alla'}; mskDetail = 'lutande_hantelpress'; render()")
    page.click('[data-figzoom="lutande_hantelpress"]')
    assert page.locator('.figzoom .figbig svg').count() == 1
    page.click('.figzoom [data-figzoom=""]')
    assert page.locator('.figzoom').count() == 0 and not page.errors


def test_annat_livsmedel_i_samma_grupp_visas_med_sitt_namn(page):
    open_app(page)
    got = page.evaluate("""() => ['jordnötter', 'te', 'hallon', '1 msk remoulad', 'gräddsås', 'peppar', 'köttfärs']
      .map(t => { const i = parseFood(t).items[0]; return [i.name, i.kcal]; })""")
    # Det man skrev står kvar (inte Mandlar, Kaffe eller Blåbär), och remoulad och gräddsås har egna värden
    names = [n for n, _ in got]
    assert names == ["Jordnötter", "Te", "Hallon", "Remoulad", "Gräddsås", "Svartpeppar", "Köttfärs"]
    assert dict(got)["Remoulad"] >= 90 and dict(got)["Jordnötter"] == 590


def test_fikon_och_appelmos_har_egna_varden(page):
    open_app(page)
    got = page.evaluate("""() => ['1 fikon', '2 torkade fikon', '1 dl äppelmos'].map(t => { const i = parseFood(t).items[0]; return [i.name, i.kcal]; })""")
    assert got[0] == ["Fikon", 37]            # färsk fikon, inte torkad frukt
    assert got[1][0].lower().startswith("torkade fikon") and got[1][1] == 40
    assert got[2] == ["Äppelmos", 80]
