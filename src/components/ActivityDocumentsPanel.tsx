import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ClipboardList, Plus, Printer, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingState,
  SelectInput,
  TextInput
} from './ui';
import {
  deleteActivityAdminDocument,
  getActivityAdminDocuments,
  insertActivityAdminDocuments,
  updateActivityAdminDocument
} from '../lib/api';
import {
  ADMIN_DOC_STATUSES,
  adminDocProgress,
  adminDocStatusLabel,
  defaultDocumentChecklist
} from '../lib/activityAdmin';
import { errorMessage } from '../lib/supabase';
import type { Activity, ActivityAdminDocument, AdminDocStatus } from '../lib/types';
import {
  ActivityAdminPrintSheet,
  type ActivityAdminIdentity,
  type AdminPrintRequest
} from './ActivityAdminPrintSheet';

const DEFAULT_CATEGORIES = ['Perencanaan', 'Kepanitiaan', 'Surat & izin', 'Pelaksanaan', 'Laporan & arsip'];

/** Checklist administrasi satu kegiatan: status, catatan, tambah, cetak. */
export function ActivityDocumentsPanel({
  activity,
  identity
}: {
  activity: Activity;
  identity: ActivityAdminIdentity;
}) {
  const [docs, setDocs] = useState<ActivityAdminDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [newCategory, setNewCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [newTitle, setNewTitle] = useState('');
  const [printing, setPrinting] = useState<AdminPrintRequest | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getActivityAdminDocuments(activity.id)
      .then((rows) => {
        if (!cancelled) setDocs(rows);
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

  const progress = useMemo(() => adminDocProgress(docs), [docs]);
  const categories = useMemo(() => [...new Set(docs.map((doc) => doc.category || 'Lainnya'))], [docs]);

  const createDefaults = async () => {
    setBusy(true);
    setError(null);
    try {
      const defaults = defaultDocumentChecklist(activity.kind);
      await insertActivityAdminDocuments(
        defaults.map((item, index) => ({
          activity_id: activity.id,
          category: item.category,
          title: item.title,
          status: 'belum' as AdminDocStatus,
          note: '',
          sort_order: index
        }))
      );
      setTick((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const patch = async (
    doc: ActivityAdminDocument,
    change: Partial<Pick<ActivityAdminDocument, 'status' | 'note' | 'title' | 'category'>>
  ) => {
    setError(null);
    try {
      await updateActivityAdminDocument(doc.id, change);
      setDocs((prev) => prev.map((item) => (item.id === doc.id ? { ...item, ...change } : item)));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const remove = async (doc: ActivityAdminDocument) => {
    if (!window.confirm(`Hapus "${doc.title}" dari checklist?`)) return;
    setError(null);
    try {
      await deleteActivityAdminDocument(doc.id);
      setDocs((prev) => prev.filter((item) => item.id !== doc.id));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const addCustom = async (event: FormEvent) => {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    setBusy(true);
    setError(null);
    try {
      await insertActivityAdminDocuments([
        {
          activity_id: activity.id,
          category: newCategory,
          title,
          status: 'belum',
          note: '',
          sort_order: docs.length
        }
      ]);
      setNewTitle('');
      setTick((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const print = () => {
    setPrinting({
      title: 'CHECKLIST ADMINISTRASI KEGIATAN',
      headers: ['No', 'Kategori', 'Dokumen', 'Status', 'Catatan'],
      rows: docs.map((doc, index) => [
        index + 1,
        doc.category,
        doc.title,
        adminDocStatusLabel(doc.status),
        doc.note
      ])
    });
    window.setTimeout(() => window.print(), 120);
  };

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Checklist Dokumen</h2>
          <p className="mt-1 text-sm text-slate-500">
            Dokumen administrasi kegiatan beserta status pengerjaannya.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {docs.length === 0 && (
            <Button variant="secondary" onClick={() => void createDefaults()} disabled={busy || loading}>
              <ClipboardList className="h-4 w-4" /> Buat checklist bawaan
            </Button>
          )}
          <Button variant="secondary" onClick={print} disabled={docs.length === 0}>
            <Printer className="h-4 w-4" /> Cetak
          </Button>
        </div>
      </div>

      <ErrorBanner message={error} />

      {docs.length > 0 && (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>
              {progress.done} dari {progress.total} dokumen tuntas
            </span>
            <span>{progress.percent}%</span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Progres administrasi kegiatan"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-3 space-y-3">
        {loading ? (
          <LoadingState label="Memuat checklist…" />
        ) : docs.length === 0 ? (
          <EmptyState
            title="Belum ada checklist"
            description="Buat checklist bawaan sesuai jenis kegiatan, atau tambahkan dokumen sendiri di bawah."
          />
        ) : (
          categories.map((category) => {
            const items = docs.filter((doc) => (doc.category || 'Lainnya') === category);
            const done = items.filter((doc) => adminDocProgress([doc]).done > 0).length;
            return (
              <div key={category} className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-brand-50 px-3 py-2">
                  <span className="text-sm font-bold text-slate-800">{category}</span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {done}/{items.length} tuntas
                  </span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {items.map((doc) => {
                    const tone = ADMIN_DOC_STATUSES.find((item) => item.id === doc.status)?.tone ?? 'neutral';
                    return (
                      <li key={doc.id} className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="min-w-0 flex-1 text-sm font-medium text-slate-800">{doc.title}</span>
                          <div className="flex items-center gap-2">
                            <Badge tone={tone}>{adminDocStatusLabel(doc.status)}</Badge>
                            <SelectInput
                              value={doc.status}
                              onChange={(event) => void patch(doc, { status: event.target.value as AdminDocStatus })}
                              aria-label={`Status ${doc.title}`}
                              className="max-w-44"
                            >
                              {ADMIN_DOC_STATUSES.map((status) => (
                                <option key={status.id} value={status.id}>
                                  {status.label}
                                </option>
                              ))}
                            </SelectInput>
                            <button
                              type="button"
                              aria-label={`Hapus ${doc.title}`}
                              className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                              onClick={() => void remove(doc)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        <TextInput
                          defaultValue={doc.note}
                          placeholder="Catatan (nomor surat, tautan, dll.)"
                          className="mt-1.5 text-xs"
                          aria-label={`Catatan ${doc.title}`}
                          onBlur={(event) => {
                            const note = event.target.value.trim();
                            if (note !== doc.note) void patch(doc, { note });
                          }}
                        />
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={addCustom} className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl border border-dashed border-slate-300 p-3">
        <Field label="Kategori">
          <SelectInput value={newCategory} onChange={(event) => setNewCategory(event.target.value)}>
            {[...new Set([...DEFAULT_CATEGORIES, ...categories])].map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </SelectInput>
        </Field>
        <div className="min-w-48 flex-1">
          <Field label="Dokumen baru">
            <TextInput
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder="Contoh: Surat peminjaman aula"
            />
          </Field>
        </div>
        <Button type="submit" variant="secondary" disabled={busy || !newTitle.trim()}>
          <Plus className="h-4 w-4" /> Tambah
        </Button>
      </form>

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
