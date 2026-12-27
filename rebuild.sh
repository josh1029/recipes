#!/usr/bin/env bash
# Rebuilds the whole site and checks it. To limit stickers, previews and PDFs to some recipes: ./rebuild.sh chili tzatziki
set -euo pipefail
cd "$(dirname "$0")"
export ONLY="$(IFS=,; echo "$*")"
python3 -c 'import playwright, pypdf' 2>/dev/null || pip install -q --break-system-packages playwright pypdf
mkdir -p .cache
[ -d .cache/fraunces ] || { (cd .cache && npm pack --silent @fontsource-variable/fraunces@5 >/dev/null && mkdir fraunces && tar xzf fontsource-variable-fraunces-*.tgz -C fraunces); }
[ -d .cache/inter ] || { (cd .cache && npm pack --silent @fontsource-variable/inter@5 >/dev/null && mkdir inter && tar xzf fontsource-variable-inter-*.tgz -C inter); }
F="$PWD/.cache/fraunces/package/files"
export FONTS="Fraunces:normal:$F/fraunces-latin-opsz-normal.woff2,Fraunces:italic:$F/fraunces-latin-opsz-italic.woff2,Inter:normal:$PWD/.cache/inter/package/files/inter-latin-wght-normal.woff2"
(cd stickers/source && python3 draw.py >/dev/null)
python3 make_stickers.py
python3 build.py
python3 make_images.py
python3 make_pdfs.py
python3 check.py
