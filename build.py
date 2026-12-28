"""Builds the site from recipes.json. Edit recipes.json, then run: python3 build.py && python3 make_images.py && python3 make_pdfs.py"""
import json
from html import escape as e
from pathlib import Path
from amounts import in_item, in_step, in_yield, plain

ROOT = Path(__file__).parent
SITE = 'Recipes by Chef Brittany'
URL = 'https://josh-britt.com/'
ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 11l5 5 5-5M4 20h16"/></svg>'
MEALS = ['Breakfast', 'Dinner', 'Sides', 'Dessert']
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;1,9..144,500&amp;family=Inter:wght@400;500;600&amp;display=swap">')


def page(title, desc, nav, main, foot, script='', path='', image='home', share=''):
    html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{FONTS}
<link rel="stylesheet" href="style.css">
<link rel="canonical" href="{URL}{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{SITE}">
<meta property="og:title" content="{e(share or title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{URL}{path}">
<meta property="og:image" content="{URL}previews/{image}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="Chef Brittany">
<meta name="theme-color" content="#FBF5EC">
</head>
<body>
<header class="wrap bar"><a class="brand serif" href="./">Chef Brittany</a>{nav}</header>
<main class="wrap{' home' if not path else ''}">
{main}
</main>
<footer><div class="wrap bar"><span class="brand serif">{SITE}</span>{foot}</div></footer>
{script}</body>
</html>
'''
    if path == '404.html':  # shown at any address, so its links start from the top of the site
        html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">\n<meta name="robots" content="noindex">')
        html = '\n'.join(l for l in html.split('\n') if 'rel="canonical"' not in l and 'og:url' not in l)
    return html


def tags(r):
    return ''.join(f'<span class="tag">{e(t)}</span>' for t in r['tags'])


def foods(r):
    """Ingredient text for the home page search. Pans and other equipment are left out."""
    return ' | '.join(plain(i) for b in r['ingredients'] if b.get('heading') != 'Equipment' for i in b['items'])


def sized(text, find):
    """Text whose amounts scale.js can change. Left as plain text when it has none."""
    raw = find(text)
    return f'<span data-scale="{e(raw)}">{e(plain(raw))}</span>' if '{' in raw else e(text)


def step(s):
    return f'<li>{sized(s, in_step)}</li>' if isinstance(s, str) else f'<li>{sized(s[0], in_step)}<span class="tip">{sized(s[1], in_step)}</span></li>'


def sizer(r):
    """The Ingredients heading, with the recipe size dropdown beside it. scale.js shows the dropdown."""
    opts = ''.join(f'<option value="{v}"{" selected" if v == 1 else ""}>{t}</option>' for v, t in ((.5, '½×'), (1, '1×'), (1.5, '1½×'), (2, '2×'), (3, '3×')))
    makes = f'<strong>{sized(r["yield"], in_yield)}.</strong> ' if r.get('yield') else ''
    pan = any(b.get('heading') == 'Equipment' for b in r['ingredients'])
    keep = ['pan size'] * pan + ['cooking times'] * (r['tags'] != ['No-cook']) + ['PDF']
    keep = ', '.join(keep[:-1]) + (', and ' if len(keep) > 2 else ' and ' if len(keep) > 1 else '') + keep[-1]
    return f'''<div class="ing-top"><h2>Ingredients</h2><label class="scale" id="scale" hidden>Size <select id="size">{opts}</select></label></div>
<p class="scale-note" id="scale-note" aria-live="polite" hidden>{makes}The {keep} {"stay" if " and " in keep else "stays"} the same as the original recipe.</p>'''


def recipe_page(r):
    facts = ''.join(f'<div class="fact"><span>{e(k)}</span><span class="serif">{sized(v, in_yield) if k in ("Makes", "Serves") else e(v)}</span></div>' for k, v in r.get('facts', []))
    facts = f'\n<div class="facts">{facts}</div>' if facts else ''
    head = lambda b: f'<h3>{e(b["heading"])}</h3>\n' if b.get('heading') else ''
    ing = '\n'.join(head(b) + '<ul>' + ''.join(f'<li>{e(plain(i)) if b.get("heading") == "Equipment" else sized(i, in_item)}</li>' for i in b['items']) + '</ul>' for b in r['ingredients'])
    method = '\n'.join(f'<div class="part" data-name="{e(b.get("heading", ""))}">' + head(b) + (f'<p>{e(b["text"])}</p>\n' if b.get('text') else '')
                       + ('<ol>' + ''.join(map(step, b['steps'])) + '</ol>' if b.get('steps') else '') + '</div>' for b in r['method'])
    notes = r.get('note') or []
    notes = [notes] if notes and isinstance(notes[0], str) else notes
    note = ''.join(f'\n<div class="note"><span class="eyebrow">{e(t)}</span><p>{e(x)}</p></div>' for t, x in notes)
    main = f'''<section class="intro hero"><img class="sticker" src="stickers/{r["slug"]}.png" alt="" width="520" height="464">
