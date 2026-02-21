import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const IMAGES_DIR = path.join(ROOT, 'images');
const OUTPUT = path.join(ROOT, 'data', 'gallery.json');
const ASSET_BASE_URL = (process.env.ASSET_BASE_URL || '').trim().replace(/\/+$/, '');

const TITLE_OVERRIDES = {
  'february-2026': 'February 2026',
  'the-lakes': 'The Lakes',
  favorites: 'Favorites'
};

const SERIES_ORDER = ['february-2026', 'the-lakes', 'favorites'];
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);

function humanizeSlug(slug) {
  return slug
    .split('-')
    .map((chunk) => (chunk ? chunk[0].toUpperCase() + chunk.slice(1) : chunk))
    .join(' ');
}

function baseLabelFromFilename(filename) {
  const base = filename.replace(path.extname(filename), '');
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function getDirectories(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

async function getImages(fullDir) {
  let entries = [];
  try {
    entries = await fs.readdir(fullDir, { withFileTypes: true });
  } catch {
    return [];
  }

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
}

async function loadTitlesMap(slug) {
  const titlesPath = path.join(IMAGES_DIR, slug, 'titles.json');
  try {
    const raw = await fs.readFile(titlesPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function normalizeMeta(meta) {
  if (typeof meta === 'string') {
    return { title: meta.trim() };
  }

  if (meta && typeof meta === 'object') {
    return {
      title: typeof meta.title === 'string' ? meta.title.trim() : '',
      alt: typeof meta.alt === 'string' ? meta.alt.trim() : ''
    };
  }

  return { title: '', alt: '' };
}

function pickCoverPath(slug, coverFile, images) {
  if (!coverFile || typeof coverFile !== 'string') return '';
  if (!images.includes(coverFile)) return '';
  return toAssetUrl(`images/${slug}/full/${coverFile}`);
}

function toAssetUrl(relativePath) {
  const normalized = relativePath.replace(/^\.?\//, '');
  if (!ASSET_BASE_URL) return normalized;
  return `${ASSET_BASE_URL}/${normalized}`;
}

async function buildSeries(slug) {
  const fullDir = path.join(IMAGES_DIR, slug, 'full');
  const images = await getImages(fullDir);
  const titlesMap = await loadTitlesMap(slug);
  const cover = pickCoverPath(slug, titlesMap._cover, images);

  const photos = images.map((name) => {
    const filePath = toAssetUrl(`images/${slug}/full/${name}`);
    const meta = normalizeMeta(titlesMap[name]);
    const fallbackAlt = baseLabelFromFilename(name);

    const payload = {
      full: filePath,
      alt: meta.alt || fallbackAlt
    };

    if (meta.title) {
      payload.title = meta.title;
    }

    return payload;
  });

  return {
    slug,
    title: TITLE_OVERRIDES[slug] || humanizeSlug(slug),
    cover,
    photos
  };
}

async function main() {
  const dirs = await getDirectories(IMAGES_DIR);
  const ordered = [
    ...SERIES_ORDER.filter((slug) => dirs.includes(slug)),
    ...dirs.filter((slug) => !SERIES_ORDER.includes(slug)).sort((a, b) => a.localeCompare(b))
  ];

  const series = await Promise.all(ordered.map((slug) => buildSeries(slug)));

  const homeGrid = series.map((item) => ({
    type: 'series',
    series: item.slug,
    title: item.title
  }));

  const payload = {
    site: {
      title: 'Elecfire Gallery',
      description: 'Minimal photography portfolio'
    },
    homeGrid,
    series
  };

  await fs.writeFile(OUTPUT, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Updated ${OUTPUT} with ${series.length} series.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
