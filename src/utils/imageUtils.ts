/**
 * Client-side image utility functions:
 * - Resize & compress to ~1024px, JPEG ~0.8 before uploading/storing
 * - Image quality checks: brightness analysis (too dark/underexposed) and edge contrast/blur heuristic
 * - Generate base64 thumbnail
 */

export interface ImageQualityResult {
  isAcceptable: boolean;
  isTooDark: boolean;
  isBlurry: boolean;
  issues: string[];
}

export async function processAndCompressImage(
  file: File, 
  maxDimension: number = 1024, 
  quality: number = 0.8
): Promise<{ compressedBase64: string; thumbnailBase64: string; qualityCheck: ImageQualityResult }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Failed to decode image'));
      img.onload = () => {
        // Calculate aspect-ratio preserved dimensions
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        // Main canvas for compressed image
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          return reject(new Error('Canvas 2D context not available'));
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Analyze image quality (brightness & edge variance heuristic)
        const qualityCheck = analyzeImageQuality(ctx, width, height);

        // Generate compressed JPEG
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);

        // Generate thumbnail (max 160px)
        const thumbCanvas = document.createElement('canvas');
        const thumbSize = 160;
        let thumbW = width;
        let thumbH = height;
        if (thumbW > thumbH) {
          thumbH = Math.round((thumbH * thumbSize) / thumbW);
          thumbW = thumbSize;
        } else {
          thumbW = Math.round((thumbW * thumbSize) / thumbH);
          thumbH = thumbSize;
        }
        thumbCanvas.width = thumbW;
        thumbCanvas.height = thumbH;
        const thumbCtx = thumbCanvas.getContext('2d');
        if (thumbCtx) {
          thumbCtx.drawImage(canvas, 0, 0, thumbW, thumbH);
        }
        const thumbnailBase64 = thumbCanvas.toDataURL('image/jpeg', 0.6);

        resolve({
          compressedBase64,
          thumbnailBase64,
          qualityCheck
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function analyzeImageQuality(
  ctx: CanvasRenderingContext2D, 
  width: number, 
  height: number
): ImageQualityResult {
  const issues: string[] = [];
  
  try {
    // Sample a 100x100 grid for fast analysis
    const sampleW = Math.min(width, 100);
    const sampleH = Math.min(height, 100);
    const imgData = ctx.getImageData(0, 0, sampleW, sampleH);
    const data = imgData.data;

    let totalLuminance = 0;
    const pixelCount = sampleW * sampleH;
    let laplacianVarianceSum = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // ITU-R BT.601 standard luminance
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      totalLuminance += lum;
    }

    const avgLuminance = totalLuminance / pixelCount;
    const isTooDark = avgLuminance < 40; // Scale 0-255

    if (isTooDark) {
      issues.push('Image is too dark or in deep shadow (average luminance < 40)');
    }

    // Basic edge variance check for extreme blur
    // Compare adjacent horizontal pixels
    for (let y = 0; y < sampleH; y++) {
      for (let x = 0; x < sampleW - 1; x++) {
        const idx = (y * sampleW + x) * 4;
        const nextIdx = (y * sampleW + (x + 1)) * 4;
        const lum1 = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        const lum2 = 0.299 * data[nextIdx] + 0.587 * data[nextIdx + 1] + 0.114 * data[nextIdx + 2];
        laplacianVarianceSum += Math.abs(lum1 - lum2);
      }
    }

    const avgEdgeGradient = laplacianVarianceSum / (sampleW * sampleH);
    const isBlurry = avgEdgeGradient < 4.0; // Very low contrast gradients indicate uniform blur

    if (isBlurry) {
      issues.push('Image appears blurry or lacks clear edge focus');
    }

    return {
      isAcceptable: !isTooDark && !isBlurry,
      isTooDark,
      isBlurry,
      issues
    };
  } catch (e) {
    // Canvas security/taint fallback
    return {
      isAcceptable: true,
      isTooDark: false,
      isBlurry: false,
      issues: []
    };
  }
}
