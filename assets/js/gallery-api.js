const dataUrl = new URL('../../data/gallery.json', import.meta.url);

export async function loadGalleryData() {
  const response = await fetch(dataUrl);
  if (!response.ok) {
    throw new Error('Failed to load gallery.json');
  }
  return response.json();
}
