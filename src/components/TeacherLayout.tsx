import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  History,
  Home,
  LogOut,
  Menu,
  QrCode,
  RefreshCw,
  UserRound,
  X
} from 'lucide-react';
import { useAutoSync } from '../hooks/useAutoSync';
import { useAuth } from '../hooks/useAuth';
import { useSchoolSettings } from '../hooks/useSchoolSettings';
import { errorMessage } from '../lib/supabase';

const nav = [
  { to: '/teacher', label: 'Beranda', icon: Home, end: true },
  { to: '/teacher/scanner', label: 'Scanner QR', icon: QrCode },
  { to: '/teacher/history', label: 'Riwayat', icon: History },
  { to: '/teacher/sync', label: 'Sinkronisasi', icon: RefreshCw },
  { to: '/teacher/profile', label: 'Profil', icon: UserRound }
];

export function TeacherLayout() {
  const { profile, signOut } = useAuth();
  const { schoolName, logoUrl } = useSchoolSettings();
  const { error: syncError } = useAutoSync();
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
    <nav className="grid grid-cols-3 gap-1.5 lg:flex lg:flex-col lg:items-center" aria-label="Navigasi guru">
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
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-brand-950/10 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu"
          className="rounded-xl p-2 text-slate-600 transition hover:bg-brand-50 hover:text-brand-700 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {logoUrl && <img src={logoUrl} alt="Logo sekolah" className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-1 ring-1 ring-brand-950/10" />}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-brand-800">{schoolName}</p>
            <p className="text-xs text-slate-500">Panel Guru</p>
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
          <button type="button" aria-label="Tutup menu" className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col overflow-y-auto bg-gradient-to-b from-brand-950 via-brand-900 to-brand-950 p-4 shadow-2xl shadow-brand-950/40">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-white">{profile?.full_name}</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="rounded-lg p-1.5 text-brand-200 transition hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            {links}
            <div className="mt-auto border-t border-white/10 pt-4">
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

      <div className="mx-auto flex w-full max-w-[1400px]">
        <aside className="sticky top-[65px] hidden h-[calc(100vh-65px)] w-20 shrink-0 flex-col border-r border-brand-800 bg-gradient-to-b from-brand-950 via-brand-900 to-brand-950 p-3 lg:flex">
          <div className="flex-1">{links}</div>
          <div
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border-t-0 bg-white/10 font-heading text-sm font-bold text-white ring-1 ring-white/20"
            title={profile?.full_name ?? 'Guru'}
            aria-hidden
          >
            {(profile?.full_name ?? 'G')
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((word) => word.charAt(0).toUpperCase())
              .join('')}
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-6">
          {(error ?? syncError) && (
            <div role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error ?? syncError}
            </div>
          )}
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-brand-950/10 bg-white/85 shadow-[0_-8px_30px_-12px_rgb(16_24_70/0.25)] backdrop-blur-xl pb-[env(safe-area-inset-bottom)] lg:hidden">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            title={label}
            className={({ isActive }) =>
              `flex min-h-16 flex-col items-center justify-center gap-1 px-1 transition-colors ${
                isActive ? 'font-semibold text-brand-600' : 'text-slate-500'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`rounded-full px-3 py-1 transition ${
                    isActive
                      ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
                      : 'text-slate-500'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                {isActive && (
                  <span className="text-[10px] leading-none">{label === 'Sinkronisasi' ? 'Sinkron' : label}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
