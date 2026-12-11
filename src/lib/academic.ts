import type { AssessmentKind } from './types';

export const ASSESSMENT_KINDS: Array<{ value: AssessmentKind; label: string; short: string }> = [
  { value: 'tugas', label: 'Tugas', short: 'TGS' },
  { value: 'praktik', label: 'Praktik', short: 'PRK' },
  { value: 'proyek', label: 'Proyek', short: 'PRJ' },
  { value: 'formatif', label: 'Formatif', short: 'FMT' },
  { value: 'sumatif', label: 'Sumatif', short: 'SMT' },
  { value: 'pts', label: 'PTS', short: 'PTS' },
  { value: 'pas', label: 'PAS', short: 'PAS' }
];

export function assessmentKindLabel(kind: string): string {
  return ASSESSMENT_KINDS.find((item) => item.value === kind)?.label ?? kind;
}

export function assessmentKindShort(kind: string): string {
  return ASSESSMENT_KINDS.find((item) => item.value === kind)?.short ?? kind.toUpperCase();
}

export interface WeightedEntry {
  score: number | null;
  maxScore: number;
  weight: number;
}

/**
 * Rata-rata terbobot dalam skala 0–100.
 * Setiap nilai dinormalkan ke persentase dari nilai maksimum penilaiannya,
 * lalu dibobot. Mengembalikan null bila belum ada nilai sama sekali.
 */
export function weightedAverage(entries: WeightedEntry[]): number | null {
  let totalWeight = 0;
  let total = 0;
  for (const entry of entries) {
    if (entry.score === null || !Number.isFinite(entry.score)) continue;
    if (!(entry.maxScore > 0) || !(entry.weight > 0)) continue;
    const percent = (entry.score / entry.maxScore) * 100;
    total += percent * entry.weight;
    totalWeight += entry.weight;
  }
  if (totalWeight === 0) return null;
  return Math.round((total / totalWeight) * 100) / 100;
}

export type GradeLetter = 'A' | 'B' | 'C' | 'D';

/** Predikat sederhana: A ≥ 85, B ≥ 75, C ≥ 60, D di bawahnya. */
export function gradeLetter(value: number): GradeLetter {
  if (value >= 85) return 'A';
  if (value >= 75) return 'B';
  if (value >= 60) return 'C';
  return 'D';
}

export function gradeLabel(value: number): string {
  const letter = gradeLetter(value);
  return { A: 'Sangat Baik', B: 'Baik', C: 'Cukup', D: 'Perlu Bimbingan' }[letter];
}

export function averageScore(values: Array<number | null>): number | null {
  const filled = values.filter((value): value is number => value !== null && Number.isFinite(value));
  if (filled.length === 0) return null;
  const sum = filled.reduce((total, value) => total + value, 0);
  return Math.round((sum / filled.length) * 100) / 100;
}
