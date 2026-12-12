/** Getaran singkat perangkat untuk umpan balik sentuh (aman di perangkat tanpa dukungan). */
export function haptic(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Perangkat/browser tanpa dukungan getaran: abaikan.
  }
}

/** Presensi berhasil dicatat: dua ketukan pendek. */
export function hapticSuccess(): void {
  haptic([30, 40, 30]);
}

/** Duplikat / ditolak (mis. di luar geofence): satu ketukan tegas. */
export function hapticWarning(): void {
  haptic([120]);
}

/** Gagal memproses kartu: pola peringatan. */
export function hapticError(): void {
  haptic([80, 40, 80]);
}

/** Pilihan ringan (mis. masuk antrean offline). */
export function hapticSelect(): void {
  haptic(15);
}
