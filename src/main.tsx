import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

if ('serviceWorker' in navigator) {
  // Pembaruan aplikasi TIDAK memuat ulang halaman saat aplikasi sedang digunakan
  // atau halaman sedang online. Service worker baru hanya diterapkan pada batas
  // alami: kembali setelah lama tidak dipakai (>= 30 menit) atau kembali online
  // setelah offline. Pemeriksaan ke server pun hanya dilakukan pada momen itu
  // (bukan berkala), dan selain itu browser sendiri yang memeriksa di latar belakang.
  const IDLE_UPDATE_MS = 30 * 60 * 1000;
  let updatePending = false;
  let lastActivityAt = Date.now();
  let hiddenAt: number | null = null;
  let wasOffline = !navigator.onLine;

  const updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      updatePending = true;
    }
  });

  const checkForUpdates = async () => {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration?.update();
    } catch {
      // Pemeriksaan gagal (mis. masih offline) tidak fatal.
    }
  };

  const applyPendingUpdate = () => {
    if (updatePending) void updateServiceWorker(true);
  };

  const markActivity = () => {
    lastActivityAt = Date.now();
  };
  window.addEventListener('pointerdown', markActivity, { passive: true });
  window.addEventListener('keydown', markActivity);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
      return;
    }
    const awayLong = hiddenAt != null && Date.now() - hiddenAt >= IDLE_UPDATE_MS;
    hiddenAt = null;
    markActivity();
    if (awayLong) {
      void (async () => {
        await checkForUpdates();
        applyPendingUpdate();
      })();
    }
  });

  window.addEventListener('offline', () => {
    wasOffline = true;
  });
  window.addEventListener('online', () => {
    markActivity();
    if (!wasOffline) return;
    wasOffline = false;
    void (async () => {
      await checkForUpdates();
      applyPendingUpdate();
    })();
  });

  // Halaman dibiarkan terbuka tanpa aktivitas lama: terapkan pembaruan yang
  // sudah menunggu pada pemeriksaan berkala ini (tanpa meming ke server).
  window.setInterval(() => {
    if (updatePending && Date.now() - lastActivityAt >= IDLE_UPDATE_MS) applyPendingUpdate();
  }, 60_000);
} else {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
