import { describe, expect, it } from 'vitest';
import {
  CARD_DATE_FORMATS,
  CARD_FONTS,
  CARD_SIZE_PRESETS,
  CARD_TEMPLATE_PRESETS,
  CARD_TEXT_ELEMENTS,
  DEFAULT_CARD_TEMPLATE,
  MAX_BACKGROUND_DATA_URL,
  calculateCodeBox,
  calculateCodeLayout,
  cardFontScale,
  calculateTextSpace,
  cardDimensions,
  cardFontStack,
  cardTextColor,
  cardTextFontStack,
  cardTextVariables,
  effectiveCodeSize,
  effectiveGrid,
  PAGE_FORMATS,
  PAPER_TYPES,
  printMargins,
  printUsableSize,
  printScaleOf,
  printFontScaleOf,
  withPrintFontSettings,
  scaledCardDimensions,
  previewPixelScale,
  gradientStopsOr,
  linearGradientCss,
  frontGradientStops,
  formatCardDate,
  isHorizontalCodePosition,
  resolveCodePosition,
  chunkCards,
  gridForCount,
  normalizeCardTemplate,
  pageDimensions,
  renderCardText,
  rotateCardTemplate,
  collectTemplateObjects,
  pasteTemplateObjects,
  removeTemplateObjects,
  groupTemplateObjects,
  ungroupTemplateObjects,
  cardImageFilter,
  CARD_IMAGE_FILTER_PRESETS,
  shapePoints,
  HEART_PATH,
  CALLOUT_PATH,
  customTextEffectsStyle,
  objectEffectsStyle,
  CARD_GRADIENT_PRESETS,
  cardPrintWarnings,
  contrastRatio,
  buildPathD,
  flattenPathPoints,
  simplifyPathPoints,
  harmonyColors,
  CARD_BACKGROUND_PATTERNS,
  SHAPE_PATHS,
  shadeColor,
  radialGradientCss,
  extractPalette
} from '../lib/cardTemplate';
import { STUDIO_TEMPLATES, STUDIO_THEMES } from '../lib/designStudio';
import { sharpenPixels, reduceRedEyePixels, blurPixels, adjustBrightnessPixels } from '../lib/cardImage';
import { studioFeatureById } from '../lib/featureRegistry';
import { booleanPathRings } from '../lib/pathBoolean';
import { hashTemplateText, shouldApplyRemote } from '../lib/templateSync';
import { attendancePercent, mutationStudentActive, nextLetterNumber, upcomingAgenda } from '../lib/sias';
import { buildNarrativeReport } from '../lib/narrativeReport';
import { decodeTemplateShare, encodeTemplateShare } from '../lib/templateShare';
import { assembleBackup, isBackupData } from '../lib/backup';
import { evaluateGeofence, haversineMeters } from '../lib/geofence';
import { detectScheduleConflicts, detectTeachingAssignmentIssues } from '../lib/scheduleConflicts';
import { buildRecapDetailRows, buildRecapSummaryRows } from '../lib/recapExport';
import type { AttendanceStatus, ClassRow, ExamSchedule, TeachingAssignment } from '../lib/types';
import { formatCertificateNumber, normalizeCertificateTemplate } from '../lib/certificateTemplate';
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
    expect(result.cardsPerPage).toBe(24);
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

describe('rotasi kartu', () => {
  const base = normalizeCardTemplate({
    ...DEFAULT_CARD_TEMPLATE,
    sizePreset: 'id-card',
    orientation: 'landscape',
    photoWidthMm: 24,
    photoOffsetXmm: 4,
    photoOffsetYmm: 4,
    photoRotation: 0,
    textStyles: {
      ...DEFAULT_CARD_TEMPLATE.textStyles,
      name: { ...DEFAULT_CARD_TEMPLATE.textStyles.name, offsetX: 2, offsetY: -1, rotation: 0 }
    },
    customTexts: [
      { id: 'ct-1', text: 'Halo', font: 'sans', customFont: '', color: '#111111', fontSize: 10, rotation: 10, align: 'left', x: 10, y: 5, bold: false, italic: false, visible: true }
    ],
    shapes: [
      { id: 'sh-1', type: 'rect', x: 10, y: 5, widthMm: 30, heightMm: 20, rotation: 0, fill: '#1e4fd6', stroke: '#101e46', strokeWidth: 1, opacity: 1, visible: true }
    ],
    images: [
      { id: 'im-1', dataUrl: 'data:image/png;base64,AA', x: 20, y: 10, widthMm: 40, heightMm: 30, rotation: 0, opacity: 1, border: false, visible: true, cropX: 50, cropY: 50 }
    ],
    strokes: [{ id: 'st-1', points: [{ x: 0, y: 0 }, { x: 10, y: 5 }], color: '#1e4fd6', widthMm: 1.5, opacity: 1, visible: true }]
  });

  it('memutar 90 derajat: dimensi tertukar dan semua objek ikut berputar', () => {
    const rotated = rotateCardTemplate(base, 1);

    expect(cardDimensions(rotated)).toEqual({ widthMm: 54, heightMm: 85.6 });
    expect(rotated.orientation).toBe('portrait');
    expect(rotated.sizePreset).toBe('custom');

    const shape = rotated.shapes[0];
    expect(shape.x).toBe(24);
    expect(shape.y).toBe(15);
    expect(shape.rotation).toBe(90);

    const custom = rotated.customTexts[0];
    expect(custom.x).toBe(49);
    expect(custom.y).toBe(10);
    expect(custom.rotation).toBe(100);

    expect(rotated.strokes[0].points).toEqual([
      { x: 54, y: 0 },
      { x: 49, y: 10 }
    ]);

    // Foto: pusatnya diputar, lalu offset kanan/atas dihitung ulang (kotak 24 x 32 mm).
    expect(rotated.photoOffsetXmm).toBe(8);
    expect(rotated.photoOffsetYmm).toBe(53.6);
    expect(rotated.photoRotation).toBe(90);

    // Offset teks bawaan adalah vektor: (2, -1) berputar 90 derajat menjadi (1, 2).
    expect(rotated.textStyles.name.offsetX).toBe(1);
    expect(rotated.textStyles.name.offsetY).toBe(2);
    expect(rotated.textStyles.name.rotation).toBe(90);

    // Hasil rotasi bertahan setelah normalisasi (ukuran custom tidak ditimpa preset).
    expect(cardDimensions(normalizeCardTemplate(rotated))).toEqual({ widthMm: 54, heightMm: 85.6 });
  });

  it('memutar 180 derajat: dimensi dan preset tetap, objek berpindah ke sisi berlawanan', () => {
    const rotated = rotateCardTemplate(base, 2);

    expect(cardDimensions(rotated)).toEqual({ widthMm: 85.6, heightMm: 54 });
    expect(rotated.sizePreset).toBe('id-card');
    expect(rotated.orientation).toBe('landscape');

    expect(rotated.customTexts[0].x).toBe(75.6);
    expect(rotated.customTexts[0].y).toBe(49);
    expect(rotated.shapes[0].x).toBe(45.6);
    expect(rotated.shapes[0].y).toBe(29);
    expect(rotated.photoOffsetXmm).toBe(57.6);
    expect(rotated.photoOffsetYmm).toBe(18);
  });

  it('putar 90 lalu 270 mengembalikan posisi semula, dan 4x90 juga kembali', () => {
    const back = rotateCardTemplate(rotateCardTemplate(base, 1), 3);
    expect(cardDimensions(back)).toEqual({ widthMm: 85.6, heightMm: 54 });
    expect(back.customTexts[0].x).toBe(10);
    expect(back.customTexts[0].y).toBe(5);
    expect(back.customTexts[0].rotation).toBe(10);
    expect(back.shapes[0].x).toBe(10);
    expect(back.shapes[0].y).toBe(5);
    expect(back.photoOffsetXmm).toBe(4);
    expect(back.photoOffsetYmm).toBe(4);

    const full = rotateCardTemplate(rotateCardTemplate(rotateCardTemplate(rotateCardTemplate(base, 1), 1), 1), 1);
    expect(full.customTexts[0].x).toBe(10);
    expect(full.customTexts[0].y).toBe(5);
    expect(full.shapes[0].rotation).toBe(0);
  });
});

