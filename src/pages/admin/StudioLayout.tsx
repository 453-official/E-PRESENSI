import { Outlet } from 'react-router-dom';
import { StudioTabs } from '../../components/StudioTabs';

/**
 * Ekosistem desain: satu pintu untuk Kartu QR, Sertifikat/Piagam, dan Pustaka Desain.
 * Setiap workspace tetap memakai halaman aslinya; tab bersama ini menggantikan tab ganda lama.
 */
export function StudioLayout() {
  return (
    <>
      <StudioTabs />
      <Outlet />
    </>
  );
}
