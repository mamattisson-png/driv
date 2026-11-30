"""Nyheter och På gång: gemensam lista, åtkomlig även utan konto. Utvecklaren ser hela listan."""
import pytest

from conftest import start, go
from test_design import CONTRAST


def open_upcoming(page):
    start(page)
    go(page, 'profil')
    page.click('[data-tab="kommande"]')
    page.wait_for_function("upcomingItems && upcomingNews")


def test_users_see_news_and_planned_only_admin_sees_all(page):
    open_upcoming(page)
    assert page.inner_text('h1') == 'Nyheter'
    assert page.evaluate('scrollY') == 0
    # Nyheter per version från docs/nyheter.md; Nästa version och fliken Allt syns inte för användare
    news = page.inner_text('.upcoming-page')
    assert 'Version 0.9' in news and 'Passhjälp' in news and 'inte släppt' not in news
    assert page.locator('[data-upcoming-tab="all"]').count() == 0
    assert page.locator('.upcoming-page input, .upcoming-page textarea, .upcoming-page select').count() == 0
    # På gång: bara öppna punkter märkta för alla
    page.evaluate("""upcomingItems.push({id: 990, title: 'Synlig plan', category: 'Kost', priority: 'Hög', status: 'Planerad', visible: true, description: ''},
                                       {id: 991, title: 'Intern plan', category: 'Bugg', priority: 'Hög', status: 'Planerad', visible: false, description: ''})""")
    page.click('[data-upcoming-tab="planned"]')
    planned = page.inner_text('.upcoming-page')
    assert 'Synlig plan' in planned and 'Intern plan' not in planned
    # Utvecklaren ser Allt, med interna punkter och de genomförda, och Nästa version när den har innehåll
    page.evaluate("stats.admin = true; upcomingNews.find(v => v.next).items.push('Något nytt på väg'); render()")
    page.click('[data-upcoming-tab="all"]')
    assert 'Intern plan' in page.inner_text('.upcoming-page')
    page.click('[data-upcoming-all="done"]')
    assert 'Spara genomfört pass som namngiven passmall' in page.inner_text('.upcoming-page .upcoming-list')
    page.click('[data-upcoming-tab="news"]')
    assert 'inte släppt' in page.inner_text('.upcoming-page') and 'Något nytt på väg' in page.inner_text('.upcoming-page')
    page.click('.upcoming-page .backbtn')
    assert page.evaluate('tab') == 'profil'


def test_upcoming_is_shared_content_independent_of_training_plan(page):
    open_upcoming(page)
    before = page.inner_text('#upcoming-content')
    page.evaluate("S.plan.days[0].name = 'Mitt egna pass'; S.name = 'Anna'; render()")
    assert page.inner_text('#upcoming-content') == before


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
        for (let i=0; i<20; i++) upcomingItems.push({id:900+i,title:'Kommande punkt '+i,category:'Test',priority:'Hög',status:'Planerat',visible:true,description:'En längre beskrivning. '.repeat(20)});
        upcomingTab = 'planned'; render();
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


def test_alla_rader_har_sex_kolumner():
    # Sidan Kommande funktioner hoppar över rader med färre kolumner, så en kortare rad syns aldrig i appen
    from pathlib import Path
    md = (Path(__file__).resolve().parent.parent / "docs" / "kommande.md").read_text(encoding="utf-8")
    bad = [l[:40] for l in md.splitlines() if l.startswith("| ") and l.split("|")[1].strip().isdigit() and len(l.split("|")) - 2 != 6]
    assert not bad, f"Rader utan sex kolumner: {bad}"
