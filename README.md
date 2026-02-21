# Elecfire Photo Gallery

A static, minimalist photography portfolio for GitHub Pages. No build tools, no backend, no trackers.

## Structure

```text
/
├── index.html
├── about.html
├── README.md
├── .nojekyll
├── data/
│   └── gallery.json
├── assets/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── about.js
│       ├── gallery-api.js
│       ├── home.js
│       ├── lightbox.js
│       ├── series.js
│       └── theme.js
├── series/
│   ├── city-light.html
│   ├── rainy-travel.html
│   └── quiet-atmosphere.html
└── images/
    ├── city-light/
    │   ├── thumbs/
    │   └── full/
    ├── rainy-travel/
    │   ├── thumbs/
    │   └── full/
    └── quiet-atmosphere/
        ├── thumbs/
        └── full/
```

## Local Preview

1. Open terminal in repository root.
2. Run:

```bash
python -m http.server 8000
```

3. Open [http://localhost:8000](http://localhost:8000).

Use a local server (not `file://`) so `data/gallery.json` loads correctly.

## Add a New Series

1. Create image folders:

```bash
mkdir -p images/<new-slug>/thumbs images/<new-slug>/full
```

2. Add images:
- `thumbs/` for lightweight previews.
- `full/` for fullscreen viewing.

3. Add a new object to `series` in `data/gallery.json`.

4. Add a new page: `series/<new-slug>.html`.
- Copy an existing file from `series/`.
- Change `data-series-slug` in `<body>`.
- Update `<title>`.

5. Optionally add entries to `homeGrid` in `data/gallery.json`:
- `{ "type": "photo", "series": "<slug>", "photo": 0, "title": "..." }` opens fullscreen directly.
- `{ "type": "series", "series": "<slug>", "title": "..." }` opens the series page.

## Add New Photos to Existing Series

1. Add files to:
- `images/<slug>/thumbs/`
- `images/<slug>/full/`

2. Add photo objects to that series in `data/gallery.json`.

The grid and lightbox are generated from this file automatically.

## GitHub Pages Setup

1. Push repository to GitHub.
2. Open `Settings` -> `Pages`.
3. In `Build and deployment`:
- `Source`: `Deploy from a branch`
- `Branch`: `main` (or your default branch), folder `/ (root)`
4. Save and wait for deployment.

## Features

- Light theme by default with manual light/dark toggle (saved in `localStorage`).
- Clean photo grid layout.
- Mixed home interactions: some tiles open fullscreen, some open project pages.
- Fullscreen lightbox with:
  - Arrow keys and `Esc`
  - Swipe on mobile
  - UI dim after 2s inactivity
  - Deep link support: `#photo=N`
  - Neighbor image preload
- Lazy-loaded previews.

## Privacy

No analytics, trackers, or social widgets.
