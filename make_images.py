"""Makes link-preview pictures (previews/) and app icons (icons/). Run after build.py. FONTS works as in make_pdfs.py."""
import base64, json, os
from html import escape as e
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
for d in ('previews', 'icons'):
    (ROOT / d).mkdir(exist_ok=True)
b64 = lambda p: base64.b64encode(Path(p).read_bytes()).decode()
sticker = lambda s: 'data:image/png;base64,' + b64(ROOT / 'stickers' / f'{s}.png')
css = '*{box-sizing:border-box;margin:0}body{font-family:Inter,sans-serif;color:#2A2018}h1{font-family:Fraunces,Georgia,serif;font-weight:600;line-height:1.05}'
for part in filter(None, os.environ.get('FONTS', '').split(',')):
    name, style, path = part.split(':')
    css += f'@font-face{{font-family:{name};font-style:{style};font-weight:100 900;src:url(data:font/woff2;base64,{b64(path)})}}'
recipes = json.loads((ROOT / 'recipes.json').read_text(encoding='utf-8'))
ICON = 'meatballs-and-sauce'
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))  # optional: just these slugs

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport=dict(width=1200, height=630))

    def shot(html, path, w=1200, h=630, **kw):
        page.set_viewport_size(dict(width=w, height=h))
        page.set_content(f'<style>{css}</style>{html}')
        page.evaluate('Promise.all([...document.fonts].map(f => f.load())).then(() => 1)')
        page.screenshot(path=ROOT / path, **kw)

    jpg = dict(type='jpeg', quality=86)
    for r in recipes:
        if ONLY and r['slug'] not in ONLY:
            continue
        shot(f'''<div style="width:1200px;height:630px;background:{r["tint"]};display:flex;align-items:center;gap:20px;padding:50px 40px 50px 70px">
<div style="flex:1"><h1 style="font-size:{76 if len(r["title"]) < 26 else 66}px">{e(r["title"])}</h1><p style="font-size:30px;font-weight:600;margin-top:28px">Recipes by Chef Brittany</p></div>
<img src="{sticker(r["slug"])}" style="width:560px;transform:rotate(3deg)"></div>''', f'previews/{r["slug"]}.jpg', **jpg)
    imgs = ''.join(f'<img src="{sticker(r["slug"])}" style="width:262px;transform:rotate({(-4, 3, -2, 4)[i % 4]}deg)">' for i, r in enumerate(recipes[:4]))
    shot(f'''<div style="width:1200px;height:630px;background:#F6E3A8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px;text-align:center">
<h1 style="font-size:84px">Recipes by Chef Brittany</h1><div style="display:flex;gap:16px">{imgs}</div></div>''', 'previews/home.jpg', **jpg)
    for name, size in (('icon-512', 512), ('icon-192', 192), ('apple-touch-icon', 180)):
        shot(f'<div style="width:{size}px;height:{size}px;background:#F6E3A8;display:grid;place-items:center"><img src="{sticker(ICON)}" style="width:{size * .92}px"></div>', f'icons/{name}.png', size, size)
    browser.close()
print('Previews and icons done')
