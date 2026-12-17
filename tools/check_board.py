"""Run from a checkout with Python Playwright and Chromium installed."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page):
    note = page.locator("#tip-note")
    expect(note).to_be_hidden()
    page.locator("#intro .primary").click()
    expect(note).to_have_attribute("data-tip", "islands", timeout=30000)
    expect(page.locator(".tip-focus")).to_be_visible()
    note.locator(".ack").click()
    expect(note).to_have_attribute("data-tip", "guilds")
    note.locator(".off").click()
    expect(page.locator(".tip-notice")).to_contain_text("Tips off")
    expect(page.locator(".tip-log details")).to_have_count(2)
    page.reload()
    page.locator("#cover").click()
    expect(page.locator(".tip-settings select")).to_have_value("off")
    page.locator(".tip-settings button").click()
    expect(note).to_have_attribute("data-tip", "islands", timeout=30000)
    expect(page.locator(".tip-log details")).to_have_count(0)
    for name in ('islands', 'guilds', 'freeze', 'sail'):
        expect(note).to_have_attribute("data-tip", name)
        expect(page.locator(".tip-focus")).to_be_visible()
        note.locator(".ack").click()
    expect(note).to_be_hidden()
    expect(page.locator(".tip-log details")).to_have_count(4)
    page.click('#cover')
    page.select_option('.tip-settings select', 'off')
    page.click('#intro .primary')
    expect(page.locator(READY).first).to_be_visible(timeout=30000)
    for width in (320, 1280, 390):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.body.scrollWidth <= innerWidth")

    def sign(mode="normal", cue=None):
        page.locator(SIGN).click()
        skip = page.locator("#skip")
        if mode == "instant":
            expect(skip).to_be_hidden(timeout=150)
        else:
            expect(skip).to_be_visible()
            if cue:
                page.wait_for_function("selector => !!document.querySelector(selector)", arg=cue, timeout=3200)
            if mode == "tap":
                page.mouse.click(20, 140)
            elif mode == "escape":
                page.keyboard.press("Escape")
            elif mode == "reduce":
                page.emulate_media(reduced_motion="reduce")
            expect(skip).to_be_hidden(timeout=3500 if mode == "normal" else 600)
        expect(page.locator("main[inert], .playing, .flying")).to_have_count(0)

    click = page.click
    expect(page.locator('.phantom')).to_be_visible()
    click('[data-token="A"]')
    click('[data-token="B"]')
    sign(cue='.ship')
    click('#undo')
    click('[data-token="P"]')
    click('[data-token="Q"]')
    sign()
    click('#settings')
    click('#lesson')
    expect(page.locator('#period')).to_contain_text("Period 17", timeout=30000)
    click('[data-token="J"]')
    click('[data-token="I"]')
    expect(page.locator('#risk')).to_contain_text("bottom")
    click('[data-token="I"]')
    click('[data-token="J"]')
    sign(cue='.closing')
    expect(page.locator('.lane.ice')).to_have_count(17)
    expect(page.locator('#caption')).to_contain_text('Frozen')
    click('#undo')
    for mode in ("tap", "escape", "reduce", "instant"):
        sign(mode)
    expect(page.locator('#period')).to_contain_text('Period 21')


READY, SIGN = "#map .island", "#commit"


def main():
    root = Path(__file__).resolve().parents[1]
    handler = partial(Handler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        try:
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            check(page)
            assert not errors, errors
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
