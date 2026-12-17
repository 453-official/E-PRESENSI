import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ChevronDown, Download, Plus, QrCode, Save, Settings2, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  SelectInput,
  StatCard,
  TextInput
} from '../../components/ui';
import { QrScanner } from '../../components/QrScanner';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../hooks/useAuth';
import {
  getActivities,
  getActivityAttendance,
  getActivityAttendanceAll,
  getActivityParticipants,
  getClasses,
  getStudents,
  saveActivityAttendance,
  updateActivity
} from '../../lib/api';
import {
  DEFAULT_ACTIVITY_ATTENDANCE_CONFIG,
  DEFAULT_ACTIVITY_STATUSES,
  fieldIdFromLabel,
  normalizeAttendanceConfig,
  statusLabel,
  statusValueFromLabel
} from '../../lib/attendanceConfig';
import { groupActivityParticipants, groupDisplayLabel, type GroupSection } from '../../lib/groups';
import {
  activityRecapLongRows,
  activityRecapMatrixRows,
  activityRecapSummaryRows,
  activityStatusLabel,
  buildActivityRecap
} from '../../lib/activityRecap';
import { archiveToDriveInBackground } from '../../lib/googleDrive';
import { datedDriveFileName, recapFolderFor } from '../../lib/driveTaxonomy';
import { errorMessage } from '../../lib/supabase';
import { formatDisplayDate, todayInJakarta } from '../../lib/time';
import type {
  ActivityAttendance,
  ActivityAttendanceConfig,
  ActivityParticipant,
  Student
} from '../../lib/types';

interface DraftRow {
  status: string;
  meta: Record<string, string>;
}

const emptyRow: DraftRow = { status: '', meta: {} };

