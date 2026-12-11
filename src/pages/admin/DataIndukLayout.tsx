import { Outlet } from 'react-router-dom';
import { CalendarDays, ClipboardCheck, GraduationCap, Users } from 'lucide-react';
import { SectionTabs } from '../../components/SectionTabs';

const TABS = [
  { to: '/admin/data/siswa', label: 'Siswa', icon: Users },
  { to: '/admin/data/guru', label: 'Guru & Tendik', icon: GraduationCap },
  { to: '/admin/data/kelas', label: 'Kelas', icon: ClipboardCheck },
  { to: '/admin/data/tahun', label: 'Tahun Pelajaran', icon: CalendarDays }
];

/** Hub data induk: siswa, guru, kelas, dan tahun pelajaran dalam satu pintu. */
export function DataIndukLayout() {
  return (
    <>
      <SectionTabs items={TABS} ariaLabel="Data induk sekolah" />
      <Outlet />
    </>
  );
}
