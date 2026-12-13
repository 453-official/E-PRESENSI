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
  a.name.localeCompare(b.name, 'id');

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
