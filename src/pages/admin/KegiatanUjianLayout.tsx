import { Outlet } from 'react-router-dom';
import { FileText, PartyPopper } from 'lucide-react';
import { SectionTabs } from '../../components/SectionTabs';

const TABS = [
  { to: '/admin/kegiatan-ujian/ujian', label: 'Ujian', icon: FileText },
  { to: '/admin/kegiatan-ujian/kegiatan', label: 'Kegiatan', icon: PartyPopper }
];

/** Hub ujian & kegiatan sekolah dalam satu pintu. */
export function KegiatanUjianLayout() {
  return (
    <>
      <SectionTabs items={TABS} ariaLabel="Ujian dan kegiatan" />
      <Outlet />
    </>
  );
}
