"""Run with Python Playwright and installed Chromium. Optional argument: site root URL."""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic
from playwright.sync_api import expect, sync_playwright

PUBLIC = 'http://dev-life.test/'
GAMES = {'focus', 'scope', 'merge', 'review', 'debug', 'deploy', 'tabs', 'deps',
         'build', 'memory', 'traffic', 'courier'}


def fly(page):
    field = page.locator('.sky-field')
    field.wait_for()
    held = True
    field.focus()
    page.keyboard.down('Space')
    start = monotonic()
    try:
        while field.is_visible() and monotonic() - start < 60:
            pilot = field.evaluate_all('els => els[0]?.dataset.pilot')
            if not pilot:
                break
            y, vy, target, _ = map(float, pilot.split(','))
            climb = y + .17 * vy > target
            if held != climb:
                (page.keyboard.down if climb else page.keyboard.up)('Space')
                held = climb
            page.wait_for_timeout(30)
    finally:
        page.keyboard.up('Space')
    expect(page.locator('#heading')).to_have_text('Perfect!')


def verify(browser, site, mobile, out):
    width, height = (390, 844) if mobile else (1440, 900)
    page = browser.new_page(viewport={'width': width, 'height': height},
                            is_mobile=mobile, has_touch=mobile)
    # Serve the checked-out files in memory. Do not request any external URLs.
    from urllib.parse import urlsplit
    def respond(route):
        url = urlsplit(route.request.url)
        name = url.path.lstrip('/')
        if not name or name.endswith('/'):
            name += 'index.html'
        path = Path(name)
        if url.hostname != 'dev-life.test' or '..' in path.parts or not path.is_file():
            route.abort()
        elif path.suffix == '.mjs':
            route.fulfill(path=path, content_type='application/javascript')
        else:
            route.fulfill(path=path)
    page.route('**/*', respond)
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    q = page.locator

    def click(selector):
        target = q(selector).last
        (target.tap if mobile else target.click)()

    def action(name):
        click(f'#modal [data-do="{name}"]')

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('dev-life-save-v1')).state")

    def check(label):
        assert not errors, (label, errors)
        if not page.evaluate("""() => [document.documentElement, ...document.querySelectorAll(
            'dialog[open], #game:not([hidden]), #arena')].every(el => el.scrollWidth <= el.clientWidth + 2)"""):
            print('Inspect overflow', width, label, flush=True)
        print(width, label, flush=True)

    def capture(name):
        if out:
            page.wait_for_timeout(350)
            page.screenshot(path=str(out / f'{width}-{name}.png'))

    for url in [site, site + 'dev-life/']:
        page.goto(url, wait_until='domcontentloaded')
        expect(q('#quest h2')).to_have_text('Ping Storm')
        page.evaluate('document.fonts.ready')
        check(url)
    capture('desk')
    initial = state()
    click('#arcade:visible, #shortcuts [data-do="arcade"]:visible')
    cards = q('.arcade-list .mission')
    expect(cards).to_have_count(12)
    assert set(cards.evaluate_all('items => items.map(b => b.dataset.do.slice(9))')) == GAMES
    capture('arcade')
    for game in sorted(GAMES):
        action('practice-' + game)
        q('#arena > *').first.wait_for()
        capture(game)
        check(game)
        click('#bar [data-do="menu"]')
        expect(q('#heading')).to_have_text('Paused')
        action('close')
        click('#bar [data-do="menu"]')
        action('exit')
        expect(cards).to_have_count(12)
        assert state() == initial
    action('close')
    click('#gigs')
    expect(q('.gig-list .choice')).to_have_count(3)
    capture('gigs')
    action('gig-memory')
    click('#bar [data-do="menu"]')
    action('exit')
    assert state() == initial
    action('close')
    if mobile:
        page.set_viewport_size({'width': 844, 'height': 390})
        click('#arcade:visible, #shortcuts [data-do="arcade"]:visible')
        for game in ['build','courier']:
            action('practice-' + game)
            capture(game + '-landscape')
            click('#bar [data-do="menu"]')
            action('exit')
        action('close')
        page.set_viewport_size({'width':390, 'height':844})
        page.wait_for_timeout(300)
    # A moving hotspot may never pass Playwright’s stability check.
    box = q('#post').bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
    (page.touchscreen.tap if mobile else page.mouse.click)(x, y)
    fly(page)
    action('next')
    assert state() == initial
    check('free flight and exit')
    click('#gigs')
    action('gig-memory')
    cells = q('.ml-cell')
    for _ in range(44):
        if q('.ml-earned').count() == 3 or not cells.count():
            break
        sizes = cells.evaluate_all('els => els.map(e => Number(e.dataset.size))')
        assert max(sizes) >= 2
        idx = sizes.index(max(sizes))
        (cells.nth(idx).tap if mobile else cells.nth(idx).click)()
        page.wait_for_timeout(260)
    expect(q('#heading')).to_have_text('Gig complete!')
    action('next')
    result = state()
    assert result['elapsed'] == 10 and result['score'] == 30 and result['done'] == {}
    page.reload()
    expect(q('#quest h2')).to_have_text('Ping Storm')
    click('#gigs')
    expect(q('.gig-list .choice')).to_have_count(0)
    assert state() == result
    check('one daily gig persisted')
    page.close()


if __name__ == '__main__':
    args = ArgumentParser()
    args.add_argument('site', nargs='?', default=PUBLIC)
    args.add_argument('--screenshots', type=Path)
    opts = args.parse_args()
    if opts.screenshots:
        opts.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        try:
            failures = []
            for small in (False, True):
                try:
                    verify(browser, opts.site.rstrip('/') + '/', small, opts.screenshots)
                except Exception as exc:
                    if opts.screenshots:
                        for ctx in browser.contexts:
                            for page in ctx.pages:
                                page.screenshot(path=opts.screenshots / f'failure-{small}.png')
                                page.close()
                    failures.append(exc)
                    print(str(exc), flush=True)
            assert not failures, failures
        finally:
            browser.close()
