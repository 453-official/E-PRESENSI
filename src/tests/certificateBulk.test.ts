import { describe, expect, it } from 'vitest';
import {
  assignCertificateNumbers,
  certificateFileName,
  chunkList,
  matchStudents,
  parseRecipientLines,
  validateRecipients
} from '../lib/certificateBulk';

describe('penerbitan piagam massal', () => {
  it('membaca baris tempel manual', () => {
    expect(parseRecipientLines('Ahmad Davin; 9B; Juara 1\n\nSiti Aminah\nBudi\t8A')).toEqual([
      { key: 'line-0', name: 'Ahmad Davin', className: '9B', achievement: 'Juara 1' },
      { key: 'line-1', name: 'Siti Aminah', className: '', achievement: '' },
      { key: 'line-2', name: 'Budi', className: '8A', achievement: '' }
    ]);
  });

  it('membuang duplikat nama dan kelas yang sama', () => {
    const result = validateRecipients([
      { key: '1', name: 'Davin', className: '9B', achievement: '' },
      { key: '2', name: ' davin ', className: '9b', achievement: '' },
      { key: '3', name: 'Davin', className: '8A', achievement: '' },
      { key: '4', name: '   ', className: '', achievement: '' }
    ]);
    expect(result.valid.map((row) => row.key)).toEqual(['1', '3']);
    expect(result.duplicates).toEqual(['davin']);
  });

  it('mencocokkan penerima ke siswa lewat id atau nama', () => {
    const students = [
      { id: 's1', full_name: 'Ahmad Davin Maulana' },
      { id: 's2', full_name: 'Siti Aminah' }
    ];
    const { matched, unmatched } = matchStudents(
      [
        { name: 'ahmad  davin maulana' },
        { name: 'Siti Aminah', studentId: 's2' },
        { name: 'Orang Asing' }
      ],
      students
    );
    expect(matched.map((row) => row.studentId)).toEqual(['s1', 's2']);
    expect(unmatched.map((row) => row.name)).toEqual(['Orang Asing']);
  });

  it('memberi nomor unik berurutan tanpa bentrok', () => {
    const numbers = assignCertificateNumbers({
      count: 3,
      template: { certNumberPrefix: 'PIAGAM-', certNumberStart: 1, certNumberDigits: 3 },
      dateIso: '2026-12-18',
      usedNumbers: ['PIAGAM-001', 'piagam-002']
    });
    expect(numbers).toEqual(['PIAGAM-003', 'PIAGAM-004', 'PIAGAM-005']);
  });

  it('membuat nama berkas aman dan memotong batch', () => {
    expect(certificateFileName('PIAGAM-001', 'Ahmad Davin Maulana')).toBe(
      'piagam-PIAGAM-001-Ahmad-Davin-Maulana.pdf'
    );
    expect(certificateFileName('', '')).toBe('piagam-sertifikat.pdf');
    expect(chunkList([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunkList([1, 2], 0)).toEqual([[1], [2]]);
  });
});
