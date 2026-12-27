"""Makes a one-page PDF of each recipe in downloads/. Run after build.py."""
import base64, io, json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'downloads'
OUT.mkdir(exist_ok=True)
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))  # optional: just these slugs
# Optional: FONTS="Fraunces:normal:/a.woff2,Inter:normal:/b.woff2" embeds local fonts when Google Fonts can't be reached.
css = ''
for part in filter(None, os.environ.get('FONTS', '').split(',')):
    name, style, path = part.split(':')
    css += f'@font-face{{font-family:{name};font-style:{style};font-weight:100 900;src:url(data:font/woff2;base64,{base64.b64encode(Path(path).read_bytes()).decode()})}}'
foot = '<div style="width:100%;font:9px sans-serif;color:#6B5B4E;padding:0 .5in;display:flex;justify-content:space-between"><span>Recipes by Chef Brittany</span><span>josh-britt.com</span></div>'

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    for r in json.loads((ROOT / 'recipes.json').read_text(encoding='utf-8')):
        if ONLY and r['slug'] not in ONLY:
            continue
        page.goto((ROOT / f'{r["slug"]}.html').as_uri())
        if css:
            page.add_style_tag(content=css)
        page.evaluate('Promise.all([...document.fonts].map(f => f.load().catch(() => 0))).then(() => 1)')
        for scale in (1.25, 1.18, 1.1, 1.05, 1, .94, .88, .82, .76):
            data = page.pdf(format='Letter', print_background=True, scale=scale, display_header_footer=True, header_template='<i></i>',
                            footer_template=foot, margin=dict(top='.5in', bottom='.6in', left='.5in', right='.5in'))
            pdf = PdfReader(io.BytesIO(data))
            if len(pdf.pages) == 1:
                break
        w = PdfWriter(clone_from=pdf)
        w.add_metadata({'/Title': r['title'], '/Author': 'Recipes by Chef Brittany'})
        w.write(OUT / f'{r["slug"]}.pdf')
        print(r['slug'], 'pages:', len(pdf.pages), 'scale:', scale)
    browser.close()
