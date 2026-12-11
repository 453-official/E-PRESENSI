import { describe, expect, it } from 'vitest';
import {
  ASSESSMENT_KINDS,
  assessmentKindLabel,
  assessmentKindShort,
  averageScore,
  gradeLetter,
  gradeLabel,
  weightedAverage
} from '../lib/academic';

describe('akademik', () => {
  it('mengenali semua jenis penilaian', () => {
    expect(ASSESSMENT_KINDS).toHaveLength(7);
    expect(assessmentKindLabel('pts')).toBe('PTS');
    expect(assessmentKindShort('formatif')).toBe('FMT');
    expect(assessmentKindLabel('lainnya')).toBe('lainnya');
  });

  it('menghitung rata-rata terbobot dalam skala 0-100', () => {
    expect(weightedAverage([{ score: 80, maxScore: 100, weight: 1 }])).toBe(80);
    expect(
      weightedAverage([
        { score: 90, maxScore: 100, weight: 2 },
        { score: 60, maxScore: 100, weight: 1 }
      ])
    ).toBe(80);
    // Nilai dinormalkan terhadap nilai maksimum masing-masing penilaian.
    expect(weightedAverage([{ score: 50, maxScore: 50, weight: 1 }])).toBe(100);
  });

  it('mengabaikan entri kosong dan mengembalikan null bila belum ada nilai', () => {
    expect(weightedAverage([])).toBeNull();
    expect(weightedAverage([{ score: null, maxScore: 100, weight: 3 }])).toBeNull();
    expect(
      weightedAverage([
        { score: null, maxScore: 100, weight: 5 },
        { score: 75, maxScore: 100, weight: 1 }
      ])
    ).toBe(75);
  });

  it('menentukan predikat huruf', () => {
    expect(gradeLetter(90)).toBe('A');
    expect(gradeLetter(85)).toBe('A');
    expect(gradeLetter(84.9)).toBe('B');
    expect(gradeLetter(75)).toBe('B');
    expect(gradeLetter(60)).toBe('C');
    expect(gradeLetter(59)).toBe('D');
    expect(gradeLabel(90)).toBe('Sangat Baik');
    expect(gradeLabel(70)).toBe('Cukup');
  });

  it('menghitung rata-rata biasa dari nilai yang terisi', () => {
    expect(averageScore([80, null, 90])).toBe(85);
    expect(averageScore([])).toBeNull();
    expect(averageScore([null, null])).toBeNull();
  });
});
