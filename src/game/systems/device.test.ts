import { describe, expect, it } from 'vitest';
import { isMobileDevice } from './device';

describe('isMobileDevice', () => {
  it('detects common phone user agents', () => {
    const environments = [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36',
      'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
      'Mozilla/5.0 (Windows Phone 10.0; Lumia 950) AppleWebKit/537.36 Edge/15.15063',
    ];
    for (const userAgent of environments) {
      expect(isMobileDevice({ userAgent, maxTouchPoints: 5, coarsePointer: true })).toBe(true);
    }
  });

  it('detects iPadOS with a desktop-like Macintosh user agent via coarse touch input', () => {
    const userAgent =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15';
    expect(isMobileDevice({ userAgent, maxTouchPoints: 5, coarsePointer: true })).toBe(true);
  });

  it('does not treat a desktop with a fine pointer as mobile', () => {
    const userAgent =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36';
    expect(isMobileDevice({ userAgent, maxTouchPoints: 0, coarsePointer: false })).toBe(false);
    expect(isMobileDevice({ userAgent, maxTouchPoints: 10, coarsePointer: false })).toBe(false);
  });

  it('does not rely on touch points alone without a coarse pointer', () => {
    const userAgent =
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36';
    expect(isMobileDevice({ userAgent, maxTouchPoints: 0, coarsePointer: true })).toBe(false);
  });

  it('ignores an empty environment', () => {
    expect(isMobileDevice({ userAgent: '', maxTouchPoints: 0, coarsePointer: false })).toBe(false);
  });
});
