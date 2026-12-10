import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  Clock3,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Settings,
  UserRound,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useAutoSync } from '../hooks/useAutoSync';
import { useSchoolSettings } from '../hooks/useSchoolSettings';
import { errorMessage } from '../lib/supabase';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Data Siswa', icon: Users },
  { to: '/admin/teachers', label: 'Data Guru', icon: GraduationCap },
  { to: '/admin/classes', label: 'Data Kelas', icon: ClipboardCheck },
  { to: '/admin/academic-years', label: 'Tahun Pelajaran', icon: CalendarDays },
  { to: '/admin/qr-codes', label: 'Kartu QR Code', icon: QrCode },
  { to: '/admin/certificates', label: 'Sertifikat', icon: Award },
  { to: '/admin/check-in', label: 'Presensi Masuk', icon: Clock3 },
  { to: '/admin/check-out', label: 'Presensi Pulang', icon: Clock3 },
  { to: '/admin/recap', label: 'Rekap Kehadiran', icon: BarChart3 },
  { to: '/admin/settings', label: 'Pengaturan', icon: Settings },
  { to: '/admin/profile', label: 'Profil Administrator', icon: UserRound }
];

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const { error: syncError } = useAutoSync();
  const { schoolName, logoUrl } = useSchoolSettings();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const links = (
    <nav className="grid grid-cols-4 gap-1.5 lg:flex lg:flex-col lg:items-center" aria-label="Navigasi administrator">
      {nav.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          aria-label={label}
          title={label}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2.5 text-[9px] font-semibold transition-all duration-200 lg:w-full lg:py-3 ${
              isActive
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/40'
                : 'bg-white/5 text-brand-100/70 ring-1 ring-white/10 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              <span className={isActive ? 'block leading-tight' : 'hidden'}>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen text-slate-900">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-brand-950/10 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu"
          className="rounded-xl p-2 text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center justify-center gap-2">
          {logoUrl && <img src={logoUrl} alt="Logo sekolah" className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-1 ring-1 ring-brand-950/10" />}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-brand-800">{schoolName}</p>
            <p className="text-xs text-slate-500">Panel Administrator</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Keluar"
          className="rounded-xl p-2 text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col overflow-y-auto bg-gradient-to-b from-brand-950 via-brand-900 to-brand-950 p-4 shadow-2xl shadow-brand-950/40">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {logoUrl && <img src={logoUrl} alt="Logo sekolah" className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-1 ring-1 ring-brand-950/10" />}
                <p className="truncate text-sm font-bold text-white">{schoolName}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="rounded-lg p-1.5 text-brand-200 transition hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            {links}
            <div className="mt-auto border-t border-white/10 pt-4">
              <p className="mb-2 truncate text-sm font-medium text-brand-100/90">{profile?.full_name}</p>
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-white/5 px-3 text-sm font-medium text-brand-100/90 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" /> Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1600px]">
        <aside className="sticky top-0 hidden h-screen w-20 shrink-0 flex-col border-r border-brand-800 bg-gradient-to-b from-brand-950 via-brand-900 to-brand-950 p-3 lg:flex">
          <div className="mb-6 flex items-center justify-center" title={schoolName}>
            {logoUrl && <img src={logoUrl} alt="Logo sekolah" className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-1 ring-1 ring-white/25" />}
          </div>
          <div className="flex-1 overflow-y-auto">{links}</div>
          <div className="mt-4 flex flex-col items-center gap-2 border-t border-white/10 pt-4">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 font-heading text-sm font-bold text-white ring-1 ring-white/20"
              title={profile?.full_name ?? 'Administrator'}
              aria-hidden
            >
              {(profile?.full_name ?? 'A')
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((word) => word.charAt(0).toUpperCase())
                .join('')}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              title="Keluar"
              className="flex min-h-10 items-center justify-center rounded-xl px-3 text-sm font-medium text-brand-100/90 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {error && (
            <div role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}
          {syncError && (
            <div role="alert" className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Sinkronisasi antrean: {syncError}
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
