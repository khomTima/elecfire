# Elecfire Photo Gallery

Static portfolio for GitHub Pages (no backend, no build step).

## Important

Because GitHub Pages is static, the browser cannot list directory contents by itself.

So this repo uses a tiny local generator:
- you only upload files into folders
- then run one command
- `data/gallery.json` is regenerated automatically

No manual per-photo JSON editing needed.

## Current collections

- `February 2026`
- `The Lakes`
- `Favorites` (single favorite images)

## Project structure

```text
/
├── index.html
├── about.html
├── .nojekyll
├── data/
│   └── gallery.json
├── scripts/
│   └── generate-gallery.mjs
├── assets/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── about.js
│       ├── gallery-api.js
│       ├── header.js
│       ├── home.js
│       ├── lightbox.js
│       └── series.js
├── series/
│   ├── february-2026.html
│   ├── the-lakes.html
│   └── favorites.html
└── images/
    ├── february-2026/
    │   └── full/
    ├── the-lakes/
    │   └── full/
    └── favorites/
        ├── full/
        └── titles.json (optional)
```

## Add photos (no thumbnails)

1. Put images into:
- `images/february-2026/full/`
- `images/the-lakes/full/`
- `images/favorites/full/`

2. Regenerate data:

```bash
node scripts/generate-gallery.mjs
```

That command scans all `images/<series>/full` folders and updates `data/gallery.json`.

## Optional custom titles

By default, image titles are not shown.

If you want to show a title for specific images, create `titles.json` inside a series folder:

Example: `images/favorites/titles.json`

```json
{
  "_cover": "IMG_1203.jpg",
  "IMG_1203.jpg": "Morning at the Pier",
  "IMG_1210.jpg": {
    "title": "Blue Hour",
    "alt": "Lake shoreline at blue hour"
  }
}
```

Only images listed with `title` will display title on hover.
`_cover` sets which image is used as the collection preview on Home.

## Add a new collection

1. Create folder:

```bash
mkdir -p images/<new-slug>/full
```

2. Add page file:
- copy any file from `series/*.html`
- rename to `series/<new-slug>.html`
- set `<body data-series-slug="<new-slug>">`

3. Run:

```bash
node scripts/generate-gallery.mjs
```

## Local preview

```bash
cd /Users/timofey/prjs/elecfire
python -m http.server 8000
```

Open: [http://localhost:8000](http://localhost:8000)

## GitHub Pages

1. Push repo to GitHub.
2. Open `Settings` -> `Pages`.
3. Choose `Deploy from a branch`.
4. Select your branch and `/ (root)`.
