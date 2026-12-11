import { describe, expect, it } from 'vitest';
import { resolveMode } from '../lib/displayMode';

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
