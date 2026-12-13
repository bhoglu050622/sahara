# Landing photos

Drop production JPEGs here (same filenames referenced in the app, e.g. `hero-chair.jpg`).

1. Add the file under `public/photos/`.
2. Set `"hero-chair.jpg": true` in `manifest.json` (or remove the entry — a file on disk wins).
3. List credit and source in `CREDITS.md`.

Until a file exists and the manifest allows it, the landing page uses the inline chair plate illustration with **no** network request for a missing image.