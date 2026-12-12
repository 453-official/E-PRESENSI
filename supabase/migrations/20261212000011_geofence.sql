-- Geofence presensi scan: titik sekolah + radius izin scan QR.
-- Aditif dan kompatibel mundur: default nonaktif, data lama tidak berubah.
alter table public.school_settings
  add column if not exists school_lat double precision,
  add column if not exists school_lng double precision,
  add column if not exists geofence_radius_m integer not null default 200,
  add column if not exists geofence_enabled boolean not null default false;
