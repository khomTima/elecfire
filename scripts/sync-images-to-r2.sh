#!/usr/bin/env bash
set -euo pipefail

if ! command -v wrangler >/dev/null 2>&1; then
  echo "wrangler is required. Install with: npm i -g wrangler"
  exit 1
fi

BUCKET="${1:-}"
SRC_DIR="${2:-images}"
KEY_PREFIX="${3:-images}"

if [[ -z "$BUCKET" ]]; then
  echo "Usage: scripts/sync-images-to-r2.sh <bucket> [source_dir] [key_prefix]"
  echo "Example: scripts/sync-images-to-r2.sh elecfire-media images images"
  exit 1
fi

if [[ ! -d "$SRC_DIR" ]]; then
  echo "Source directory not found: $SRC_DIR"
  exit 1
fi

echo "Uploading from '$SRC_DIR' to R2 bucket '$BUCKET' with prefix '$KEY_PREFIX' (remote)..."

find "$SRC_DIR" -type f | while IFS= read -r file; do
  case "${file##*.}" in
    jpg|JPG|jpeg|JPEG|png|PNG|webp|WEBP|avif|AVIF|gif|GIF|heic|HEIC|heif|HEIF|tif|TIF|tiff|TIFF) ;;
    *) continue ;;
  esac

  rel="${file#$SRC_DIR/}"
  key="${KEY_PREFIX%/}/$rel"
  echo "-> $key"
  wrangler r2 object put "$BUCKET/$key" --file "$file" --remote
done

echo "Done."
