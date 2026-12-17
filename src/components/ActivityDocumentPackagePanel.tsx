import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Plus } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
  SelectInput,
  TextInput
} from './ui';
import { useAuth } from '../hooks/useAuth';
import {
  createSiasDocument,
  getDocCategories,
  getDocTemplates,
  getSiasDocumentsByActivity
} from '../lib/api';
import {
  buildDocumentSnapshot,
  prefillTemplateFields,
  type DocCategory,
  type DocTemplate,
  type SiasDocument
} from '../lib/siasDocuments';
import { errorMessage } from '../lib/supabase';
import { formatDisplayDate, todayInJakarta } from '../lib/time';
import type { Activity } from '../lib/types';
import type { ActivityAdminIdentity } from './ActivityAdminPrintSheet';

/** Nilai kegiatan yang dikenal template dokumen. */
function activityKnownValues(activity: Activity, schoolName: string, principalName: string): Record<string, string> {
  const fallbackDate = activity.start_date ?? todayInJakarta();
  return {
    nama_kegiatan: activity.name,
    kegiatan: activity.name,
    nama_acara: activity.name,
    judul_kegiatan: activity.name,
    perihal: activity.name,
    tanggal: fallbackDate,
    tanggal_kegiatan: fallbackDate,
    tempat: activity.location,
    lokasi: activity.location,
    nama_sekolah: schoolName,
    nama_kepala_sekolah: principalName
  };
}

/**
 * Paket dokumen kegiatan: membuat draft dokumen SIAS sekaligus dari template
 * terpilih, sudah terisi data kegiatan dan tertaut ke kegiatan ini.
 */
export function ActivityDocumentPackagePanel({
  activity,
  identity
}: {
  activity: Activity;
  identity: ActivityAdminIdentity;
}) {
  const { profile } = useAuth();
  const actorId = profile?.id ?? null;
  const [templates, setTemplates] = useState<DocTemplate[]>([]);
  const [categories, setCategories] = useState<DocCategory[]>([]);
  const [linked, setLinked] = useState<SiasDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      getDocTemplates(),
      getDocCategories(),
      getSiasDocumentsByActivity(activity.id)
    ])
      .then(([templateRows, categoryRows, documentRows]) => {
        if (cancelled) return;
        setTemplates(templateRows);
        setCategories(categoryRows);
        setLinked(documentRows);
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

  const categoryById = useMemo(() => new Map(categories.map((item) => [item.id, item])), [categories]);
  const templateById = useMemo(() => new Map(templates.map((item) => [item.id, item])), [templates]);
  const queryText = query.trim().toLowerCase();
  const filteredTemplates = templates.filter((tpl) => {
    if (!tpl.is_active) return false;
    if (categoryFilter && tpl.category_id !== categoryFilter) return false;
    if (!queryText) return true;
    return `${tpl.name} ${tpl.description} ${tpl.code}`.toLowerCase().includes(queryText);
  });
  const selectedTemplates = selected
    .map((id) => templateById.get(id))
    .filter((item): item is DocTemplate => Boolean(item));

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const generate = async () => {
    if (selectedTemplates.length === 0) return;
    if (!actorId) {
      setError('Sesi login berakhir. Silakan masuk lagi.');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      let created = 0;
      for (const template of selectedTemplates) {
        const category = categoryById.get(template.category_id);
        if (!category) continue;
        const docDate = activity.start_date ?? todayInJakarta();
        const values = prefillTemplateFields(
          template,
          activityKnownValues(activity, identity.schoolName, identity.principalName),
          docDate
        );
        const snapshot = buildDocumentSnapshot({
          template,
          categoryName: category.name,
          data: values,
          settings: {
            schoolName: identity.schoolName,
            foundationName: identity.foundationName,
            address: identity.address,
            principalName: identity.principalName,
            logoUrl: identity.logoUrl
          },
          letterNumber: null,
          docDate,
          place: (identity.address.split('-')[0] ?? '').trim(),
          title: `${template.name} · ${activity.name}`,
          attachment: '',
          recipient: '',
          signatory: { name: identity.principalName, role: 'Kepala Sekolah', nip: '' }
        });
        await createSiasDocument(
          {
            template_id: template.id,
            template_version: template.current_version,
            template_name: template.name,
            category_id: category.id,
            activity_id: activity.id,
            title: `${template.name} · ${activity.name}`,
            doc_date: docDate,
            recipient: '',
            signatory_name: identity.principalName,
            signatory_role: 'Kepala Sekolah',
            signatory_nip: '',
            status: 'draft',
            data: values,
            snapshot
          },
          actorId
        );
        created += 1;
      }
      setSelected([]);
      setMessage(`${created} draft dokumen dibuat. Lengkapi isinya lalu terbitkan di SIAS → Dokumen.`);
      setTick((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Paket Dokumen</h2>
          <p className="mt-1 text-sm text-slate-500">
            Buat beberapa draft dokumen SIAS sekaligus dari satu kegiatan; data kegiatan terisi otomatis dan
            dokumen tertaut ke kegiatan ini.
          </p>
        </div>
        <Link
          to="/admin/sias/dokumen"
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
        >
          <FileText className="h-4 w-4" aria-hidden /> Buka SIAS Dokumen
        </Link>
      </div>

      <ErrorBanner message={error} />
      {message && (
        <div className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</div>
      )}

      {loading ? (
        <LoadingState label="Memuat template dokumen…" />
      ) : (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <TextInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari template (proposal, SK, undangan…)"
              aria-label="Cari template dokumen"
            />
            <SelectInput
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter kategori template"
            >
              <option value="">Semua kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </SelectInput>
          </div>

          <div className="mt-2 max-h-80 space-y-1.5 overflow-y-auto pr-1">
            {filteredTemplates.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
                Tidak ada template yang cocok.
              </p>
            ) : (
              filteredTemplates.map((tpl) => (
                <label
                  key={tpl.id}
                  className="flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 px-3 py-2 transition hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-brand-700"
                    checked={selected.includes(tpl.id)}
                    onChange={() => toggle(tpl.id)}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-800">{tpl.name}</span>
                    <span className="block text-[11px] text-slate-500">
                      {categoryById.get(tpl.category_id)?.name ?? 'Tanpa kategori'} · {tpl.paper_width_mm}×
                      {tpl.paper_height_mm} mm · v{tpl.current_version}
                    </span>
                  </span>
                </label>
              ))
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {selected.length > 0 ? `${selected.length} template dipilih.` : 'Pilih template untuk dibuatkan draft.'}
            </p>
            <Button onClick={() => void generate()} disabled={busy || selected.length === 0} loading={busy}>
              <Plus className="h-4 w-4" /> Buat draft dokumen
            </Button>
          </div>

          <div className="mt-4">
            <h3 className="text-sm font-bold text-slate-800">Dokumen kegiatan ini</h3>
            {linked.length === 0 ? (
              <EmptyState
                title="Belum ada dokumen"
                description="Draft dari paket dokumen akan tampil di sini dan di arsip SIAS."
              />
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {linked.map((doc) => (
                  <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{doc.title || doc.template_name}</p>
                      <p className="text-xs text-slate-500">
                        {doc.template_name} · {doc.letter_number || 'Belum bernomor'} ·{' '}
                        {formatDisplayDate(doc.doc_date)}
                      </p>
                    </div>
                    <Badge tone={doc.status === 'issued' ? 'success' : doc.status === 'cancelled' ? 'danger' : 'neutral'}>
                      {doc.status === 'issued' ? 'Terbit' : doc.status === 'cancelled' ? 'Dibatalkan' : 'Draft'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
