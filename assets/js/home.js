import { loadGalleryData, getAllTags } from './gallery-api.js';
import { setupThemeToggle, setupYear } from './theme.js';

setupThemeToggle();
setupYear();

const seriesGrid = document.getElementById('series-grid');
const emptyState = document.getElementById('series-empty');
const searchInput = document.getElementById('series-search');
const tagFilters = document.getElementById('tag-filters');

let state = {
  allSeries: [],
  query: '',
  activeTag: 'all'
};

function renderSeries(list) {
  seriesGrid.innerHTML = '';

  if (!list.length) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  const fragment = document.createDocumentFragment();
  list.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'series-card';

    const tags = (item.tags || []).map((tag) => `<span>${tag}</span>`).join('');
    card.innerHTML = `
      <a class="series-link" href="series/${item.slug}.html">
        <div class="series-cover-wrap">
          <img class="series-cover" src="${item.cover}" alt="${item.title}" loading="lazy" />
        </div>
        <div class="series-card-body">
          <h2>${item.title}</h2>
          <p>${item.description || ''}</p>
          <div class="tag-row">${tags}</div>
        </div>
      </a>
    `;

    fragment.appendChild(card);
  });

  seriesGrid.appendChild(fragment);
}

function applyFilters() {
  const q = state.query.trim().toLowerCase();
  const filtered = state.allSeries.filter((item) => {
    const title = (item.title || '').toLowerCase();
    const tags = item.tags || [];
    const byQuery = !q || title.includes(q);
    const byTag = state.activeTag === 'all' || tags.includes(state.activeTag);
    return byQuery && byTag;
  });

  renderSeries(filtered);
}

function renderTagFilters(allTags) {
  const tags = ['all', ...allTags];
  tags.forEach((tag) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tag-filter';
    button.textContent = tag;
    if (tag === state.activeTag) button.classList.add('is-active');

    button.addEventListener('click', () => {
      state.activeTag = tag;
      [...tagFilters.children].forEach((node) => node.classList.remove('is-active'));
      button.classList.add('is-active');
      applyFilters();
    });

    tagFilters.appendChild(button);
  });
}

async function init() {
  try {
    const data = await loadGalleryData();
    state.allSeries = data.series || [];
    renderTagFilters(getAllTags(state.allSeries));
    renderSeries(state.allSeries);

    searchInput.addEventListener('input', (event) => {
      state.query = event.target.value;
      applyFilters();
    });
  } catch (error) {
    seriesGrid.innerHTML = '<p class="empty-state">Ошибка загрузки галереи.</p>';
    console.error(error);
  }
}

init();
