"""Checks the built site before publishing. Exits with an error if anything is wrong."""
import json, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from pypdf import PdfReader
from amounts import plain

ROOT = Path(__file__).resolve().parent
recipes = json.loads((ROOT / 'recipes.json').read_text(encoding='utf-8'))
bad = []
for b in [b for r in recipes for b in r['ingredients']]:
    b['items'] = [plain(i) for i in b['items']]
squash = lambda t: re.sub(r'\s', '', t).replace('ʼ', '’')  # PDFs can store ’ as ʼ
if (ROOT / 'CNAME').read_text().strip() != 'josh-britt.com':
    bad.append('CNAME must say josh-britt.com')
for f in ('404.html', 'stickers/not-found.png'):
    if not (ROOT / f).exists():
        bad.append(f'missing {f}')
for r in recipes:
    s = r['slug']
    for f in (f'{s}.html', f'stickers/{s}.png', f'previews/{s}.jpg', f'downloads/{s}.pdf'):
        if not (ROOT / f).exists():
            bad.append(f'missing {f}')
    if '[' in json.dumps([r['title'], r['desc'], r.get('yield', '')] + [i for b in r['ingredients'] for i in b['items']])[1:-1]:
        bad.append(f'{s}: looks like a placeholder is left in')
    if (ROOT / f'downloads/{s}.pdf').exists():
        pdf = PdfReader(ROOT / f'downloads/{s}.pdf')
        text = squash(' '.join(p.extract_text() for p in pdf.pages))
        steps = [plain(x if isinstance(x, str) else x[0]) for b in r['method'] for x in b.get('steps', [])]
        if len(pdf.pages) != 1:
            bad.append(f'{s}: PDF is {len(pdf.pages)} pages')
        bad += [f'{s}: PDF is out of date, missing "{t}"' for t in [i for b in r['ingredients'] for i in b['items']] + steps if squash(t) not in text]
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (390, 1200):
        page = browser.new_page(viewport=dict(width=width, height=844))
        page.on('pageerror', lambda e: bad.append(f'script error: {e}'))
        for name in ['index'] + [r['slug'] for r in recipes]:
            page.goto((ROOT / f'{name}.html').as_uri())
            if page.evaluate('[...document.images].some(i => !i.naturalWidth)'):
                bad.append(f'{name}: a picture is missing')
            if page.evaluate('document.documentElement.scrollWidth') > width:
                bad.append(f'{name}: too wide at {width}px')
            if name == 'index':
                for q, slug in (('eggs', 'chatgpt-banana-bread'), ('beef', 'meatballs-and-sauce'), ('oven chicken', 'daddys-chicken')):
                    page.fill('#search', q)
                    if not page.locator(f'.card[href="{slug}.html"]').is_visible():
                        bad.append(f'search for "{q}" misses {slug}')
            else:
                first = page.locator('.ing').text_content()
                bad += [f'{name}: add the word after the amount to WORDS in scale.js: "{t}"' for t in page.evaluate(
                    '[...document.querySelectorAll(".ing li [data-scale]")].filter(n => !resizeAmounts(n.dataset.scale, 2).known).map(n => n.textContent)')]
                page.select_option('#size', '2')
                if page.locator('.ing').text_content() == first or page.locator('.ing li', has_text='{').count():
                    bad.append(f'{name}: recipe size does not change the amounts')
                page.select_option('#size', '1')
                if page.locator('.ing').text_content() != first:
                    bad.append(f'{name}: going back to 1× does not restore the recipe')
                want = page.locator('.ing li, .method li').count()
                page.click('#cook')
                if page.locator('.cook input').count() != want:
                    bad.append(f'{name}: cook mode is missing steps')
                page.locator('.cook input').first.check()
                page.reload()
                page.click('#cook')
                if not page.locator('.cook input').first.is_checked():
                    bad.append(f'{name}: cook mode forgets checkmarks')
    browser.close()
print('\n'.join(bad) if bad else f'All good: {len(recipes)} recipes')
sys.exit(bool(bad))
