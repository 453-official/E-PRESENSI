import { useCallback, useEffect, useState } from 'react';
import { Archive, FolderPlus, HardDrive, Link2, RefreshCw, X } from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, InfoBanner } from './ui';
import {
  archiveFileToDrive,
  connectGoogleDrive,
  disconnectGoogleDrive,
  ensureDriveFolders,
  getDriveStatus,
  processDriveQueue,
  retryDriveFailures,
  type DriveStatus
} from '../lib/googleDrive';
import { backupFolderFor, datedDriveFileName } from '../lib/driveTaxonomy';
import { buildBackup } from '../lib/backup';
import { errorMessage } from '../lib/supabase';

/**
 * Panel Google Drive di Pengaturan → Sistem: status koneksi akun Google
 * sekolah, struktur folder otomatis, antrean cermin, dan backup ke Drive.
 */
export function GoogleDriveSettings() {
  const [status, setStatus] = useState<DriveStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStatus(await getDriveStatus());
      setError(null);
    } catch (caught) {
      setStatus(null);
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const params = new URLSearchParams(window.location.search);
    const driveParam = params.get('drive');
    if (driveParam === 'connected') {
      setNotice('Google Drive berhasil dihubungkan. Struktur folder otomatis akan dibuat saat sinkronisasi pertama.');
      params.delete('drive');
      window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    } else if (driveParam === 'error') {
      const pesan: Record<string, string> = {
        'belum-dikonfigurasi': 'Google Drive belum dikonfigurasi di server (GOOGLE_CLIENT_ID/SECRET).',
        'state-tidak-valid': 'Sesi penghubungan tidak valid. Silakan klik Hubungkan lagi.',
        'state-kedaluwarsa': 'Sesi penghubungan kedaluwarsa (10 menit). Silakan klik Hubungkan lagi.',
        'tukar-token-gagal': 'Penukaran kode dengan Google gagal. Periksa GOOGLE_CLIENT_SECRET dan redirect URI di Google Cloud, lalu coba lagi.',
        'tukar-token-gagal-invalid_client': 'Client ID/Secret tidak cocok dengan OAuth Client di Google Cloud. Salin ulang KEDUANYA dari halaman detail client E-Presensi yang sama (menu Klien), perbarui di Supabase, lalu coba lagi.',
        'tukar-token-gagal-redirect_uri_mismatch': 'Redirect URI tidak sama persis. Di menu Klien, pastikan redirect URI persis: https://przyzadovuauxyzotrpn.supabase.co/functions/v1/google-drive?action=callback lalu tunggu beberapa menit.',
        'tukar-token-gagal-invalid_grant': 'Kode persetujuan kedaluwarsa atau sudah terpakai. Klik Hubungkan lagi dan selesaikan persetujuan Google dengan cepat.',
        'tukar-token-gagal-unauthorized_client': 'Tipe client salah. OAuth Client harus bertipe Web application di menu Klien Google Cloud.',
        'email-google-tidak-terbaca': 'Email akun Google tidak terbaca. Ulangi dan pastikan izin profil/email ikut dicentang.',
        'refresh-token-tidak-diberikan': 'Google tidak memberikan akses offline. Cabut akses aplikasi di myaccount.google.com/permissions lalu hubungkan ulang.',
        'simpan-koneksi-gagal': 'Koneksi tidak tersimpan di database. Coba lagi sebentar.',
      };
      setError(pesan[params.get('message') ?? ''] ?? 'Penghubungan Google Drive gagal. Periksa kembali izin/konfigurasi OAuth, lalu coba lagi.');
      params.delete('drive');
      params.delete('message');
      window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    } else if (driveParam) {
      params.delete('drive');
      window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    }
  }, [load]);

  const run = async (key: string, action: () => Promise<string>) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      const message = await action();
      setNotice(message);
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(null);
    }
  };

  const handleBackup = () =>
    run('backup', async () => {
      const backup = await buildBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const ok = await archiveFileToDrive(
        blob,
        backupFolderFor(backup.exportedAt),
        datedDriveFileName(backup.exportedAt, `backup-epresensi-${backup.exportedAt.slice(0, 10)}.json`)
      );
      if (!ok) throw new Error('Cadangan gagal diunggah ke Drive (periksa koneksi Drive dan coba lagi).');
      return 'Cadangan data berhasil disimpan ke Google Drive.';
    });

  return (
    <Card>
      <h2 className="flex items-center gap-2 font-semibold text-slate-900">
        <HardDrive className="h-4 w-4 text-brand-700" aria-hidden /> Google Drive Sekolah
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Berkas galeri website, dokumen SIAS &amp; SIPROKS, hasil ekspor, dan cadangan data tercermin otomatis ke
        folder-folder Drive sekolah menurut kategorinya. Database tetap sumber kebenaran; Drive adalah arsipnya.
      </p>
      <ErrorBanner message={error} />
      {notice && (
        <div className="mt-2">
          <InfoBanner>{notice}</InfoBanner>
        </div>
      )}

      {loading ? (
        <p className="mt-3 text-sm text-slate-500">Memeriksa koneksi…</p>
      ) : !status ? (
        <p className="mt-3 text-sm text-slate-500">
          Status koneksi belum bisa dibaca. Pastikan fungsi <span className="font-mono">google-drive</span> sudah
          dideploy dan secret <span className="font-mono">GOOGLE_CLIENT_ID/SECRET</span> terisi di server.
        </p>
      ) : status.connected ? (
        <div className="mt-3 space-y-3">
          <dl className="space-y-1.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-slate-500">Akun terhubung</dt>
              <dd className="font-medium break-all">{status.email}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-slate-500">Status</dt>
              <dd>
                <Badge tone="success">Terhubung</Badge>
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-slate-500">Antrean cermin</dt>
              <dd className="flex flex-wrap gap-1.5">
                <Badge tone="warning">Menunggu {status.counts.pending}</Badge>
                <Badge tone="success">Tersinkron {status.counts.synced}</Badge>
                <Badge tone={status.counts.failed > 0 ? 'danger' : 'neutral'}>Gagal {status.counts.failed}</Badge>
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              loading={busy === 'folders'}
              onClick={() =>
                void run('folders', async () => {
                  const result = await ensureDriveFolders();
                  return `Folder Drive "${result.root}" beserta kategorinya sudah dibuat/diperiksa (${result.folders} folder).`;
                })
              }
            >
              <FolderPlus className="h-4 w-4" aria-hidden /> Buat / Periksa Struktur Folder
            </Button>
            <Button
              variant="secondary"
              loading={busy === 'process'}
              onClick={() =>
                void run('process', async () => {
                  const report = await processDriveQueue(50);
                  return `Sinkronisasi selesai: ${report.synced} berkas terkirim ke Drive, ${report.failed} gagal dari ${report.processed} antrean.`;
                })
              }
            >
              <RefreshCw className="h-4 w-4" aria-hidden /> Sinkronkan Sekarang
            </Button>
            {status.counts.failed > 0 && (
              <Button
                variant="secondary"
                loading={busy === 'retry'}
                onClick={() =>
                  void run('retry', async () => {
                    await retryDriveFailures();
                    const report = await processDriveQueue(50);
                    return `Percobaan ulang selesai: ${report.synced} terkirim, ${report.failed} masih gagal.`;
                  })
                }
              >
                <RefreshCw className="h-4 w-4" aria-hidden /> Coba Lagi yang Gagal
              </Button>
            )}
            <Button onClick={() => void handleBackup()} loading={busy === 'backup'}>
              <Archive className="h-4 w-4" aria-hidden /> Cadangkan Data ke Drive
            </Button>
          </div>
          {confirmDisconnect ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
              <span className="font-semibold">Putuskan koneksi Drive? Berkas yang sudah terarsip di Drive tetap ada.</span>
              <Button
                variant="danger"
                className="min-h-0 px-3 py-1.5 text-xs"
                loading={busy === 'disconnect'}
                onClick={() =>
                  void run('disconnect', async () => {
                    await disconnectGoogleDrive();
                    setConfirmDisconnect(false);
                    return 'Google Drive telah diputuskan dari aplikasi.';
                  })
                }
              >
                Ya, putuskan
              </Button>
              <button type="button" className="text-xs font-semibold text-slate-600 hover:underline" onClick={() => setConfirmDisconnect(false)}>
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline"
              onClick={() => setConfirmDisconnect(true)}
            >
              <X className="h-3.5 w-3.5" aria-hidden /> Putuskan koneksi Drive
            </button>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Badge tone="warning">Belum terhubung</Badge>
            Hubungkan akun Google sekolah satu kali; setelah itu folder kategori dibuat otomatis dan berkas
            tercermin tanpa tindakan tambahan.
          </p>
          {!status.configured && (
            <InfoBanner>
              Server belum dikonfigurasi (GOOGLE_CLIENT_ID/SECRET). Ikuti panduan di docs/GOOGLE-DRIVE.md pada repo
              aplikasi, lalu muat ulang halaman ini.
            </InfoBanner>
          )}
          <Button
            loading={busy === 'connect'}
            disabled={!status.configured}
            onClick={() => {
              setBusy('connect');
              setError(null);
              connectGoogleDrive().catch((caught) => {
                setError(errorMessage(caught));
                setBusy(null);
              });
            }}
          >
            <Link2 className="h-4 w-4" aria-hidden /> Hubungkan Google Drive Sekolah
          </Button>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="warning">Menunggu {status.counts.pending}</Badge>
            <Badge tone="success">Tersinkron {status.counts.synced}</Badge>
            <Badge tone="danger">Gagal {status.counts.failed}</Badge>
          </div>
        </div>
      )}
    </Card>
  );
}