describe('flip dan clipboard objek', () => {
  const base = normalizeCardTemplate({
    ...DEFAULT_CARD_TEMPLATE,
    photoFlipX: true,
    customTexts: [
      { id: 'ct-1', text: 'Halo', font: 'sans', customFont: '', color: '#111111', fontSize: 10, rotation: 0, align: 'left', x: 10, y: 5, bold: false, italic: false, visible: true, flipY: true }
    ],
    shapes: [
      { id: 'sh-1', type: 'rect', x: 10, y: 5, widthMm: 30, heightMm: 20, rotation: 0, fill: '#1e4fd6', stroke: '#101e46', strokeWidth: 1, opacity: 1, visible: true, flipX: true }
    ],
    images: [
      { id: 'im-1', dataUrl: 'data:image/png;base64,AA', x: 20, y: 10, widthMm: 40, heightMm: 30, rotation: 0, opacity: 1, border: false, visible: true, cropX: 50, cropY: 50 }
    ],
    strokes: [{ id: 'st-1', points: [{ x: 0, y: 0 }, { x: 10, y: 5 }], color: '#1e4fd6', widthMm: 1.5, opacity: 1, visible: true }]
  });

  it('flipX/flipY dipertahankan bila diatur dan bernilai false secara bawaan', () => {
    expect(base.photoFlipX).toBe(true);
    expect(base.photoFlipY).toBe(false);
    expect(base.shapes[0].flipX).toBe(true);
    expect(base.shapes[0].flipY).toBe(false);
    expect(base.images[0].flipX).toBe(false);
    expect(base.customTexts[0].flipY).toBe(true);
    expect(normalizeCardTemplate({}).photoFlipX).toBe(false);
  });

  it('collect hanya mengambil objek terpilih sebagai salinan baru', () => {
    const collected = collectTemplateObjects(base, ['custom:ct-1', 'shape:sh-1']);
    expect(collected.customTexts).toHaveLength(1);
    expect(collected.shapes).toHaveLength(1);
    expect(collected.images).toHaveLength(0);
    expect(collected.strokes).toHaveLength(0);
    expect(collected.customTexts[0]).not.toBe(base.customTexts[0]);
    expect(collected.customTexts[0].flipY).toBe(true);
  });

  it('paste membuat objek baru bergeser 4 mm tanpa mengubah template asal', () => {
    const clip = collectTemplateObjects(base, ['custom:ct-1', 'stroke:st-1']);
    const pasted = pasteTemplateObjects(base, clip);

    const patchedCustoms = pasted.patch.customTexts ?? [];
    const patchedStrokes = pasted.patch.strokes ?? [];
    expect(patchedCustoms).toHaveLength(2);
    expect(patchedStrokes).toHaveLength(2);
    expect(pasted.patch.shapes).toHaveLength(1);
    expect(pasted.ids).toHaveLength(2);
    expect(pasted.ids[0]).toMatch(/^custom:ct-/);
    expect(patchedCustoms[1].id).not.toBe('ct-1');
    expect(patchedCustoms[1].x).toBe(14);
    expect(patchedCustoms[1].y).toBe(9);
    expect(patchedStrokes[1].points[1]).toEqual({ x: 14, y: 9 });
    expect(base.customTexts).toHaveLength(1);
  });

  it('remove menghapus hanya objek terpilih dari koleksinya', () => {
    const patch = removeTemplateObjects(base, ['shape:sh-1', 'stroke:st-1']);
    expect(patch.shapes).toHaveLength(0);
    expect(patch.strokes).toHaveLength(0);
    expect(patch.customTexts).toHaveLength(1);
    expect(patch.images).toHaveLength(1);
  });
});

describe('z-order dan grup objek', () => {
  const base = normalizeCardTemplate({
    ...DEFAULT_CARD_TEMPLATE,
    customTexts: [
      { id: 'ct-1', text: 'Halo', font: 'sans', customFont: '', color: '#111111', fontSize: 10, rotation: 0, align: 'left', x: 10, y: 5, bold: false, italic: false, visible: true }
    ],
    shapes: [
      { id: 'sh-1', type: 'rect', x: 10, y: 5, widthMm: 30, heightMm: 20, rotation: 0, fill: '#1e4fd6', stroke: '#101e46', strokeWidth: 1, opacity: 1, visible: true }
    ],
    images: [
      { id: 'im-1', dataUrl: 'data:image/png;base64,AA', x: 20, y: 10, widthMm: 40, heightMm: 30, rotation: 0, opacity: 1, border: false, visible: true, cropX: 50, cropY: 50 }
    ],
    strokes: [{ id: 'st-1', points: [{ x: 0, y: 0 }, { x: 10, y: 5 }], color: '#1e4fd6', widthMm: 1.5, opacity: 1, visible: true }]
  });

  it('memberi z bawaan per jenis dan mempertahankan z eksplisit', () => {
    expect(base.shapes[0].z).toBe(30);
    expect(base.images[0].z).toBe(30);
    expect(base.customTexts[0].z).toBe(50);
    expect(base.strokes[0].z).toBe(60);

    const custom = normalizeCardTemplate({
      ...base,
      shapes: [{ ...base.shapes[0], z: 7 }]
    });
    expect(custom.shapes[0].z).toBe(7);
  });

  it('mengelompokkan minimal dua objek dan melepas seluruh grup saat ungroup', () => {
    expect(groupTemplateObjects(base, ['custom:ct-1'])).toBeNull();

    const grouped = groupTemplateObjects(base, ['custom:ct-1', 'shape:sh-1']);
    expect(grouped).not.toBeNull();
    const groupedTemplate = normalizeCardTemplate({ ...base, ...grouped!.patch });
    expect(groupedTemplate.customTexts[0].groupId).toBe(grouped!.groupId);
    expect(groupedTemplate.shapes[0].groupId).toBe(grouped!.groupId);
    expect(groupedTemplate.images[0].groupId).toBeUndefined();

    const ungrouped = ungroupTemplateObjects(groupedTemplate, ['shape:sh-1']);
    const cleared = normalizeCardTemplate({ ...groupedTemplate, ...ungrouped });
    expect(cleared.customTexts[0].groupId).toBeUndefined();
    expect(cleared.shapes[0].groupId).toBeUndefined();
  });

  it('paste melepas groupId agar objek tempel tidak ikut grup asal', () => {
    const grouped = groupTemplateObjects(base, ['custom:ct-1', 'shape:sh-1'])!;
    const groupedTemplate = normalizeCardTemplate({ ...base, ...grouped.patch });
    const clip = collectTemplateObjects(groupedTemplate, ['custom:ct-1']);
    const pasted = pasteTemplateObjects(groupedTemplate, clip);
    expect(pasted.patch.customTexts?.[1].groupId).toBeUndefined();
  });
});

describe('filter dan mask gambar', () => {
  const imageItem = {
    id: 'im-1',
    dataUrl: 'data:image/png;base64,AA',
    x: 20,
    y: 10,
    widthMm: 40,
    heightMm: 30,
    rotation: 0,
    opacity: 1,
    border: false,
    visible: true,
    cropX: 50,
    cropY: 50
  };

  it('memberi nilai bawaan filter dan mempertahankan nilai yang diatur', () => {
    const base = normalizeCardTemplate({ images: [imageItem] });
    expect(base.images[0].brightness).toBe(100);
    expect(base.images[0].contrast).toBe(100);
    expect(base.images[0].saturation).toBe(100);
    expect(base.images[0].grayscale).toBe(0);
    expect(base.images[0].imageEffect).toBeUndefined();
    expect(base.images[0].maskDataUrl).toBeUndefined();
    expect(base.images[0].maskEnabled).toBe(false);

    const custom = normalizeCardTemplate({
      images: [{ ...imageItem, brightness: 999, grayscale: -5, imageEffect: 'posterize' as const }]
    });
    expect(custom.images[0].brightness).toBe(200);
    expect(custom.images[0].grayscale).toBe(0);
    expect(custom.images[0].imageEffect).toBe('posterize');
  });

  it('hanya mempertahankan maskDataUrl gambar yang valid', () => {
    const ok = normalizeCardTemplate({
      images: [{ ...imageItem, maskDataUrl: 'data:image/png;base64,AA', maskEnabled: true }]
    });
    expect(ok.images[0].maskEnabled).toBe(true);
    expect(ok.images[0].maskDataUrl).toBe('data:image/png;base64,AA');

    const bad = normalizeCardTemplate({ images: [{ ...imageItem, maskDataUrl: 'https://example.com/x.png' }] });
    expect(bad.images[0].maskDataUrl).toBeUndefined();
  });

  it('cardImageFilter menyusun filter CSS dan none pada nilai bawaan', () => {
    const base = normalizeCardTemplate({ images: [imageItem] });
    expect(cardImageFilter(base.images[0])).toBe('none');

    const custom = cardImageFilter({
      ...base.images[0],
      brightness: 150,
      saturation: 120,
      hueRotate: 45,
      blur: 2,
      imageEffect: 'posterize'
    });
    expect(custom).toContain('url(#ep-posterize)');
    expect(custom).toContain('brightness(150%)');
    expect(custom).toContain('saturate(120%)');
    expect(custom).toContain('hue-rotate(45deg)');
    expect(custom).toContain('blur(2px)');
  });

  it('preset filter lengkap (selalu mereset nilai lain ke bawaan)', () => {
    const normal = CARD_IMAGE_FILTER_PRESETS.find((p) => p.id === 'normal');
    const posterize = CARD_IMAGE_FILTER_PRESETS.find((p) => p.id === 'posterize');
    expect(normal?.patch.brightness).toBe(100);
    expect(normal?.patch.grayscale).toBe(0);
    expect(posterize?.patch.imageEffect).toBe('posterize');
    for (const preset of CARD_IMAGE_FILTER_PRESETS) {
      expect(preset.patch.brightness).toBeDefined();
      expect(preset.patch.contrast).toBeDefined();
    }
  });
});

