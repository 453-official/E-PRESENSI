import { describe, expect, it } from 'vitest';
import { STUDIO_FEATURES, studioFeatureById, type StudioFeatureStatus } from '../lib/featureRegistry';

describe('feature registry studio visual', () => {
  it('setiap fitur punya id unik dan status yang valid', () => {
    const valid: StudioFeatureStatus[] = [
      'planned',
      'in-development',
      'implemented',
      'tested',
      'passed',
      'failed',
      'deferred',
      'unsupported'
    ];
    const ids = STUDIO_FEATURES.map((feature) => feature.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const feature of STUDIO_FEATURES) {
      expect(valid).toContain(feature.status);
      expect(feature.phase).toBeGreaterThanOrEqual(1);
      expect(feature.phase).toBeLessThanOrEqual(8);
      expect(feature.title.trim().length).toBeGreaterThan(0);
    }
  });

  it('fitur fase 1 yang baru selesai terdaftar dengan status tested/passed', () => {
    expect(studioFeatureById('flip-horizontal-vertical')?.status).toBe('tested');
    expect(studioFeatureById('clipboard-objects')?.status).toBe('tested');
    expect(studioFeatureById('card-rotation')?.status).toBe('passed');
    expect(studioFeatureById('front-back-mode')?.status).toBe('passed');
    expect(studioFeatureById('tidak-ada')).toBeUndefined();
  });
});
