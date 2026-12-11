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

/**
 * Mengubah gambar dari perangkat menjadi data URL JPEG yang sudah dikompresi.
 * Tujuannya agar muat di localStorage dan tetap tajam saat dicetak.
 */
export async function imageFileToDataUrl(file: File): Promise<string> {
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
    let maxEdge = 1000;
    let quality = 0.8;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Browser tidak mendukung pengolahan gambar.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_BACKGROUND_DATA_URL) return dataUrl;

      maxEdge = Math.round(maxEdge * 0.7);
      quality = Math.max(0.5, quality - 0.12);
    }

    throw new Error('Gambar terlalu besar untuk disimpan. Pilih gambar yang lebih kecil.');
  } finally {
    URL.revokeObjectURL(url);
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
