# Guide to this site

Recipes by Chef Brittany: https://josh-britt.com. A static site on GitHub Pages, served from `main`, folder `/`. **Pushing to `main` publishes it.** The repo is public, so keep anything private out of it. Never delete or change `CNAME`.

## Adding a recipe

1. `git pull` first.
2. Read the photo. Copy the recipe as written, tidying only spelling and phrasing. Don't invent amounts, times or steps.
3. Ask about anything missing or hard to read. Common gaps: can sizes, servings, pan size, covered or uncovered, stovetop time, whether meat goes in raw, and numbers that look written over. "High 2 hours, low 4 hours" may mean either one or both, so ask.
4. Never put a placeholder on the live site. Leave the detail out until it's known (`time`, `yield`, `facts` and `note` are all optional).
5. Add the recipe to the end of `recipes.json`.
6. Draw its sticker (below).
7. Run `./rebuild.sh <slug>`. It must end with "All good".
8. Look at the new page, card and PDF before pushing. Then commit and push to `main`.

When only the words change, run `./rebuild.sh <slug>` so the PDF is updated too.

## recipes.json

| Field | What it is |
|---|---|
| `slug` | Page name, such as `pasta-sauce`. Don't change it later: links would break. |
| `meal` | `Breakfast`, `Dinner`, `Sides` or `Dessert`. Add new ones to `MEALS` in `build.py`. |
| `tags` | Cooking methods. In use: `Stovetop`, `Slow cooker`, `Oven`, `No-cook`. Add a new one only when a recipe needs it; the filter picks it up by itself. |
| `time` | Short text for the card, such as `45 min` or `Best overnight`. |
| `yield` | `Serves 8` or `Makes about 60 cookies`. |
| `tint` | Card color. Use one of: `#F2C9BE` `#F3D9C4` `#F6E3A8` `#DCE6D3` `#E7D3E0` `#D6E4EE`. |
| `desc` | One or two plain sentences. |
| `facts` | Up to three `[label, value]` pairs, such as `["Oven temp", "350°F"]`. |
| `ingredients` | Blocks of `items`, each with an optional `heading` (`Topping`, `Optional`, `Equipment`). |
| `method` | Blocks with an optional `heading` and `text`, plus `steps`. A step is text, or `[step, tip]` for smaller text under it. |
| `note` | `[title, text]`, shown in a box after the steps. For more than one, use a list of them. |

If a recipe can be cooked two ways, give each its own method block with a heading that **exactly matches its tag** (`Slow cooker`, `Stovetop`). Cook mode then lets people pick one.

Write amounts as `½`, `1 ½ cups`, `1 (28 oz) can`, `2 to 3`, and `350°F`. Write times as `45 minutes`, `50 to 60 minutes` or `on low for 6 hours`, because `cook.js` makes timer buttons from those words. Up to an hour gets a countdown; longer shows "Ready around".

The recipe size dropdown (½× to 3×) changes amounts by themselves: the number an ingredient starts with, any cups, tablespoons, teaspoons or sticks in ingredients and steps, and the numbers in `yield` and the `Makes` and `Serves` facts. Equipment, oven temperatures and times never change. Put braces around any other number that should change, such as `Mash the {3} bananas`. For words that only fit the original size, write `{an egg|the eggs}`: the first part shows at 1×, the second at other sizes. If `check.py` asks for a word, add it to `WORDS` in `scale.js`.

For recipes with raw ground meat, offer a note with the safe temperature.

## Stickers

Every recipe has one. They're drawn in code in `stickers/source/draw.py`, as `S['<slug>'] = ...`, on a 240 x 240 area.

- Cute food with a small smiling face: `face(x, y)`, usually on the bowl or dish.
- Dark brown outlines (`K`, 5 wide), flat colors, and one white `shine(...)`. The white edge and shadow are added for you.
- Reuse the helpers: `bowl`, `dish`, `leaf`, `steam`, `bean`, `cube`, `chip`, `tom` (tomato), `moz`, `cuke`, `ring` (onion).
- Show what's really in the recipe, and give each a dish color that differs from its neighbors.
- Always look at the finished PNG. It should be easy to recognize when small.

Don't draw brands or known characters.

## How it's built

- `build.py` makes the pages. `style.css` styles the site and also the PDFs (its `@media print` part).
- `404.html` is the "recipe not found" page, also made by `build.py`.
- `filter.js` runs search (cards and ingredients) and filters. `cook.js` runs cook mode, saved checkmarks, keep-screen-on and timers.
- `amounts.py` finds the amounts when the pages are built, and `scale.js` changes them when someone picks a recipe size. PDFs always show the original recipe.
- `make_stickers.py`, `make_images.py` (link previews, app icons) and `make_pdfs.py` make the pictures and PDFs. `check.py` tests everything.
- The HTML files, `previews/`, `downloads/` and `stickers/*.png` are generated. Don't edit them by hand.
- Fonts are Fraunces (headings) and Inter. Background `#FBF5EC`, text `#2A2018`, red `#B83A1E`, green `#3F5B45`.

## New features and design changes

Show a mockup before publishing. Check at phone width (390 px) first, since most people will use a phone.