describe('bentuk vektor dan efek teks', () => {
  it('menghasilkan titik poligon/bintang dengan jumlah benar', () => {
    expect(shapePoints('triangle')).toBe('50,3 97,97 3,97');
    expect(shapePoints('diamond')).toBe('50,3 97,50 50,97 3,50');
    expect(shapePoints('hexagon').split(' ')).toHaveLength(6);
    expect(shapePoints('octagon').split(' ')).toHaveLength(8);
    expect(shapePoints('polygon', 5).split(' ')).toHaveLength(5);
    expect(shapePoints('polygon', 3).split(' ')).toHaveLength(3);
    expect(shapePoints('star', 5).split(' ')).toHaveLength(10);
    expect(shapePoints('star', 6).split(' ')).toHaveLength(12);
    expect(HEART_PATH.startsWith('M50')).toBe(true);
    expect(CALLOUT_PATH.startsWith('M14')).toBe(true);
  });

  it('menormalisasi tipe bentuk baru dan jumlah sisi', () => {
    const shape = {
      id: 'sh-1',
      type: 'star' as const,
      x: 10,
      y: 5,
      widthMm: 30,
      heightMm: 20,
      rotation: 0,
      fill: '#1e4fd6',
      stroke: '#101e46',
      strokeWidth: 1,
      opacity: 1,
      visible: true,
      sides: 99
    };
    const normalized = normalizeCardTemplate({ shapes: [shape] });
    expect(normalized.shapes[0].type).toBe('star');
    expect(normalized.shapes[0].sides).toBe(12);
  });

  it('efek teks bawaan kosong dan tersusun bila diatur', () => {
    const item = {
      id: 'ct-1',
      text: 'Halo',
      font: 'sans' as const,
      customFont: '',
      color: '#111111',
      fontSize: 10,
      rotation: 0,
      align: 'left' as const,
      x: 10,
      y: 5,
      bold: false,
      italic: false,
      visible: true
    };
    const base = normalizeCardTemplate({ customTexts: [item] });
    expect(base.customTexts[0].strike).toBe(false);
    expect(base.customTexts[0].vertical).toBe(false);
    expect(base.customTexts[0].shadowBlur).toBe(0);
    expect(base.customTexts[0].outlineWidth).toBe(0);
    expect(base.customTexts[0].bgColor).toBeUndefined();
    expect(customTextEffectsStyle(base.customTexts[0])).toEqual({});

    const fx = normalizeCardTemplate({
      customTexts: [
        {
          ...item,
          strike: true,
          vertical: true,
          shadowColor: '#ff0000',
          shadowBlur: 6,
          shadowOffsetX: 3,
          shadowOffsetY: 4,
          outlineWidth: 2,
          outlineColor: '#00ff00',
          bgColor: '#AABBCC'
        }
      ]
    });
    expect(fx.customTexts[0].bgColor).toBe('#AABBCC');
    const style = customTextEffectsStyle(fx.customTexts[0]);
    expect(style.textShadow).toBe('3px 4px 6px #ff0000');
    expect(style.WebkitTextStroke).toBe('2px #00ff00');
    expect(style.textDecoration).toBe('line-through');
    expect(style.writingMode).toBe('vertical-rl');

    const badBg = normalizeCardTemplate({ customTexts: [{ ...item, bgColor: 'red' }] });
    expect(badBg.customTexts[0].bgColor).toBeUndefined();
  });
});

describe('efek objek dan gradasi', () => {
  const shapeItem = {
    id: 'sh-1',
    type: 'rect' as const,
    x: 10,
    y: 5,
    widthMm: 30,
    heightMm: 20,
    rotation: 0,
    fill: '#1e4fd6',
    stroke: '#101e46',
    strokeWidth: 1,
    opacity: 1,
    visible: true
  };
  const imageItem = {
    id: 'im-1',
    dataUrl: 'data:image/png;base64,AA',
    x: 20,
    y: 10,
    widthMm: 40,
    heightMm: 30,
    rotation: 0,
    opacity: 1,
    border: false,
    visible: true,
    cropX: 50,
    cropY: 50
  };

  it('memberi nilai bawaan efek dan mempertahankan yang diatur', () => {
    const base = normalizeCardTemplate({ shapes: [shapeItem], images: [imageItem] });
    expect(base.shapes[0].fxShadowBlur).toBe(0);
    expect(base.shapes[0].fxGlowBlur).toBe(0);
    expect(base.images[0].fxShadowColor).toBe('#000000');

    const custom = normalizeCardTemplate({
      shapes: [{ ...shapeItem, fxShadowBlur: 3.5, fxGlowBlur: 99, fxGlowColor: '#ff0000' }],
      images: [{ ...imageItem, fxShadowOffsetX: 2 }]
    });
    expect(custom.shapes[0].fxShadowBlur).toBe(3.5);
    expect(custom.shapes[0].fxGlowBlur).toBe(15);
    expect(custom.images[0].fxShadowOffsetX).toBe(2);
  });

  it('objectEffectsStyle menyusun drop-shadow dan kosong bila mati', () => {
    expect(objectEffectsStyle({})).toEqual({});
    expect(objectEffectsStyle({ fxShadowBlur: 0, fxGlowBlur: 0 })).toEqual({});
    expect(
      objectEffectsStyle({ fxShadowBlur: 2, fxShadowOffsetX: 1, fxShadowOffsetY: -1, fxShadowColor: '#ff0000' }).filter
    ).toBe('drop-shadow(1mm -1mm 2mm #ff0000)');
    const both = objectEffectsStyle({ fxShadowBlur: 2, fxGlowBlur: 5, fxGlowColor: '#00ff00' }).filter ?? '';
    expect(both).toContain('drop-shadow(0mm 0mm 5mm #00ff00)');
    expect(both).toContain('drop-shadow(0mm 0mm 2mm #000000)');
  });

  it('sudut gradasi bawaan 135 dan preset gradasi valid', () => {
    expect(normalizeCardTemplate({}).backgroundGradientAngle).toBe(135);
    expect(normalizeCardTemplate({}).backBackgroundGradientAngle).toBe(135);
    expect(normalizeCardTemplate({ backgroundGradientAngle: 45 }).backgroundGradientAngle).toBe(45);
    expect(normalizeCardTemplate({ backgroundGradientAngle: 999 }).backgroundGradientAngle).toBe(360);

    const navy = CARD_GRADIENT_PRESETS.find((p) => p.id === 'navy');
    expect(navy?.from).toBe('#16264d');
    for (const preset of CARD_GRADIENT_PRESETS) {
      expect(preset.from).toMatch(/^#[0-9a-f]{6}$/i);
      expect(preset.to).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe('validasi pra-cetak', () => {
  const shapeItem = {
    id: 'sh-1',
    type: 'rect' as const,
    x: 80,
    y: 5,
    widthMm: 30,
    heightMm: 20,
    rotation: 0,
    fill: '#1e4fd6',
    stroke: '#101e46',
    strokeWidth: 1,
    opacity: 1,
    visible: true
  };

  it('menghitung rasio kontras WCAG', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeGreaterThan(20.9);
    expect(contrastRatio('#123456', '#123456')).toBe(1);
    expect(contrastRatio('#ffffff', '#fefefe')).toBeLessThan(1.1);
  });

  it('template bawaan tidak menghasilkan peringatan', () => {
    expect(cardPrintWarnings(normalizeCardTemplate({}))).toEqual([]);
  });

  it('memperingatkan objek keluar batas, font hilang, QR dan margin', () => {
    const outOfBounds = cardPrintWarnings(normalizeCardTemplate({ shapes: [shapeItem] })).join(' ');
    expect(outOfBounds).toContain('melewati batas kartu');

    const missingFont = cardPrintWarnings(normalizeCardTemplate({ fontFamily: 'custom' })).join(' ');
    expect(missingFont).toContain('Font khusus dipilih');

    const lowContrast = cardPrintWarnings(
      normalizeCardTemplate({ qrColor: '#ffffff', qrBackgroundColor: '#fefefe' })
    ).join(' ');
    expect(lowContrast).toContain('Kontras QR');

    const zeroMargin = cardPrintWarnings(normalizeCardTemplate({ pageMarginMm: 0 })).join(' ');
    expect(zeroMargin).toContain('Margin halaman sangat kecil');
  });

  it('memperingatkan resolusi latar rendah berdasarkan ukuran asli gambar', () => {
    const tpl = normalizeCardTemplate({
      backgroundStyle: 'image',
      backgroundImageDataUrl: 'data:image/png;base64,AA'
    });
    const warnings = cardPrintWarnings(tpl, { front: { width: 100, height: 100 } }).join(' ');
    expect(warnings).toContain('resolusi rendah');
    const fine = cardPrintWarnings(tpl, { front: { width: 2000, height: 1200 } }).join(' ');
    expect(fine).not.toContain('resolusi rendah');
  });
});

describe('batch fase lanjutan', () => {
  it('nilai bawaan barcode/logo QR/bleed/safe-area/aset tertaut/path', () => {
    const base = normalizeCardTemplate({});
    expect(base.barcodeFormat).toBe('CODE128');
    expect(base.qrLogoEnabled).toBe(false);
    expect(base.bleedMm).toBe(0);
    expect(base.safeAreaMm).toBe(0);
    expect(base.paths).toEqual([]);
    expect(base.linkedAssets).toEqual([]);

    const custom = normalizeCardTemplate({
      barcodeFormat: 'EAN13',
      qrLogoEnabled: true,
      bleedMm: 99,
      safeAreaMm: 3,
      linkedAssets: [
        { id: 'a1', label: 'Logo', dataUrl: 'data:image/png;base64,AA' },
        { id: 'a2', label: 'Jelek', dataUrl: 'https://example.com/x.png' }
      ],
      images: [
        {
          id: 'im-1',
          dataUrl: 'data:image/png;base64,AA',
          x: 0,
          y: 0,
          widthMm: 10,
          heightMm: 10,
          rotation: 0,
          opacity: 1,
          border: false,
          visible: true,
          cropX: 50,
          cropY: 50,
          assetId: 'a1'
        }
      ]
    });
    expect(custom.barcodeFormat).toBe('EAN13');
    expect(custom.qrLogoEnabled).toBe(true);
    expect(custom.bleedMm).toBe(10);
    expect(custom.safeAreaMm).toBe(3);
    expect(custom.linkedAssets).toHaveLength(1);
    expect(custom.images[0].assetId).toBe('a1');
  });

  it('buildPathD lurus/halus/tertutup dan simplify membuang titik segaris', () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 }
    ];
    expect(buildPathD({ points: pts, smooth: false, closed: false })).toBe('M0 0 L10 0 L10 10');
    expect(buildPathD({ points: pts, smooth: false, closed: true }).endsWith(' Z')).toBe(true);
    const smooth = buildPathD({ points: pts, smooth: true, closed: true });
    expect(smooth).toContain(' C');
    expect(smooth.endsWith(' Z')).toBe(true);

    const simplified = simplifyPathPoints(
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 }
      ],
      1
    );
    expect(simplified).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 }
    ]);
  });

  it('harmoni warna dan ekstraksi palet', () => {
    expect(harmonyColors('#ff0000').complementary).toBe('#00ffff');
    expect(harmonyColors('#ff0000').triadic[0]).toBe('#00ff00');
    const pixels = new Uint8ClampedArray([
      255, 0, 0, 255,
      255, 0, 0, 255,
      255, 0, 0, 255,
      0, 0, 255, 255
    ]);
    const palette = extractPalette(pixels, 6);
    expect(palette[0]).toBe('#ff0000');
    expect(palette).toContain('#0000ff');
  });

  it('operasi piksel retouch bekerja pada data murni', () => {
    const solid = new Uint8ClampedArray(3 * 3 * 4).fill(100);
    for (let i = 3; i < solid.length; i += 4) solid[i] = 255;
    expect(sharpenPixels(solid, 3, 3)[4]).toBe(100);
    expect(blurPixels(solid, 3, 3, 1)[4]).toBe(100);

    const red = new Uint8ClampedArray([200, 30, 30, 255]);
    const fixed = reduceRedEyePixels(red);
    expect(fixed[0]).toBeLessThan(100);
    expect(fixed[1]).toBe(fixed[2]);
  });

  it('registry menandai batch lanjutan sebagai tested dan AI tetap deferred', () => {
    expect(studioFeatureById('pen-bezier')?.status).toBe('tested');
    expect(studioFeatureById('path-operations')?.status).toBe('tested');
    expect(studioFeatureById('image-retouching')?.status).toBe('tested');
    expect(studioFeatureById('smart-objects')?.status).toBe('tested');
    expect(studioFeatureById('excel-import')?.status).toBe('tested');
    expect(studioFeatureById('local-design-assistant')?.status).toBe('tested');
    expect(studioFeatureById('background-lab-ai')?.status).toBe('deferred');
  });
});

