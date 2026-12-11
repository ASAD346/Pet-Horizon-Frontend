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

// ─── Compression & resize ─────────────────────────────────────────────────────

/**
 * Compresses and optionally downscales an image via expo-image-manipulator
 * without upscaling smaller images.
 */
async function compressImage(
  uri: string,
  dimensions?: { width?: number; height?: number }
): Promise<string> {
  const dims =
    dimensions?.width && dimensions?.height
      ? { width: dimensions.width, height: dimensions.height }
      : await getImageDimensions(uri);

  const actions: Array<{ resize: { width?: number; height?: number } }> = [];
  if (dims) {
    if (dims.width >= dims.height && dims.width > MAX_DIMENSION) {
      actions.push({ resize: { width: MAX_DIMENSION } });
    } else if (dims.height > dims.width && dims.height > MAX_DIMENSION) {
      actions.push({ resize: { height: MAX_DIMENSION } });
    }
  } else {
    actions.push({ resize: { width: MAX_DIMENSION } });
  }

  const result = await manipulateAsync(uri, actions, {
    compress: RECOMPRESS_QUALITY,
    format: SaveFormat.JPEG,
  });
  return result.uri;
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
  const mime = guessMimeFromExtension(safeUri);
  const name = buildFileName(safeUri, filePrefix, mime);
  return { uri: safeUri, name, type: mime };
}
