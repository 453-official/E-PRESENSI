import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Pencil, Plus, Printer, ShieldAlert, Trash2 } from 'lucide-react';
import {
  Badge,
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
  createActivityLegalReference,
  deleteActivityLegalReference,
  getActivityLegalReferences,
  updateActivityLegalReference
} from '../lib/api';
import {
  LEGAL_REFERENCE_KINDS,
  LEGAL_REFERENCE_STATUSES,
  legalReferenceLabel,
  legalReferenceNeedsCheck,
  legalReferenceStatusLabel
} from '../lib/activityAdmin';
import { errorMessage } from '../lib/supabase';
import { formatDisplayDate, todayInJakarta } from '../lib/time';
import type { Activity, ActivityLegalReference, LegalReferenceStatus } from '../lib/types';
import {
  ActivityAdminPrintSheet,
  type ActivityAdminIdentity,
  type AdminPrintRequest
} from './ActivityAdminPrintSheet';

interface LegalFormState {
  id: string | null;
  kind: string;
  number: string;
  year: string;
  title: string;
  about: string;
  institution: string;
  status: LegalReferenceStatus;
  sourceUrl: string;
  verifiedOn: string;
  note: string;
}

const emptyLegalForm = (): LegalFormState => ({
  id: null,
  kind: LEGAL_REFERENCE_KINDS[0],
  number: '',
  year: '',
  title: '',
  about: '',
  institution: '',
  status: 'perlu-verifikasi',
  sourceUrl: '',
  verifiedOn: '',
  note: ''
});

