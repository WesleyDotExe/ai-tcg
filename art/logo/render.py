"""Renders the Afterweb logo PNGs from logo.html (needs Python Playwright and Chrome or Chromium)."""
import pathlib
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).resolve().parent
with sync_playwright() as p:
    b = p.chromium.launch(args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1400, 'height': 2600}, device_scale_factor=2)
    pg.goto((here / 'logo.html').as_uri()); pg.wait_for_timeout(800)
    for el, name, transparent in [('full', 'afterweb-logo-full', True), ('logo', 'afterweb-logo', True),
                                  ('markonly', 'afterweb-mark', True), ('icon', 'afterweb-app-icon', False)]:
        pg.locator('#' + el).screenshot(path=str(here / f'{name}.png'), omit_background=transparent)
    b.close()
