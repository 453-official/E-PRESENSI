-- Statistik kehadiran bersifat internal: cabut akses publik ke view widget.
-- Jalankan di database E-PRESENSI yang aktif; view dihapus agar agregat
-- kehadiran tidak dapat dibaca anon sama sekali.
drop view if exists public.public_dashboard_stats;
