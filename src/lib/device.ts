import { readText, writeText, STORAGE_KEYS } from './storage';

/** ID perangkat lokal untuk antrean offline; bukan kredensial dan bukan data sekolah. */
export function getDeviceIdentifier(): string {
  if (typeof window === 'undefined') return 'unavailable';
  let id = readText(STORAGE_KEYS.deviceId);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `device-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    writeText(STORAGE_KEYS.deviceId, id);
  }
  return id;
}
