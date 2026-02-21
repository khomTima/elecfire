const TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff'
};

function contentTypeFromKey(key) {
  const idx = key.lastIndexOf('.');
  if (idx === -1) return 'application/octet-stream';
  const ext = key.slice(idx).toLowerCase();
  return TYPES[ext] || 'application/octet-stream';
}

export async function onRequestGet(context) {
  const rawPath = context.params.path || '';
  const key = Array.isArray(rawPath) ? rawPath.join('/') : String(rawPath);

  if (!key) {
    return new Response('Not found', { status: 404 });
  }

  const object = await context.env.IMAGES.get(key);
  if (!object) {
    return new Response('Not found', { status: 404 });
  }

  const headers = new Headers();
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  if (object.httpMetadata?.contentType) {
    headers.set('Content-Type', object.httpMetadata.contentType);
  } else {
    headers.set('Content-Type', contentTypeFromKey(key));
  }

  if (object.etag) {
    headers.set('ETag', object.etag);
  }

  return new Response(object.body, {
    status: 200,
    headers
  });
}
