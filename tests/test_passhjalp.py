"""Passhjälp: några frågor ger ett förslag på ett helt schema, som sparas i Träningsschema."""
from conftest import start, go


def answer(page, *vals):
    go(page, 'pass')
    page.click('.tr-more [data-tab="upplagg"]')
    page.click('[data-phopen]')
    for v in vals:
        page.click(f'[data-phans="{v}"]')


def test_answers_give_schedule_and_it_is_saved_in_schema(page):
    start(page)
    old = page.evaluate("S.plan.days.map(d => d.id)")
    answer(page, "gym", "muskler", "5", "30", "van")
    assert 'Push / Pull / Legs' in page.text_content('.ph-prog')
    page.click('[data-phuse]')
    assert page.evaluate("tab") == "upplagg"
    assert page.locator('.ph-from').count() == 1
    # Inget ändras förrän man sparar i Träningsschema
    assert page.evaluate("S.plan.days.length") == 3
    page.click('[data-savesetup]')
    assert page.evaluate("S.plan.days.length") == 5
    assert page.evaluate("S.plan.days.every(d => d.ex.length <= 4)")
    # Passen av samma typ behåller sina id, så historiken hittar dem
    assert page.evaluate("S.plan.days.slice(0, 3).map(d => d.id)") == old


def test_place_and_goal_pick_program(page):
    start(page)
    answer(page, "bw", "3", "60", "ny")
    assert 'Calisthenics' in page.text_content('.ph-prog')
    ids = page.evaluate("phDays(ph, 'cali').flatMap(d => d.ex.map(x => x.id))")
    assert not {"pullups", "dips", "pistol"} & set(ids)
    page.evaluate("ph = null; render()")
    answer(page, "hemma", "3", "45", "van")
    assert 'Hemma med hantlar' in page.text_content('.ph-prog')
    page.evaluate("ph = null; render()")
    answer(page, "gym", "styrka", "3", "45", "van")
    assert '5×5' in page.text_content('.ph-prog')


def test_back_close_leave_and_link_from_schema(page):
    start(page)
    answer(page, "gym")
    page.click('[data-phback]')
    assert page.locator('[data-phans="hemma"]').count() == 1
    page.click('[data-phclose]')
    assert page.locator('[data-phopen]').count() == 1
    # Lämnar man Träna mitt i frågorna börjar hjälpen om nästa gång
    answer(page, "gym")
    go(page, 'idag')
    assert page.evaluate("ph") is None
    page.evaluate("setupFrom = 'pass'; tab = 'upplagg'; render()")
    page.click('.ph-link')
    assert page.locator('.phv').count() == 1


def test_more_suggestions_can_be_picked(page):
    start(page)
    answer(page, "gym", "muskler", "4", "45", "van")
    assert page.locator('[data-phpick]').count() >= 2
    page.click('[data-phpick="helkropp"]')
    assert 'Helkropp' in page.text_content('.ph-prog')
    assert page.locator('[data-phpick="overunder"]').count() == 1
    page.click('[data-phuse]')
    page.click('[data-savesetup]')
    assert page.evaluate("S.plan.program") == "helkropp"


def test_schema_from_help_is_short_and_time_adds_sets(page):
    start(page)
    answer(page, "gym", "styrka", "3", "60", "van")
    # 5×5 har tre övningar; mer tid ger inte fler övningar men set om fem ligger kvar
    assert page.evaluate("phDays(ph, 'styrka5x5').every(d => d.ex.every(x => x.sets <= 5))")
    assert page.evaluate("phDays(ph, 'styrka5x5')[0].ex.every(x => x.sets === 5)")
    assert page.evaluate("phDays(ph, 'helkropp').every(d => d.ex.length === 5)")
    page.click('[data-phuse]')
    assert page.locator('.onbkinds').count() == 0
    assert page.locator('.upsave-fix [data-savesetup]').count() == 1
    page.click('[data-phkinds]')
    assert page.locator('.onbkinds').count() == 1


def test_swap_shows_what_the_pass_lacks(page):
    start(page)
    go(page, 'pass')
    legs = page.evaluate("S.plan.days[2].ex.map(e => e.id)")
    page.evaluate(f"openLibrary({{kind: 'workout', target: S.plan.days[2].id, replace: {legs.index('vadpress')}}}); render()")
    assert page.evaluate("passGaps(libCtx).miss").count("vader") == 1
    assert "Vader" in page.text_content(".msk-gaps")
    assert page.locator(".an-reg.st-gap").count() >= 1 and page.locator(".an-reg.st-have").count() >= 1
    assert page.evaluate("msk.view") == "b"
    # Det som fyller luckan kommer först i listan
    first = page.get_attribute(".msk-row [data-libpick]", "data-libpick")
    assert page.evaluate(f"trainsMuscle('{first}', 'vader') || trainsMuscle('{first}', 'sate')")
