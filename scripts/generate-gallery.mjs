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

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);
const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
];
const SEASON_MONTHS = {
  winter: 0,
  spring: 2,
  summer: 5,
  autumn: 8,
  fall: 8
};
const FORCE_LAST_SLUGS = new Set(['finds']);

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

function parseSortTimestamp(label, slug) {
  const normalized = `${label} ${slug}`.toLowerCase().replace(/[|_]+/g, ' ').replace(/-/g, ' ');

  const monthMatch = normalized.match(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b\s+(20\d{2})\b/
  );
  if (monthMatch) {
    const month = MONTHS.indexOf(monthMatch[1]);
    const year = Number(monthMatch[2]);
    if (month >= 0 && Number.isInteger(year)) return Date.UTC(year, month, 1);
  }

  const seasonMatch = normalized.match(/\b(winter|spring|summer|autumn|fall)\b\s+(20\d{2})\b/);
  if (seasonMatch) {
    const month = SEASON_MONTHS[seasonMatch[1]];
    const year = Number(seasonMatch[2]);
    if (Number.isInteger(month) && Number.isInteger(year)) return Date.UTC(year, month, 1);
  }

  const endOfMatch = normalized.match(/\bend\s+of\s+(20\d{2})\b/);
  if (endOfMatch) {
    return Date.UTC(Number(endOfMatch[1]), 11, 1);
  }

  const years = [...normalized.matchAll(/\b(20\d{2})\b/g)];
  if (years.length > 0) {
    return Date.UTC(Number(years[years.length - 1][1]), 0, 1);
  }

  return null;
}

async function buildSeries(slug) {
  const fullDir = path.join(IMAGES_DIR, slug, 'full');
  const images = await getImages(fullDir);
  const titlesMap = await loadTitlesMap(slug);
  const cover = pickCoverPath(slug, titlesMap._cover, images);
  const customSeriesTitle =
    typeof titlesMap._title === 'string' && titlesMap._title.trim() ? titlesMap._title.trim() : '';
  const sortPreference =
    typeof titlesMap._sort === 'string' && titlesMap._sort.trim() ? titlesMap._sort.trim().toLowerCase() : '';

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
    title: customSeriesTitle || TITLE_OVERRIDES[slug] || humanizeSlug(slug),
    forceLast: FORCE_LAST_SLUGS.has(slug) || sortPreference === 'last',
    cover,
    photos
  };
}

async function main() {
  const dirs = await getDirectories(IMAGES_DIR);
  const builtSeries = await Promise.all(dirs.map((slug) => buildSeries(slug)));
  const withSortMeta = await Promise.all(
    builtSeries.map(async (item) => {
      const parsedDate = parseSortTimestamp(item.title, item.slug);
      if (parsedDate !== null) return { ...item, sortDate: parsedDate };

      const fullDir = path.join(IMAGES_DIR, item.slug, 'full');
      const images = await getImages(fullDir);
      let latest = 0;
      for (const name of images) {
        try {
          const stats = await fs.stat(path.join(fullDir, name));
          if (stats.mtimeMs > latest) latest = stats.mtimeMs;
        } catch {
          // Skip unreadable files.
        }
      }

      return { ...item, sortDate: latest };
    })
  );

  const series = withSortMeta
    .sort(
      (a, b) => {
        if (a.forceLast !== b.forceLast) return a.forceLast ? 1 : -1;
        return (
          b.sortDate - a.sortDate ||
          a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' })
        );
      }
    )
    .filter(
    (item) => Array.isArray(item.photos) && item.photos.length > 0
    )
    .map(({ sortDate, forceLast, ...item }) => item);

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
