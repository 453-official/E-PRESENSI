/** Pagar geografis (geofence) presensi scan berdasarkan jarak ke titik sekolah. */

export interface GeoPosition {
  latitude: number;
  longitude: number;
}

export interface GeofenceSettings {
  geofence_enabled?: boolean | null;
  school_lat?: number | null;
  school_lng?: number | null;
  geofence_radius_m?: number | null;
}

export type GeofenceVerdict =
  | { status: 'disabled' }
  | { status: 'allowed'; distanceM: number }
  | { status: 'outside'; distanceM: number; radiusM: number }
  | { status: 'no-position' }
  | { status: 'no-school-point' };

export function haversineMeters(a: GeoPosition, b: GeoPosition): number {
  const radius = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * radius * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function evaluateGeofence(settings: GeofenceSettings, position: GeoPosition | null): GeofenceVerdict {
  if (!settings.geofence_enabled) return { status: 'disabled' };
  if (settings.school_lat == null || settings.school_lng == null) return { status: 'no-school-point' };
  if (!position) return { status: 'no-position' };
  const radiusM =
    settings.geofence_radius_m != null && settings.geofence_radius_m > 0 ? settings.geofence_radius_m : 200;
  const distanceM = Math.round(
    haversineMeters({ latitude: settings.school_lat, longitude: settings.school_lng }, position)
  );
  return distanceM <= radiusM ? { status: 'allowed', distanceM } : { status: 'outside', distanceM, radiusM };
}

/** Ambil posisi perangkat saat ini; null bila izin ditolak/timeout/tidak didukung. */
export function currentPosition(): Promise<GeoPosition | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  });
}
