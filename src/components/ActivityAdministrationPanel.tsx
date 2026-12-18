import { useState } from 'react';
import { CalendarDays, ClipboardList, Package, Scale, Users } from 'lucide-react';
import type { Activity } from '../lib/types';
import type { ActivityAdminIdentity } from './ActivityAdminPrintSheet';
import { ActivityDocumentsPanel } from './ActivityDocumentsPanel';
import { ActivityCommitteePanel } from './ActivityCommitteePanel';
import { ActivityLegalPanel } from './ActivityLegalPanel';
import { ActivityDocumentPackagePanel } from './ActivityDocumentPackagePanel';
import { ActivityAgendaPanel } from './ActivityAgendaPanel';

type AdminTab = 'dokumen' | 'paket' | 'jadwal' | 'panitia' | 'hukum';

const TABS: Array<{ id: AdminTab; label: string; icon: typeof ClipboardList }> = [
  { id: 'dokumen', label: 'Dokumen', icon: ClipboardList },
  { id: 'paket', label: 'Paket Dokumen', icon: Package },
  { id: 'jadwal', label: 'Jadwal', icon: CalendarDays },
  { id: 'panitia', label: 'Panitia', icon: Users },
  { id: 'hukum', label: 'Dasar Hukum', icon: Scale }
];

/** Ruang administrasi satu kegiatan: checklist dokumen, panitia, dan dasar hukum. */
export function ActivityAdministrationPanel({
  activity,
  identity
}: {
  activity: Activity;
  identity: ActivityAdminIdentity;
}) {
  const [tab, setTab] = useState<AdminTab>('dokumen');
  return (
    <>
      <div
        className="mb-4 inline-flex flex-wrap rounded-full border border-white/70 bg-white/80 p-1 shadow-card backdrop-blur-xl"
        role="tablist"
        aria-label="Administrasi kegiatan"
      >
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
              tab === id
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
                : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </button>
        ))}
      </div>
      {tab === 'dokumen' && <ActivityDocumentsPanel activity={activity} identity={identity} />}
      {tab === 'paket' && <ActivityDocumentPackagePanel activity={activity} identity={identity} />}
      {tab === 'jadwal' && <ActivityAgendaPanel activity={activity} identity={identity} />}
      {tab === 'panitia' && <ActivityCommitteePanel activity={activity} identity={identity} />}
      {tab === 'hukum' && <ActivityLegalPanel activity={activity} identity={identity} />}
    </>
  );
}