export function PresensiKegiatanPage() {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [activities, students, classes] = await Promise.all([getActivities(), getStudents(), getClasses()]);
    return { activities, students, classes };
  }, []);

  const [activityId, setActivityId] = useState('');
  const activity = data?.activities.find((item) => item.id === activityId) ?? null;
  const [date, setDate] = useState(todayInJakarta());

  const [participants, setParticipants] = useState<ActivityParticipant[]>([]);
  const [draft, setDraft] = useState<Record<string, DraftRow>>({});
  const [saved, setSaved] = useState<Record<string, DraftRow>>({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [recapRows, setRecapRows] = useState<ActivityAttendance[]>([]);
  const [recapLoading, setRecapLoading] = useState(false);
  const [recapError, setRecapError] = useState<string | null>(null);
  const [recapExportBusy, setRecapExportBusy] = useState(false);
  const [recapTick, setRecapTick] = useState(0);

  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!activity) {
      setParticipants([]);
      setDraft({});
      setSaved({});
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);
    setMessage(null);
    Promise.all([getActivityParticipants(activity.id), getActivityAttendance(activity.id, date)])
      .then(([participantRows, attendanceRows]) => {
        if (cancelled) return;
        setParticipants(participantRows);
        const initial: Record<string, DraftRow> = {};
        for (const participant of participantRows) {
          const row = attendanceRows.find((item: ActivityAttendance) => item.participant_id === participant.id);
          initial[participant.id] = {
            status: row?.status ?? '',
            meta: (row?.meta ?? {}) as Record<string, string>
          };
        }
        setDraft(initial);
        setSaved(initial);
      })
      .catch((caught) => {
        if (!cancelled) setDetailError(errorMessage(caught));
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activity, date, tick]);

  const [groupFilter, setGroupFilter] = useState('');
  const [participantQuery, setParticipantQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const toggleGroupSection = (key: string) =>
    setCollapsedGroups((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));

  useEffect(() => {
    setGroupFilter('');
    setParticipantQuery('');
    setCollapsedGroups([]);
  }, [activity?.id]);

  const groupedParticipants = useMemo(() => groupActivityParticipants(participants), [participants]);

  const config = normalizeAttendanceConfig(activity?.attendance_config);
  const statuses = config.statuses ?? DEFAULT_ACTIVITY_STATUSES;
  const fields = config.fields ?? [];
  const layout = config.layout ?? 'ringkas';

  useEffect(() => {
    if (!activity) {
      setRecapRows([]);
      return;
    }
    let cancelled = false;
    setRecapLoading(true);
    setRecapError(null);
    getActivityAttendanceAll(activity.id)
      .then((rows) => {
        if (!cancelled) setRecapRows(rows);
      })
      .catch((caught) => {
        if (!cancelled) setRecapError(errorMessage(caught));
      })
      .finally(() => {
        if (!cancelled) setRecapLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activity, recapTick]);

  const studentById = useMemo(() => {
    const map = new Map<string, Student>();
    data?.students.forEach((student) => map.set(student.id, student));
    return map;
  }, [data?.students]);

  const participantName = (item: ActivityParticipant): string =>
    item.student_id ? studentById.get(item.student_id)?.full_name ?? 'Siswa' : item.external_name ?? 'Peserta';
  const participantOrigin = (item: ActivityParticipant): string => {
    if (!item.student_id) return item.external_origin;
    const student = studentById.get(item.student_id);
    return data?.classes.find((kelas) => kelas.id === student?.class_id)?.name ?? '';
  };

  const participantQueryText = participantQuery.trim().toLowerCase();
  const visibleGroupSections = groupedParticipants
    .filter((section) => !groupFilter || section.key === groupFilter)
    .map((section) => {
      if (!participantQueryText) return section;
      const items = section.items.filter((item) =>
        [item.participant_number, participantName(item), participantOrigin(item), item.group_name]
          .join(' ')
          .toLowerCase()
          .includes(participantQueryText)
      );
      return { ...section, items };
    })
    .filter((section) => section.items.length > 0);

  const recapParticipantInfos = useMemo(
    () =>
      participants.map((item) => ({
        id: item.id,
        participantNumber: item.participant_number,
        name: participantName(item),
        origin: participantOrigin(item),
        groupName: item.group_name
      })),
    // participantName/Origin membaca studentById & classes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [participants, studentById, data?.classes]
  );

  const recap = useMemo(
    () =>
      buildActivityRecap({
        participants: recapParticipantInfos,
        rows: recapRows,
        statuses,
        fields
      }),
    [recapParticipantInfos, recapRows, statuses, fields]
  );

  const exportRecapExcel = async () => {
    if (!activity || recapExportBusy) return;
    setRecapExportBusy(true);
    setRecapError(null);
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.aoa_to_sheet(activityRecapSummaryRows(recap, activity.name, activity.code)),
        'Ringkasan'
      );
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.aoa_to_sheet(activityRecapMatrixRows(recap)),
        'Detail per Peserta'
      );
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.aoa_to_sheet(activityRecapLongRows(recap)),
        'Detail per Tanggal'
      );
      const firstDate = recap.dates[0] ?? date;
      const lastDate = recap.dates[recap.dates.length - 1] ?? date;
      const safeCode = activity.code.replace(/[^\w-]+/g, '-') || 'kegiatan';
      const fileName = `rekap-kegiatan-${safeCode}-${firstDate}-sd-${lastDate}.xlsx`;
      const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as unknown as ArrayBuffer;
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(url);
      archiveToDriveInBackground(blob, recapFolderFor(firstDate), datedDriveFileName(firstDate, fileName));
    } catch (caught) {
      setRecapError(errorMessage(caught));
    } finally {
      setRecapExportBusy(false);
    }
  };

  const setRow = (id: string, patch: Partial<DraftRow>) => {
    setDraft((prev) => ({ ...prev, [id]: { ...(prev[id] ?? emptyRow), ...patch } }));
  };

  /** Jumlah anggota kelompok yang sudah punya status di draf. */
  const filledCount = (items: ActivityParticipant[]): number =>
    items.filter((item) => (draft[item.id] ?? emptyRow).status).length;

  /** Mengisi status bawaan untuk seluruh anggota satu kelompok sekaligus. */
  const fillSectionStatus = (section: GroupSection<ActivityParticipant>, status: string) => {
    if (!status) return;
    setDraft((prev) => {
      const next = { ...prev };
      for (const item of section.items) {
        next[item.id] = { ...(prev[item.id] ?? emptyRow), status };
      }
      return next;
    });
  };

  const unfilledCount = participants.filter((item) => !(draft[item.id] ?? emptyRow).status).length;

  const changedCount = participants.filter((item) => {
    const current = draft[item.id] ?? emptyRow;
    const original = saved[item.id] ?? emptyRow;
    if (!current.status) return false;
    return (
      current.status !== original.status ||
      JSON.stringify(current.meta) !== JSON.stringify(original.meta)
    );
  }).length;

  const saveAll = async () => {
    if (!activity) return;
    const rows = participants.filter((item) => {
      const current = draft[item.id] ?? emptyRow;
      const original = saved[item.id] ?? emptyRow;
      return (
        current.status &&
        (current.status !== original.status || JSON.stringify(current.meta) !== JSON.stringify(original.meta))
      );
    });
    if (rows.length === 0) return;
    setSaving(true);
    try {
      await Promise.all(
        rows.map((item) =>
          saveActivityAttendance({
            activityId: activity.id,
            participantId: item.id,
            date,
            status: (draft[item.id] ?? emptyRow).status,
            meta: (draft[item.id] ?? emptyRow).meta,
            recordedBy: profile?.id ?? null
          })
        )
      );
      setSaved(draft);
      setRecapTick((value) => value + 1);
      setMessage(`${rows.length} presensi tersimpan.`);
    } catch (caught) {
      window.alert(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  const handleScan = async (payload: string) => {
    if (!activity) return;
    const code = payload.trim().toUpperCase();
    const participant = participants.find((item) => item.participant_number.toUpperCase() === code);
    if (!participant) {
      setScanMessage(`"${payload}" bukan nomor peserta kegiatan ini.`);
      return;
    }
    const status = statuses[0]?.value ?? 'present';
    try {
      await saveActivityAttendance({
        activityId: activity.id,
        participantId: participant.id,
        date,
        status,
        meta: (draft[participant.id] ?? emptyRow).meta,
        recordedBy: profile?.id ?? null
      });
      setRow(participant.id, { status });
      setSaved((prev) => ({ ...prev, [participant.id]: { status, meta: (draft[participant.id] ?? emptyRow).meta } }));
      setRecapTick((value) => value + 1);
      setScanMessage(`Tercatat ${statusLabel(config, status)}: ${participantName(participant)} (${participant.participant_number}).`);
    } catch (caught) {
      setScanMessage(errorMessage(caught));
    }
  };

  // ------------------------------------------------------------------
  // Pengaturan format presensi kegiatan
  // ------------------------------------------------------------------
  const [configOpen, setConfigOpen] = useState(false);
  const [configDraft, setConfigDraft] = useState<ActivityAttendanceConfig>(DEFAULT_ACTIVITY_ATTENDANCE_CONFIG);
  const [configBusy, setConfigBusy] = useState(false);
  const [newStatusLabel, setNewStatusLabel] = useState('');

  const openConfig = () => {
    setConfigDraft(config);
    setNewStatusLabel('');
    setConfigOpen(true);
  };

  const saveConfig = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activity) return;
    setConfigBusy(true);
    try {
      await updateActivity(activity.id, { attendance_config: normalizeAttendanceConfig(configDraft) });
      setConfigOpen(false);
      reload();
      setTick((value) => value + 1);
    } catch (caught) {
      window.alert(errorMessage(caught));
    } finally {
      setConfigBusy(false);
    }
  };

  const configStatuses = configDraft.statuses ?? DEFAULT_ACTIVITY_STATUSES;
  const configFields = configDraft.fields ?? [];

  const addStatus = () => {
    const label = newStatusLabel.trim();
    if (!label) return;
    setConfigDraft({
      ...configDraft,
      statuses: [...configStatuses, { value: statusValueFromLabel(label, configStatuses), label }]
    });
    setNewStatusLabel('');
  };

  const addField = () => {
    const label = 'Kolom baru';
    const fields = configDraft.fields ?? [];
    setConfigDraft({
      ...configDraft,
      fields: [...fields, { id: fieldIdFromLabel(label, fields), label, type: 'text' }]
    });
  };

  return (
    <>
      <PageHeader
        title="Presensi Kegiatan"
        subtitle="Isi kehadiran peserta kegiatan per tanggal. Status dan kolom tambahan dapat diatur sesuai kebutuhan kegiatan."
        action={
          <Button variant="secondary" onClick={openConfig} disabled={!activity}>
            <Settings2 className="h-4 w-4" /> Atur format presensi
          </Button>
        }
      />
      <ErrorBanner message={error} />
      {loading && <LoadingState />}
      {!loading && data && (
        <div className="space-y-4">
          <Card>
            {data.activities.length === 0 ? (
              <EmptyState
                title="Belum ada kegiatan"
                description="Buat kegiatan terlebih dahulu di Ujian & Kegiatan → Kegiatan."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Kegiatan">
                  <SelectInput value={activityId} onChange={(event) => setActivityId(event.target.value)}>
                    <option value="">– Pilih kegiatan –</option>
                    {data.activities.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.kind}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Tanggal presensi">
                  <TextInput type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                </Field>
                <div className="flex items-end">
                  <Button
                    className="w-full"
                    variant={scanning ? 'secondary' : 'primary'}
                    onClick={() => {
                      setScanMessage(null);
                      setScanning((value) => !value);
                    }}
                    disabled={!activity || participants.length === 0}
                  >
                    <QrCode className="h-4 w-4" /> {scanning ? 'Tutup kamera' : 'Pindai QR peserta'}
                  </Button>
                </div>
              </div>
            )}
            {activity && (
              <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <Badge tone="info">{activity.kind}</Badge>
                <span>kode {activity.code}</span>
                {activity.start_date && (
                  <span>
                    · {formatDisplayDate(activity.start_date)} s.d.{' '}
                    {activity.end_date ? formatDisplayDate(activity.end_date) : '–'}
                  </span>
                )}
                {activity.location && <span>· {activity.location}</span>}
                <span>· {participants.length} peserta</span>
                <a href="#rekap-kegiatan" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
                  Lihat rekap ↓
                </a>
              </p>
            )}
            {scanning && (
              <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200">
                <QrScanner onPayload={handleScan} disabled={!scanning} />
              </div>
            )}
            {scanMessage && (
              <p className={`mt-3 rounded-xl px-3 py-2 text-sm ${scanMessage.startsWith('Tercatat') ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
                {scanMessage}
              </p>
            )}
            {message && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}
            <ErrorBanner message={detailError} />
          </Card>

          {activity && (
            <Card>
              {participants.length > 0 && (
                <div className="mb-3 grid gap-2 sm:max-w-xl sm:grid-cols-2">
                  <Field label="Kelompok kegiatan">
                    <SelectInput value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)}>
                      <option value="">Semua kelompok</option>
                      {groupedParticipants.map((section) => (
                        <option key={section.key} value={section.key}>
                          {groupDisplayLabel(section.name)} ({section.items.length})
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Cari peserta">
                    <TextInput
                      value={participantQuery}
                      onChange={(event) => setParticipantQuery(event.target.value)}
                      placeholder="Nama, nomor peserta, kelas…"
                    />
                  </Field>
                  <p className="text-[11px] text-slate-500 sm:col-span-2">
                    Filter hanya menampilkan peserta yang dipilih; tombol Simpan tetap menyimpan semua perubahan.
                    {participantQueryText
                      ? ` Menampilkan ${visibleGroupSections.reduce((total, section) => total + section.items.length, 0)} dari ${participants.length} peserta.`
                      : ''}
                  </p>
                </div>
              )}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Peserta · {date}</h2>
                  {participants.length > 0 && (
                    <Badge tone={unfilledCount > 0 ? 'warning' : 'success'}>
                      {unfilledCount > 0 ? `Belum diisi ${unfilledCount}` : 'Semua terisi'}
                    </Badge>
                  )}
                  {changedCount > 0 && <Badge tone="info">{changedCount} perubahan</Badge>}
                </div>
                <Button onClick={saveAll} disabled={saving || changedCount === 0}>
                  <Save className="h-4 w-4" /> {saving ? 'Menyimpan…' : `Simpan presensi${changedCount ? ` (${changedCount})` : ''}`}
                </Button>
              </div>
              {detailLoading ? (
                <LoadingState label="Memuat presensi…" />
              ) : participants.length === 0 ? (
                <EmptyState title="Belum ada peserta" description="Tambahkan peserta di halaman Kegiatan." />
              ) : layout === 'detail' ? (
                <div className="space-y-3">
                  {visibleGroupSections.map((section) => {
                    const collapsed = collapsedGroups.includes(section.key);
                    return (
                      <div key={section.key} className="rounded-xl border border-slate-200">
                        <div className="flex items-center gap-2 rounded-t-xl bg-brand-50 px-3 py-2">
                          <button
                            type="button"
                            onClick={() => toggleGroupSection(section.key)}
                            aria-expanded={!collapsed}
                            className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-sm font-bold text-slate-800"
                          >
                            <ChevronDown className={`h-4 w-4 shrink-0 transition ${collapsed ? '-rotate-90' : ''}`} aria-hidden />
                            <span className="truncate">
                              {groupDisplayLabel(section.name)} · {section.items.length} peserta
                            </span>
                            <span className="shrink-0 text-[11px] font-medium text-slate-500">
                              {filledCount(section.items)}/{section.items.length} terisi
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => fillSectionStatus(section, statuses[0]?.value ?? 'present')}
                            className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                          >
                            Isi {statuses[0]?.label ?? 'Hadir'}
                          </button>
                        </div>
                        {!collapsed && (
                          <div className="grid gap-3 p-3 sm:grid-cols-2">
                            {section.items.map((item) => (
                              <div key={item.id} className="rounded-2xl border border-slate-200 bg-white/80 p-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-slate-800">{participantName(item)}</p>
                                    <p className="text-xs text-slate-500">
                                      {item.participant_number} · {participantOrigin(item) || '–'}
                                    </p>
                                  </div>
                                  <StatusSelect
                                    value={(draft[item.id] ?? emptyRow).status}
                                    options={statuses}
                                    onChange={(status) => setRow(item.id, { status })}
                                  />
                                </div>
                                <FieldsInputs
                                  fields={fields}
                                  values={(draft[item.id] ?? emptyRow).meta}
                                  onChange={(meta) => setRow(item.id, { meta })}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2">No. peserta</th>
                        <th className="py-2">Nama</th>
                        <th className="py-2">Asal</th>
                        <th className="py-2">Status</th>
                        {fields.map((field) => (
                          <th key={field.id} className="py-2">{field.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleGroupSections.flatMap((section) => {
                        const collapsed = collapsedGroups.includes(section.key);
                        const headerRow = (
                          <tr key={`head-${section.key}`} className="bg-brand-50">
                            <td colSpan={4 + fields.length} className="py-2">
                              <span className="inline-flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleGroupSection(section.key)}
                                  aria-expanded={!collapsed}
                                  className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800"
                                >
                                  <ChevronDown className={`h-4 w-4 shrink-0 transition ${collapsed ? '-rotate-90' : ''}`} aria-hidden />
                                  {groupDisplayLabel(section.name)} · {section.items.length} peserta
                                </button>
                                <span className="text-[11px] font-medium text-slate-500">
                                  {filledCount(section.items)}/{section.items.length} terisi
                                </span>
                                <button
                                  type="button"
                                  onClick={() => fillSectionStatus(section, statuses[0]?.value ?? 'present')}
                                  className="rounded-lg px-2 py-0.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                                >
                                  Isi {statuses[0]?.label ?? 'Hadir'}
                                </button>
                              </span>
                            </td>
                          </tr>
                        );
                        if (collapsed) return [headerRow];
                        return [headerRow, ...section.items.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 font-mono text-xs font-semibold">{item.participant_number}</td>
                          <td className="py-2 font-medium">{participantName(item)}</td>
                          <td className="py-2">{participantOrigin(item) || '–'}</td>
                          <td className="py-2">
                            <StatusSelect
                              value={(draft[item.id] ?? emptyRow).status}
                              options={statuses}
                              onChange={(status) => setRow(item.id, { status })}
                            />
                          </td>
                          {fields.map((field) => (
                            <td key={field.id} className="py-2">
                              <FieldInput
                                field={field}
                                value={(draft[item.id] ?? emptyRow).meta[field.id] ?? ''}
                                onChange={(value) =>
                                  setRow(item.id, {
                                    meta: { ...(draft[item.id] ?? emptyRow).meta, [field.id]: value }
                                  })
                                }
                              />
                            </td>
                          ))}
                        </tr>
                        ))];
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {changedCount > 0 && (
                <div className="sticky bottom-3 z-10 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-100 bg-white/95 px-3 py-2 shadow-card backdrop-blur">
                  <p className="text-xs font-medium text-slate-600">
                    {changedCount} perubahan belum disimpan
                  </p>
                  <Button onClick={saveAll} disabled={saving} loading={saving}>
                    <Save className="h-4 w-4" /> Simpan sekarang
                  </Button>
                </div>
              )}
            </Card>
          )}

          {activity && (
            <Card id="rekap-kegiatan" className="scroll-mt-24">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900">Rekap Presensi Kegiatan</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {activity.name} · seluruh tanggal tercatat ({recap.dates.length} tanggal)
                    {recap.dates.length > 0
                      ? ` · ${formatDisplayDate(recap.dates[0])} s.d. ${formatDisplayDate(recap.dates[recap.dates.length - 1])}`
                      : ''}
                  </p>
                </div>
                <Button onClick={() => void exportRecapExcel()} loading={recapExportBusy} disabled={recap.totalRows === 0}>
                  <Download className="h-4 w-4" /> Unduh Excel Rekap
                </Button>
              </div>
              <ErrorBanner message={recapError} />
              {recapLoading ? (
                <LoadingState label="Memuat rekap…" />
              ) : recap.totalRows === 0 ? (
                <EmptyState
                  title="Belum ada catatan presensi"
                  description="Rekap akan terisi setelah presensi peserta disimpan untuk kegiatan ini."
                />
              ) : (
                <div className="mt-4 space-y-5">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <StatCard label="Total peserta" value={recap.totalParticipants} />
                    <StatCard label="Tanggal tercatat" value={recap.dates.length} />
                    <StatCard
                      label="Sel terisi"
                      value={`${recap.filledCells}/${recap.expectedCells}`}
                      hint={
                        recap.expectedCells > 0
                          ? `${Math.round((recap.filledCells / recap.expectedCells) * 1000) / 10}% dari target peserta × tanggal`
                          : undefined
                      }
                    />
                    <StatCard label="Belum dicatat" value={recap.expectedCells - recap.filledCells} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Per status (seluruh tanggal)</h3>
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {recap.perStatus.map((item) => (
                        <div key={item.value} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                          <span className="font-medium text-slate-700">{item.label}</span>
                          <strong className="tabular-nums">
                            {item.count} <span className="font-normal text-slate-400">({item.percent}%)</span>
                          </strong>
                        </div>
                      ))}
                      <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                        <span className="font-medium text-slate-700">Belum dicatat</span>
                        <strong className="tabular-nums">
                          {recap.expectedCells - recap.filledCells}{' '}
                          <span className="font-normal text-slate-400">
                            ({recap.expectedCells > 0 ? Math.round(((recap.expectedCells - recap.filledCells) / recap.expectedCells) * 1000) / 10 : 0}%)
                          </span>
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Per tanggal</h3>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left text-sm">
                        <thead className="text-xs uppercase text-slate-500">
                          <tr>
                            <th className="py-2">Tanggal</th>
                            <th className="py-2">Terisi</th>
                            <th className="py-2">Belum</th>
                            {recap.perStatus.map((item) => (
                              <th key={item.value} className="py-2">{item.label}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recap.perDate.map((row) => (
                            <tr key={row.date}>
                              <td className="py-2 font-medium">{formatDisplayDate(row.date)}</td>
                              <td className="py-2 tabular-nums">{row.filled} peserta</td>
                              <td className="py-2 tabular-nums">{row.empty} peserta</td>
                              {recap.perStatus.map((item) => (
                                <td key={item.value} className="py-2 tabular-nums">{row.counts[item.value] ?? 0}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Per kelompok</h3>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left text-sm">
                        <thead className="text-xs uppercase text-slate-500">
                          <tr>
                            <th className="py-2">Kelompok</th>
                            <th className="py-2">Peserta</th>
                            <th className="py-2">Terisi</th>
                            <th className="py-2">Belum</th>
                            {recap.perStatus.map((item) => (
                              <th key={item.value} className="py-2">{item.label}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recap.perGroup.map((group) => (
                            <tr key={group.key}>
                              <td className="py-2 font-medium">{groupDisplayLabel(group.name)}</td>
                              <td className="py-2 tabular-nums">{group.participantCount} peserta</td>
                              <td className="py-2 tabular-nums">{group.filled}</td>
                              <td className="py-2 tabular-nums">{group.empty}</td>
                              {recap.perStatus.map((item) => (
                                <td key={item.value} className="py-2 tabular-nums">{group.counts[item.value] ?? 0}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Detail peserta × tanggal</h3>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="text-xs uppercase text-slate-500">
                          <tr>
                            <th className="py-2">No. peserta</th>
                            <th className="py-2">Nama</th>
                            <th className="py-2">Asal</th>
                            <th className="py-2">Kelompok</th>
                            {recap.dates.map((day) => (
                              <th key={day} className="py-2" title={formatDisplayDate(day)}>
                                {day.slice(8, 10)}/{day.slice(5, 7)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recap.participantInfos.map((participant) => (
                            <tr key={participant.id}>
                              <td className="py-2 font-mono text-xs font-semibold">{participant.participantNumber}</td>
                              <td className="py-2 font-medium">{participant.name}</td>
                              <td className="py-2">{participant.origin || '–'}</td>
                              <td className="py-2">{groupDisplayLabel(participant.groupName)}</td>
                              {recap.dates.map((day) => {
                                const value = recap.statusByParticipantDate.get(participant.id)?.get(day) ?? '';
                                return (
                                  <td key={day} className="py-2">
                                    {value ? activityStatusLabel(recap, value) : <span className="text-slate-300">–</span>}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Kolom tambahan per peserta ada di sheet “Detail per Tanggal” pada file Excel.
                    </p>
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      <Modal title="Atur format presensi kegiatan" open={configOpen} onClose={() => setConfigOpen(false)}>
        {activity && (
          <form onSubmit={saveConfig} className="space-y-4">
            <div>
              <p className="text-sm font-bold text-slate-800">Status kehadiran</p>
              <p className="text-xs text-slate-500">Hapus atau tambah status sesuai kebutuhan kegiatan.</p>
              <div className="mt-2 space-y-2">
                {configStatuses.map((status, index) => (
                  <div key={status.value} className="flex items-center gap-2">
                    <TextInput
                      value={status.label}
                      aria-label={`Label status ${index + 1}`}
                      onChange={(event) => {
                        const next = [...configStatuses];
                        next[index] = { ...status, label: event.target.value };
                        setConfigDraft({ ...configDraft, statuses: next });
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`Hapus status ${status.label}`}
                      className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                      onClick={() =>
                        setConfigDraft({ ...configDraft, statuses: configStatuses.filter((item) => item.value !== status.value) })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <TextInput
                    value={newStatusLabel}
                    onChange={(event) => setNewStatusLabel(event.target.value)}
                    placeholder="Status baru, mis. Menginap"
                    aria-label="Label status baru"
                  />
                  <Button type="button" variant="secondary" onClick={addStatus} disabled={!newStatusLabel.trim()}>
                    <Plus className="h-4 w-4" /> Tambah
                  </Button>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-sm font-bold text-slate-800">Kolom tambahan</p>
              <p className="text-xs text-slate-500">Isi bebas per peserta, mis. kelengkapan, kondisi, atau catatan.</p>
              <div className="mt-2 space-y-2">
                {configFields.map((field, index) => (
                  <div key={field.id} className="rounded-xl border border-slate-200 p-2">
                    <div className="flex items-center gap-2">
                      <TextInput
                        value={field.label}
                        aria-label={`Label kolom ${index + 1}`}
                        onChange={(event) => {
                          const next = [...configFields];
                          next[index] = { ...field, label: event.target.value };
                          setConfigDraft({ ...configDraft, fields: next });
                        }}
                      />
                      <SelectInput
                        value={field.type}
                        aria-label={`Tipe kolom ${field.label}`}
                        className="max-w-32"
                        onChange={(event) => {
                          const next = [...configFields];
                          next[index] = { ...field, type: event.target.value as 'text' | 'number' | 'select' };
                          setConfigDraft({ ...configDraft, fields: next });
                        }}
                      >
                        <option value="text">Teks</option>
                        <option value="number">Angka</option>
                        <option value="select">Pilihan</option>
                      </SelectInput>
                      <button
                        type="button"
                        aria-label={`Hapus kolom ${field.label}`}
                        className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                        onClick={() => setConfigDraft({ ...configDraft, fields: configFields.filter((item) => item.id !== field.id) })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {field.type === 'select' && (
                      <TextInput
                        className="mt-2"
                        value={(field.options ?? []).join(', ')}
                        placeholder="Pilihan dipisah koma, mis. Sehat, Sakit"
                        aria-label={`Pilihan kolom ${field.label}`}
                        onChange={(event) => {
                          const next = [...configFields];
                          next[index] = {
                            ...field,
                            options: event.target.value.split(',').map((option) => option.trim()).filter(Boolean)
                          };
                          setConfigDraft({ ...configDraft, fields: next });
                        }}
                      />
                    )}
                  </div>
                ))}
                <Button type="button" variant="secondary" onClick={addField}>
                  <Plus className="h-4 w-4" /> Tambah kolom
                </Button>
              </div>
            </div>

            <Field label="Format tampilan">
              <SelectInput
                value={layout}
                onChange={(event) => setConfigDraft({ ...configDraft, layout: event.target.value as 'ringkas' | 'detail' })}
              >
                <option value="ringkas">Ringkas (tabel)</option>
                <option value="detail">Detail (kartu per peserta)</option>
              </SelectInput>
            </Field>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setConfigOpen(false)}>Batal</Button>
              <Button type="submit" disabled={configBusy}>{configBusy ? 'Menyimpan…' : 'Simpan format'}</Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}

function StatusSelect({
  value,
  options,
  onChange
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <SelectInput value={value} onChange={(event) => onChange(event.target.value)} className="max-w-36">
      <option value="">– Belum –</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </SelectInput>
  );
}

function FieldInput({
  field,
  value,
  onChange
}: {
  field: { id: string; label: string; type: 'text' | 'number' | 'select'; options?: string[] };
  value: string;
  onChange: (value: string) => void;
}) {
  if (field.type === 'select') {
    return (
      <SelectInput value={value} onChange={(event) => onChange(event.target.value)} aria-label={field.label}>
        <option value="">–</option>
        {(field.options ?? []).map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </SelectInput>
    );
  }
  return (
    <TextInput
      type={field.type === 'number' ? 'number' : 'text'}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={field.label}
      placeholder={field.label}
      className="max-w-40"
    />
  );
}

function FieldsInputs({
  fields,
  values,
  onChange
}: {
  fields: Array<{ id: string; label: string; type: 'text' | 'number' | 'select'; options?: string[] }>;
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
}) {
  if (fields.length === 0) return null;
  return (
    <div className="mt-2 grid gap-2">
      {fields.map((field) => (
        <label key={field.id} className="grid gap-1 text-xs text-slate-500">
          {field.label}
          <FieldInput field={field} value={values[field.id] ?? ''} onChange={(value) => onChange({ ...values, [field.id]: value })} />
        </label>
      ))}
    </div>
  );
}
