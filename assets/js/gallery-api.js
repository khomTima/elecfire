const dataUrl = new URL('../../data/gallery.json', import.meta.url);

export async function loadGalleryData() {
  const response = await fetch(dataUrl);
  if (!response.ok) {
    throw new Error('Не удалось загрузить gallery.json');
  }
  return response.json();
}

export function getAllTags(series) {
  const tags = new Set();
  series.forEach((item) => (item.tags || []).forEach((tag) => tags.add(tag)));
  return [...tags].sort((a, b) => a.localeCompare(b));
}
