import { describe, expect, it } from 'vitest';
import {
  affectedSubjectIds,
  agendaOverlaps,
  agendaTimeLabel,
  groupAgendaByDate,
  timeToMinutes
} from '../lib/activityAgenda';

const agenda = (id: string, date: string, start: string, end: string, subject: string | null = null) => ({
  id,
  agenda_date: date,
  start_time: start,
  end_time: end,
  title: id,
  subject_id: subject
});

describe('agenda kegiatan', () => {
  it('membaca jam dan label rentang waktu', () => {
    expect(timeToMinutes('08:30')).toBe(510);
    expect(timeToMinutes('8:05')).toBe(485);
    expect(timeToMinutes('')).toBeNull();
    expect(timeToMinutes('24:00')).toBeNull();
    expect(agendaTimeLabel({ start_time: '08:00', end_time: '10:00' })).toBe('08:00 – 10:00');
    expect(agendaTimeLabel({ start_time: '08:00', end_time: '' })).toBe('08:00');
    expect(agendaTimeLabel({ start_time: '', end_time: '' })).toBe('Waktu belum diisi');
  });

  it('mengelompokkan per tanggal dan mengurutkan jam', () => {
    const sections = groupAgendaByDate([
      agenda('b', '2026-12-18', '10:00', '11:00'),
      agenda('a', '2026-12-18', '08:00', '09:00'),
      agenda('c', '2026-12-17', '13:00', '14:00')
    ]);
    expect(sections.map((s) => s.date)).toEqual(['2026-12-17', '2026-12-18']);
    expect(sections[1].items.map((i) => i.id)).toEqual(['a', 'b']);
  });

  it('mendeteksi agenda yang bertabrakan pada tanggal sama', () => {
    const overlaps = agendaOverlaps([
      agenda('a', '2026-12-18', '08:00', '10:00'),
      agenda('b', '2026-12-18', '09:00', '11:00'),
      agenda('c', '2026-12-18', '10:00', '12:00'),
      agenda('d', '2026-12-17', '08:00', '10:00')
    ]);
    expect(overlaps.map(([x, y]) => [x.id, y.id])).toEqual([
      ['a', 'b'],
      ['b', 'c']
    ]);
  });

  it('menghitung mata pelajaran terdampak secara unik', () => {
    expect(
      affectedSubjectIds([
        agenda('a', '2026-12-18', '08:00', '09:00', 'mtk'),
        agenda('b', '2026-12-18', '09:00', '10:00', 'mtk'),
        agenda('c', '2026-12-18', '10:00', '11:00', 'ipa'),
        agenda('d', '2026-12-18', '11:00', '12:00')
      ])
    ).toEqual(['mtk', 'ipa']);
  });
});
