import { MAX_BACKGROUND_DATA_URL } from './cardTemplate';

/** Gambar dianggap valid bila MIME-nya gambar atau ekstensinya dikenal (beberapa browser HP tidak mengisi MIME). */
function isProbablyImage(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Gambar tidak dapat dibaca. Coba gambar lain.'));
    image.src = url;
  });
}

export interface CompressImageOptions {
  maxEdge?: number;
  quality?: number;
  /** Batas panjang string data URL hasil; PNG transparan lebih ketat agar muat ringan di penyimpanan. */
  targetChars?: number;
}

/** Inti kompresi: perkecil dimensi dan kompres sampai muat batas ukuran hasil. */
async function compressLoadedImage(image: HTMLImageElement, opts: CompressImageOptions = {}): Promise<string> {
  let maxEdge = opts.maxEdge ?? 1000;
  let quality = opts.quality ?? 0.8;
  // Gambar dengan transparansi (mis. PNG tanpa latar) disimpan sebagai PNG tanpa latar putih;
  // hanya gambar opak yang dicat putih lalu dikompresi JPEG.
  let mode: 'jpeg' | 'png' | null = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Browser tidak mendukung pengolahan gambar.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    if (!mode) {
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let hasAlpha = false;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 250) {
          hasAlpha = true;
          break;
        }
      }
      mode = hasAlpha ? 'png' : 'jpeg';
      if (mode === 'jpeg') {
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.globalCompositeOperation = 'source-over';
      }
    }

    const dataUrl = mode === 'png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
    const target = mode === 'png' ? (opts.targetChars ?? 900_000) : MAX_BACKGROUND_DATA_URL;
    if (dataUrl.length <= target) return dataUrl;

    maxEdge = Math.round(maxEdge * 0.7);
    quality = Math.max(0.5, quality - 0.12);
  }

  throw new Error('Gambar terlalu besar untuk disimpan. Pilih gambar yang lebih kecil.');
}

/**
 * Mengubah gambar dari perangkat menjadi data URL terkompresi (JPEG untuk yang opak,
 * PNG untuk yang transparan) agar muat ringan di localStorage dan tetap tajam saat dicetak.
 */
export async function imageFileToDataUrl(file: File, opts: CompressImageOptions = {}): Promise<string> {
  if (!isProbablyImage(file)) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, WebP, GIF, …).');
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('Ukuran gambar terlalu besar (maksimal 25 MB).');
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url).catch(() => {
      throw new Error(
        'Gambar tidak dapat dibaca. Format mungkin tidak didukung browser ini (mis. HEIC) — coba JPG/PNG/WebP.'
      );
    });
    return compressLoadedImage(image, opts);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Mengompresi data URL gambar yang sudah tersimpan besar (pembersihan sekali jalan). */
export async function compressDataUrl(dataUrl: string, opts: CompressImageOptions = {}): Promise<string> {
  if (!dataUrl.startsWith('data:image/')) return dataUrl;
  const image = await loadImage(dataUrl).catch(() => null);
  if (!image) return dataUrl;
  try {
    return await compressLoadedImage(image, { maxEdge: 800, targetChars: 900_000, ...opts });
  } catch {
    return dataUrl;
  }
}

/** Mengompresi pas foto menjadi JPEG maks 800px agar ringan diunggah dan dicetak. */
export async function portraitFileToBlob(file: File): Promise<Blob> {
  if (!isProbablyImage(file)) {
    throw new Error('Berkas harus berupa foto (JPG, PNG, WebP, GIF, …).');
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url).catch(() => {
      throw new Error(
        'Foto tidak dapat dibaca. Format mungkin tidak didukung browser ini (mis. HEIC) — coba JPG/PNG/WebP.'
      );
    });
    const scale = Math.min(1, 800 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Browser tidak mendukung pengolahan gambar.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('Foto tidak dapat diproses.');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type ImageRetouchOperation = 'redeye' | 'skin' | 'sharpen' | 'denoise';

const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

/** Pertajam piksel dengan kernel klasik (murni, untuk pengujian). */
export function sharpenPixels(data: Uint8ClampedArray, width: number, height: number, amount = 1): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c += 1) {
        const center = data[i + c];
        const avg = (data[i - width * 4 + c] + data[i + width * 4 + c] + data[i - 4 + c] + data[i + 4 + c]) / 4;
        out[i + c] = clamp255(center + (center - avg) * amount);
      }
    }
  }
  return out;
}

