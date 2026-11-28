"""Passhjälp: tre frågor ger ett pass som passar utrustningen och kan startas eller sparas."""
from conftest import start, go


def answer(page, mins="30", place="hemma", focus="hel"):
    go(page, 'pass')
    page.click('[data-phopen]')
    page.click(f'[data-phmin="{mins}"]')
    page.click(f'[data-phplace="{place}"]')
    page.click(f'[data-phfocus="{focus}"]')


def test_questions_give_pass_that_fits_gear(page):
    start(page)
    answer(page, "30", "bw", "hel")
    ids = page.evaluate("ph.picks")
    assert len([i for i in ids if i]) == 4 and len(set(ids)) == len(ids)
    assert page.evaluate("ph.picks.every(id => fitsGear(id, 'bw'))")
    before = page.evaluate("ph.picks[0]")
    page.click('[data-phswap="0"]')
    assert page.evaluate("ph.picks[0]") != before


def test_back_and_close(page):
    start(page)
    go(page, 'pass')
    page.click('[data-phopen]')
    page.click('[data-phmin="45"]')
    page.click('[data-phback]')
    assert page.locator('[data-phmin]').count() == 4
    page.click('[data-phclose]')
    assert page.locator('[data-phopen]').count() == 1


def test_start_runs_hidden_pass_and_save_makes_own(page):
    start(page)
    answer(page, "20", "hemma", "over")
    page.click('[data-phsave]')
    assert page.evaluate("tpls().filter(p => !p.hjalp).length") == 1
    page.click('[data-phstart]')
    assert page.evaluate("focus && focus.dayId") == "tpl-hjalp"
    assert page.evaluate("tpls().filter(p => p.hjalp).length") == 1
    # Det tillfälliga passet syns inte bland egna pass
    page.evaluate("focus = null; ph = null; render()")
    go(page, 'pass')
    assert 'Överkropp · 20' not in page.text_content('[data-trsheet="tpls"]')
