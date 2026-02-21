import { loadGalleryData } from './gallery-api.js';
import { setupHeader } from './header.js';
import { Lightbox } from './lightbox.js';

setupHeader();

const gridNode = document.getElementById('thumb-grid');
const missingNode = document.getElementById('series-missing');

const seriesSlug = document.body.dataset.seriesSlug;
const SERIES_BASE_PREFIX = '../';

function resolveSeriesPath(path) {
  if (!path) return '';
  if (/^(https?:)?\/\//.test(path)) return path;
  return `${SERIES_BASE_PREFIX}${path.replace(/^\.?\//, '')}`;
}

function parsePhotoHash() {
  const hash = window.location.hash.replace('#', '');
  const params = new URLSearchParams(hash);
  const value = Number(params.get('photo'));
  if (!Number.isInteger(value) || value < 1) return null;
  return value - 1;
}

function setPhotoHash(index) {
  const params = new URLSearchParams(window.location.hash.replace('#', ''));
  params.set('photo', String(index + 1));
  history.replaceState(null, '', `#${params.toString()}`);
}

function clearPhotoHash() {
  history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
}

function renderSeries(series) {
  const seriesWithResolvedPaths = {
    ...series,
    photos: (series.photos || []).map((photo) => ({
      ...photo,
      full: resolveSeriesPath(photo.full || photo.src)
    }))
  };

  const lightbox = new Lightbox(seriesWithResolvedPaths, {
    onChange: (index) => setPhotoHash(index),
    onClose: () => clearPhotoHash()
  });

  if (!seriesWithResolvedPaths.photos.length) {
    missingNode.hidden = false;
    missingNode.textContent = `No photos yet. Upload files to images/${series.slug}/full.`;
    return;
  }

  const fragment = document.createDocumentFragment();
  seriesWithResolvedPaths.photos.forEach((photo, index) => {
    const displayTitle = (photo.title || '').trim();
    const titleNode = displayTitle ? `<span class="portfolio-card__title">${displayTitle}</span>` : '';

    const button = document.createElement('button');
    button.className = 'portfolio-card';
    button.type = 'button';
    button.innerHTML = `
      <figure class="portfolio-card__figure">
        <img
          src="${photo.full}"
          alt="${photo.alt || photo.title || ''}"
          loading="lazy"
        />
        <span class="portfolio-card__overlay" aria-hidden="true"></span>
        ${titleNode}
      </figure>
    `;

    button.addEventListener('click', () => lightbox.open(index));
    fragment.appendChild(button);
  });

  gridNode.appendChild(fragment);

  const hashIndex = parsePhotoHash();
  if (hashIndex !== null) {
    lightbox.open(hashIndex);
  }
}

async function init() {
  try {
    const data = await loadGalleryData();
    const series = (data.series || []).find((item) => item.slug === seriesSlug);

    if (!series) {
      missingNode.hidden = false;
      gridNode.hidden = true;
      return;
    }

    renderSeries(series);
  } catch (error) {
    console.error(error);
    missingNode.hidden = false;
    missingNode.textContent = 'Failed to load gallery data.';
  }
}

init();
