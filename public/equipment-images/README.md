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
