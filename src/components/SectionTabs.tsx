import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export interface SectionTabItem {
  to: string;
  label: string;
  icon?: LucideIcon;
  end?: boolean;
}

/**
 * Baris tab bagian bersama (Studio, Data Induk, Presensi, Ujian & Kegiatan)
 * agar gaya navigasi antar-halaman konsisten.
 */
export function SectionTabs({
  items,
  ariaLabel,
  trailing
}: {
  items: SectionTabItem[];
  ariaLabel: string;
  trailing?: ReactNode;
}) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
      isActive
        ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
        : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
    }`;

  return (
    <div
      className="mb-4 inline-flex flex-wrap gap-1 rounded-full border border-white/70 bg-white/80 p-1 shadow-card backdrop-blur-xl"
      role="tablist"
      aria-label={ariaLabel}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink key={item.to} to={item.to} end={item.end} className={linkClass} role="tab">
            {Icon && <Icon className="h-4 w-4" aria-hidden />} {item.label}
          </NavLink>
        );
      })}
      {trailing}
    </div>
  );
}
