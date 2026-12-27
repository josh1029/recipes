"""Turns stickers/source/*.svg into stickers/*.png with a clear background. Run after stickers/source/draw.py."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))  # optional: just these slugs

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport=dict(width=520, height=464))
    for svg in sorted((ROOT / 'stickers' / 'source').glob('*.svg')):
        if ONLY and svg.stem not in ONLY:
            continue
        page.set_content('<style>body{margin:0}svg{width:520px;display:block}</style>' + svg.read_text(encoding='utf-8'))
        page.screenshot(path=ROOT / 'stickers' / f'{svg.stem}.png', omit_background=True)
        print('Sticker:', svg.stem)
    browser.close()
