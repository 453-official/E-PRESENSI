import { Award, LayoutTemplate, QrCode } from 'lucide-react';
import { APP_VERSION } from '../lib/version';
import { SectionTabs } from './SectionTabs';

/**
 * Tab ekosistem desain: satu pintu untuk Kartu QR, Sertifikat/Piagam, dan Pustaka template.
 * Dipakai oleh StudioLayout; halaman di dalamnya tidak lagi menampilkan tab sendiri.
 */
export function StudioTabs() {
  return (
    <SectionTabs
      ariaLabel="Jenis dokumen desain"
      items={[
        { to: '/admin/studio/kartu', label: 'Kartu QR Code', icon: QrCode },
        { to: '/admin/studio/sertifikat', label: 'Sertifikat / Piagam', icon: Award },
        { to: '/admin/studio/pustaka', label: 'Pustaka Desain', icon: LayoutTemplate }
      ]}
      trailing={
        <span className="self-center px-2 text-[10px] font-medium whitespace-nowrap text-slate-400">v{APP_VERSION}</span>
      }
    />
  );
}
