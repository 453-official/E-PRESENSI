import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

if ('serviceWorker' in navigator) {
  // registerType autoUpdate: plugin yang memuat ulang halaman SEKALI saat service
  // worker baru aktif. Jangan tambah reload manual — itu menimbulkan kilat splash ganda.
  const update = registerSW({ immediate: true });
  window.setInterval(() => {
    void update(true);
  }, 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void update(true);
  });
} else {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