/** Blur kotak terpisah (horizontal lalu vertikal) pada kanal RGB. */
export function blurPixels(data: Uint8ClampedArray, width: number, height: number, radius = 1): Uint8ClampedArray {
  const r = Math.max(1, Math.round(radius));
  const tmp = new Uint8ClampedArray(data);
  const out = new Uint8ClampedArray(data);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let n = 0;
      for (let dx = -r; dx <= r; dx += 1) {
        const xx = Math.max(0, Math.min(width - 1, x + dx));
        const i = (y * width + xx) * 4;
        sr += data[i];
        sg += data[i + 1];
        sb += data[i + 2];
        n += 1;
      }
      const o = (y * width + x) * 4;
      tmp[o] = sr / n;
      tmp[o + 1] = sg / n;
      tmp[o + 2] = sb / n;
    }
  }
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let n = 0;
      for (let dy = -r; dy <= r; dy += 1) {
        const yy = Math.max(0, Math.min(height - 1, y + dy));
        const i = (yy * width + x) * 4;
        sr += tmp[i];
        sg += tmp[i + 1];
        sb += tmp[i + 2];
        n += 1;
      }
      const o = (y * width + x) * 4;
      out[o] = sr / n;
      out[o + 1] = sg / n;
      out[o + 2] = sb / n;
    }
  }
  return out;
}

/** Reduksi mata merah: piksel sangat merah menjadi rata-rata hijau/biru. */
export function reduceRedEyePixels(data: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i + 2 < out.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r > 90 && r - g > 45 && r - b > 45) {
      const avg = Math.round((g + b) / 2);
      out[i] = Math.max(g, b);
      out[i + 1] = avg;
      out[i + 2] = avg;
    }
  }
  return out;
}

/** Haluskan area berkulit dengan campuran versi blur hanya pada piksel berkulit. */
export function smoothSkinPixels(data: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const blurred = blurPixels(data, width, height, 2);
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i + 2 < out.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const skin = r > 95 && g > 40 && b > 20 && r > g && r > b && r - g > 15 && r - b > 15;
    if (skin) {
      out[i] = r * 0.45 + blurred[i] * 0.55;
      out[i + 1] = g * 0.45 + blurred[i + 1] * 0.55;
      out[i + 2] = b * 0.45 + blurred[i + 2] * 0.55;
    }
  }
  return out;
}

/** Terapkan satu operasi sentuhan foto ke data URL gambar, mengembalikan data URL baru. */
export async function processImageDataUrl(src: string, operation: ImageRetouchOperation): Promise<string> {
  const img = await loadImage(src);
  const scale = Math.min(1, 1000 / Math.max(1, Math.max(img.naturalWidth, img.naturalHeight)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pengolahan gambar.');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let result: Uint8ClampedArray;
  if (operation === 'redeye') result = reduceRedEyePixels(imageData.data);
  else if (operation === 'skin') result = smoothSkinPixels(imageData.data, canvas.width, canvas.height);
  else if (operation === 'sharpen') result = sharpenPixels(imageData.data, canvas.width, canvas.height, 1);
  else {
    const blurred = blurPixels(imageData.data, canvas.width, canvas.height, 1);
    result = new Uint8ClampedArray(imageData.data);
    for (let i = 0; i + 2 < result.length; i += 1) {
      if (i % 4 !== 3) result[i] = imageData.data[i] * 0.3 + blurred[i] * 0.7;
    }
  }
  const outImage = ctx.createImageData(canvas.width, canvas.height);
  outImage.data.set(result);
  ctx.putImageData(outImage, 0, 0);
  return canvas.toDataURL(src.startsWith('data:image/png') ? 'image/png' : 'image/jpeg', 0.92);
}

/** Terangkan piksel RGB dengan faktor (>1 lebih terang, <1 lebih gelap). */
export function adjustBrightnessPixels(data: Uint8ClampedArray, factor: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i + 2 < out.length; i += 4) {
    out[i] = clamp255(data[i] * factor);
    out[i + 1] = clamp255(data[i + 1] * factor);
    out[i + 2] = clamp255(data[i + 2] * factor);
  }
  return out;
}