describe('cetak otomatis (audit)', () => {
  it('bawaan baru otomatis dan migrasi template lama berisi 4', () => {
    expect(normalizeCardTemplate({}).cardsPerPageAuto).toBe(true);
    expect(normalizeCardTemplate({ cardsPerPageAuto: false, cardsPerPage: 4 }).cardsPerPageAuto).toBe(true);
  });

  it('pilihan manual selain 4 tetap dipertahankan', () => {
    expect(normalizeCardTemplate({ cardsPerPageAuto: false, cardsPerPage: 8 }).cardsPerPageAuto).toBe(false);
    expect(normalizeCardTemplate({ cardsPerPageAuto: true, cardsPerPage: 8 }).cardsPerPageAuto).toBe(true);
  });

  it('grid otomatis memaksimalkan isi halaman A4 untuk kartu ID', () => {
    // Bawaan sedia kala: margin 10 mm, jarak 5 mm -> 2 × 4 pada A4.
    const grid = effectiveGrid(normalizeCardTemplate({}));
    expect(grid).toEqual({ columns: 2, rows: 4, count: 8 });
    // Margin/jarak 0 tetap memberi halaman penuh bila pengguna memilihnya.
    expect(effectiveGrid(normalizeCardTemplate({ pageMarginMm: 0, gapMm: 0 }))).toEqual({
      columns: 2,
      rows: 5,
      count: 10
    });
  });
});

describe('batch penutup semua fase', () => {
  it('buildPathD bezier memakai gagang per simpul', () => {
    const d = buildPathD({
      points: [
        { x: 0, y: 0, c2x: 10, c2y: 0 },
        { x: 20, y: 0, c1x: 10, c1y: 10 }
      ],
      bezier: true,
      closed: false,
      smooth: false
    });
    expect(d).toContain('C10 0, 10 10, 20 0');
  });

  it('flattenPathPoints meratakan kurva halus tertutup', () => {
    const flat = flattenPathPoints({
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 }
      ],
      closed: true,
      smooth: true,
      bezier: false
    });
    expect(flat.length).toBeGreaterThanOrEqual(40);
    expect(flat[0]).toEqual({ x: 0, y: 0 });
  });

  it('boolean union dan irisan dua persegi yang tumpang tindih', async () => {
    const square = (id: string, ox: number, oy: number) => ({
      id,
      points: [
        { x: ox, y: oy },
        { x: ox + 10, y: oy },
        { x: ox + 10, y: oy + 10 },
        { x: ox, y: oy + 10 }
      ],
      closed: true,
      smooth: false,
      bezier: false,
      fill: '#000000',
      stroke: '#000000',
      strokeWidth: 1,
      opacity: 1,
      visible: true
    });
    const bbox = (rings: Array<Array<{ x: number; y: number }>>) => {
      const pts = rings.flat();
      return {
        minX: Math.min(...pts.map((pt) => pt.x)),
        maxX: Math.max(...pts.map((pt) => pt.x)),
        minY: Math.min(...pts.map((pt) => pt.y)),
        maxY: Math.max(...pts.map((pt) => pt.y))
      };
    };
    const union = await booleanPathRings(square('a', 0, 0), square('b', 5, 5), 'union');
    expect(union.length).toBeGreaterThanOrEqual(1);
    expect(bbox(union)).toEqual({ minX: 0, maxX: 15, minY: 0, maxY: 15 });

    const intersection = await booleanPathRings(square('a', 0, 0), square('b', 5, 5), 'intersection');
    expect(bbox(intersection)).toEqual({ minX: 5, maxX: 10, minY: 5, maxY: 10 });
  });

  it('adjustBrightnessPixels menerangkan RGB saja', () => {
    const out = adjustBrightnessPixels(new Uint8ClampedArray([100, 100, 100, 255]), 1.22);
    expect(out[0]).toBe(122);
    expect(out[3]).toBe(255);
  });

  it('penomoran sertifikat dari template', () => {
    const tpl = normalizeCertificateTemplate({});
    expect(tpl.certNumberStart).toBe(1);
    expect(tpl.certNumberDigits).toBe(3);
    expect(formatCertificateNumber(tpl, 8, '2026-12-12')).toBe('008/SMP45-3/XII/2026');
    expect(formatCertificateNumber({ certNumberPrefix: 'SK-', certNumberStart: 10, certNumberDigits: 2 }, 1)).toBe('SK-10');
    expect(formatCertificateNumber({ certNumberPrefix: 'SK-', certNumberStart: 10, certNumberDigits: 2 }, 3)).toBe('SK-12');
  });
});

