import { loadGalleryData } from './gallery-api.js';
import { setupHeader } from './header.js';
import { Lightbox } from './lightbox.js';

setupHeader();

const homeGrid = document.getElementById('home-grid');

function mapBySlug(seriesList) {
  const map = new Map();
  seriesList.forEach((series) => map.set(series.slug, series));
  return map;
}

function createLightboxMap(seriesList) {
  const map = new Map();
  seriesList.forEach((series) => {
    map.set(series.slug, new Lightbox(series));
  });
  return map;
}

function buildTileInner(photo, title) {
  const src = photo.full || photo.src || '';
  const displayTitle = (title || photo.title || '').trim();
  const titleNode = displayTitle ? `<span class="portfolio-card__title">${displayTitle}</span>` : '';

  return `
    <figure class="portfolio-card__figure">
      <img
        src="${src}"
        alt="${photo.alt || photo.title || ''}"
        loading="lazy"
      />
      <span class="portfolio-card__overlay" aria-hidden="true"></span>
      ${titleNode}
    </figure>
  `;
}

function buildEmptyTileInner(title) {
  return `
    <figure class="portfolio-card__figure portfolio-card__figure--empty">
      <span class="portfolio-card__empty-label">${title || ''}</span>
    </figure>
  `;
}

function createPhotoTile(series, photoIndex, title, lightboxes) {
  const photo = (series.photos || [])[photoIndex];
  if (!photo) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'portfolio-card';
  button.innerHTML = buildTileInner(photo, title);
  button.addEventListener('click', () => {
    const lightbox = lightboxes.get(series.slug);
    if (lightbox) lightbox.open(photoIndex);
  });

  return button;
}

function createSeriesTile(series, title) {
  const coverPath = (series.cover || '').trim();
  const coverPhoto = coverPath ? { full: coverPath, alt: series.title } : null;
  const photo = coverPhoto || (series.photos || [])[0];

  const link = document.createElement('a');
  link.className = 'portfolio-card';
  link.href = `/series/${series.slug}.html`;
  link.innerHTML = photo
    ? buildTileInner(photo, title || series.title)
    : buildEmptyTileInner(title || series.title);
  return link;
}

function renderGrid(data) {
  const seriesList = data.series || [];
  const bySlug = mapBySlug(seriesList);
  const lightboxes = createLightboxMap(seriesList);
  const items = data.homeGrid || [];

  homeGrid.innerHTML = '';
  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const series = bySlug.get(item.series);
    if (!series) return;

    let tile = null;
    if (item.type === 'photo') {
      tile = createPhotoTile(series, Number(item.photo || 0), item.title, lightboxes);
    } else if (item.type === 'series') {
      tile = createSeriesTile(series, item.title);
    }

    if (tile) fragment.appendChild(tile);
  });

  homeGrid.appendChild(fragment);
}

async function init() {
  try {
    const data = await loadGalleryData();
    renderGrid(data);
  } catch (error) {
    homeGrid.innerHTML = '<p class="empty-state">Failed to load gallery data.</p>';
    console.error(error);
  }
}

init();
