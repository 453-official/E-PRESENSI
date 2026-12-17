import { describe, expect, it } from 'vitest';
import { NO_GROUP_KEY, groupActivityParticipants, groupCodesByStudentGroup, groupDisplayLabel, resolveStudentGroup } from '../lib/groups';
import type { ActivityParticipant, QrCodeRow, StudentGroupMemberRow, StudentGroupRow } from '../lib/types';

const participant = (id: string, groupName: string): ActivityParticipant =>
  ({
    id,
    activity_id: 'act-1',
    student_id: null,
    external_name: id,
    external_origin: '',
    participant_number: id,
    group_name: groupName,
    created_at: ''
  }) as ActivityParticipant;

const code = (id: string, studentId: string): QrCodeRow =>
  ({ id, student_id: studentId, issued_at: '', is_active: true }) as QrCodeRow;

const group = (id: string, name: string): StudentGroupRow =>
  ({ id, name, description: '', created_at: '' }) as StudentGroupRow;

const member = (groupId: string, studentId: string): StudentGroupMemberRow =>
  ({ id: `${groupId}-${studentId}`, group_id: groupId, student_id: studentId, created_at: '' }) as StudentGroupMemberRow;

describe('kelompok kegiatan & kelompok siswa', () => {
  it('peserta kegiatan dikelompokkan per nama, tanpa kelompok terakhir', () => {
    const sections = groupActivityParticipants([
      participant('p1', 'Regu 2'),
      participant('p2', ''),
      participant('p3', 'Regu 1'),
      participant('p4', ' Regu 1 '),
      participant('p5', 'Regu 2')
    ]);
    expect(sections.map((s) => s.name)).toEqual(['Regu 1', 'Regu 2', '']);
    expect(sections[0].items.map((i) => i.id)).toEqual(['p3', 'p4']);
    expect(sections[1].items.map((i) => i.id)).toEqual(['p1', 'p5']);
    expect(sections[2].key).toBe(NO_GROUP_KEY);
    expect(sections[2].items.map((i) => i.id)).toEqual(['p2']);
  });

  it('urutan kelompok memakai angka alami (Kelompok 2 sebelum Kelompok 10)', () => {
    const sections = groupActivityParticipants([
      participant('p1', 'Kelompok 10'),
      participant('p2', 'Kelompok 2'),
      participant('p3', 'Kelompok 1')
    ]);
    expect(sections.map((s) => s.name)).toEqual(['Kelompok 1', 'Kelompok 2', 'Kelompok 10']);
  });

  it('label kelompok tidak menggandakan kata Kelompok', () => {
    expect(groupDisplayLabel('Kelompok 1 Putra')).toBe('Kelompok 1 Putra');
    expect(groupDisplayLabel('Regu Elang')).toBe('Kelompok Regu Elang');
    expect(groupDisplayLabel('   ')).toBe('Tanpa kelompok');
  });

  it('tanpa peserta tidak menghasilkan seksi', () => {
    expect(groupActivityParticipants([])).toEqual([]);
    expect(groupCodesByStudentGroup([], [group('g1', 'OSIS')], [])).toEqual([]);
  });

  it('kode siswa dikelompokkan per kelompok siswa, anggota ganda tampil di kedua kelompok', () => {
    const sections = groupCodesByStudentGroup(
      [code('c1', 's1'), code('c2', 's2'), code('c3', 's3'), code('c4', 's4')],
      [group('g2', 'Paskibra'), group('g1', 'OSIS'), group('g3', 'Kosong')],
      [member('g1', 's1'), member('g1', 's2'), member('g2', 's2'), member('g2', 's3')]
    );
    expect(sections.map((s) => s.name)).toEqual(['OSIS', 'Paskibra', '']);
    expect(sections[0].items.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(sections[1].items.map((c) => c.id)).toEqual(['c2', 'c3']);
    expect(sections[2].items.map((c) => c.id)).toEqual(['c4']);
    expect(sections[2].key).toBe(NO_GROUP_KEY);
  });
});

describe('resolveStudentGroup untuk variabel {group}', () => {
  const groups = [group('g1', 'OSIS'), group('g2', 'Paskibra')];
  const members = [member('g1', 's1'), member('g1', 's2'), member('g2', 's2')];

  it('memakai kelompok aktif bila siswa anggota, selain itu kelompok pertama', () => {
    expect(resolveStudentGroup('s2', groups, members, 'g2')).toMatchObject({ id: 'g2', name: 'Paskibra', memberCount: 1 });
    expect(resolveStudentGroup('s2', groups, members, null)).toMatchObject({ name: 'OSIS', memberCount: 2 });
    expect(resolveStudentGroup('s1', groups, members, 'g2')).toMatchObject({ name: 'OSIS' });
    expect(resolveStudentGroup('s9', groups, members, 'g1')).toBeNull();
  });
});
