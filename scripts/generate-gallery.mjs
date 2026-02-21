import { promises as fs } from 'fs';
import path from 'path';

const ROOT = '/Users/timofey/prjs/elecfire';
const IMAGES_DIR = path.join(ROOT, 'images');
const OUTPUT = path.join(ROOT, 'data', 'gallery.json');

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

function titleFromFilename(filename) {
  const base = filename.replace(path.extname(filename), '');
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (m) => m.toUpperCase());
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

async function buildSeries(slug) {
  const fullDir = path.join(IMAGES_DIR, slug, 'full');
  const images = await getImages(fullDir);

  const photos = images.map((name) => {
    const filePath = `images/${slug}/full/${name}`;
    const title = titleFromFilename(name);
    return {
      title,
      full: filePath,
      alt: title
    };
  });

  return {
    slug,
    title: TITLE_OVERRIDES[slug] || humanizeSlug(slug),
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
