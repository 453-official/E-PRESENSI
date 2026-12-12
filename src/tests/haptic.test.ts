import { afterEach, describe, expect, it, vi } from 'vitest';
import { haptic, hapticError, hapticSelect, hapticSuccess, hapticWarning } from '../lib/haptic';

describe('haptic feedback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tidak melempar galat bila vibrate tidak tersedia', () => {
    expect(() => hapticSuccess()).not.toThrow();
    expect(() => hapticWarning()).not.toThrow();
    expect(() => hapticError()).not.toThrow();
    expect(() => hapticSelect()).not.toThrow();
    expect(() => haptic([10, 20])).not.toThrow();
  });

  it('memanggil navigator.vibrate dengan pola yang benar bila tersedia', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { vibrate });
    hapticSuccess();
    expect(vibrate).toHaveBeenLastCalledWith([30, 40, 30]);
    hapticWarning();
    expect(vibrate).toHaveBeenLastCalledWith([120]);
    hapticError();
    expect(vibrate).toHaveBeenLastCalledWith([80, 40, 80]);
    hapticSelect();
    expect(vibrate).toHaveBeenLastCalledWith(15);
    haptic(42);
    expect(vibrate).toHaveBeenLastCalledWith(42);
  });
});
