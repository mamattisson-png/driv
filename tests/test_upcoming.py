"""Gemensam lista över kommande funktioner, åtkomlig även utan konto."""
import pytest

from conftest import start, go
from test_design import CONTRAST


def open_upcoming(page):
    start(page)
    go(page, 'profil')
    page.click('[data-tab="kommande"]')
    page.wait_for_function("upcomingItems")
    # Fliken med genomförda har alltid innehåll, även när allt planerat är klart
    page.click('[data-upcoming-tab="done"]')


def test_upcoming_opens_own_page_without_account_and_returns_to_settings(page):
    start(page)
    go(page, 'profil')
    button = page.locator('[data-tab="kommande"]')
    assert button.count() == 1
    button.click()
    assert page.evaluate('tab') == 'kommande'
    assert page.inner_text('h1') == 'Kommande funktioner'
    assert page.evaluate('scrollY') == 0
    # Listan kommer från docs/kommande.md; de genomförda ligger under en egen flik
    page.click('[data-upcoming-tab="done"]')
    panel = page.locator('.upcoming-page .upcoming-list')
    assert 'Spara genomfört pass som namngiven passmall' in panel.inner_text()
    assert 'Klar' in panel.inner_text()
    assert panel.locator('input, textarea, select, button').count() == 0
    page.click('.upcoming-page .backbtn')
    assert page.evaluate('tab') == 'profil'
    assert page.inner_text('h1') == 'Inställningar'
    assert page.locator('[data-tab="kommande"]').count() == 1


def test_upcoming_is_shared_content_independent_of_training_plan(page):
    open_upcoming(page)
    before = page.inner_text('.upcoming-page .upcoming-list')
    page.evaluate("S.plan.days[0].name = 'Mitt egna pass'; S.name = 'Anna'; render()")
    assert page.inner_text('.upcoming-page .upcoming-list') == before
    page.reload()
    go(page, 'profil')
    page.click('[data-tab="kommande"]')
    page.click('[data-upcoming-tab="done"]')
    assert page.inner_text('.upcoming-page .upcoming-list') == before


@pytest.mark.parametrize('theme', ['light', 'dark'])
@pytest.mark.parametrize('width', [320, 390])
def test_upcoming_fits_mobile_and_has_readable_contrast(page, theme, width):
    page.set_viewport_size({'width': width, 'height': 844})
    open_upcoming(page)
    page.evaluate('setTheme', theme)
    panel = page.locator('.upcoming-page')
    assert panel.evaluate('e => e.scrollWidth <= e.clientWidth')
    assert page.locator('body').evaluate('e => e.scrollWidth <= innerWidth')
    assert panel.evaluate(CONTRAST) == []


def test_long_upcoming_list_can_be_scrolled_above_bottom_navigation(page):
    open_upcoming(page)
    page.evaluate("""() => {
        for (let i=0; i<20; i++) upcomingItems.push({id:900+i,title:'Kommande punkt '+i,category:'Test',priority:'Hög',status:'Planerat',description:'En längre beskrivning. '.repeat(20)});
        upcomingTab = 'active'; render();
        window.scrollTo(0, document.documentElement.scrollHeight);
    }""")
    last = page.locator('.upcoming-list li').last.bounding_box()
    nav = page.locator('#nav').bounding_box()
    assert last['y'] >= 0
    assert last['y'] + last['height'] <= nav['y']


def test_upcoming_back_preserves_settings_origin(page):
    start(page)
    go(page, 'kost')
    go(page, 'profil')
    page.click('[data-tab="kommande"]')
    page.click('.upcoming-page .backbtn')
    page.click('#app > .backbtn')
    assert page.evaluate('tab') == 'kost'


def test_alla_rader_har_fem_kolumner():
    # Sidan Kommande funktioner hoppar över rader med färre kolumner, så en kortare rad syns aldrig i appen
    from pathlib import Path
    md = (Path(__file__).resolve().parent.parent / "docs" / "kommande.md").read_text(encoding="utf-8")
    bad = [l[:40] for l in md.splitlines() if l.startswith("| ") and l.split("|")[1].strip().isdigit() and len(l.split("|")) - 2 != 5]
    assert not bad, f"Rader utan fem kolumner: {bad}"
