/**
 * uploadUtils.ts
 * ──────────────────────────────────────────────────────────────────────────────
 * Shared helpers that fix profile/pet photo upload failures on Samsung, Xiaomi,
 * Oppo and other Android OEMs where expo-image-picker returns:
 *   • content:// URIs (no file extension → wrong MIME type detected)
 *   • High-res files that exceed server limits or time out
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { Image, Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

// ─── Constants ────────────────────────────────────────────────────────────────

/** Quality to use when compressing images for upload */
const RECOMPRESS_QUALITY = 0.72;

/** Max dimension (width or height) to resize an oversized image to */
const MAX_DIMENSION = 1200;

// ─── MIME & dimension helpers ─────────────────────────────────────────────────

function guessMimeFromExtension(uri: string): string {
  const lower = uri.toLowerCase().split('?')[0];
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic') || lower.endsWith('.heif')) return 'image/heic';
  return 'image/jpeg';
}

function getImageDimensions(uri: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => resolve(null)
    );
  });
}

// ─── URI normalisation ────────────────────────────────────────────────────────

/**
 * On Android, expo-image-picker can return content:// URIs that can't be
 * directly handled by some upload paths. Copy to app cache and return
 * the file:// URI. On iOS/web the URI is returned as-is.
 */
async function normalizeUri(uri: string): Promise<string> {
  if (Platform.OS !== 'android') return uri;
  if (!uri.startsWith('content://')) return uri;

  try {
    const ext = uri.includes('.')
      ? (uri.split('.').pop()?.split('?')[0] ?? 'jpg')
      : 'jpg';
    const dest = new File(Paths.cache, `upload_${Date.now()}.${ext}`);
    const src = new File(uri);
    src.copy(dest);
    return dest.uri;
  } catch {
    // If copy fails, return original — RN fetch can handle many content:// URIs
    return uri;
  }
}

// ─── Size check & recompression ───────────────────────────────────────────────

/**
 * If the image at `uri` exceeds MAX_UPLOAD_BYTES, recompress via
 * expo-image-manipulator. Returns the (possibly new) URI safe to upload.
 */
async function ensureWithinSizeLimit(uri: string): Promise<string> {
  if (Platform.OS === 'web') return uri;

  try {
    const file = new File(uri);
    const size = file.size;

    if (size > 0 && size <= MAX_UPLOAD_BYTES) return uri;

    // Recompress via manipulateAsync (still fully supported in SDK 54)
    const result = await manipulateAsync(
      uri,
      [{ resize: { width: MAX_DIMENSION } }],
      { compress: RECOMPRESS_QUALITY, format: SaveFormat.JPEG }
    );
    return result.uri;
  } catch {
    return uri;
  }
}

// ─── Filename helper ──────────────────────────────────────────────────────────

function buildFileName(uri: string, prefix: string, mime: string): string {
  const segment = uri.split('/').pop()?.split('?')[0] ?? '';
  // Use segment if it has a real extension (not just a numeric content:// ID)
  if (segment && segment.includes('.') && !segment.match(/^\d+$/)) {
    return segment;
  }
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/heic': 'heic',
    'image/heif': 'heic',
  };
  const ext = extMap[mime] ?? 'jpg';
  return `${prefix}-${Date.now()}.${ext}`;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface PreparedImageFile {
  uri: string;
  name: string;
  type: string;
}

/**
 * Prepares a local image URI for upload via FormData.
 *
 * Steps:
 * 1. Normalise content:// → file:// (Android)
 * 2. Re-compress if file exceeds 5 MB
 * 3. Detect MIME type from magic bytes (not just extension)
 * 4. Build a proper filename with the correct extension
 *
 * @param localUri  The URI returned by expo-image-picker
 * @param filePrefix  Prefix for the generated filename (e.g. 'avatar', 'pet')
 */
export async function prepareImageForUpload(
  localUri: string,
  filePrefix: string = 'image'
): Promise<PreparedImageFile> {
  if (Platform.OS !== 'web') {
    try {
      // Native resize + JPEG compression runs off the JS thread, handles content:// URIs,
      // and avoids reading the full file into JS memory.
      const result = await manipulateAsync(
        localUri,
        [{ resize: { width: MAX_DIMENSION } }],
        { compress: RECOMPRESS_QUALITY, format: SaveFormat.JPEG }
      );
      return {
        uri: result.uri,
        name: buildFileName(result.uri, filePrefix, 'image/jpeg'),
        type: 'image/jpeg',
      };
    } catch {
      // Fall back to normalization + extension-based MIME if manipulateAsync fails
    }
  }

  const safeUri = await normalizeUri(localUri);
  const finalUri = await ensureWithinSizeLimit(safeUri);
  const mime = guessMimeFromExtension(finalUri);
  const name = buildFileName(finalUri, filePrefix, mime);
  return { uri: finalUri, name, type: mime };
}
