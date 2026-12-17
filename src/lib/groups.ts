import type { ActivityParticipant, QrCodeRow, StudentGroupMemberRow, StudentGroupRow } from './types';

/** Kunci seksi peserta yang belum masuk kelompok mana pun. */
export const NO_GROUP_KEY = '__tanpa_kelompok__';

export interface GroupSection<T> {
  key: string;
  /** Nama kelompok; string kosong khusus untuk seksi "Tanpa kelompok". */
  name: string;
  items: T[];
}

const byName = (a: GroupSection<unknown>, b: GroupSection<unknown>) =>
  a.name.localeCompare(b.name, 'id', { numeric: true });

/** Label tampilan kelompok; nama yang sudah berawalan "Kelompok" tidak digandakan. */
export function groupDisplayLabel(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Tanpa kelompok';
  return /^kelompok\b/i.test(trimmed) ? trimmed : `Kelompok ${trimmed}`;
}

/**
 * Mengelompokkan peserta kegiatan berdasarkan `group_name` (teks bebas pada
 * peserta). Urutan peserta di dalam kelompok dipertahankan; kelompok tanpa
 * nama selalu tampil terakhir dengan nama kosong.
 */
export function groupActivityParticipants(
  participants: readonly ActivityParticipant[]
): Array<GroupSection<ActivityParticipant>> {
  const sections = new Map<string, GroupSection<ActivityParticipant>>();
  for (const item of participants) {
    const name = item.group_name.trim();
    const key = name || NO_GROUP_KEY;
    const section = sections.get(key) ?? { key, name, items: [] };
    section.items.push(item);
    sections.set(key, section);
  }
  const named = [...sections.values()].filter((section) => section.name).sort(byName);
  const unnamed = sections.get(NO_GROUP_KEY);
  return unnamed ? [...named, unnamed] : named;
}

/**
 * Mengelompokkan kartu/kode siswa berdasarkan keanggotaan kelompok siswa.
 * Siswa boleh berada di beberapa kelompok (tampil di tiap kelompoknya);
 * kode dari siswa tanpa kelompok mana pun tampil terakhir.
 */
export function groupCodesByStudentGroup(
  codes: readonly QrCodeRow[],
  groups: readonly StudentGroupRow[],
  members: readonly StudentGroupMemberRow[]
): Array<GroupSection<QrCodeRow>> {
  const groupsByStudent = new Map<string, Set<string>>();
  for (const member of members) {
    const owned = groupsByStudent.get(member.student_id) ?? new Set<string>();
    owned.add(member.group_id);
    groupsByStudent.set(member.student_id, owned);
  }

  const sections: Array<GroupSection<QrCodeRow>> = [...groups]
    .sort((a, b) => a.name.localeCompare(b.name, 'id'))
    .map((group) => ({ key: group.id, name: group.name, items: [] as QrCodeRow[] }));
  const byGroupId = new Map(sections.map((section) => [section.key, section]));
  const ungrouped: GroupSection<QrCodeRow> = { key: NO_GROUP_KEY, name: '', items: [] };

  for (const code of codes) {
    const owned = groupsByStudent.get(code.student_id);
    if (!owned || owned.size === 0) {
      ungrouped.items.push(code);
      continue;
    }
    for (const groupId of owned) {
      byGroupId.get(groupId)?.items.push(code);
    }
  }

  return [...sections.filter((section) => section.items.length > 0), ...(ungrouped.items.length ? [ungrouped] : [])];
}

export interface ResolvedStudentGroup {
  id: string;
  name: string;
  description: string;
  memberCount: number;
}

/**
 * Kelompok efektif seorang siswa untuk teks kartu: kelompok aktif yang
 * sedang dicetak bila siswa anggotanya, selain itu kelompok pertamanya
 * (urutan daftar kelompok). Mengembalikan null bila siswa tak berkelompok.
 */
export function resolveStudentGroup(
  studentId: string,
  groups: readonly StudentGroupRow[],
  members: readonly StudentGroupMemberRow[],
  activeGroupId?: string | null
): ResolvedStudentGroup | null {
  const owned = new Set(members.filter((m) => m.student_id === studentId).map((m) => m.group_id));
  if (owned.size === 0) return null;
  const chosen =
    (activeGroupId && owned.has(activeGroupId) ? groups.find((g) => g.id === activeGroupId) : undefined) ??
    groups.find((g) => owned.has(g.id));
  if (!chosen) return null;
  return {
    id: chosen.id,
    name: chosen.name,
    description: chosen.description,
    memberCount: members.filter((m) => m.group_id === chosen.id).length
  };
}
