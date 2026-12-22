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
            # Preview the proposed fit on the same checkout without editing it.
            style = page.add_style_tag(content="""
/* Keep the flight path and the runner's landing zone visible on short screens. */
@media(max-height:620px) and (orientation:landscape){
 #game:has(.sky-run,.br-game){padding-block:6px 10px}
 #play:has(.sky-run,.br-game){padding-block:6px;--field-height:max(112px,100dvh - var(--top) - 146px)}
 #play:has(.sky-run,.br-game) #arena{min-height:0}
 #play:has(.sky-run,.br-game) #bar{margin-bottom:5px;padding-bottom:5px}
 .sky-run .sky-field{width:min(100%,var(--field-height) * 2.1875);margin-inline:auto}
 .sky-run .sky-field canvas{height:auto;aspect-ratio:420/192}
 .sky-run .sky-data{margin:2px 0 6px;font-size:15px}
 .sky-run p{margin-top:8px;font-size:13px}
 .br-game .br-stage{width:min(100%,var(--field-height) * 2.4);margin-inline:auto}
 .br-stage canvas{min-height:0;height:var(--field-height);max-height:292px}
 .br-meter{margin:4px 0}
 .br-cue{font-size:16px}
 .br-guide{margin-top:7px;gap:4px;font-size:16px}
 .br-guide>span{font-size:13px}
}
@media(min-width:460px) and (max-width:760px){
 body:has(#desk:not(.portrait)) #arcade{display:grid}
}
#desk{overflow:clip}
""")
            for w, h in [(844, 390), (667, 375), (568, 320), (915, 412), (932, 520)]:
                page.set_viewport_size({'width': w, 'height': h})
                page.wait_for_timeout(160)
                box = q('#arena canvas').first.bounding_box()
                assert box['y'] + box['height'] <= h, (game, box, h)
                if w == 844:
                    capture(game + '-fitted')
            style.evaluate('el=>el.remove()')
            page.set_viewport_size({'width': 844, 'height': 390})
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
    # Exercise the release loop using real inputs, with the game's exported
    # planners as test oracles. No save edits or calls to finish a mission.
    action('close')
    for i, mission in enumerate(('focus', 'scope', 'merge', 'review', 'debug', 'deploy')):
        click('.tracker')
        if i < 5:
            expect(q('#modal [data-do="choose-deploy"]')).to_be_disabled()
        action('choose-' + mission)
        challenge = (state()['seed'] + i * 982451653 + len(state()['log']) * 65537) % 2**32
        click('#quest [data-do="play"]')
        q('#arena > *').first.wait_for()
        if mission == 'focus':
            stop = monotonic() + 65
            while q('.fc-storm').count() and monotonic() < stop:
                for lane in q('.fc-lane[aria-label*="blocker"]').evaluate_all(
                        'els=>els.map(e=>e.ariaLabel.split(",")[0].slice(-1))'):
                    page.keyboard.press(lane)
                page.wait_for_timeout(70)
        elif mission == 'scope':
            moves = page.evaluate("""async seed=>{
              const m=await import('./focus.mjs')
              const {tasks,mask,max}=m.scopePlan(seed,1)
              function plan(i,used,score){
                if(i===tasks.length)return score===max?[]:null
                const {size,gems}=tasks[i]
                for(let slot=0;slot<=16-size;slot++){
                  if(!m.fits(used,slot,size))continue
                  const rest=plan(i+1,used|(((1<<size)-1)<<slot),score+gems)
                  if(rest)return [[i,slot],...rest]
                }
                return gems?plan(i+1,used,score):null
              }
              return plan(0,mask,0)
            }""", challenge)
            for job, slot in moves:
                card = f'.fc-job[data-job="{job}"]'
                if q(card).get_attribute('aria-pressed') != 'true':
                    click(card)
                click(f'.fc-fits[data-slot="{slot}"]')
            click('[data-ship]')
        elif mission == 'merge':
            for wave in range(8):
                expect(q('.mg-wave')).to_contain_text(f'{wave+1}/8')
                moves = page.evaluate("""async ([seed,wave])=>{
                  const {mergeLogic:m}=await import('./merge.mjs')
                  const p=m.puzzle(seed,wave,1)
                  return m.route(p).path.map((f,b)=>[b,f]).filter(([b,f])=>p.picks[b]!==f)
                }""", [challenge, wave])
                for bot, file in moves:
                    click(f'.mg-port[data-bot="{bot}"][data-file="{file}"]')
        elif mission == 'review':
            choices = page.evaluate("""async seed=>{
              const {challenges}=await import('./review.mjs')
              const {cases,execute}=await import('../cases.mjs')
              return challenges(1,seed).map(c=>c.inputs.findIndex(x=>execute(cases[c.id],x).broken))
            }""", challenge)
            for choice in choices:
                click(f'.rv-test[data-go="{choice}"]')
                expect(q('.rv-yes')).to_be_visible()
                click('.rv-next')
        elif mission == 'debug':
            for _ in range(3):
                pending = q('.rv-unknown')
                while pending.count():
                    tile = pending.nth((pending.count() - 1) // 2)
                    (tile.tap if mobile else tile.click)()
                click('.rv-next')
        else:
            stop = monotonic() + 65
            while q('.mg-deploy').count() and monotonic() < stop:
                states = q('.mg-site').evaluate_all('els=>els.map(e=>e.dataset.state)')
                for idx, status in enumerate(states):
                    if status in ('ready', 'alarm'):
                        page.keyboard.press(('123' if status == 'ready' else 'qwe')[idx])
                page.wait_for_timeout(85)
        expect(q('#heading')).to_have_text('Perfect!', timeout=10000)
        expect(q('#progress')).to_have_text(f'{i+1}/6')
        check('cleared ' + mission)
        action('next')
        if i in (0, 2, 4):
            if not i:
                incident = state()['pending']
                page.reload()
                expect(q('#heading')).to_have_text(incident['title'])
            action('coach')
            expect(q('#modal .choice strong')).to_have_count(2)
            if not i:
                capture('forecast')
            options = state()['pending']['options']
            pick = min(range(2), key=lambda j: (options[j]['debt'], options[j]['minutes']))
            action('decide-' + str(pick))
        if i in (1, 3):
            click('#energy')
            action('use-cat' if i == 1 else 'use-coffee')
    expect(q('#heading')).to_have_text('Release shipped!')
    expect(q('#modal .stats b').nth(1)).to_have_text('18/18')
    capture('report')
    shipped = state()
    action('drone')
    fly(page)
    action('next')
    expect(q('#heading')).to_have_text('Release shipped!')
    assert state() == shipped
    with page.expect_download() as saved:
        action('card')
    assert saved.value.suggested_filename.endswith('.png') and not saved.value.failure()
    action('new')
    page.reload()
    expect(q('#day')).to_have_text('Day 02')
    expect(q('#progress')).to_have_text('0/6')
    expect(q('#clock')).to_have_text('9:00 AM')
    check('report, playable release, scorecard and new day')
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
                    import traceback
                    traceback.print_exc()
            assert not failures, failures
        finally:
            browser.close()
