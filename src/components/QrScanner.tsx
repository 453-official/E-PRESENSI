import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { errorMessage } from '../lib/supabase';
import { Badge, Button, ErrorBanner } from './ui';

export type CameraFacing = 'environment' | 'user';

interface QrScannerProps {
  onPayload: (payload: string) => void;
  disabled?: boolean;
}

function cameraErrorMessage(caught: unknown): string {
  const name = caught instanceof Error ? caught.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Izin kamera ditolak. Izinkan kamera pada browser/site ini lalu tekan “Aktifkan kamera”.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Kamera tidak ditemukan. Hubungkan webcam atau gunakan perangkat yang memiliki kamera.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut lalu tekan “Aktifkan kamera”.';
  }
  if (name === 'OverconstrainedError') {
    return 'Kamera tidak mendukung mode yang diminta. Coba pilih kamera lain.';
  }
  if (name === 'SecurityError') {
    return 'Akses kamera diblokir browser. Buka aplikasi melalui HTTPS atau localhost.';
  }
  return errorMessage(caught);
}

/**
 * Scanner kamera otomatis: langsung aktif saat halaman dibuka dan memindai QR/barcode
 * terus-menerus tanpa perlu menekan tombol untuk setiap kartu.
 */
export function QrScanner({ onPayload, disabled = false }: QrScannerProps) {
  const [facing, setFacing] = useState<CameraFacing>('environment');
  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectedFormat, setDetectedFormat] = useState<string | null>(null);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const onPayloadRef = useRef(onPayload);

  const reader = useMemo(
    () =>
      new BrowserMultiFormatReader(undefined, {
        delayBetweenScanAttempts: 120,
        delayBetweenScanSuccess: 500
      }),
    []
  );

  useEffect(() => {
    onPayloadRef.current = onPayload;
  }, [onPayload]);

  const stopCamera = useCallback(() => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    const video = videoRef.current;
    const stream = video?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((track) => track.stop());
    if (video) video.srcObject = null;
    setActive(false);
    setDetectedFormat(null);
    setTorchAvailable(false);
    setTorchOn(false);
  }, []);

  const startCamera = useCallback(
    async (mode: CameraFacing) => {
      setError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Browser ini tidak menyediakan akses kamera. Gunakan browser modern melalui HTTPS atau localhost.');
        return;
      }
      setStarting(true);
      stopCamera();
      try {
        const video = videoRef.current;
        if (!video) return;
        const controls = await reader.decodeFromConstraints(
          {
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          },
          video,
          (result) => {
            const text = result?.getText()?.trim();
            if (!text) return;
            const format = result?.getBarcodeFormat()?.toString() ?? null;
            setDetectedFormat((current) => (current === format ? current : format));
            onPayloadRef.current(text);
          }
        );
        controlsRef.current = controls;
        const stream = video.srcObject as MediaStream | null;
        const track = stream?.getVideoTracks()[0];
        const capabilities = (
          track as MediaStreamTrack & { getCapabilities?: () => Record<string, unknown> }
        ).getCapabilities?.();
        setTorchAvailable(Boolean(capabilities && 'torch' in capabilities));
        setActive(true);
      } catch (caught) {
        setError(cameraErrorMessage(caught));
      } finally {
        setStarting(false);
      }
    },
    [reader, stopCamera]
  );

  // Kamera langsung menyala saat halaman dibuka; tombol hanya untuk mengaktifkan ulang.
  const startCameraRef = useRef(startCamera);
  useEffect(() => {
    startCameraRef.current = startCamera;
  }, [startCamera]);
  useEffect(() => {
    if (!disabled) void startCameraRef.current('environment');
    return () => stopCamera();
  }, [disabled, stopCamera]);

  const changeFacing = useCallback(
    (mode: CameraFacing) => {
      if (mode === facing) return;
      setFacing(mode);
      if (active) void startCamera(mode);
    },
    [active, facing, startCamera]
  );

  const toggleTorch = useCallback(async () => {
    const track = (videoRef.current?.srcObject as MediaStream | null)?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] } as unknown as MediaTrackConstraints);
      setTorchOn(next);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [torchOn]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => (active ? stopCamera() : void startCamera(facing))}
          disabled={disabled || starting}
        >
          {starting ? 'Mengaktifkan…' : active ? 'Matikan kamera' : 'Aktifkan kamera'}
        </Button>
        <div className="inline-flex overflow-hidden rounded-xl border border-slate-300" role="group" aria-label="Pilih kamera">
          <button
            type="button"
            onClick={() => changeFacing('environment')}
            aria-pressed={facing === 'environment'}
            className={`min-h-10 px-3 text-sm font-semibold ${
              facing === 'environment' ? 'bg-brand-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Belakang
          </button>
          <button
            type="button"
            onClick={() => changeFacing('user')}
            aria-pressed={facing === 'user'}
            className={`min-h-10 px-3 text-sm font-semibold ${
              facing === 'user' ? 'bg-brand-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Depan
          </button>
        </div>
        {torchAvailable && (
          <Button variant="secondary" onClick={() => void toggleTorch()}>
            {torchOn ? 'Matikan senter' : 'Nyalakan senter'}
          </Button>
        )}
        <Badge tone={active ? 'success' : 'neutral'}>{active ? 'Kamera aktif · memindai' : 'Kamera nonaktif'}</Badge>
        {detectedFormat && <Badge tone="info">Terdeteksi: {detectedFormat}</Badge>}
      </div>

      <ErrorBanner message={error} />

      <div className="relative mt-4 overflow-hidden rounded-xl bg-slate-900">
        <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
        {!active && (
          <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-slate-300">
            {starting
              ? 'Mengaktifkan kamera…'
              : 'Kamera belum aktif. Tekan “Aktifkan kamera” atau izinkan akses kamera di browser.'}
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-10 inset-y-14 rounded-lg border-2 border-white/60" />
      </div>

      <p className="mt-2 text-xs text-slate-500">
        Kamera aktif otomatis saat halaman dibuka dan memindai QR/barcode terus-menerus. Kartu cukup diarahkan sekali
        ke bingkai; presensi langsung dicatat (atau masuk antrean saat offline). Kamera belakang dipakai di HP, webcam di
        laptop. Akses kamera memerlukan HTTPS/localhost dan izin browser.
      </p>
    </div>
  );
}