/** Dasar hukum kegiatan: catatan referensi, status berlaku, sumber, dan verifikasi. */
export function ActivityLegalPanel({
  activity,
  identity
}: {
  activity: Activity;
  identity: ActivityAdminIdentity;
}) {
  const [refs, setRefs] = useState<ActivityLegalReference[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [form, setForm] = useState<LegalFormState | null>(null);
  const [printing, setPrinting] = useState<AdminPrintRequest | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getActivityLegalReferences(activity.id)
      .then((rows) => {
        if (!cancelled) setRefs(rows);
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

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (!form.title.trim()) {
      setError('Judul peraturan / referensi wajib diisi.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (form.id) {
        await updateActivityLegalReference(form.id, {
          kind: form.kind,
          number: form.number.trim(),
          year: form.year.trim(),
          title: form.title.trim(),
          about: form.about.trim(),
          institution: form.institution.trim(),
          status: form.status,
          source_url: form.sourceUrl.trim(),
          verified_on: form.verifiedOn || null,
          note: form.note.trim()
        });
      } else {
        await createActivityLegalReference({
          activityId: activity.id,
          kind: form.kind,
          number: form.number.trim(),
          year: form.year.trim(),
          title: form.title.trim(),
          about: form.about.trim(),
          institution: form.institution.trim(),
          status: form.status,
          sourceUrl: form.sourceUrl.trim(),
          verifiedOn: form.verifiedOn || null,
          note: form.note.trim()
        });
      }
      setForm(null);
      setTick((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (ref: ActivityLegalReference) => {
    if (!window.confirm(`Hapus dasar hukum "${ref.title}"?`)) return;
    setError(null);
    try {
      await deleteActivityLegalReference(ref.id);
      setRefs((prev) => prev.filter((item) => item.id !== ref.id));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const print = () => {
    setPrinting({
      title: 'DAFTAR DASAR HUKUM KEGIATAN',
      headers: ['No', 'Jenis', 'Nomor/Tahun', 'Judul / Materi', 'Status', 'Instansi'],
      rows: refs.map((ref, index) => [
        index + 1,
        ref.kind,
        [ref.number, ref.year].filter(Boolean).join(' / '),
        [ref.title, ref.about].filter(Boolean).join(' — '),
        legalReferenceStatusLabel(ref.status),
        ref.institution
      ])
    });
    window.setTimeout(() => window.print(), 120);
  };

  const needsCheck = refs.filter((ref) => legalReferenceNeedsCheck(ref));

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Dasar Hukum</h2>
          <p className="mt-1 text-sm text-slate-500">
            Referensi peraturan untuk proposal, SK, dan laporan. Verifikasi status berlaku sebelum dokumen disahkan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setForm(emptyLegalForm())}>
            <Plus className="h-4 w-4" /> Tambah referensi
          </Button>
          <Button variant="secondary" onClick={print} disabled={refs.length === 0}>
            <Printer className="h-4 w-4" /> Cetak
          </Button>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className="mt-3 rounded-2xl bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200 ring-inset">
        Jangan mengarang nomor peraturan. Isi nomor, judul, dan tautan resmi dari sumber pemerintah/yayasan, lalu
        perbarui status dan tanggal verifikasi.
        {needsCheck.length > 0 && (
          <strong className="mt-1 block">
            {needsCheck.length} referensi perlu diperiksa ulang (status atau tanggal verifikasi).
          </strong>
        )}
      </div>

      {form && (
        <form onSubmit={save} className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <Field label="Jenis">
              <SelectInput value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value })}>
                {LEGAL_REFERENCE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>{kind}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Nomor">
              <TextInput value={form.number} onChange={(event) => setForm({ ...form, number: event.target.value })} placeholder="12" />
            </Field>
            <Field label="Tahun">
              <TextInput value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} placeholder="2024" />
            </Field>
          </div>
          <Field label="Judul / nama peraturan">
            <TextInput value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </Field>
          <Field label="Tentang / materi pokok">
            <TextInput value={form.about} onChange={(event) => setForm({ ...form, about: event.target.value })} />
          </Field>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Instansi penerbit">
              <TextInput value={form.institution} onChange={(event) => setForm({ ...form, institution: event.target.value })} />
            </Field>
            <Field label="Status">
              <SelectInput
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as LegalReferenceStatus })}
              >
                {LEGAL_REFERENCE_STATUSES.map((status) => (
                  <option key={status.id} value={status.id}>{status.label}</option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Sumber resmi (URL)">
              <TextInput
                type="url"
                value={form.sourceUrl}
                onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })}
                placeholder="https://jdih…"
              />
            </Field>
            <Field label="Tanggal verifikasi">
              <TextInput
                type="date"
                max={todayInJakarta()}
                value={form.verifiedOn}
                onChange={(event) => setForm({ ...form, verifiedOn: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Keterangan relevansi (opsional)">
            <TextareaInput rows={2} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setForm(null)}>Batal</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</Button>
          </div>
        </form>
      )}

      <div className="mt-3">
        {loading ? (
          <LoadingState label="Memuat dasar hukum…" />
        ) : refs.length === 0 ? (
          <EmptyState
            title="Belum ada dasar hukum"
            description="Tambahkan referensi peraturan yang relevan untuk kegiatan ini."
          />
        ) : (
          <ul className="space-y-2">
            {refs.map((ref) => {
              const tone = LEGAL_REFERENCE_STATUSES.find((item) => item.id === ref.status)?.tone ?? 'info';
              return (
                <li key={ref.id} className="rounded-2xl border border-slate-200 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">{legalReferenceLabel(ref)}</p>
                      {ref.about && <p className="text-xs text-slate-500">{ref.about}</p>}
                      {ref.institution && <p className="text-xs text-slate-500">{ref.institution}</p>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge tone={tone}>{legalReferenceStatusLabel(ref.status)}</Badge>
                      <button
                        type="button"
                        aria-label={`Ubah ${ref.title}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                        onClick={() =>
                          setForm({
                            id: ref.id,
                            kind: ref.kind,
                            number: ref.number,
                            year: ref.year,
                            title: ref.title,
                            about: ref.about,
                            institution: ref.institution,
                            status: ref.status,
                            sourceUrl: ref.source_url,
                            verifiedOn: ref.verified_on ?? '',
                            note: ref.note
                          })
                        }
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${ref.title}`}
                        className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                        onClick={() => void remove(ref)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    {legalReferenceNeedsCheck(ref) && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden /> Perlu diperiksa
                      </span>
                    )}
                    <span>
                      {ref.verified_on
                        ? `Diverifikasi ${formatDisplayDate(ref.verified_on)}`
                        : 'Belum diverifikasi'}
                    </span>
                    {ref.source_url && (
                      <a
                        href={ref.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-brand-700 underline-offset-2 hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Sumber
                      </a>
                    )}
                    {ref.note && <span>· {ref.note}</span>}
                  </div>
                </li>
              );
            })}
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
