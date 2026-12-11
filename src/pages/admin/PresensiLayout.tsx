import { Outlet } from 'react-router-dom';
import { SectionTabs } from '../../components/SectionTabs';

const TABS = [
  { to: '/admin/presensi/masuk', label: 'Presensi Masuk' },
  { to: '/admin/presensi/pulang', label: 'Presensi Pulang' }
];

/** Satu halaman presensi dengan pilihan sesi masuk/pulang. */
export function PresensiLayout() {
  return (
    <>
      <SectionTabs items={TABS} ariaLabel="Sesi presensi" />
      <Outlet />
    </>
  );
}