describe('geofence, bentrok jadwal, dan ekspor rekap', () => {
  it('haversine dan vonis geofence', () => {
    expect(haversineMeters({ latitude: -6.2, longitude: 106.8 }, { latitude: -6.2, longitude: 106.8 })).toBe(0);
    const jakartaBandung = haversineMeters(
      { latitude: -6.2, longitude: 106.8 },
      { latitude: -6.9, longitude: 107.6 }
    );
    expect(jakartaBandung).toBeGreaterThan(100000);
    expect(jakartaBandung).toBeLessThan(140000);

    expect(evaluateGeofence({ geofence_enabled: false }, null)).toEqual({ status: 'disabled' });
    expect(evaluateGeofence({ geofence_enabled: true, school_lat: null, school_lng: null }, null)).toEqual({
      status: 'no-school-point'
    });
    expect(
      evaluateGeofence({ geofence_enabled: true, school_lat: 0, school_lng: 0, geofence_radius_m: 200 }, null)
    ).toEqual({ status: 'no-position' });
    const outside = evaluateGeofence(
      { geofence_enabled: true, school_lat: 0, school_lng: 0, geofence_radius_m: 100 },
      { latitude: 0.01, longitude: 0 }
    );
    expect(outside.status).toBe('outside');
    const allowed = evaluateGeofence(
      { geofence_enabled: true, school_lat: 0, school_lng: 0, geofence_radius_m: 200 },
      { latitude: 0.0001, longitude: 0 }
    );
    expect(allowed.status).toBe('allowed');
  });

  const schedule = (over: Partial<ExamSchedule>): ExamSchedule =>
    ({
      id: 'sch',
      exam_id: 'exam-1',
      subject_id: 'sub-1',
      class_id: 'cls-1',
      exam_date: '2026-12-15',
      start_time: '08:00',
      end_time: '09:30',
      room: 'Lab 1',
      supervisor_id: 'teach-1',
      created_at: '2026-12-01T00:00:00.000Z',
      ...over
    }) as ExamSchedule;

  it('mendeteksi bentrok ruang, pengawas, dan kelas — berurutan tidak bentrok', () => {
    const a = schedule({ id: 'a' });
    const roomClash = schedule({ id: 'b', subject_id: 'sub-2', start_time: '09:00', end_time: '10:00' });
    expect(detectScheduleConflicts([a, roomClash]).join(' ')).toContain('Ruang Lab 1 bentrok');

    const supervisorClash = schedule({
      id: 'c',
      subject_id: 'sub-2',
      class_id: 'cls-2',
      room: 'Lab 2',
      start_time: '09:00',
      end_time: '10:00'
    });
    expect(detectScheduleConflicts([a, supervisorClash]).join(' ')).toContain('Pengawas');

    const classClash = schedule({
      id: 'd',
      subject_id: 'sub-2',
      room: 'Lab 2',
      supervisor_id: 'teach-2',
      start_time: '09:00',
      end_time: '10:00'
    });
    expect(detectScheduleConflicts([a, classClash]).join(' ')).toContain('Kelas');

    const backToBack = schedule({ id: 'e', subject_id: 'sub-2', start_time: '09:30', end_time: '11:00' });
    expect(detectScheduleConflicts([a, backToBack])).toEqual([]);
  });

  it('mendeteksi penugasan ganda dan kelas dengan dua guru', () => {
    const base: TeachingAssignment = {
      id: 'ta-1',
      subject_id: 'sub-1',
      class_id: 'cls-1',
      teacher_id: 'teach-1',
      academic_year_id: 'year-1',
      created_at: '2026-12-01T00:00:00.000Z'
    };
    const duplicate = { ...base, id: 'ta-2' } as TeachingAssignment;
    expect(detectTeachingAssignmentIssues([base, duplicate]).join(' ')).toContain('Penugasan ganda');

    const secondTeacher = { ...base, id: 'ta-3', teacher_id: 'teach-2' } as TeachingAssignment;
    expect(detectTeachingAssignmentIssues([base, secondTeacher]).join(' ')).toContain('dipegang 2 guru');
  });

  it('baris Excel rekap dan detail tersusun benar', () => {
    const students = [
      { id: 's1', nis: '1001', full_name: 'Budi Santoso', class_id: 'c1' }
    ] as unknown as Student[];
    const classes = [{ id: 'c1', name: '7A' }] as unknown as ClassRow[];
    const counts: Record<AttendanceStatus, number> = {
      present: 3,
      late: 1,
      absent: 0,
      sick: 1,
      excused: 0
    };
    const summary = buildRecapSummaryRows(students, classes, new Map([['s1', counts]]));
    expect(summary[0]).toEqual(['NIS', 'Nama Siswa', 'Kelas', 'Hadir', 'Terlambat', 'Alfa', 'Sakit', 'Izin', 'Total']);
    expect(summary[1]).toEqual(['1001', 'Budi Santoso', '7A', '3', '1', '0', '1', '0', '5']);

    const detail = buildRecapDetailRows(
      [
        {
          id: 'r1',
          student_id: 's1',
          schedule_id: null,
          qr_code_id: null,
          session_type: 'check_in',
          recorded_at: '2026-12-12T06:30:00.000Z',
          status: 'present',
          source: 'scanner',
          sync_id: null,
          device_id: null,
          created_by: null,
          notes: null
        }
      ] as never[],
      students,
      classes
    );
    expect(detail[0]).toEqual(['Tanggal', 'Waktu', 'NIS', 'Nama Siswa', 'Kelas', 'Status', 'Sesi']);
    expect(detail[1][0]).toBe('2026-12-12');
    expect(detail[1][2]).toBe('1001');
    expect(detail[1][5]).toBe('Hadir');
  });
});

describe('batch penutup lanjutan', () => {
  it('ringkasan naratif menyebut kelas tertinggi dan alpa terbanyak', () => {
    const students = [
      { id: 's1', nis: '1', full_name: 'Budi', class_id: 'c1' },
      { id: 's2', nis: '2', full_name: 'Ani', class_id: 'c2' }
    ] as unknown as Student[];
    const classes = [
      { id: 'c1', name: '7A' },
      { id: 'c2', name: '7B' }
    ] as unknown as ClassRow[];
    const rec = (id: string, studentId: string, status: AttendanceStatus) =>
      ({
        id,
        student_id: studentId,
        schedule_id: null,
        qr_code_id: null,
        session_type: 'check_in',
        recorded_at: '2026-12-12T00:30:00.000Z',
        status,
        source: 'scanner',
        sync_id: null,
        device_id: null,
        created_by: null,
        notes: null
      }) as never;
    const report = buildNarrativeReport({
      from: '2026-12-08',
      to: '2026-12-12',
      records: [
        rec('r1', 's1', 'present'),
        rec('r2', 's1', 'present'),
        rec('r3', 's1', 'late'),
        rec('r4', 's2', 'absent'),
        rec('r5', 's2', 'absent')
      ] as never[],
      students,
      classes
    });
    expect(report).toContain('tercatat 5 presensi');
    expect(report).toContain('Kehadiran tertinggi: kelas 7A (100%)');
    expect(report).toContain('Alpa terbanyak: Ani (2×)');
  });

  it('tautan template roundtrip dan menolak yang terlalu besar', () => {
    const tpl = normalizeCardTemplate({ schoolNameText: 'SMP Uji' });
    const code = encodeTemplateShare(tpl);
    expect(code).not.toBeNull();
    expect(decodeTemplateShare(code!)).not.toBeNull();
    expect(decodeTemplateShare(code!)?.schoolNameText).toBe('SMP Uji');
    expect(decodeTemplateShare('bukan-kode-valid!!!')).toBeNull();

    const huge = normalizeCardTemplate({
      customTexts: Array.from({ length: 30 }, (_, i) => ({
        id: `ct-${i}`,
        text: 'x'.repeat(400),
        font: 'sans' as const,
        customFont: '',
        color: '#111111',
        fontSize: 10,
        rotation: 0,
        align: 'left' as const,
        x: 1,
        y: 1,
        bold: false,
        italic: false,
        visible: true
      }))
    });
    expect(encodeTemplateShare(huge)).toBeNull();
  });

  it('struktur cadangan dapat diverifikasi', () => {
    const backup = assembleBackup({
      schoolSettings: null,
      students: [{ id: 's1' }],
      teachers: [],
      classes: [],
      academicYears: [],
      subjects: [],
      teachingAssignments: [],
      assessments: [],
      exams: [],
      examSchedules: [],
      examParticipants: [],
      certificates: [],
      qrCodes: [],
      cardTemplate: null,
      certificateTemplate: null
    });
    expect(backup.kind).toBe('epresensi-backup');
    expect(backup.version).toBe(1);
    expect(isBackupData(backup)).toBe(true);
    expect(isBackupData({})).toBe(false);
    expect(isBackupData(null)).toBe(false);
  });
});

