import type { ActivityAttendanceConfig, ActivityAttendanceField, ActivityStatusOption } from './types';

export const DEFAULT_ACTIVITY_STATUSES: ActivityStatusOption[] = [
  { value: 'present', label: 'Hadir' },
  { value: 'late', label: 'Terlambat' },
  { value: 'absent', label: 'Tidak hadir' },
  { value: 'sick', label: 'Sakit' },
  { value: 'excused', label: 'Izin' }
];

export const DEFAULT_ACTIVITY_ATTENDANCE_CONFIG: ActivityAttendanceConfig = {
  statuses: DEFAULT_ACTIVITY_STATUSES,
  fields: [],
  layout: 'ringkas'
};

function cleanStatus(input: unknown): ActivityStatusOption | null {
  if (!input || typeof input !== 'object') return null;
  const item = input as Partial<ActivityStatusOption>;
  if (typeof item.value !== 'string' || typeof item.label !== 'string') return null;
  const value = item.value.trim().slice(0, 40);
  const label = item.label.trim().slice(0, 40);
  if (!value || !label) return null;
  return { value, label };
}

function cleanField(input: unknown, index: number): ActivityAttendanceField | null {
  if (!input || typeof input !== 'object') return null;
  const item = input as Partial<ActivityAttendanceField>;
  if (typeof item.label !== 'string') return null;
  const label = item.label.trim().slice(0, 60);
  if (!label) return null;
  const type = item.type === 'number' || item.type === 'select' ? item.type : 'text';
  const id =
    typeof item.id === 'string' && item.id.trim()
      ? item.id.trim().slice(0, 40)
      : `field-${index + 1}`;
  const options =
    type === 'select' && Array.isArray(item.options)
      ? item.options
          .filter((option): option is string => typeof option === 'string' && option.trim().length > 0)
          .map((option) => option.trim().slice(0, 60))
          .slice(0, 20)
      : undefined;
  return { id, label, type, ...(options && options.length > 0 ? { options } : {}) };
}

/** Menggabungkan konfigurasi tersimpan dengan bawaan, sekaligus membatasi nilai tidak valid. */
export function normalizeAttendanceConfig(input: unknown): ActivityAttendanceConfig {
  const value = (input && typeof input === 'object' ? input : {}) as Partial<ActivityAttendanceConfig>;
  const statuses = Array.isArray(value.statuses)
    ? value.statuses.map(cleanStatus).filter((item): item is ActivityStatusOption => item !== null)
    : [];
  const fields = Array.isArray(value.fields)
    ? value.fields
        .map((item, index) => cleanField(item, index))
        .filter((item): item is ActivityAttendanceField => item !== null)
    : [];
  return {
    statuses: statuses.length > 0 ? statuses : DEFAULT_ACTIVITY_STATUSES,
    fields,
    layout: value.layout === 'detail' ? 'detail' : 'ringkas'
  };
}

export function statusLabel(config: ActivityAttendanceConfig, value: string): string {
  return normalizeAttendanceConfig(config).statuses?.find((item) => item.value === value)?.label ?? value;
}

/** Nilai status baru dari label bebas, mis. "Menginap" -> "menginap". */
export function statusValueFromLabel(label: string, existing: ActivityStatusOption[]): string {
  const base =
    label
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30) || 'status';
  let value = base;
  let counter = 2;
  while (existing.some((item) => item.value === value)) {
    value = `${base}-${counter}`;
    counter += 1;
  }
  return value;
}

export function fieldIdFromLabel(label: string, existing: ActivityAttendanceField[]): string {
  const base =
    label
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30) || 'field';
  let id = base;
  let counter = 2;
  while (existing.some((item) => item.id === id)) {
    id = `${base}-${counter}`;
    counter += 1;
  }
  return id;
}
