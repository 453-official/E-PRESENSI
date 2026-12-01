import { describe, expect, it } from 'vitest';
import {
  CARD_DATE_FORMATS,
  CARD_FONTS,
  CARD_SIZE_PRESETS,
  CARD_TEXT_ELEMENTS,
  DEFAULT_CARD_TEMPLATE,
  MAX_BACKGROUND_DATA_URL,
  calculateCodeBox,
  calculateCodeLayout,
  calculateTextSpace,
  cardDimensions,
  cardFontStack,
  cardTextColor,
  cardTextFontStack,
  cardTextVariables,
  effectiveCodeSize,
  formatCardDate,
  isHorizontalCodePosition,
  resolveCodePosition,
  chunkCards,
  gridForCount,
  normalizeCardTemplate,
  pageDimensions,
  renderCardText
} from '../lib/cardTemplate';
import type { Student } from '../lib/types';

const student = {
  id: 'student-1',
  nis: '12345',
  nisn: '9876543210',
  full_name: 'Siswa Contoh',
  class_id: null,
  gender: null,
  date_of_birth: null,
  is_active: true
} as Student;

describe('template kartu', () => {
  it('mengisi nilai bawaan dan membatasi nilai pengaturan yang tidak valid', () => {
    const result = normalizeCardTemplate({
      backgroundColor: 'bukan-warna',
      cardsPerPage: 999,
      borderWidth: -5
    });

    expect(result.backgroundColor).toBe(DEFAULT_CARD_TEMPLATE.backgroundColor);
    expect(result.cardsPerPage).toBe(12);
    expect(result.borderWidth).toBe(0);
    expect(result.fontFamily).toBe(DEFAULT_CARD_TEMPLATE.fontFamily);
  });

  it('menyediakan banyak pilihan font dan membersihkan stack font buatan pengguna', () => {
    expect(Object.keys(CARD_FONTS).length).toBeGreaterThan(12);

    const custom = normalizeCardTemplate({
      fontFamily: 'custom',
      customFontStack: 'Bookman Old Style; background:url(x)',
      titleFontSize: 9
    });
    expect(custom.fontFamily).toBe('custom');
    expect(custom.customFontStack).toBe('Bookman Old Style background:url(x)');
    expect(cardFontStack(custom)).toBe('Bookman Old Style background:url(x)');
    expect(cardFontStack(DEFAULT_CARD_TEMPLATE)).toBe(CARD_FONTS.sans.stack);
  });

  it('memberi font berbeda pada tiap elemen teks dan memigrasi template lama', () => {
    expect(CARD_TEXT_ELEMENTS.length).toBeGreaterThanOrEqual(9);

    const migrated = normalizeCardTemplate({ fontFamily: 'georgia', customFontStack: 'Bookman, serif' });
    expect(migrated.textFonts.name).toBe('georgia');
    expect(migrated.textCustomFonts.name).toBe('Bookman, serif');
    expect(migrated.textFonts.payload).toBe('mono');

    const mixed = normalizeCardTemplate({
      textFonts: { ...DEFAULT_CARD_TEMPLATE.textFonts, name: 'impact', footer: 'custom' },
      textCustomFonts: { ...DEFAULT_CARD_TEMPLATE.textCustomFonts, footer: 'Palatino, serif' }
    });
    expect(cardTextFontStack(mixed, 'name')).toBe(CARD_FONTS.impact.stack);
    expect(cardTextFontStack(mixed, 'footer')).toBe('Palatino, serif');
    expect(cardTextFontStack(mixed, 'title')).toBe(CARD_FONTS.sans.stack);
  });

  it('membagi ruang teks lebih sempit saat kode memakan tempat', () => {
    const wide = calculateTextSpace(DEFAULT_CARD_TEMPLATE, 40);
    const narrow = calculateTextSpace(DEFAULT_CARD_TEMPLATE, 180);

    expect(narrow.textWidth).toBeLessThan(wide.textWidth);
    expect(narrow.middleHeight).toBeGreaterThan(0);
    expect(wide.textWidth).toBeGreaterThan(0);
  });

  it('memakai ukuran preset dan menukar lebar/tinggi sesuai orientasi kartu', () => {
    const landscape = normalizeCardTemplate({ sizePreset: 'id-card', orientation: 'landscape' });
    expect(cardDimensions(landscape)).toEqual({
      widthMm: CARD_SIZE_PRESETS['id-card'].widthMm,
      heightMm: CARD_SIZE_PRESETS['id-card'].heightMm
    });

    const portrait = normalizeCardTemplate({ ...landscape, orientation: 'portrait' });
    expect(cardDimensions(portrait)).toEqual({
      widthMm: CARD_SIZE_PRESETS['id-card'].heightMm,
      heightMm: CARD_SIZE_PRESETS['id-card'].widthMm
    });

    const custom = normalizeCardTemplate({
      sizePreset: 'custom',
      widthMm: 60,
      heightMm: 90,
      orientation: 'portrait'
    });
    expect(cardDimensions(custom)).toEqual({ widthMm: 60, heightMm: 90 });
  });

  it('menghitung ukuran kertas sesuai orientasi halaman', () => {
    expect(pageDimensions(DEFAULT_CARD_TEMPLATE)).toEqual({ widthMm: 210, heightMm: 297 });
    expect(pageDimensions(normalizeCardTemplate({ pageOrientation: 'landscape' }))).toEqual({
      widthMm: 297,
      heightMm: 210
    });
  });

  it('membagi kartu menjadi halaman dan kolom/baris sesuai jumlah per halaman', () => {
    expect(gridForCount(4)).toEqual({ columns: 2, rows: 2 });
    expect(gridForCount(6)).toEqual({ columns: 2, rows: 3 });
    expect(gridForCount(12)).toEqual({ columns: 3, rows: 4 });
    expect(chunkCards([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('mengganti variabel pada teks kartu', () => {
    const variables = cardTextVariables({ schoolName: 'SMP 45 3', student, classNameLabel: '7A', date: '2026-11-30' });
    expect(renderCardText('{school} - {name} - {class}', variables)).toBe('SMP 45 3 - Siswa Contoh - 7A');
    expect(renderCardText('Tanggal {date} - {unknown}', variables)).toBe('Tanggal 2026-11-30 - {unknown}');
  });

  it('menerima gambar background dari perangkat dan menolak data URL yang tidak valid', () => {
    const dataUrl = 'data:image/jpeg;base64,aGVsbG8=';
    expect(normalizeCardTemplate({ backgroundStyle: 'image', backgroundImageDataUrl: dataUrl }).backgroundImageDataUrl).toBe(
      dataUrl
    );
    expect(normalizeCardTemplate({ backgroundImageDataUrl: 'https://contoh.com/gambar.png' }).backgroundImageDataUrl).toBe(
      null
    );
    expect(
      normalizeCardTemplate({ backgroundImageDataUrl: `data:image/png;base64,${'a'.repeat(MAX_BACKGROUND_DATA_URL)}` })
        .backgroundImageDataUrl
    ).toBe(null);
  });

  it('menyesuaikan ruang kode dengan ukuran dan orientasi kartu', () => {
    const large = calculateCodeBox(DEFAULT_CARD_TEMPLATE);
    const small = calculateCodeBox(normalizeCardTemplate({ sizePreset: 'card-small' }));
    const portrait = calculateCodeBox(normalizeCardTemplate({ orientation: 'portrait' }));

    expect(small.maxWidth).toBeLessThan(large.maxWidth);
    expect(small.maxHeight).toBeLessThan(large.maxHeight);
    // Potret memakai kode di bawah, sehingga kode memakai lebar penuh kartu.
    expect(portrait.maxWidth).toBeGreaterThan(large.maxWidth);
    expect(portrait.maxHeight).toBeGreaterThan(0);
    expect(large.maxHeight).toBeGreaterThan(0);
    expect(large.maxWidth).toBeGreaterThan(0);
  });

  it('mengatur aktif/nonaktif kode dan posisi otomatis sesuai desain kartu', () => {
    const off = normalizeCardTemplate({ showCode: false });
    expect(off.showCode).toBe(false);

    expect(resolveCodePosition(DEFAULT_CARD_TEMPLATE)).toBe('right');
    expect(resolveCodePosition(normalizeCardTemplate({ orientation: 'portrait' }))).toBe('bottom');
    expect(resolveCodePosition(normalizeCardTemplate({ codePosition: 'top', orientation: 'portrait' }))).toBe('top');
    expect(isHorizontalCodePosition('left')).toBe(true);
    expect(isHorizontalCodePosition('bottom')).toBe(false);
  });

  it('memformat tanggal mulai dan berakhir serta menyediakan variabelnya', () => {
    expect(CARD_DATE_FORMATS.length).toBeGreaterThanOrEqual(6);
    expect(formatCardDate('2026-11-30', 'YYYY-MM-DD')).toBe('2026-11-30');
    expect(formatCardDate('2026-11-30', 'DD/MM/YYYY')).toBe('30/11/2026');
    expect(formatCardDate('2026-11-30', 'DD MMM YYYY')).toBe('30 Nov 2026');
    expect(formatCardDate('2026-11-30', 'long')).toBe('30 November 2026');
    expect(formatCardDate('bukan-tanggal', 'DD/MM/YYYY')).toBe('bukan-tanggal');

    const template = normalizeCardTemplate({
      startDate: '2026-11-30',
      endDate: '2027-06-30',
      dateFormat: 'DD MMM YYYY'
    });
    const variables = cardTextVariables({
      schoolName: 'SMP 45 3',
      student,
      classNameLabel: '7A',
      startDate: template.startDate,
      endDate: template.endDate,
      dateFormat: template.dateFormat
    });
    expect(renderCardText('{startDate} s.d. {endDate}', variables)).toBe('30 Nov 2026 s.d. 30 Jun 2027');
  });

  it('menyimpan teks tambahan dan mengikutsertakannya dalam alokasi ruang', () => {
    const plain = normalizeCardTemplate({});
    const withExtras = normalizeCardTemplate({
      showExtra1: true,
      extraText1: 'Berlaku {startDate} - {endDate}',
      showExtra3: true,
      extraText3: 'Hubungi sekolah'
    });

    expect(withExtras.showExtra1).toBe(true);
    expect(withExtras.extraText1).toBe('Berlaku {startDate} - {endDate}');
    expect(calculateTextSpace(withExtras).extraHeight).toBeGreaterThan(calculateTextSpace(plain).extraHeight);
    expect(withExtras.textFonts.extra3).toBe('sans');
  });

  it('mewariskan dan mengubah warna font tiap elemen teks', () => {
    const migrated = normalizeCardTemplate({
      accentColor: '#111111',
      textColor: '#222222',
      mutedTextColor: '#333333'
    });
    expect(cardTextColor(migrated, 'title')).toBe('#111111');
    expect(cardTextColor(migrated, 'className')).toBe('#111111');
    expect(cardTextColor(migrated, 'name')).toBe('#222222');
    expect(cardTextColor(migrated, 'footer')).toBe('#333333');

    const colored = normalizeCardTemplate({
      textColors: { ...migrated.textColors, name: '#ff0000' }
    });
    expect(cardTextColor(colored, 'name')).toBe('#ff0000');
    expect(cardTextColor(colored, 'nis')).toBe('#333333');

    const invalid = normalizeCardTemplate({
      textColors: { ...DEFAULT_CARD_TEMPLATE.textColors, name: 'merah' }
    });
    expect(cardTextColor(invalid, 'name')).toBe(DEFAULT_CARD_TEMPLATE.textColor);
  });

  it('menghitung ukuran kode otomatis dan manual dengan batas kartu yang sama', () => {
    const landscape = calculateCodeLayout(DEFAULT_CARD_TEMPLATE);
    const portrait = calculateCodeLayout(normalizeCardTemplate({ orientation: 'portrait' }));
    const small = calculateCodeLayout(normalizeCardTemplate({ sizePreset: 'card-small' }));

    expect(landscape.horizontal).toBe(true);
    expect(portrait.horizontal).toBe(false);
    expect(landscape.autoSize).toBeLessThanOrEqual(landscape.maxSize);
    expect(portrait.autoSize).toBeLessThanOrEqual(portrait.maxSize);
    expect(small.maxSize).toBeLessThan(landscape.maxSize);
    expect(portrait.maxSize).toBeGreaterThan(landscape.maxSize);

    expect(effectiveCodeSize(DEFAULT_CARD_TEMPLATE)).toBe(landscape.autoSize);
    expect(
      effectiveCodeSize(normalizeCardTemplate({ codeSizing: 'fixed', qrSize: 32 }))
    ).toBe(32);
    expect(
      effectiveCodeSize(normalizeCardTemplate({ codeSizing: 'fixed', qrSize: 999 }))
    ).toBe(landscape.maxSize);
    expect(normalizeCardTemplate({ qrSize: 8 }).qrSize).toBe(16);
    expect(effectiveCodeSize(normalizeCardTemplate({ showCode: false }))).toBe(0);
  });
});
