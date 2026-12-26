"""Run from a disposable checkout with Python 3.11+ and Playwright Chromium."""
import os, json, hashlib, re
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

if not __debug__:
    raise RuntimeError("Run without -O")
os.chdir(Path(__file__).resolve().parents[1])

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

class Server(ThreadingHTTPServer):
    request_queue_size = 100

def run(test):
    with Server(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/'
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
        errors = []
        ctx.on("request", lambda req: errors.append(req.url) if req.url.startswith('http') and not req.url.startswith(base) else None)
        ctx.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1:'+str(server.server_port)+r'/)'),lambda r: r.abort())
        p = ctx.new_page()
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.set_default_timeout(7000)
        try:
            p.goto(base+'manifest.webmanifest')
            old='booster-pilot:'+base+':v0'
            p.evaluate("async key=>{await caches.open(key); await caches.open('other-app')}",old)
            test(p, base)
            p.wait_for_function('!!navigator.serviceWorker.controller', timeout=15000)
            keys=p.evaluate('caches.keys()')
            assert old not in keys and 'other-app' in keys,keys
            ctx.set_offline(True)
            p.reload()
            p.wait_for_selector(READY)
            assert not errors, errors[:8]
            print('Offline reload, no unexpected HTTP traffic or page errors: OK')
        finally:
            browser.close()
            server.shutdown()

READY = '#play'
def test(p,base):
    p.goto(base)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    p.tap('#daily')
    assert re.fullmatch(r'\d{4}-\d\d-\d\d',p.input_value('#pickDay'))
    p.tap('#startDay')
    p.tap('#pauseButton')
    p.tap('#giveUp')
    p.click('#play')
    p.keyboard.down('Space')
    p.keyboard.press('ArrowLeft')
    p.keyboard.up('Space')
    p.keyboard.press('p')
    p.wait_for_selector('#resume')
    p.click('#resume')
    p.wait_for_selector('#pauseButton')
    p.set_viewport_size(dict(width=1280,height=800))
    assert p.evaluate('document.querySelector("canvas").width>0')
    if not p.is_visible('#giveUp'):
        p.keyboard.press('Escape')
    p.click('#giveUp')
    p.wait_for_selector('#play')
    # A returning player can miss the burn without the first-flight tutorial freezing.
    p.evaluate("""localStorage.setItem('boosterpilot', JSON.stringify({taught:3}))""")
    p.reload()
    p.click('#play')
    p.wait_for_selector('#cardReplay', timeout=30000)
    p.click('#cardReplay')
    p.click('#replayToggle')
    p.click('#replayBack')
    p.click('#next')
    p.wait_for_selector('#pauseButton')

if __name__=='__main__':
    run(test)
