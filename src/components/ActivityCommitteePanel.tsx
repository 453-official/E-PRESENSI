import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Printer, Trash2, Users } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingState,
  SelectInput,
  TextInput,
  TextareaInput
} from './ui';
import {
  createActivityCommitteeMember,
  deleteActivityCommitteeMember,
  getActivityCommitteeMembers,
  updateActivityCommitteeMember
} from '../lib/api';
import {
  COMMITTEE_POSITIONS,
  committeePositionDuties,
  committeePositionLabel
} from '../lib/activityAdmin';
import { errorMessage } from '../lib/supabase';
import type { Activity, ActivityCommitteeMember } from '../lib/types';
import {
  ActivityAdminPrintSheet,
  type ActivityAdminIdentity,
  type AdminPrintRequest
} from './ActivityAdminPrintSheet';

/** Struktur panitia kegiatan: jabatan, nama, uraian tugas, cetak. */
export function ActivityCommitteePanel({
  activity,
  identity
}: {
  activity: Activity;
  identity: ActivityAdminIdentity;
}) {
  const [members, setMembers] = useState<ActivityCommitteeMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [position, setPosition] = useState(COMMITTEE_POSITIONS[4].id);
  const [name, setName] = useState('');
  const [duties, setDuties] = useState(committeePositionDuties(COMMITTEE_POSITIONS[4].id));
  const [printing, setPrinting] = useState<AdminPrintRequest | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getActivityCommitteeMembers(activity.id)
      .then((rows) => {
        if (!cancelled) setMembers(rows);
      })
      .catch((caught) => {
        if (!cancelled) setError(errorMessage(caught));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activity.id, tick]);

  const positionIndex = (id: string) => {
    const index = COMMITTEE_POSITIONS.findIndex((item) => item.id === id);
    return index === -1 ? COMMITTEE_POSITIONS.length : index;
  };
  const sorted = useMemo(
    () =>
      [...members].sort(
        (a, b) => positionIndex(a.position) - positionIndex(b.position) || a.name.localeCompare(b.name, 'id')
      ),
    [members]
  );

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const memberName = name.trim();
    if (!memberName) {
      setError('Nama anggota wajib diisi.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createActivityCommitteeMember({
        activityId: activity.id,
        position,
        name: memberName,
        duties: duties.trim()
      });
      setName('');
      setTick((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const patch = async (
    member: ActivityCommitteeMember,
    change: Partial<Pick<ActivityCommitteeMember, 'position' | 'name' | 'duties'>>
  ) => {
    setError(null);
    try {
      await updateActivityCommitteeMember(member.id, change);
      setMembers((prev) => prev.map((item) => (item.id === member.id ? { ...item, ...change } : item)));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const remove = async (member: ActivityCommitteeMember) => {
    if (!window.confirm(`Hapus ${member.name} (${committeePositionLabel(member.position)})?`)) return;
    setError(null);
    try {
      await deleteActivityCommitteeMember(member.id);
      setMembers((prev) => prev.filter((item) => item.id !== member.id));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const print = () => {
    setPrinting({
      title: 'SUSUNAN PANITIA KEGIATAN',
      headers: ['No', 'Jabatan', 'Nama', 'Uraian Tugas'],
      rows: sorted.map((member, index) => [
        index + 1,
        committeePositionLabel(member.position),
        member.name,
        member.duties.replace(/\n+/g, '; ')
      ])
    });
    window.setTimeout(() => window.print(), 120);
  };

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Struktur Panitia</h2>
          <p className="mt-1 text-sm text-slate-500">
            Jabatan, personel, dan uraian tugas kepanitiaan kegiatan.
          </p>
        </div>
        <Button variant="secondary" onClick={print} disabled={members.length === 0}>
          <Printer className="h-4 w-4" /> Cetak struktur
        </Button>
      </div>

      <ErrorBanner message={error} />

      <form onSubmit={add} className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Jabatan">
            <SelectInput
              value={position}
              onChange={(event) => {
                const next = event.target.value;
                setPosition(next);
                setDuties(committeePositionDuties(next));
              }}
            >
              {COMMITTEE_POSITIONS.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Nama">
            <TextInput
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama guru / tenaga kependidikan / siswa"
            />
          </Field>
        </div>
        <Field label="Uraian tugas & tanggung jawab" hint="Otomatis terisi sesuai jabatan; dapat diedit.">
          <TextareaInput rows={3} value={duties} onChange={(event) => setDuties(event.target.value)} />
        </Field>
        <Button type="submit" variant="secondary" disabled={busy || !name.trim()}>
          <Plus className="h-4 w-4" /> {busy ? 'Menyimpan…' : 'Tambah anggota'}
        </Button>
      </form>

      <div className="mt-3">
        {loading ? (
          <LoadingState label="Memuat panitia…" />
        ) : sorted.length === 0 ? (
          <EmptyState
            title="Belum ada anggota panitia"
            description="Tambahkan ketua, sekretaris, bendahara, dan seksi melalui formulir di atas."
          />
        ) : (
          <ul className="space-y-2">
            {sorted.map((member) => (
              <li key={member.id} className="rounded-2xl border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800">
                    <Users className="h-4 w-4 text-brand-600" aria-hidden />
                    {committeePositionLabel(member.position)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Hapus ${member.name}`}
                    className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                    onClick={() => void remove(member)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <TextInput
                  defaultValue={member.name}
                  className="mt-1.5"
                  aria-label={`Nama ${committeePositionLabel(member.position)}`}
                  onBlur={(event) => {
                    const next = event.target.value.trim();
                    if (next && next !== member.name) void patch(member, { name: next });
                  }}
                />
                <TextareaInput
                  defaultValue={member.duties}
                  rows={2}
                  className="mt-1.5 text-xs"
                  aria-label={`Uraian tugas ${member.name}`}
                  onBlur={(event) => {
                    const next = event.target.value.trim();
                    if (next !== member.duties) void patch(member, { duties: next });
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <ActivityAdminPrintSheet
        open={printing !== null}
        request={printing}
        activityName={activity.name}
        activityCode={activity.code}
        identity={identity}
      />
    </Card>
  );
}
