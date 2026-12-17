/** Panduan pengisian dokumen SIAS: progres kolom wajib dan bantuan per kolom. */
import type { DocFieldDef } from './siasDocuments';

export interface GuidedProgress {
  filled: number;
  total: number;
  percent: number;
  missing: string[];
}

/** Progres kolom wajib template yang sudah terisi (100% bila tidak ada kolom wajib). */
export function guidedProgress(
  fields: readonly DocFieldDef[],
  values: Record<string, string>
): GuidedProgress {
  const required = fields.filter((field) => field.required);
  const missing = required
    .filter((field) => !String(values[field.key] ?? '').trim())
    .map((field) => field.label);
  const total = required.length;
  const filled = total - missing.length;
  return {
    filled,
    total,
    percent: total > 0 ? Math.round((filled / total) * 100) : 100,
    missing
  };
}

const KEY_HELP: Record<string, string> = {
  nama_penerima: 'Nama orang/instansi yang dituju; dipakai pada alamat surat.',
  jabatan_penerima: 'Jabatan penerima bila surat ditujukan ke pejabat tertentu.',
  nama_instansi: 'Nama instansi/lembaga tujuan surat.',
  perihal: 'Ringkas isi surat dalam satu kalimat; tampil sebagai Perihal.',
  isi_surat: 'Inti surat. Awali baris dengan - bila ingin menjadi daftar berpoin.',
  nama_kegiatan: 'Nama resmi kegiatan; dipakai berulang di seluruh dokumen.',
  tanggal_kegiatan: 'Tanggal pelaksanaan kegiatan (bukan tanggal surat).',
  tempat_kegiatan: 'Lokasi/ruang pelaksanaan kegiatan.',
  waktu_kegiatan: 'Jam pelaksanaan, misalnya 08.00 WIB.',
  latar_belakang: 'Alasan dan konteks kegiatan; 2-4 paragraf singkat.',
  tujuan: 'Tujuan yang ingin dicapai; boleh berupa daftar berpoin.',
  sasaran: 'Pihak yang menjadi sasaran kegiatan.',
  dasar_hukum: 'Landasan hukum yang relevan; jangan mengarang nomor peraturan.',
  susunan_panitia: 'Daftar jabatan dan nama panitia.',
  rab: 'Rincian rencana anggaran: kebutuhan, volume, harga satuan.',
  daftar_kegiatan: 'Satu kegiatan per baris; awali - agar menjadi daftar berpoin.',
  sumber_dana: 'Sumber pembiayaan: BOS, komite, yayasan, sponsor, atau kas sekolah.',
  anggaran: 'Jumlah anggaran dalam rupiah.',
  penanggung_jawab: 'Nama penanggung jawab kegiatan.',
  tahun_pelajaran: 'Contoh: 2026/2027.',
  nama_siswa: 'Pilih siswa dari data induk agar nama, NIS, dan kelas konsisten.',
  kelas: 'Kelas siswa, misalnya 8A.',
  nama_sekolah: 'Terisi otomatis dari identitas sekolah bila memakai {{nama_sekolah}}.'
};

const TYPE_HELP: Record<DocFieldDef['type'], string> = {
  text: '',
  textarea: 'Awali baris dengan - untuk daftar berpoin.',
  date: '',
  number: 'Isi angka saja, tanpa titik pemisah.',
  select: '',
  student: 'Dipilih dari data siswa; nama, NIS, dan kelas terisi otomatis.',
  teacher: 'Dipilih dari data guru/tenaga kependidikan.'
};

/** Bantuan kontekstual satu kolom: berdasarkan kunci kolom, lalu tipe kolom. */
export function fieldHelp(field: DocFieldDef): string {
  return KEY_HELP[field.key] ?? TYPE_HELP[field.type] ?? '';
}

/** Langkah besar pengisian dokumen, dipakai untuk petunjuk singkat. */
export const GUIDED_STEPS = [
  'Pilih kategori dan template.',
  'Isi identitas kegiatan dan perihal.',
  'Lengkapi kolom wajib (lihat indikator).',
  'Periksa pratinjau.',
  'Simpan draft, lalu terbitkan untuk memperoleh nomor.',
  'Cetak atau unduh PDF/DOCX.'
];
