import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, IdCard, ListChecks, Plus, Printer, QrCode, Trash2, Users } from 'lucide-react';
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
  TextInput
} from '../../components/ui';
import { ActivityAttendanceSheet } from '../../components/ActivityAttendanceSheet';
import { ExamCardSheet } from '../../components/ExamCardSheet';
import { QrScanner } from '../../components/QrScanner';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../hooks/useAuth';
import {
  addActivityParticipant,
  createActivity,
  deleteActivity,
  deleteActivityParticipant,
  generateActivityParticipants,
  getActivities,
  getActivityAttendance,
  getActivityParticipants,
  getAcademicYears,
  getClasses,
  getSchoolSettings,
  getStudents,
  saveActivityAttendance,
  updateActivity,
  updateActivityParticipant
} from '../../lib/api';
import { schoolLogoUrl, studentPhotoUrl } from '../../lib/school';
import { errorMessage } from '../../lib/supabase';
import { todayInJakarta } from '../../lib/time';
import type {
  Activity,
  ActivityAttendance,
  ActivityAttendanceStatus,
  ActivityKind,
  ActivityParticipant,
  Student
} from '../../lib/types';

type Tab = 'kegiatan' | 'peserta' | 'presensi' | 'cetak';

const ACTIVITY_KINDS: Array<{ value: ActivityKind; label: string }> = [
  { value: 'mpls', label: 'MPLS' },
  { value: 'ldks', label: 'LDKS' },
  { value: 'pramuka', label: 'Pramuka' },
  { value: 'ramadhan', label: 'Pondok Ramadhan' },
  { value: 'lomba', label: 'Lomba' },
  { value: 'class_meeting', label: 'Class Meeting' },
  { value: 'lainnya', label: 'Lainnya' }
];

const STATUS_OPTIONS: Array<{ value: ActivityAttendanceStatus; label: string }> = [
  { value: 'present', label: 'Hadir' },
  { value: 'late', label: 'Terlambat' },
  { value: 'absent', label: 'Tidak hadir' },
  { value: 'sick', label: 'Sakit' },
  { value: 'excused', label: 'Izin' }
];

const TABS: Array<{ id: Tab; label: string; icon: typeof CalendarDays }> = [
  { id: 'kegiatan', label: 'Kegiatan', icon: CalendarDays },
  { id: 'peserta', label: 'Peserta', icon: Users },
  { id: 'presensi', label: 'Presensi', icon: ListChecks },
  { id: 'cetak', label: 'Cetak', icon: Printer }
];

interface ActivityForm {
  id: string | null;
  name: string;
  code: string;
  kind: ActivityKind;
  academic_year_id: string;
  start_date: string;
  end_date: string;
  location: string;
  description: string;
}

