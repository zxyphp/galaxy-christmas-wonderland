import * as THREE from 'three';

/**
 * Loads a custom user-generated PNG/WebP/JPG sprite from /assets/sprites/.
 * - Preserves native transparent alpha if present.
 * - Auto-removes solid black or solid white outer backgrounds if opaque.
 * - Supports optional post-processing (e.g., removing static painted chimney smoke from cabin.png).
 */
export async function loadOptionalSprite(relativePath, options = {}) {
  try {
    const res = await fetch(relativePath, { cache: 'no-cache' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return null;

    const blob = await res.blob();
    const imgUrl = URL.createObjectURL(blob);

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imgUrl;
    });

    URL.revokeObjectURL(imgUrl);

    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const corners = [
      0,
      (w - 1) * 4,
      (h - 1) * w * 4,
      ((h - 1) * w + (w - 1)) * 4,
    ];
    const hasNativeAlpha = corners.some((idx) => data[idx + 3] < 235);

    if (!hasNativeAlpha) {
      let lumSum = 0;
      for (const idx of corners) {
        lumSum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      }
      const avgCornerLum = lumSum / corners.length;

      if (avgCornerLum < 42 || avgCornerLum > 224) {
        removeSolidOuterBackground(data, w, h, avgCornerLum < 42);
      }
    }

    // If this is the cabin image, cleanly fade out any static painted smoke wisps above the chimney cap
    if (options.trimTopRightSmoke) {
      const cutY = Math.floor(h * 0.148);
      const startX = Math.floor(w * 0.54);
      for (let y = 0; y < cutY; y++) {
        const fade = Math.max(0, (y - cutY * 0.72) / (cutY * 0.28));
        for (let x = startX; x < w; x++) {
          const i = (y * w + x) * 4;
          data[i + 3] = Math.round(data[i + 3] * fade * fade);
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const bottomRatio = findBottomOpaqueRatio(data, w, h);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;

    return {
      texture,
      aspect: w / h,
      bottomPaddingRatio: 1 - bottomRatio,
    };
  } catch {
    return null;
  }
}

function removeSolidOuterBackground(data, w, h, isDarkBg) {
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgPixel = (pIdx) => {
    const i = pIdx * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return isDarkBg ? lum < 36 && sat < 34 : lum > 228 && sat < 28;
  };

  const enqueue = (x, y) => {
    const p = y * w + x;
    if (visited[p] || !isBgPixel(p)) return;
    visited[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    data[p * 4 + 3] = 0;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) enqueue(x - 1, y);
    if (x < w - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < h - 1) enqueue(x, y + 1);
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (visited[p]) continue;
      if (visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w]) {
        const i = p * 4;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (isDarkBg && lum < 68) {
          data[i + 3] = Math.round(((lum - 24) / 44) * 255);
        } else if (!isDarkBg && lum > 195) {
          data[i + 3] = Math.round(((235 - lum) / 40) * 255);
        }
      }
    }
  }
}

function findBottomOpaqueRatio(data, w, h) {
  for (let y = h - 1; y >= 0; y--) {
    for (let x = 0; x < w; x += 2) {
      if (data[(y * w + x) * 4 + 3] > 30) {
        return (y + 1) / h;
      }
    }
  }
  return 1;
}

export async function loadSpriteByBaseName(baseName, options = {}) {
  const exts = ['png', 'webp', 'jpg', 'jpeg'];
  for (const ext of exts) {
    const result = await loadOptionalSprite(`./assets/sprites/${baseName}.${ext}`, options);
    if (result) return result;
  }
  return null;
}
