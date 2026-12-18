/** Perhitungan jadwal agenda kegiatan: pengelompokan tanggal, tabrakan waktu, mapel terdampak. */

export interface AgendaLike {
  id: string;
  agenda_date: string;
  start_time: string;
  end_time: string;
  title: string;
  pic?: string;
  subject_id: string | null;
}

/** Menit sejak tengah malam dari "HH:MM"; null bila kosong atau tidak sah. */
export function timeToMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function agendaTimeLabel(item: Pick<AgendaLike, 'start_time' | 'end_time'>): string {
  const start = item.start_time.trim();
  const end = item.end_time.trim();
  if (start && end) return `${start} – ${end}`;
  return start || end || 'Waktu belum diisi';
}

/** Kelompok per tanggal, urut tanggal lalu jam mulai. */
export function groupAgendaByDate<T extends AgendaLike>(
  items: readonly T[]
): Array<{ date: string; items: T[] }> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const list = map.get(item.agenda_date) ?? [];
    list.push(item);
    map.set(item.agenda_date, list);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, list]) => ({
      date,
      items: [...list].sort((a, b) =>
        (a.start_time || '99:99').localeCompare(b.start_time || '99:99')
      )
    }));
}

/** Pasangan agenda yang jamnya bertumpuk pada tanggal yang sama. */
export function agendaOverlaps<T extends AgendaLike>(items: readonly T[]): Array<[T, T]> {
  const result: Array<[T, T]> = [];
  for (const section of groupAgendaByDate(items)) {
    for (let i = 0; i < section.items.length; i += 1) {
      for (let j = i + 1; j < section.items.length; j += 1) {
        const a = section.items[i];
        const b = section.items[j];
        const aStart = timeToMinutes(a.start_time);
        const bStart = timeToMinutes(b.start_time);
        if (aStart === null || bStart === null) continue;
        const aEnd = timeToMinutes(a.end_time) ?? aStart;
        const bEnd = timeToMinutes(b.end_time) ?? bStart;
        if ((aStart < bEnd && bStart < aEnd) || aStart === bStart) result.push([a, b]);
      }
    }
  }
  return result;
}

/** ID mata pelajaran yang terdampak (unik). */
export function affectedSubjectIds(items: readonly AgendaLike[]): string[] {
  return [
    ...new Set(
      items.map((item) => item.subject_id).filter((id): id is string => Boolean(id))
    )
  ];
}
