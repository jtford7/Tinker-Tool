# Equipment images

Drop product photos here to have them show up automatically in the equipment dropdowns (heads,
shafts, balls) on the Equipment tab — no code changes needed.

## Naming convention

Name each file after the item's `id` in `src/data/heads.json` / `shafts.json` / `balls.json`:

```
equipment-images/
  tm-qi35-driver.png
  titleist-vokey-sm10.png
  titleist-prov1.png
  ...
```

Supported extensions, checked in this order: `.png`, `.jpg`, `.webp`. If no matching file exists
(the common case right now — this folder ships empty), the dropdown falls back to a generic
category silhouette icon instead.

## Why this folder is empty by default

Hotlinking or scraping manufacturer product photography carries real licensing and CORS risk, so
this app doesn't do that — you'll need to source images you have the right to use (your own
photos, a manufacturer's press kit under their terms, a licensed stock source, etc.) and drop them
in yourself following the naming convention above.

Recommended: square-ish images, transparent or white background, roughly 200×200px or larger —
they're displayed small (≈28px in dropdown rows) so detail beyond that is wasted.

## Where to legitimately source photos

- **Manufacturer dealer/press portals** — Titleist, TaylorMade, Callaway, Mizuno, Ping, Cobra, etc.
  all run dealer- or media-only image libraries (usually behind a login) that explicitly license
  product photos for resale/promotional use. If you're a fitter or retailer, this is the intended
  source and the cleanest rights story.
- **Your own product photography** — no licensing question at all.
- **Stock/licensed marketplaces** — as long as the license covers the way you're using it (a
  client-facing fitting tool).

## Tracking what's still missing

Run `npm run images:coverage` to print every equipment item (head/shaft/ball) that doesn't have a
matching file in this folder yet — a live checklist as the catalog grows, so you're not guessing at
filenames. Add `-- --csv` (optionally `--csv=/path/to/file.csv`) to write the list out instead of
printing it, handy for working through it in a spreadsheet.
