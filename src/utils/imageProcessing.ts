/**
 * Resizes an uploaded image file to a bounded dimension and returns a PNG/JPEG data URL
 * so localStorage remains lightweight even for high-resolution phone camera photos.
 */
export function readAndResizeImage(
  file: File,
  maxWidth = 720,
  maxHeight = 720,
  preferPng = true,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid image file contents.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image format.'));
      img.onload = () => {
        let targetWidth = img.naturalWidth || img.width;
        let targetHeight = img.naturalHeight || img.height;

        if (targetWidth > maxWidth || targetHeight > maxHeight) {
          const ratio = Math.min(maxWidth / targetWidth, maxHeight / targetHeight);
          targetWidth = Math.max(1, Math.round(targetWidth * ratio));
          targetHeight = Math.max(1, Math.round(targetHeight * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(preferPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Rotates an image data URL by 90 degrees left (CCW) or right (CW) and returns a PNG data URL.
 */
export function rotateImageDataUrl(
  dataUrl: string,
  direction: 'left' | 'right',
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Failed to rotate image.'));
    img.onload = () => {
      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;

      const canvas = document.createElement('canvas');
      canvas.width = srcH;
      canvas.height = srcW;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(direction === 'right' ? Math.PI / 2 : -Math.PI / 2);
      ctx.drawImage(img, -srcW / 2, -srcH / 2, srcW, srcH);

      resolve(canvas.toDataURL('image/png'));
    };
    img.src = dataUrl;
  });
}

export interface NormalizedCropRect {
  x: number; // 0..1
  y: number; // 0..1
  width: number; // 0..1
  height: number; // 0..1
}

/**
 * Crops an image using normalized coordinates (0..1) and optionally resizes
 * the resulting bitmap by pixelScale (bounded to stay crisp and storage-safe).
 */
export function cropAndResizeImage(
  dataUrl: string,
  crop: NormalizedCropRect,
  pixelScale = 1,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Failed to crop image.'));
    img.onload = () => {
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;

      const sx = Math.max(0, Math.min(natW - 1, Math.round(crop.x * natW)));
      const sy = Math.max(0, Math.min(natH - 1, Math.round(crop.y * natH)));
      const sw = Math.max(4, Math.min(natW - sx, Math.round(crop.width * natW)));
      const sh = Math.max(4, Math.min(natH - sy, Math.round(crop.height * natH)));

      const clampedScale = Math.max(0.4, Math.min(2, pixelScale));
      let destW = Math.max(4, Math.round(sw * clampedScale));
      let destH = Math.max(4, Math.round(sh * clampedScale));

      // Keep localStorage payload reasonable
      const maxDim = 960;
      if (destW > maxDim || destH > maxDim) {
        const fit = Math.min(maxDim / destW, maxDim / destH);
        destW = Math.max(4, Math.round(destW * fit));
        destH = Math.max(4, Math.round(destH * fit));
      }

      const canvas = document.createElement('canvas');
      canvas.width = destW;
      canvas.height = destH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, destW, destH);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = dataUrl;
  });
}

/**
 * Removes light / near-white paper backgrounds from a signature image using
 * perceptual luminance thresholding with smooth edge feathering, and trims
 * excess transparent margins so the signature scales crisply on Page 2.
 */
export function removeLightBackground(
  dataUrl: string,
  threshold: number,
  autoTrim = true,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Failed to process signature image.'));
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      const softBand = 28;
      const lowerBound = Math.max(60, threshold - softBand);

      let minX = width;
      let minY = height;
      let maxX = -1;
      let maxY = -1;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          if (a === 0) continue;

          // Perceptual brightness (Rec. 601 luma)
          const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
          // Saturation guard so blue/colored pen strokes aren't overly erased
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const chroma = maxC - minC;
          const effectiveLuminance = luminance - chroma * 0.24;

          if (effectiveLuminance >= threshold) {
            data[i + 3] = 0;
          } else if (effectiveLuminance > lowerBound) {
            const factor = (threshold - effectiveLuminance) / softBand;
            data[i + 3] = Math.round(a * Math.max(0, Math.min(1, factor)));
          }

          if (data[i + 3] > 10) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // Auto-trim excess transparent margins if enabled and non-empty ink pixels exist
      if (autoTrim && maxX >= minX && maxY >= minY) {
        const pad = 6;
        const cropX = Math.max(0, minX - pad);
        const cropY = Math.max(0, minY - pad);
        const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
        const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);

        if (cropW > 0 && cropH > 0 && (cropW < width || cropH < height)) {
          const trimmed = document.createElement('canvas');
          trimmed.width = cropW;
          trimmed.height = cropH;
          const tCtx = trimmed.getContext('2d');
          if (tCtx) {
            tCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            resolve(trimmed.toDataURL('image/png'));
            return;
          }
        }
      }

      resolve(canvas.toDataURL('image/png'));
    };
    img.src = dataUrl;
  });
}