export function ActivitiesPage() {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [activities, years, students, classes, settings] = await Promise.all([
      getActivities(),
      getAcademicYears(),
      getStudents(),
      getClasses(),
      getSchoolSettings()
    ]);
    return {
      activities,
      years,
      students,
      classes,
      schoolName: settings?.school_name ?? '',
      logoUrl: schoolLogoUrl(settings?.logo_path ?? null, settings?.updated_at)
    };
  }, []);

  const [selectedId, setSelectedId] = useState('');
  const activity = data?.activities.find((item) => item.id === selectedId) ?? null;
  const [tab, setTab] = useState<Tab>('kegiatan');

  const [participants, setParticipants] = useState<ActivityParticipant[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!activity) {
      setParticipants([]);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);
    getActivityParticipants(activity.id)
      .then((rows) => {
        if (!cancelled) setParticipants(rows);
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
  }, [activity, tick]);

  const studentById = useMemo(() => {
    const map = new Map<string, Student>();
    data?.students.forEach((student) => map.set(student.id, student));
    return map;
  }, [data?.students]);

  const className = (studentId: string | null): string => {
    if (!studentId) return '';
    const student = studentById.get(studentId);
    return data?.classes.find((kelas) => kelas.id === student?.class_id)?.name ?? '';
  };

  const participantName = (item: ActivityParticipant): string =>
    item.student_id ? studentById.get(item.student_id)?.full_name ?? 'Siswa' : item.external_name ?? 'Peserta';
  const participantOrigin = (item: ActivityParticipant): string =>
    item.student_id ? className(item.student_id) : item.external_origin;

  // ------------------------------------------------------------------
  // Form kegiatan
  // ------------------------------------------------------------------
  const [form, setForm] = useState<ActivityForm | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openForm = (item?: Activity) => {
    setFormError(null);
    setForm(
      item
        ? {
            id: item.id,
            name: item.name,
            code: item.code,
            kind: item.kind,
            academic_year_id: item.academic_year_id,
            start_date: item.start_date ?? '',
            end_date: item.end_date ?? '',
            location: item.location,
            description: item.description
          }
        : {
            id: null,
            name: '',
            code: 'KGT',
            kind: 'lainnya',
            academic_year_id: data?.years.find((year) => year.is_active)?.id ?? '',
            start_date: '',
            end_date: '',
            location: '',
            description: ''
          }
    );
  };

  const saveActivity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    const code = form.code.trim().toUpperCase();
    if (form.name.trim().length < 3) {
      setFormError('Nama kegiatan minimal 3 karakter.');
      return;
    }
    if (!/^[A-Z0-9]{2,10}$/.test(code)) {
      setFormError('Kode kegiatan 2–10 karakter, hanya huruf dan angka (mis. MPLS).');
      return;
    }
    if (!form.academic_year_id) {
      setFormError('Tahun pelajaran wajib dipilih.');
      return;
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setFormError('Tanggal selesai tidak boleh sebelum tanggal mulai.');
      return;
    }
    setFormBusy(true);
    setFormError(null);
    const payload = {
      name: form.name.trim(),
      code,
      kind: form.kind,
      academic_year_id: form.academic_year_id,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      location: form.location.trim(),
      description: form.description.trim()
    };
    try {
      if (form.id) {
        await updateActivity(form.id, payload);
      } else {
        await createActivity(payload);
      }
      setForm(null);
      reload();
    } catch (caught) {
      setFormError(errorMessage(caught));
    } finally {
      setFormBusy(false);
    }
  };

  const removeActivity = async (item: Activity) => {
    if (!window.confirm(`Hapus kegiatan "${item.name}"? Peserta dan presensinya juga terhapus.`)) return;
    try {
      await deleteActivity(item.id);
      if (selectedId === item.id) setSelectedId('');
      reload();
    } catch (caught) {
      window.alert(errorMessage(caught));
    }
  };

  // ------------------------------------------------------------------
  // Peserta
  // ------------------------------------------------------------------
  const [participantBusy, setParticipantBusy] = useState(false);
  const [externalForm, setExternalForm] = useState<{ name: string; origin: string; group: string } | null>(null);
  const [externalError, setExternalError] = useState<string | null>(null);

  const generateParticipants = async () => {
    if (!activity) return;
    setParticipantBusy(true);
    try {
      const added = await generateActivityParticipants(activity.id);
      window.alert(added > 0 ? `${added} peserta ditambahkan.` : 'Tidak ada peserta baru (semua siswa aktif sudah terdaftar).');
      setTick((value) => value + 1);
    } catch (caught) {
      window.alert(errorMessage(caught));
    } finally {
      setParticipantBusy(false);
    }
  };

  const saveExternal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activity || !externalForm) return;
    if (externalForm.name.trim().length < 2) {
      setExternalError('Nama peserta minimal 2 karakter.');
      return;
    }
    setParticipantBusy(true);
    setExternalError(null);
    try {
      await addActivityParticipant({
        activityId: activity.id,
        externalName: externalForm.name.trim(),
        externalOrigin: externalForm.origin.trim(),
        group: externalForm.group.trim()
      });
      setExternalForm(null);
      setTick((value) => value + 1);
    } catch (caught) {
      setExternalError(errorMessage(caught));
    } finally {
      setParticipantBusy(false);
    }
  };

  const saveGroup = async (item: ActivityParticipant, groupName: string) => {
    if (item.group_name === groupName) return;
    try {
      await updateActivityParticipant(item.id, { group_name: groupName });
      setTick((value) => value + 1);
    } catch (caught) {
      window.alert(errorMessage(caught));
    }
  };

  const removeParticipant = async (item: ActivityParticipant) => {
    if (!window.confirm('Hapus peserta ini dari kegiatan?')) return;
    try {
      await deleteActivityParticipant(item.id);
      setTick((value) => value + 1);
    } catch (caught) {
      window.alert(errorMessage(caught));
    }
  };

  // ------------------------------------------------------------------
  // Presensi
  // ------------------------------------------------------------------
  const [attendanceDate, setAttendanceDate] = useState(todayInJakarta());
  const [attendance, setAttendance] = useState<ActivityAttendance[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [attendanceTick, setAttendanceTick] = useState(0);

  useEffect(() => {
    if (!activity) {
      setAttendance([]);
      return;
    }
    let cancelled = false;
    setAttendanceLoading(true);
    getActivityAttendance(activity.id, attendanceDate)
      .then((rows) => {
        if (!cancelled) setAttendance(rows);
      })
      .catch((caught) => {
        if (!cancelled) setDetailError(errorMessage(caught));
      })
      .finally(() => {
        if (!cancelled) setAttendanceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activity, attendanceDate, attendanceTick]);

  const attendanceByParticipant = useMemo(() => {
    const map = new Map<string, ActivityAttendance>();
    attendance.forEach((row) => map.set(row.participant_id, row));
    return map;
  }, [attendance]);

  const setStatus = async (participant: ActivityParticipant, status: ActivityAttendanceStatus) => {
    if (!activity) return;
    try {
      await saveActivityAttendance({
        activityId: activity.id,
        participantId: participant.id,
        date: attendanceDate,
        status,
        recordedBy: profile?.id ?? null
      });
      setAttendanceTick((value) => value + 1);
    } catch (caught) {
      window.alert(errorMessage(caught));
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
    try {
      await saveActivityAttendance({
        activityId: activity.id,
        participantId: participant.id,
        date: attendanceDate,
        status: 'present',
        recordedBy: profile?.id ?? null
      });
      setScanMessage(`Hadir: ${participantName(participant)} (${participant.participant_number}).`);
      setAttendanceTick((value) => value + 1);
    } catch (caught) {
      setScanMessage(errorMessage(caught));
    }
  };

  const attendanceSummary = useMemo(() => {
    const counts: Record<string, number> = { present: 0, late: 0, absent: 0, sick: 0, excused: 0, none: 0 };
    participants.forEach((item) => {
      const status = attendanceByParticipant.get(item.id)?.status;
      if (status) counts[status] = (counts[status] ?? 0) + 1;
      else counts.none += 1;
    });
    return counts;
  }, [participants, attendanceByParticipant]);

  // ------------------------------------------------------------------
  // Cetak
  // ------------------------------------------------------------------
  const [printMode, setPrintMode] = useState<'none' | 'cards' | 'attendance'>('none');
  const [groupFilter, setGroupFilter] = useState('');

  useEffect(() => {
    const clear = () => setPrintMode('none');
    window.addEventListener('afterprint', clear);
    return () => window.removeEventListener('afterprint', clear);
  }, []);

  const printNow = (mode: 'cards' | 'attendance') => {
    setPrintMode(mode);
    window.setTimeout(() => window.print(), 120);
  };

  const groups = useMemo(
    () => Array.from(new Set(participants.map((item) => item.group_name).filter(Boolean))).sort(),
    [participants]
  );

  const filteredParticipants = groupFilter
    ? participants.filter((item) => item.group_name === groupFilter)
    : participants;

  const cardItems = filteredParticipants.map((item) => ({
    participantNumber: item.participant_number,
    fullName: participantName(item),
    className: participantOrigin(item) || '–',
    photoUrl: item.student_id ? studentPhotoUrl(studentById.get(item.student_id)?.photo_path ?? null) : null
  }));

  const attendanceRows = filteredParticipants.map((item) => ({
    participantNumber: item.participant_number,
    fullName: participantName(item),
    origin: participantOrigin(item),
    status: attendanceByParticipant.get(item.id)?.status
  }));

  const detail = activity && (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-800">{activity.name}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <Badge tone="info">{ACTIVITY_KINDS.find((kind) => kind.value === activity.kind)?.label ?? activity.kind}</Badge>
            <span>kode {activity.code}</span>
            <span>· {data?.years.find((year) => year.id === activity.academic_year_id)?.name ?? '–'}</span>
            {activity.start_date && (
              <span>· {activity.start_date} s.d. {activity.end_date ?? '–'}</span>
            )}
            {activity.location && <span>· {activity.location}</span>}
          </p>
        </div>
        <Button variant="secondary" onClick={() => openForm(activity)}>Ubah kegiatan</Button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                tab === item.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" /> {item.label}
            </button>
          );
        })}
      </div>
      <ErrorBanner message={detailError} />
      {detailLoading && <LoadingState label="Memuat data kegiatan…" />}
    </Card>
  );

  return (
    <>
      <PageHeader
        title="Kegiatan Sekolah"
        subtitle="MPLS, LDKS, Pramuka, Pondok Ramadhan, lomba, class meeting: peserta, kelompok, presensi QR, kartu, dan daftar hadir."
        action={<Button onClick={() => openForm()}><Plus className="h-4 w-4" /> Buat kegiatan</Button>}
      />
      <ErrorBanner message={error} />
      {loading && <LoadingState />}
      {!loading && data && (
        <div className="space-y-4">
          {data.activities.length === 0 ? (
            <Card>
              <EmptyState title="Belum ada kegiatan" description="Buat kegiatan pertama untuk mulai menambah peserta." />
            </Card>
          ) : (
            <Card>
              <Field label="Pilih kegiatan">
                <SelectInput value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
                  <option value="">– Pilih kegiatan –</option>
                  {data.activities.map((item) => (
                    <option key={item.id} value={item.id}>{item.name} ({item.code})</option>
                  ))}
                </SelectInput>
              </Field>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2">Nama</th>
                      <th className="py-2">Jenis</th>
                      <th className="py-2">Tanggal</th>
                      <th className="py-2">Tahun</th>
                      <th className="py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.activities.map((item) => (
                      <tr key={item.id} className={item.id === selectedId ? 'bg-brand-50/50' : ''}>
                        <td className="py-2 font-medium">{item.name}</td>
                        <td className="py-2">{ACTIVITY_KINDS.find((kind) => kind.value === item.kind)?.label ?? item.kind}</td>
                        <td className="py-2 text-slate-500">{item.start_date ?? '–'}</td>
                        <td className="py-2 text-slate-500">
                          {data.years.find((year) => year.id === item.academic_year_id)?.name ?? '–'}
                        </td>
                        <td className="py-2 text-right">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                              onClick={() => setSelectedId(item.id)}
                            >
                              Buka
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${item.name}`}
                              className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                              onClick={() => removeActivity(item)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {detail}

          {activity && tab === 'peserta' && (
            <Card>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Peserta ({participants.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={generateParticipants} disabled={participantBusy}>
                    <Users className="h-4 w-4" /> Tambah siswa aktif
                  </Button>
                  <Button variant="secondary" onClick={() => { setExternalError(null); setExternalForm({ name: '', origin: '', group: '' }); }}>
                    <Plus className="h-4 w-4" /> Peserta eksternal
                  </Button>
                </div>
              </div>
              {participants.length === 0 ? (
                <EmptyState title="Belum ada peserta" description="Tambahkan siswa aktif atau peserta eksternal." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2">No. peserta</th>
                        <th className="py-2">Nama</th>
                        <th className="py-2">Asal</th>
                        <th className="py-2">Kelompok</th>
                        <th className="py-2 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {participants.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 font-mono text-xs font-semibold">{item.participant_number}</td>
                          <td className="py-2 font-medium">{participantName(item)}</td>
                          <td className="py-2">{participantOrigin(item) || '–'}</td>
                          <td className="py-2">
                            <TextInput
                              defaultValue={item.group_name}
                              placeholder="Kelompok"
                              className="max-w-32"
                              onBlur={(event) => saveGroup(item, event.target.value.trim())}
                            />
                          </td>
                          <td className="py-2 text-right">
                            <button type="button" aria-label="Hapus peserta" className="rounded-lg p-2 text-rose-500 hover:bg-rose-50" onClick={() => removeParticipant(item)}>
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {activity && tab === 'presensi' && (
            <Card>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <Field label="Tanggal presensi">
                  <TextInput type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} />
                </Field>
                <Button variant={scanning ? 'secondary' : 'primary'} onClick={() => { setScanMessage(null); setScanning((value) => !value); }}>
                  <QrCode className="h-4 w-4" /> {scanning ? 'Tutup kamera' : 'Pindai QR peserta'}
                </Button>
              </div>
              {scanning && (
                <div className="mb-3 overflow-hidden rounded-2xl border border-slate-200">
                  <QrScanner onPayload={handleScan} disabled={!scanning} />
                </div>
              )}
              {scanMessage && (
                <p className={`mb-3 rounded-xl px-3 py-2 text-sm ${scanMessage.startsWith('Hadir') ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
                  {scanMessage}
                </p>
              )}
              <div className="mb-3 flex flex-wrap gap-2 text-xs">
                {[
                  ['Hadir', attendanceSummary.present],
                  ['Terlambat', attendanceSummary.late],
                  ['Tidak hadir', attendanceSummary.absent],
                  ['Sakit', attendanceSummary.sick],
                  ['Izin', attendanceSummary.excused],
                  ['Belum tercatat', attendanceSummary.none]
                ].map(([label, value]) => (
                  <Badge key={label as string} tone={label === 'Belum tercatat' ? 'neutral' : 'info'}>
                    {label}: {value}
                  </Badge>
                ))}
              </div>
              {attendanceLoading ? (
                <LoadingState label="Memuat presensi…" />
              ) : participants.length === 0 ? (
                <EmptyState title="Belum ada peserta" description="Tambahkan peserta terlebih dahulu." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2">No. peserta</th>
                        <th className="py-2">Nama</th>
                        <th className="py-2">Asal</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {participants.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 font-mono text-xs font-semibold">{item.participant_number}</td>
                          <td className="py-2 font-medium">{participantName(item)}</td>
                          <td className="py-2">{participantOrigin(item) || '–'}</td>
                          <td className="py-2">
                            <SelectInput
                              value={attendanceByParticipant.get(item.id)?.status ?? ''}
                              onChange={(event) => {
                                const value = event.target.value;
                                if (value) setStatus(item, value as ActivityAttendanceStatus);
                              }}
                              className="max-w-36"
                            >
                              <option value="">– Belum –</option>
                              {STATUS_OPTIONS.map((status) => (
                                <option key={status.value} value={status.value}>{status.label}</option>
                              ))}
                            </SelectInput>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {activity && tab === 'cetak' && (
            <Card>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Cetak</h2>
              <Field label="Filter kelompok (opsional)">
                <SelectInput value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)}>
                  <option value="">Semua kelompok</option>
                  {groups.map((group) => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </SelectInput>
              </Field>
              <p className="mt-2 text-xs text-slate-500">{filteredParticipants.length} peserta terpilih.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <IdCard className="h-4 w-4" /> Kartu peserta
                  </p>
                  <Button className="w-full" disabled={cardItems.length === 0} onClick={() => printNow('cards')}>
                    <Printer className="h-4 w-4" /> Cetak kartu
                  </Button>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <ListChecks className="h-4 w-4" /> Daftar hadir
                  </p>
                  <Button className="w-full" disabled={filteredParticipants.length === 0} onClick={() => printNow('attendance')}>
                    <Printer className="h-4 w-4" /> Cetak daftar hadir {attendanceDate}
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      <Modal title={form?.id ? 'Ubah kegiatan' : 'Buat kegiatan'} open={form !== null} onClose={() => setForm(null)}>
        {form && (
          <form onSubmit={saveActivity} className="space-y-3">
            <Field label="Nama kegiatan">
              <TextInput value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Contoh: MPLS 2026" autoFocus />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Kode (nomor peserta)">
                <TextInput value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="MPLS" maxLength={10} />
              </Field>
              <Field label="Jenis">
                <SelectInput value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as ActivityKind })}>
                  {ACTIVITY_KINDS.map((kind) => (
                    <option key={kind.value} value={kind.value}>{kind.label}</option>
                  ))}
                </SelectInput>
              </Field>
            </div>
            <Field label="Tahun pelajaran">
              <SelectInput value={form.academic_year_id} onChange={(event) => setForm({ ...form, academic_year_id: event.target.value })}>
                {data?.years.map((year) => (
                  <option key={year.id} value={year.id}>{year.name} · Sem {year.semester}</option>
                ))}
              </SelectInput>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mulai (opsional)">
                <TextInput type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} />
              </Field>
              <Field label="Selesai (opsional)">
                <TextInput type="date" value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} />
              </Field>
            </div>
            <Field label="Tempat (opsional)">
              <TextInput value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="Contoh: Aula sekolah" />
            </Field>
            <Field label="Keterangan (opsional)">
              <TextInput value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Catatan singkat kegiatan" />
            </Field>
            {formError && <p className="text-sm text-rose-600">{formError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setForm(null)}>Batal</Button>
              <Button type="submit" disabled={formBusy}>{formBusy ? 'Menyimpan…' : 'Simpan'}</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal title="Tambah peserta eksternal" open={externalForm !== null} onClose={() => setExternalForm(null)}>
        {externalForm && (
          <form onSubmit={saveExternal} className="space-y-3">
            <Field label="Nama peserta">
              <TextInput value={externalForm.name} onChange={(event) => setExternalForm({ ...externalForm, name: event.target.value })} autoFocus />
            </Field>
            <Field label="Asal (sekolah/instansi, opsional)">
              <TextInput value={externalForm.origin} onChange={(event) => setExternalForm({ ...externalForm, origin: event.target.value })} />
            </Field>
            <Field label="Kelompok (opsional)">
              <TextInput value={externalForm.group} onChange={(event) => setExternalForm({ ...externalForm, group: event.target.value })} />
            </Field>
            {externalError && <p className="text-sm text-rose-600">{externalError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setExternalForm(null)}>Batal</Button>
              <Button type="submit" disabled={participantBusy}>{participantBusy ? 'Menyimpan…' : 'Tambah'}</Button>
            </div>
          </form>
        )}
      </Modal>

      <ExamCardSheet
        open={printMode === 'cards'}
        schoolName={data?.schoolName ?? ''}
        examName={activity?.name ?? ''}
        logoUrl={data?.logoUrl ?? null}
        items={cardItems}
      />

      <ActivityAttendanceSheet
        open={printMode === 'attendance'}
        schoolName={data?.schoolName ?? ''}
        activityName={activity?.name ?? ''}
        date={attendanceDate}
        location={activity?.location ?? ''}
        rows={attendanceRows}
        withStatus
      />
    </>
  );
}
