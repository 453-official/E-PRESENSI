import { describe, expect, it } from 'vitest';
import {
  CERTIFICATE_PRESETS,
  CERTIFICATE_TEXT_PRESETS,
  CERT_PRESET_CATEGORIES,
  certBlockLayout,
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

  it('contoh teks piagam tidak kosong', () => {
    expect(CERTIFICATE_TEXT_PRESETS.length).toBeGreaterThanOrEqual(8);
    for (const preset of CERTIFICATE_TEXT_PRESETS) {
      expect(preset.bodyText.trim().length).toBeGreaterThan(20);
    }
  });

  it('tata letak blok menggabungkan penyesuaian dengan susunan bawaan', () => {
    const layout = certBlockLayout({ title: { scale: 1.1 } });
    expect(layout.title.scale).toBe(1.1);
    expect(layout.title.x).toBe(0);
    expect(layout.name.scale).toBe(1);
  });
});
