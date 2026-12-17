import { useNavigate } from 'react-router-dom';
import { BarChart3, CalendarDays, FileText, Palette } from 'lucide-react';
import { PageHeader } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { canAccessAdminPath, type AccessSubject } from '../../lib/access';

const LINKS = [
  {
    to: '/admin/kegiatan-ujian/kegiatan',
    label: 'Administrasi Kegiatan',
    description: 'Checklist dokumen, paket dokumen, panitia, dasar hukum, dan RAB per kegiatan.',
    icon: CalendarDays,
    access: '/admin/kegiatan-ujian/kegiatan'
  },
  {
    to: '/admin/sias/dokumen',
    label: 'Dokumen & Surat',
    description: 'Template, generator, penomoran, arsip, contoh PDF, dan pemeriksaan dokumen.',
    icon: FileText,
    access: '/admin/sias/dokumen'
  },
  {
    to: '/admin/presensi/rekap',
    label: 'Rekap Presensi',
    description: 'Rekap kehadiran kelas dan kegiatan.',
    icon: BarChart3,
    access: '/admin/presensi/rekap'
  },
  {
    to: '/admin/studio/sertifikat',
    label: 'Piagam & Sertifikat',
    description: 'Pustaka model piagam, editor visual, dan penerbitan sertifikat.',
    icon: Palette,
    access: '/admin/studio/sertifikat'
  }
];

/** Pintu masuk modul administrasi: kartu berikon ke tiap ruang kerja. */
export function AdministrasiPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const subject: AccessSubject = {
    role: profile?.role,
    staff_category: profile?.staff_category,
    extra_duties: profile?.extra_duties,
    is_super_admin: profile?.is_super_admin
  };
  const links = LINKS.filter((item) => canAccessAdminPath(subject, item.access));

  return (
    <>
      <PageHeader
        title="Administrasi"
        subtitle="Pusat administrasi program, kegiatan, dokumen, dan laporan sekolah."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {links.map(({ to, label, description, icon: Icon }) => (
          <button
            key={to}
            type="button"
            onClick={() => navigate(to)}
            className="group flex items-start gap-3 rounded-3xl border border-white/70 bg-white/85 p-4 text-left shadow-card ring-1 ring-brand-950/5 backdrop-blur-xl transition hover:-translate-y-0.5 hover:shadow-glow"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-sm font-bold text-slate-900">{label}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{description}</span>
            </span>
          </button>
        ))}
        {links.length === 0 && (
          <p className="rounded-2xl bg-slate-50 px-3 py-6 text-center text-sm text-slate-500 sm:col-span-2 xl:col-span-3">
            Belum ada modul administrasi yang dapat dibuka akun ini.
          </p>
        )}
      </div>
    </>
  );
}