describe('sinkronisasi template', () => {
  it('hash deterministik dan berbeda untuk isi berbeda', () => {
    expect(hashTemplateText('abc')).toBe(hashTemplateText('abc'));
    expect(hashTemplateText('abc')).not.toBe(hashTemplateText('abd'));
    expect(hashTemplateText('')).toBe(hashTemplateText(''));
  });

  it('hanya menerapkan remote yang lebih baru', () => {
    expect(shouldApplyRemote(null, '2026-01-01T00:00:00.000Z')).toBe(true);
    expect(shouldApplyRemote('2026-06-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toBe(false);
    expect(shouldApplyRemote('2026-01-01T00:00:00.000Z', '2026-06-01T00:00:00.000Z')).toBe(true);
    expect(shouldApplyRemote('2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toBe(false);
  });
});

describe('SIAS helper', () => {
  it('nomor surat berurutan per arah dengan bulan Romawi', () => {
    expect(nextLetterNumber([], 'masuk', '2026-12-05')).toBe('001/SM/XII/2026');
    expect(nextLetterNumber(['001/SM/XII/2026', '007/SM/XI/2026'], 'masuk', '2026-12-06')).toBe('008/SM/XII/2026');
    expect(nextLetterNumber(['008/SM/XII/2026'], 'keluar', '2026-12-06')).toBe('001/SK/XII/2026');
    expect(nextLetterNumber(['bukan-nomor', '003/SK/I/2025'], 'keluar', '2026-01-02')).toBe('004/SK/I/2026');
  });

  it('mutasi menentukan status aktif siswa', () => {
    expect(mutationStudentActive('masuk')).toBe(true);
    expect(mutationStudentActive('pindah_masuk')).toBe(true);
    expect(mutationStudentActive('pindah_keluar')).toBe(false);
    expect(mutationStudentActive('lulus')).toBe(false);
    expect(mutationStudentActive('keluar')).toBe(false);
  });

  it('persentase kehadiran aman untuk total nol', () => {
    expect(attendancePercent({ hadir: 0, sakit: 0, izin: 0, alpa: 0 })).toBe(0);
    expect(attendancePercent({ hadir: 8, sakit: 1, izin: 0, alpa: 1 })).toBe(80);
  });
});

describe('agenda SIAS', () => {
  it('menyaring agenda lampau dan mengurutkan terdekat', () => {
    const items = [
      { id: 'c', starts_on: '2026-12-20' },
      { id: 'a', starts_on: '2026-12-10' },
      { id: 'b', starts_on: '2026-12-15' }
    ];
    expect(upcomingAgenda(items, '2026-12-12', 5).map((i) => i.id)).toEqual(['b', 'c']);
    expect(upcomingAgenda(items, '2026-12-12', 1).map((i) => i.id)).toEqual(['b']);
    expect(upcomingAgenda(items, '2026-12-10').map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(upcomingAgenda(items, '2027-01-01')).toEqual([]);
  });
});

describe('batch editor visual: foto, logo, waktu, mask', () => {
  it('bentuk foto baru dipertahankan normalizer', () => {
    for (const shape of ['arch', 'hexagon', 'diamond'] as const) {
      expect(normalizeCardTemplate({ photoShape: shape }).photoShape).toBe(shape);
    }
  });

  it('field logo dinormalisasi dan dibatasi', () => {
    const logo = normalizeCardTemplate({ logoWidthMm: 99, logoOffsetXmm: -3, logoOffsetYmm: 4, logoRotation: 400 });
    expect(logo.logoWidthMm).toBe(25);
    expect(logo.logoOffsetXmm).toBe(-3);
    expect(logo.logoOffsetYmm).toBe(4);
    expect(logo.logoRotation).toBe(180);
    expect(normalizeCardTemplate({}).logoWidthMm).toBe(6);
  });

  it('waktu kegiatan tampil sebagai startDateTime/endDateTime', () => {
    const vars = cardTextVariables({
      schoolName: 'SMP',
      student,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      startTime: '07:30',
      endTime: '14:00',
      dateFormat: 'DD/MM/YYYY'
    });
    expect(vars.startDateTime).toBe('01/12/2026 07:30');
    expect(vars.endDateTime).toBe('31/12/2026 14:00');
    expect(vars.startDate).toBe('01/12/2026');
    const noClock = cardTextVariables({ schoolName: 'SMP', student, startDate: '2026-12-01' });
    expect(noClock.startDateTime).toBe('01/12/2026');
    expect(noClock.endDateTime).toBe('-');
  });

  it('waktu tidak valid dibuang normalizer', () => {
    expect(normalizeCardTemplate({ startTime: '25:99' }).startTime).toBe('');
    expect(normalizeCardTemplate({ endTime: '23:59' }).endTime).toBe('23:59');
  });

  it('rotasi kartu ikut memutar offset & rotasi logo', () => {
    const base = normalizeCardTemplate({ logoOffsetXmm: 2, logoOffsetYmm: 1, logoRotation: 0 });
    const rotated = rotateCardTemplate(base, 1);
    expect(rotated.logoOffsetXmm).toBe(-1);
    expect(rotated.logoOffsetYmm).toBe(2);
    expect(rotated.logoRotation).toBe(90);
  });
});


describe('cetak gambar penuh & area teks bebas', () => {
  it('ukuran dan jenis kertas beragam serta aman dinormalisasi', () => {
    expect(Object.keys(PAGE_FORMATS)).toEqual(expect.arrayContaining(['A3', 'A4', 'A5', 'A6', 'B4', 'B5', 'F4', 'Letter', 'Legal']));
    expect(PAGE_FORMATS.A3).toMatchObject({ widthMm: 297, heightMm: 420 });
    expect(PAGE_FORMATS.B5).toMatchObject({ widthMm: 176, heightMm: 250 });
    expect(Object.keys(PAPER_TYPES)).toEqual(expect.arrayContaining(['hvs', 'art_paper', 'glossy', 'sticker', 'karton', 'lainnya']));
    expect(normalizeCardTemplate({ paperType: 'sticker' }).paperType).toBe('sticker');
    expect(normalizeCardTemplate({ paperType: 'kertas-ajaib' as never }).paperType).toBe('hvs');
    expect(normalizeCardTemplate({ pageFormat: 'B5' }).pageFormat).toBe('B5');
    expect(pageDimensions(normalizeCardTemplate({ pageFormat: 'A3', pageOrientation: 'landscape' }))).toEqual({ widthMm: 420, heightMm: 297 });
  });

  it('margin dan jarak bawaan sedia kala (10 mm / 5 mm)', () => {
    const standard = normalizeCardTemplate({});
    expect(standard.pageMarginMm).toBe(10);
    expect(standard.gapMm).toBe(5);
    const zero = normalizeCardTemplate({ pageMarginMm: 0, gapMm: 0 });
    expect(effectiveGrid(zero).count).toBeGreaterThan(effectiveGrid(standard).count);
    expect(effectiveGrid(standard)).toMatchObject({ columns: 2, rows: 4, count: 8 });
  });

  it('area teks per elemen dan teks bebas dinormalisasi dan dibatasi', () => {
    const tpl = normalizeCardTemplate({
      textStyles: {
        name: { widthMm: 40, heightMm: 8 }
      } as never,
      customTexts: [
        {
          id: 'ct-area',
          text: 'Halo',
          font: 'sans',
          customFont: '',
          color: '#111111',
          fontSize: 12,
          rotation: 0,
          align: 'left',
          x: 2,
          y: 2,
          bold: false,
          italic: false,
          visible: true,
          widthMm: 999,
          heightMm: 7
        }
      ] as never
    });
    expect(tpl.textStyles.name.widthMm).toBe(40);
    expect(tpl.textStyles.name.heightMm).toBe(8);
    expect(tpl.customTexts[0].widthMm).toBe(180);
    expect(tpl.customTexts[0].heightMm).toBe(7);
    expect(normalizeCardTemplate({}).textStyles.name.widthMm).toBe(0);
  });
});


describe('margin cetak per sisi, header, footer, sudut', () => {
  it('margin seragam lama diwariskan ke semua sisi', () => {
    const tpl = normalizeCardTemplate({ pageMarginMm: 10 });
    expect(printMargins(tpl)).toMatchObject({ topMm: 10, rightMm: 10, bottomMm: 10, leftMm: 10, headerMm: 0, footerMm: 0, cornerRadiusMm: 0 });
  });

  it('sisi, header, footer, dan sudut bebas serta mengurangi luas grid', () => {
    const tpl = normalizeCardTemplate({
      pageMarginTopMm: 5,
      pageMarginRightMm: 0,
      pageMarginBottomMm: 80,
      pageMarginLeftMm: 2,
      pageHeaderMm: 8,
      pageFooterMm: 4,
      pageCornerRadiusMm: 3
    });
    expect(printMargins(tpl)).toEqual({ topMm: 5, rightMm: 0, bottomMm: 60, leftMm: 2, headerMm: 8, footerMm: 4, cornerRadiusMm: 3 });
    expect(printUsableSize(tpl)).toEqual({ widthMm: 208, heightMm: 220 });
    expect(effectiveGrid(tpl).rows).toBeLessThan(effectiveGrid(normalizeCardTemplate({})).rows);
  });

  it('nilai margin ekstrem dibatasi normalizer', () => {
    const tpl = normalizeCardTemplate({
      pageMarginTopMm: 999,
      pageHeaderMm: 999,
      pageCornerRadiusMm: 999
    });
    expect(tpl.pageMarginTopMm).toBe(60);
    expect(tpl.pageHeaderMm).toBe(100);
    expect(tpl.pageCornerRadiusMm).toBe(40);
    expect(normalizeCardTemplate({}).pageMarginTopMm).toBe(10);
  });
});


describe('perbaikan huruf terpotong: tinggi area minimum satu baris', () => {
  it('tinggi area teks bawaan yang terlalu kecil dinaikkan normalizer', () => {
    const tpl = normalizeCardTemplate({
      titleFontSize: 11,
      textStyles: { title: { fontSize: 20, lineHeight: 1.2, heightMm: 1 } } as never
    });
    // 20px * 1.2 / 3.7795 = 6,35 mm
    expect(tpl.textStyles.title.heightMm).toBeGreaterThanOrEqual(6.3);
    const fine = normalizeCardTemplate({
      textStyles: { title: { fontSize: 20, lineHeight: 1.2, heightMm: 10 } } as never
    });
    expect(fine.textStyles.title.heightMm).toBe(10);
  });

  it('tinggi kotak teks bebas yang terlalu kecil dinaikkan normalizer', () => {
    const tpl = normalizeCardTemplate({
      customTexts: [
        {
          id: 'ct-x', text: 'Halo', font: 'sans', customFont: '', color: '#111111',
          fontSize: 16, rotation: 0, align: 'left', x: 1, y: 1,
          bold: false, italic: false, visible: true, heightMm: 1
        }
      ] as never
    });
    // 16px * 1.2 / 3.7795 = 5,08 mm
    expect(tpl.customTexts[0].heightMm).toBeGreaterThanOrEqual(5);
  });
});


describe('preset potret kartu ID 85,6 × 54 mm', () => {
  it('tersedia banyak preset potret ukuran kartu ID dengan dimensi benar', () => {
    const portraitId = CARD_TEMPLATE_PRESETS.filter(
      (preset) => preset.patch.sizePreset === 'id-card' && preset.patch.orientation === 'portrait'
    );
    expect(portraitId.length).toBeGreaterThanOrEqual(25);
    for (const preset of portraitId) {
      const normalized = normalizeCardTemplate(preset.patch);
      expect(cardDimensions(normalized)).toEqual({ widthMm: 54, heightMm: 85.6 });
    }
    const ids = CARD_TEMPLATE_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});


describe('gradasi multi-warna & pola latar', () => {
  it('stops tidak valid disaring, kurang dari dua warna dibuang', () => {
    expect(gradientStopsOr(['#111111', 'merah', '#222222'])).toEqual(['#111111', '#222222']);
    expect(gradientStopsOr(['#111111'])).toBeUndefined();
    expect(gradientStopsOr('bukan-array')).toBeUndefined();
    expect(gradientStopsOr(['#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777'])?.length).toBe(6);
  });

  it('css gradasi 3+ warna memakai posisi merata', () => {
    expect(linearGradientCss(90, ['#000000', '#808080', '#ffffff'])).toBe('linear-gradient(90deg, #000000 0%, #808080 50%, #ffffff 100%)');
    expect(linearGradientCss(135, ['#111111', '#222222'])).toBe('linear-gradient(135deg, #111111 0%, #222222 100%)');
  });

  it('frontGradientStops memakai stops bila ada, selain itu pasangan lama', () => {
    expect(frontGradientStops(normalizeCardTemplate({ backgroundGradientStops: ['#111111', '#222222', '#333333'] }))).toEqual(['#111111', '#222222', '#333333']);
    expect(frontGradientStops(normalizeCardTemplate({ backgroundColor: '#101010', backgroundGradientTo: '#efefef' }))).toEqual(['#101010', '#efefef']);
  });

  it('pola latar dinormalisasi aman', () => {
    expect(normalizeCardTemplate({ backgroundPattern: 'checker', backgroundPatternOpacity: 5 }).backgroundPattern).toBe('checker');
    expect(normalizeCardTemplate({ backgroundPattern: 'checker', backgroundPatternOpacity: 5 }).backgroundPatternOpacity).toBe(1);
    expect(normalizeCardTemplate({ backgroundPattern: 'pola-ajaib' as never }).backgroundPattern).toBe('none');
  });

  it('ada preset potret dengan gradasi 3+ warna dan berpola', () => {
    const fancy = CARD_TEMPLATE_PRESETS.filter(
      (preset) => (preset.patch.backgroundGradientStops?.length ?? 0) >= 3 && (preset.patch.backgroundPattern ?? 'none') !== 'none'
    );
    expect(fancy.length).toBeGreaterThanOrEqual(10);
    for (const preset of fancy) {
      const normalized = normalizeCardTemplate(preset.patch);
      expect(normalized.backgroundGradientStops?.length).toBeGreaterThanOrEqual(3);
      expect(normalized.backgroundPattern).not.toBe('none');
      // Preset gradasi berpola kini ada yang potret (54x85,6) dan lanskap (85,6x54 / 100x65)
      const dims = cardDimensions(normalized);
      if (preset.patch.orientation === 'portrait') {
        expect(dims).toEqual({ widthMm: 54, heightMm: 85.6 });
      } else {
        expect(dims.widthMm).toBeGreaterThan(dims.heightMm);
      }
    }
  });
});


describe('kontrol skala cetak', () => {
  it('skala bawaan 100% dan dibatasi 50-200', () => {
    expect(normalizeCardTemplate({}).printScale).toBe(100);
    expect(printScaleOf(normalizeCardTemplate({}))).toBe(1);
    expect(normalizeCardTemplate({ printScale: 999 }).printScale).toBe(200);
    expect(normalizeCardTemplate({ printScale: 10 }).printScale).toBe(50);
    expect(printScaleOf(normalizeCardTemplate({ printScale: 150 }))).toBe(1.5);
  });

  it('kartu terskala dan grid otomatis menyesuaikan jumlahnya', () => {
    const half = normalizeCardTemplate({ printScale: 50, pageMarginMm: 0, gapMm: 0 });
    expect(scaledCardDimensions(half)).toEqual({ widthMm: 42.8, heightMm: 27 });
    expect(effectiveGrid(half).count).toBeGreaterThan(effectiveGrid(normalizeCardTemplate({})).count);
    const double = normalizeCardTemplate({ printScale: 200 });
    const dims = scaledCardDimensions(double);
    expect(dims.widthMm).toBeCloseTo(171.2);
    expect(dims.heightMm).toBeCloseTo(108);
    expect(effectiveGrid(double).count).toBeLessThan(effectiveGrid(normalizeCardTemplate({})).count);
  });
});


describe('cetak sisi belakang mandiri & mode campuran', () => {
  it('printMode back dipertahankan normalizer', () => {
    expect(normalizeCardTemplate({ printMode: 'back' }).printMode).toBe('back');
    expect(normalizeCardTemplate({ printMode: 'front-back' }).printMode).toBe('front-back');
    expect(normalizeCardTemplate({ printMode: 'bolak-balik' as never }).printMode).toBe('front');
  });

  it('blend mode dinormalisasi aman pada foto, teks bebas, dan bentuk', () => {
    expect(normalizeCardTemplate({ photoBlendMode: 'multiply' }).photoBlendMode).toBe('multiply');
    expect(normalizeCardTemplate({ photoBlendMode: 'aneh' as never }).photoBlendMode).toBe('normal');
    const shape = normalizeCardTemplate({
      shapes: [
        {
          id: 's1', type: 'rect', x: 1, y: 1, widthMm: 10, heightMm: 10, rotation: 0,
          fill: '#111111', stroke: '#222222', strokeWidth: 1, opacity: 1, visible: true, blendMode: 'overlay'
        }
      ] as never
    });
    expect(shape.shapes[0].blendMode).toBe('overlay');
    const custom = normalizeCardTemplate({
      customTexts: [
        {
          id: 'c1', text: 'Halo', font: 'sans', customFont: '', color: '#111111', fontSize: 10,
          rotation: 0, align: 'left', x: 1, y: 1, bold: false, italic: false, visible: true, blendMode: 'screen'
        }
      ] as never
    });
    expect(custom.customTexts[0].blendMode).toBe('screen');
  });
});


describe('skala piksel pratinjau cetak (zoom kanvas tidak bocor)', () => {
  it('kartu tampil persis selebar slotnya pada container berapa pun', () => {
    // Slot selebar cardW/pageW dari lebar container; kartu layout selebar
    // cardW*MM_TO_PX piksel, dikali previewPixelScale harus sama dengan slot.
    for (const containerW of [231, 360, 640, 794, 1200]) {
      const pageW = 210;
      const cardW = 54;
      const visual = cardW * 3.779527559 * previewPixelScale(containerW, pageW);
      expect(visual).toBeCloseTo((cardW / pageW) * containerW, 6);
    }
    expect(previewPixelScale(210 * 3.779527559, 210)).toBeCloseTo(1);
    expect(previewPixelScale(0, 210)).toBe(1);
  });
});


describe('variabel teks kelompok pada kartu', () => {
  it('{group} dan turunannya terisi dari kelompok siswa', () => {
    const vars = cardTextVariables({
      schoolName: 'SMP',
      student,
      groupName: 'OSIS',
      groupDescription: 'Organisasi siswa',
      groupMemberCount: 32
    });
    expect(vars.group).toBe('OSIS');
    expect(vars.groupName).toBe('OSIS');
    expect(vars.groupDescription).toBe('Organisasi siswa');
    expect(vars.groupCount).toBe('32');
  });

  it('tanpa kelompok menjadi tanda - dan jumlah 0', () => {
    const vars = cardTextVariables({ schoolName: 'SMP', student });
    expect(vars.group).toBe('-');
    expect(vars.groupCount).toBe('0');
  });
});


describe('elemen teks kelompok bawaan', () => {
  it('elemen group terdaftar dan tampil secara bawaan, bisa dimatikan', () => {
    expect(CARD_TEXT_ELEMENTS.some((e) => e.key === 'group')).toBe(true);
    expect(normalizeCardTemplate({}).showGroup).toBe(true);
    expect(normalizeCardTemplate({ showGroup: false }).showGroup).toBe(false);
    expect(normalizeCardTemplate({}).textStyles.group).toBeDefined();
  });
});


describe('skala font relatif luas kartu', () => {
  it('referensi 85,6x54 = 1, lebih besar membesar, lebih kecil mengecil', () => {
    expect(cardFontScale(normalizeCardTemplate({}))).toBeCloseTo(1);
    expect(cardFontScale(normalizeCardTemplate({ sizePreset: 'a6' }))).toBeGreaterThan(1.5);
    expect(cardFontScale(normalizeCardTemplate({ sizePreset: 'card-mini' }))).toBeLessThan(1);
    // Potret kartu ID (54 x 85,6) luasnya sama dengan referensi: tetap 1
    expect(cardFontScale(normalizeCardTemplate({ orientation: 'portrait' }))).toBeCloseTo(1);
  });
});


describe('pengaturan font khusus cetak', () => {
  it('normalize menjaga skala font (dibatasi 50-150) dan mode warna', () => {
    expect(normalizeCardTemplate({}).printFontScale).toBe(100);
    expect(normalizeCardTemplate({}).printFontColor).toBe('design');
    expect(normalizeCardTemplate({ printFontScale: 120, printFontColor: 'white' }).printFontScale).toBe(120);
    expect(normalizeCardTemplate({ printFontScale: 120, printFontColor: 'white' }).printFontColor).toBe('white');
    expect(normalizeCardTemplate({ printFontScale: 999 }).printFontScale).toBe(150);
    expect(normalizeCardTemplate({ printFontScale: 1 }).printFontScale).toBe(50);
    expect(normalizeCardTemplate({ printFontColor: 'aneh' as never }).printFontColor).toBe('design');
  });

  it('bawaan desain mengembalikan template yang sama (tanpa perubahan)', () => {
    const template = normalizeCardTemplate({});
    expect(withPrintFontSettings(template)).toBe(template);
    expect(printFontScaleOf(template)).toBe(1);
  });

  it('skala font mengalikan ukuran dasar, override gaya, dan teks bebas', () => {
    const base = normalizeCardTemplate({
      titleFontSize: 11,
      nameFontSize: 16,
      detailFontSize: 10,
      textStyles: {
        ...DEFAULT_CARD_TEMPLATE.textStyles,
        schoolName: { ...DEFAULT_CARD_TEMPLATE.textStyles.schoolName, fontSize: 20 }
      },
      customTexts: [
        { ...DEFAULT_CARD_TEMPLATE.customTexts[0], id: 'c1', text: 'Halo', fontSize: 12, color: '#123456' }
      ],
      printFontScale: 150
    });
    const print = withPrintFontSettings(base);
    expect(print.titleFontSize).toBeCloseTo(16.5);
    expect(print.nameFontSize).toBeCloseTo(24);
    expect(print.detailFontSize).toBeCloseTo(15);
    expect(print.textStyles.schoolName.fontSize).toBeCloseTo(30);
    // Override 0 tetap 0 (otomatis mengikuti ukuran dasar yang sudah diskala)
    expect(print.textStyles.title.fontSize).toBe(base.textStyles.title.fontSize);
    expect(print.customTexts[0].fontSize).toBeCloseTo(18);
    // Template asal tidak ikut berubah
    expect(base.titleFontSize).toBe(11);
  });

  it('warna font cetak menimpa semua warna teks, mode desain membiarkan', () => {
    const base = normalizeCardTemplate({ printFontColor: 'black' });
    const print = withPrintFontSettings(base);
    expect(print.textColor).toBe('#000000');
    expect(print.mutedTextColor).toBe('#000000');
    expect(Object.values(print.textColors).every((c) => c === '#000000')).toBe(true);
    const white = withPrintFontSettings(normalizeCardTemplate({ printFontColor: 'white' }));
    expect(white.textColor).toBe('#ffffff');
    expect(Object.values(white.textColors).every((c) => c === '#ffffff')).toBe(true);
  });
});


describe('pola latar baru', () => {
  it('semua pola terdaftar diterima normalizeCardTemplate', () => {
    const keys = Object.keys(CARD_BACKGROUND_PATTERNS);
    expect(keys.length).toBeGreaterThanOrEqual(17);
    for (const key of keys) {
      expect(normalizeCardTemplate({ backgroundPattern: key as never }).backgroundPattern).toBe(key);
    }
    expect(normalizeCardTemplate({ backgroundPattern: 'pola-aneh' as never }).backgroundPattern).toBe('none');
  });
});

describe('bentuk vektor dan grafis 3D baru', () => {
  const newTypes = ['blob', 'wave', 'arc', 'ribbon', 'burst', 'cloud', 'leaf', 'flower', 'shield', 'moon', 'lightning', 'crown', 'cube', 'sphere', 'pyramid'] as const;

  it('normalize menerima semua tipe bentuk baru', () => {
    for (const type of newTypes) {
      const shape = { id: `uji-${type}`, type, x: 5, y: 5, widthMm: 20, heightMm: 15, rotation: 0, fill: '#1e4fd6', stroke: '#101e46', strokeWidth: 1, opacity: 1, visible: true };
      const result = normalizeCardTemplate({ shapes: [shape] });
      expect(result.shapes?.[0]?.type).toBe(type);
    }
  });

  it('bentuk path punya jalur SVG, burst menghasilkan 24 titik', () => {
    for (const type of ['blob', 'wave', 'arc', 'ribbon', 'cloud', 'leaf', 'flower', 'shield', 'moon', 'lightning', 'crown'] as const) {
      expect(SHAPE_PATHS[type]).toBeTruthy();
    }
    expect(shapePoints('burst').split(' ')).toHaveLength(24);
    expect(shapePoints('star', 5).split(' ')).toHaveLength(10);
  });

  it('shadeColor menerangkan dan menggelapkan dengan benar', () => {
    expect(shadeColor('#000000', 100)).toBe('#ffffff');
    expect(shadeColor('#ffffff', -100)).toBe('#000000');
    expect(shadeColor('#808080', 0)).toBe('#808080');
    expect(shadeColor('#f00', 0)).toBe('#ff0000');
    expect(shadeColor('#1e4fd6', 50) > '#1e4fd6').toBe(true);
    expect(shadeColor('#1e4fd6', -50) < '#1e4fd6').toBe(true);
    expect(shadeColor('bukan-warna', 20)).toBe('bukan-warna');
  });
});

describe('gradasi radial dan preset baru', () => {
  it('radialGradientCss membentuk gradasi lingkaran', () => {
    expect(radialGradientCss(['#000000', '#ffffff'])).toBe('radial-gradient(circle at 30% 28%, #000000 0%, #ffffff 100%)');
    expect(radialGradientCss(['#123456'])).toBe('#123456');
    expect(normalizeCardTemplate({ backgroundStyle: 'radial' }).backgroundStyle).toBe('radial');
    expect(normalizeCardTemplate({ backBackgroundStyle: 'radial' }).backBackgroundStyle).toBe('radial');
  });

  it('id preset gradasi unik dan bertambah banyak', () => {
    const ids = CARD_GRADIENT_PRESETS.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(24);
    for (const id of ['aurora', 'neoncyber', 'lava', 'eskristal', 'mawaremas', 'pelangipastel']) {
      expect(ids).toContain(id);
    }
  });

  it('preset kartu baru valid, unik, dan patch-nya bertahan saat normalize', () => {
    const ids = CARD_TEMPLATE_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(70);
    for (const id of ['aurora-potret', 'neon-kota', 'batik-floral-potret', 'samudra-gelembung', 'retro-confetti-potret', 'emas-3d-potret', 'paper-cut-anak', 'royal-pita-potret']) {
      expect(ids).toContain(id);
    }
    const aurora = CARD_TEMPLATE_PRESETS.find((preset) => preset.id === 'aurora-potret');
    const merged = normalizeCardTemplate({ ...DEFAULT_CARD_TEMPLATE, ...aurora?.patch });
    expect(merged.backgroundStyle).toBe('radial');
    expect(merged.backgroundPattern).toBe('sparkles');
    const emas = CARD_TEMPLATE_PRESETS.find((preset) => preset.id === 'emas-3d-potret');
    const mergedEmas = normalizeCardTemplate({ ...DEFAULT_CARD_TEMPLATE, ...emas?.patch });
    expect((mergedEmas.shapes ?? []).map((s) => s.type)).toEqual(['sphere', 'cube', 'pyramid']);
    const confetti = CARD_TEMPLATE_PRESETS.find((preset) => preset.id === 'retro-confetti-potret');
    expect(normalizeCardTemplate({ ...DEFAULT_CARD_TEMPLATE, ...confetti?.patch }).backgroundPattern).toBe('confetti');
  });
});

describe('tema dan template studio pustaka baru', () => {
  it('semua template studio menunjuk tema yang ada dan id unik', () => {
    const ids = STUDIO_TEMPLATES.map((spec) => spec.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const spec of STUDIO_TEMPLATES) {
      expect(STUDIO_THEMES[spec.themeId]).toBeDefined();
    }
  });

  it('tema dan template koleksi baru terdaftar', () => {
    for (const themeId of ['auroraNight', 'sunsetTropis', 'hutanZamrud', 'emasMawar', 'neonCyber', 'batikModen', 'kopiSusu', 'pelangiPastel']) {
      expect(STUDIO_THEMES[themeId]).toBeDefined();
    }
    const ids = STUDIO_TEMPLATES.map((spec) => spec.id);
    for (const id of ['kartu-siswa-aurora', 'kartu-guru-neon', 'sertifikat-prestasi-emas', 'dashboard-pantauan-neon']) {
      expect(ids).toContain(id);
    }
  });
});
