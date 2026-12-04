"""Inloggad utan sparat schema: välkomstsidan visar kontot, och Kom igång tar en in i appen."""
from conftest import open_app


def test_inloggad_utan_schema_ser_valkomstsidan(page):
    open_app(page)
    # Inloggad utan sparat schema: välkomstsidan med beskedet om kontot, och Kom igång tar en in
    page.evaluate("account.step = 'in'; account.email = 'test@example.com'; cloud.status = 'cloud'; onb = 0; tab = 'upplagg'; S.setupDone = false; render()")
    assert page.locator('.welcome').count() == 1
    assert "Inloggad som test@example.com" in page.inner_text(".welcome")
    page.click('[data-peek]')
    assert page.evaluate("[tab, S.setupDone]") == ["idag", True]
