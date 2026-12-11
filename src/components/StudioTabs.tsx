import { NavLink } from 'react-router-dom';
import { Award, LayoutTemplate, QrCode } from 'lucide-react';
import { APP_VERSION } from '../lib/version';

/**
 * Tab ekosistem desain: satu pintu untuk Kartu QR, Sertifikat/Piagam, dan Pustaka template.
 * Dipakai oleh StudioLayout; halaman di dalamnya tidak lagi menampilkan tab sendiri.
 */
export function StudioTabs() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
      isActive
        ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
        : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
    }`;

  return (
    <div
      className="mb-4 inline-flex flex-wrap gap-1 rounded-full border border-white/70 bg-white/80 p-1 shadow-card backdrop-blur-xl"
      role="tablist"
      aria-label="Jenis dokumen desain"
    >
      <NavLink to="/admin/studio/kartu" className={linkClass} role="tab">
        <QrCode className="h-4 w-4" aria-hidden /> Kartu QR Code
      </NavLink>
      <NavLink to="/admin/studio/sertifikat" className={linkClass} role="tab">
        <Award className="h-4 w-4" aria-hidden /> Sertifikat / Piagam
      </NavLink>
      <NavLink to="/admin/studio/pustaka" className={linkClass} role="tab">
        <LayoutTemplate className="h-4 w-4" aria-hidden /> Pustaka Desain
      </NavLink>
      <span className="self-center px-2 text-[10px] font-medium whitespace-nowrap text-slate-400">v{APP_VERSION}</span>
    </div>
  );
}
