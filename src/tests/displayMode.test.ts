import { describe, expect, it } from 'vitest';
import { layoutWidth, resolveMode } from '../lib/displayMode';

describe('resolveMode (mode otomatis mengikuti perangkat)', () => {
  it('memakai mode HP untuk layar sempit', () => {
    expect(resolveMode(390, true)).toBe('mobile');
    expect(resolveMode(390, false)).toBe('mobile');
    expect(resolveMode(767, true)).toBe('mobile');
  });

  it('memakai mode Tablet untuk lebar menengah', () => {
    expect(resolveMode(820, true)).toBe('tablet');
    expect(resolveMode(820, false)).toBe('tablet');
    expect(resolveMode(1023, false)).toBe('tablet');
  });

  it('memakai mode Desktop untuk laptop/desktop lebar', () => {
    expect(resolveMode(1280, false)).toBe('desktop');
    expect(resolveMode(1024, false)).toBe('desktop');
    expect(resolveMode(1600, false)).toBe('desktop');
  });

  it('perangkat sentuh lebar (tablet lanskap) tetap Tablet, bukan Desktop', () => {
    expect(resolveMode(1024, true)).toBe('tablet');
    expect(resolveMode(1180, true)).toBe('tablet');
    expect(resolveMode(1366, true)).toBe('tablet');
  });

  it('layar sangat lebar pada perangkat sentuh boleh Desktop', () => {
    expect(resolveMode(1600, true)).toBe('desktop');
  });
});

describe('layoutWidth (viewport vs layar fisik)', () => {
  it('HP normal: viewport sama dengan layar fisik', () => {
    expect(layoutWidth(390, 390, 844)).toBe(390);
    expect(resolveMode(layoutWidth(390, 390, 844), true)).toBe('mobile');
  });

  it('HP dalam mode situs desktop tidak berubah jadi Tablet/Desktop', () => {
    // Huawei browser "Desktop site": viewport 980 px tetapi layar fisik 360 px.
    expect(layoutWidth(980, 360, 780)).toBe(360);
    expect(resolveMode(layoutWidth(980, 360, 780), true)).toBe('mobile');
    expect(resolveMode(layoutWidth(1200, 412, 915), true)).toBe('mobile');
  });

  it('HP lanskap tetap HP karena sisi pendek layar yang dipakai', () => {
    expect(layoutWidth(800, 360, 800)).toBe(360);
    expect(resolveMode(layoutWidth(800, 360, 800), true)).toBe('mobile');
  });

  it('tablet dan desktop asli tetap mendapat modenya', () => {
    expect(resolveMode(layoutWidth(834, 834, 1194), true)).toBe('tablet');
    expect(resolveMode(layoutWidth(1440, 1920, 1080), false)).toBe('desktop');
    expect(resolveMode(layoutWidth(1000, 1920, 1080), false)).toBe('tablet');
  });
});
