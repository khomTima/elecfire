# Elecfire Photo Gallery

Static portfolio for Cloudflare Pages (no backend, no build step).

## Important

Because this is a static site, the browser cannot list directory contents by itself.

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
├── _headers
├── _redirects
├── .nojekyll (optional legacy file, safe to keep)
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

1. Put images into local source folders:
- `images/february-2026/full/`
- `images/the-lakes/full/`
- `images/favorites/full/`

2. Regenerate data:

```bash
node scripts/generate-gallery.mjs
```

That command scans all `images/<series>/full` folders and updates `data/gallery.json`.

If you host images in Cloudflare R2, generate absolute image URLs with your media domain:

```bash
ASSET_BASE_URL="https://media.example.com" node scripts/generate-gallery.mjs
```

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
cd <your-repo-folder>
python -m http.server 8000
```

Open: [http://localhost:8000](http://localhost:8000)

## Deploy to Cloudflare Pages

1. Push this repo to GitHub (or GitLab).
2. Open Cloudflare Dashboard -> `Workers & Pages` -> `Create` -> `Pages` -> `Connect to Git`.
3. Select your repository.
4. Build settings:
- Framework preset: `None`
- Build command: *(leave empty)*
- Build output directory: `/` (root)
5. Click `Save and Deploy`.

Cloudflare will publish your site to a free `*.pages.dev` URL.  
Custom domain is optional.

## Deploy updates

After changing photos:

1. Add/remove images in local `images/<series>/full/`
2. Upload images to R2:

```bash
scripts/sync-images-to-r2.sh <bucket-name> images images
```

3. Regenerate JSON with your media base URL:

```bash
ASSET_BASE_URL="https://media.example.com" node scripts/generate-gallery.mjs
```

4. Commit and push to your repo (code + `data/gallery.json`, no image binaries)
5. Cloudflare Pages auto-deploys the new version

## Cloudflare R2 setup (one-time)

1. Create an R2 bucket in Cloudflare Dashboard.
2. Install and login Wrangler:

```bash
npm i -g wrangler
wrangler login
```

3. First upload:

```bash
scripts/sync-images-to-r2.sh <bucket-name> images images
ASSET_BASE_URL="https://media.example.com" node scripts/generate-gallery.mjs
```

4. Use a custom domain for the bucket if possible (recommended), then use that domain in `ASSET_BASE_URL`.
This avoids exposing `r2.dev` endpoint details and avoids Pages Functions request limits for image traffic.
