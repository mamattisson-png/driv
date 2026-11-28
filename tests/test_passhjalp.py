"""Passhjälp: några frågor ger ett förslag på ett helt schema, som sparas i Träningsschema."""
from conftest import start, go


def answer(page, goal="muskler", days="4", mins="45", place="gym", level="van"):
    go(page, 'pass')
    page.click('[data-phopen]')
    for v in (goal, days, mins, place, level):
        page.click(f'[data-phans="{v}"]')


def test_answers_give_schedule_and_it_is_saved_in_schema(page):
    start(page)
    answer(page, "muskler", "4", "30", "gym", "van")
    assert 'Över/Underkropp' in page.text_content('.ph-prog')
    page.click('[data-phuse]')
    assert page.evaluate("tab") == "upplagg"
    assert page.locator('.ph-from').count() == 1
    # Inget ändras förrän man sparar i Träningsschema
    assert page.evaluate("S.plan.program") == "ppl"
    page.click('[data-savesetup]')
    assert page.evaluate("S.plan.program") == "overunder"
    assert page.evaluate("S.plan.days.length") == 4
    assert page.evaluate("S.plan.days.every(d => d.ex.length <= 4)")


def test_place_and_goal_pick_program(page):
    start(page)
    answer(page, "muskler", "3", "60", "bw", "ny")
    assert 'Calisthenics' in page.text_content('.ph-prog')
    page.click('[data-phback]')
    page.click('[data-phback]')
    page.click('[data-phans="gym"]')
    page.click('[data-phans="ny"]')
    assert 'Helkropp' in page.text_content('.ph-prog')
    page.evaluate("ph = null; render()")
    page.click('[data-phopen]')
    for v in ("styrka", "3", "45", "gym", "van"):
        page.click(f'[data-phans="{v}"]')
    assert '5×5' in page.text_content('.ph-prog')


def test_back_close_and_link_from_schema(page):
    start(page)
    go(page, 'pass')
    page.click('[data-phopen]')
    page.click('[data-phans="form"]')
    page.click('[data-phback]')
    assert page.locator('[data-phans="muskler"]').count() == 1
    page.click('[data-phclose]')
    assert page.locator('[data-phopen]').count() == 1
    page.evaluate("setupFrom = 'pass'; tab = 'upplagg'; render()")
    page.click('.ph-link')
    assert page.locator('.phv').count() == 1