<div class="row"><span class="eyebrow meal">{e(r["meal"])}</span><div class="tags">{tags(r)}</div></div>
<h1>{e(r["title"])}</h1>
<p class="lead">{e(r["desc"])}</p>{facts}
<div class="save"><a class="btn" href="downloads/{r["slug"]}.pdf" download="{r["slug"]}.pdf">{ICON}Download PDF</a><button type="button" class="cook-btn" id="cook" data-tags="{e("|".join(r["tags"]))}" hidden>Start cook mode</button></div>
</section>
<section class="cols">
<div class="ing">{sizer(r)}
{ing}</div>
<div class="method"><h2>Method</h2>
{method}{note}</div>
</section>'''
    return page(f'{r["title"]} | {SITE}', r['desc'], '<a href="./">All recipes</a>', main, '<a href="./">Back to all recipes</a>',
                '<script src="scale.js"></script>\n<script src="cook.js"></script>\n', f'{r["slug"]}.html', r['slug'], r['title'])


def index(recipes):
    all_tags = list(dict.fromkeys(t for r in recipes for t in r['tags']))
    meals = [m for m in MEALS if any(r['meal'] == m for r in recipes)]

    def group(label, key, names):
        btns = ''.join(f'<button type="button" data-key="{key}" data-value="{e(n)}" aria-pressed="{"true" if n == "All" else "false"}">{e(n)}</button>' for n in ['All'] + names).replace('>All<', f'>All {"meals" if key == "meal" else "methods"}<')
        return f'<div class="group" role="group" aria-label="{label}"><span class="label">{label}</span><div class="row">{btns}</div></div>'

    cards = '\n'.join(f'''<a class="card" href="{r["slug"]}.html" data-meal="{e(r["meal"])}" data-tags="{e("|".join(r["tags"]))}" data-ingredients="{e(foods(r))}">
<div class="top" style="background:{r["tint"]}"><span>{e(r.get("time", ""))}</span><img src="stickers/{r["slug"]}.png" alt="" width="520" height="464"></div>
<div class="body"><span class="eyebrow meal">{e(r["meal"])}</span><h3>{e(r["title"])}</h3><p>{e(r["desc"])}</p>{f'<span class="yield">{e(r["yield"])}</span>' if r.get("yield") else ""}<div class="tags">{tags(r)}</div></div>
</a>''' for r in recipes)
    lead = 'Tried-and-true favorites for the people we love to feed. Search, scroll, and cook something good tonight.'
    main = f'''<section class="intro">
<span class="eyebrow">Family recipes, written down</span>
<h1>{SITE}</h1>
<p class="lead">{lead}</p>
<div class="search"><label for="search">Search recipes</label><input id="search" type="search" placeholder="Try meatballs, chicken, or cookies"></div>
</section>
<section class="list" id="recipes">
<div class="filters">{group("Meal", "meal", meals)}{group("Cooking method", "tag", all_tags)}</div>
<span class="count" id="count" aria-live="polite">{len(recipes)} recipes</span>
<div class="grid">
{cards}
</div>
<div class="empty" id="empty" hidden><p class="serif">No recipes match yet.</p><p>Try a different word, meal, or cooking method.</p></div>
</section>'''
    return page(SITE, lead, '<a class="browse" href="#recipes">Browse recipes</a>', main,
                '<span class="made">Made for friends and family. New recipes added as they are cooked.</span>', '<script src="filter.js"></script>\n')


def not_found():
    main = '''<section class="intro lost"><img class="sticker" src="stickers/not-found.png" alt="" width="520" height="464">
<h1>Recipe not found</h1>
<p class="lead">This page isn’t on the menu. The link may be mistyped, or the recipe may have moved.</p>
<div class="save"><a class="btn" href="./">See all recipes</a></div>
</section>'''
    return page(f'Recipe not found | {SITE}', 'This page isn’t on the menu.', '<a href="./">All recipes</a>', main,
                '<a href="./">Back to all recipes</a>', path='404.html', share='Recipe not found')


recipes = json.loads((ROOT / 'recipes.json').read_text(encoding='utf-8'))
(ROOT / 'index.html').write_text(index(recipes), encoding='utf-8')
(ROOT / '404.html').write_text(not_found(), encoding='utf-8')
for r in recipes:
    (ROOT / f'{r["slug"]}.html').write_text(recipe_page(r), encoding='utf-8')
print(f'Built {len(recipes)} recipes')
