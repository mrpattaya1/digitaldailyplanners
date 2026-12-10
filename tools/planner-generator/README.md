# Planner generator

Builds the 24 Digital Daily Planners products (hyperlinked PDFs, sticker packs,
listing images, SEO write-ups) and packages them into a product kit you can upload
from **Dashboard → Listings → Import kit**.

```bash
pip install reportlab pillow fonttools pypdf      # plus `rsvg-convert` (librsvg) and `pdftoppm` (poppler)
npm i --prefix /tmp/lucide lucide-static          # icon source for stickers (ISC license)
python engine/build.py        # → out/<slug>/ product files  (all 24, or pass p01 p05 … for some)
python engine/listings.py     # → out/listings.json  (titles, descriptions, tags)
python engine/images.py       # → out/<slug>/images/*.webp  (cover + 3 previews)
```

- `engine/ddp.py` – page engine (themes, tabs, links, shared pages)
- `engine/dated.py` – dated planners for any 12-month span (calendar or academic year)
- `engine/sections.py` – 45 page templates (budget, journals, student, holiday…) + tabbed section planners
- `engine/stickers.py` – sticker artwork → transparent PNGs + sticker-book PDF
- `engine/prompts.py` – 365 original gratitude prompts
- Fonts: Fraunces and DM Sans (SIL Open Font License), embedded in the PDFs.

Every build verifies that no hyperlink points to a missing page.
