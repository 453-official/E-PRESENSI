import { Outlet } from 'react-router-dom';
import { BarChart3, ClipboardCheck, QrCode } from 'lucide-react';
import { SectionTabs } from '../../components/SectionTabs';

const TABS = [
  { to: '/admin/presensi/kelas', label: 'Presensi Kelas', icon: ClipboardCheck },
  { to: '/admin/presensi/kegiatan', label: 'Presensi Kegiatan', icon: QrCode },
  { to: '/admin/presensi/rekap', label: 'Rekap Presensi', icon: BarChart3 }
];

/** Hub presensi: presensi kelas, presensi kegiatan, dan rekap presensi. */
export function PresensiLayout() {
  return (
    <>
      <SectionTabs items={TABS} ariaLabel="Jenis presensi" />
      <Outlet />
    </>
  );
}
