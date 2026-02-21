import { loadGalleryData } from './gallery-api.js';
import { setupThemeToggle } from './theme.js';
import { Lightbox } from './lightbox.js';

setupThemeToggle();

const titleNode = document.getElementById('series-title');
const metaNode = document.getElementById('series-meta');
const noteNode = document.getElementById('series-note');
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
  titleNode.textContent = series.title;

  const metaParts = [series.location, series.date].filter(Boolean);
  metaNode.textContent = metaParts.join(' · ');
  noteNode.textContent = series.note || series.description || '';

  const seriesWithResolvedPaths = {
    ...series,
    photos: (series.photos || []).map((photo) => ({
      ...photo,
      thumb: resolveSeriesPath(photo.thumb),
      full: resolveSeriesPath(photo.full)
    }))
  };

  const lightbox = new Lightbox(seriesWithResolvedPaths, {
    onChange: (index) => setPhotoHash(index),
    onClose: () => clearPhotoHash()
  });

  const fragment = document.createDocumentFragment();
  seriesWithResolvedPaths.photos.forEach((photo, index) => {
    const button = document.createElement('button');
    button.className = 'thumb-item';
    button.type = 'button';
    button.setAttribute('aria-label', `Открыть фото ${index + 1}`);

    button.innerHTML = `
      <img
        src="${photo.thumb}"
        srcset="${photo.thumb} 900w, ${photo.full} 2200w"
        sizes="(max-width: 820px) 100vw, 50vw"
        alt="${photo.alt || photo.title || ''}"
        width="${photo.width || 2200}"
        height="${photo.height || 1400}"
        loading="lazy"
      />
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
    missingNode.textContent = 'Ошибка загрузки данных.';
  }
}

init();
