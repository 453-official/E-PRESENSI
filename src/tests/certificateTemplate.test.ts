import { describe, expect, it } from 'vitest';
import {
  CERTIFICATE_PRESETS,
  CERTIFICATE_TEXT_PRESETS,
  CERT_BORDER_DESIGNS,
  CERT_DOC_CATEGORIES,
  CERT_DOC_TYPES,
  CERT_ELEMENT_ASSETS,
  CERT_CORNERS,
  CERT_PATTERNS,
  CERT_LAYOUTS,
  CERT_PRESET_CATEGORIES,
  certBlockLayout,
  certPatternStyle,
  certificatePresetPatch,
  normalizeCertificateTemplate
} from '../lib/certificateTemplate';

describe('pustaka model sertifikat', () => {
  it('menyediakan minimal 50 model dengan id unik dan kategori sah', () => {
    expect(CERTIFICATE_PRESETS.length).toBeGreaterThanOrEqual(50);
    const ids = CERTIFICATE_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    const categories = new Set(CERT_PRESET_CATEGORIES.map((item) => item.id));
    for (const preset of CERTIFICATE_PRESETS) {
      expect(categories.has(preset.category)).toBe(true);
      expect(['portrait', 'landscape']).toContain(preset.patch.orientation);
    }
  });

  it('setiap model dapat diterapkan ke template tanpa kehilangan blok', () => {
    for (const preset of CERTIFICATE_PRESETS) {
      const template = normalizeCertificateTemplate({ ...preset.patch });
      expect(template.titleText.length).toBeGreaterThan(0);
      for (const block of Object.values(template.blockTransforms)) {
        expect(Number.isFinite(block.x)).toBe(true);
        expect(Number.isFinite(block.scale)).toBe(true);
      }
    }
  });

  it('aset desain: pola, jenis dokumen, dan layout valid', () => {
    expect(certPatternStyle('none', '#1e4fd6')).toBeNull();
    expect(certPatternStyle('dots', '#1e4fd6')?.image).toContain('radial-gradient');
    const docIds = CERT_DOC_TYPES.map((item) => item.id);
    expect(new Set(docIds).size).toBe(docIds.length);
    const categories = new Set(CERT_DOC_CATEGORIES.map((item) => item.id));
    for (const item of CERT_DOC_TYPES) {
      expect(categories.has(item.category)).toBe(true);
      expect(item.title.trim().length).toBeGreaterThan(0);
      expect(item.body.trim().length).toBeGreaterThan(10);
      if (item.presetId) {
        expect(CERTIFICATE_PRESETS.some((preset) => preset.id === item.presetId)).toBe(true);
      }
    }
    for (const layout of CERT_LAYOUTS) {
      expect(Object.keys(layout.transforms)).toHaveLength(7);
    }
    const patternIds = CERT_PATTERNS.map((item) => item.id);
    expect(new Set(patternIds).size).toBe(patternIds.length);
    expect(patternIds.length).toBeGreaterThanOrEqual(15);
    const cornerIds = CERT_CORNERS.map((item) => item.id);
    expect(new Set(cornerIds).size).toBe(cornerIds.length);
    expect(cornerIds.length).toBeGreaterThanOrEqual(9);
    const borderIds = CERT_BORDER_DESIGNS.map((item) => item.id);
    expect(new Set(borderIds).size).toBe(borderIds.length);
    for (const design of CERT_BORDER_DESIGNS) {
      for (const layer of design.layers) {
        expect(layer.insetMm).toBeGreaterThan(0);
        expect(layer.widthMm).toBeGreaterThan(0);
        expect(layer.opacity).toBeGreaterThan(0);
        expect(layer.opacity).toBeLessThanOrEqual(1);
      }
    }
  });

  it('elemen ornamen dinormalkan dan aset unik', () => {
    const assetIds = CERT_ELEMENT_ASSETS.map((item) => item.id);
    expect(new Set(assetIds).size).toBe(assetIds.length);
    expect(assetIds.length).toBeGreaterThanOrEqual(20);
    const template = normalizeCertificateTemplate({
      elements: [
        { id: 'a', assetId: 'bintang', x: 10, y: -5, sizeMm: 30, rotation: 15, opacity: 0.5, locked: true },
        { id: 'b', assetId: 'tidak-ada', x: 0, y: 0 }
      ] as never
    });
    expect(template.elements).toHaveLength(1);
    expect(template.elements[0]).toMatchObject({
      id: 'a',
      assetId: 'bintang',
      sizeMm: 30,
      rotation: 15,
      opacity: 0.5,
      locked: true
    });
    expect(normalizeCertificateTemplate({ elements: [] }).elements).toEqual([]);
  });

  it('normalisasi menyimpan pola, ornamen sudut, dan emblem', () => {
    const template = normalizeCertificateTemplate({
      backgroundPattern: 'batik',
      cornerStyle: 'islamic',
      sealStyle: 'gold'
    });
    expect(template.backgroundPattern).toBe('batik');
    expect(template.cornerStyle).toBe('islamic');
    expect(template.sealStyle).toBe('gold');
    const fallback = normalizeCertificateTemplate({ backgroundPattern: 'tidak-ada' as never });
    expect(fallback.backgroundPattern).toBe('none');
    expect(fallback.cornerStyle).toBe('classic');
    expect(fallback.sealStyle).toBe('none');
    const print = normalizeCertificateTemplate({ marginMm: 20, kopMode: 'lengkap' });
    expect(print.marginMm).toBe(20);
    expect(print.kopMode).toBe('lengkap');
    const printFallback = normalizeCertificateTemplate({ marginMm: 999, kopMode: 'tidak-ada' as never });
    expect(printFallback.marginMm).toBe(30);
    expect(printFallback.kopMode).toBe('sederhana');
  });

  it('contoh teks piagam tidak kosong', () => {
    expect(CERTIFICATE_TEXT_PRESETS.length).toBeGreaterThanOrEqual(8);
    for (const preset of CERTIFICATE_TEXT_PRESETS) {
      expect(preset.bodyText.trim().length).toBeGreaterThan(20);
    }
  });

  it('model potret/lanskap menyesuaikan ukuran kertas', () => {
    const portrait = CERTIFICATE_PRESETS.find((preset) => preset.patch.orientation === 'portrait');
    const landscape = CERTIFICATE_PRESETS.find((preset) => preset.patch.orientation === 'landscape');
    expect(portrait).toBeTruthy();
    expect(landscape).toBeTruthy();
    expect(certificatePresetPatch({ sizeId: 'a4-landscape' }, portrait!).sizeId).toBe('a4-portrait');
    expect(certificatePresetPatch({ sizeId: 'f4-portrait' }, landscape!).sizeId).toBe('a4-landscape');
    expect(certificatePresetPatch({ sizeId: 'a4-portrait' }, portrait!).sizeId).toBeUndefined();
  });

  it('tata letak blok menggabungkan penyesuaian dengan susunan bawaan', () => {
    const layout = certBlockLayout({ title: { scale: 1.1 } });
    expect(layout.title.scale).toBe(1.1);
    expect(layout.title.x).toBe(0);
    expect(layout.name.scale).toBe(1);
  });
});
