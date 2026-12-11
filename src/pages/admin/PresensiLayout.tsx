import { Outlet } from 'react-router-dom';
import { ClipboardCheck, QrCode } from 'lucide-react';
import { SectionTabs } from '../../components/SectionTabs';

const TABS = [
  { to: '/admin/presensi/kelas', label: 'Presensi Kelas', icon: ClipboardCheck },
  { to: '/admin/presensi/kegiatan', label: 'Presensi Kegiatan', icon: QrCode }
];

/** Hub presensi: presensi kelas dan presensi kegiatan. */
export function PresensiLayout() {
  return (
    <>
      <SectionTabs items={TABS} ariaLabel="Jenis presensi" />
      <Outlet />
    </>
  );
}
