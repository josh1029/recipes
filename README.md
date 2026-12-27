# Recipes by Chef Brittany

A static recipe site. Recipes live in `recipes.json`.

- `python3 build.py` rebuilds the pages.
- `python3 make_images.py` rebuilds the link previews and app icons (needs Playwright).
- `python3 make_pdfs.py` rebuilds the PDF downloads (needs Playwright and pypdf).
- Each recipe needs a sticker at `stickers/<slug>.png`, drawn by `stickers/source/draw.py`.
