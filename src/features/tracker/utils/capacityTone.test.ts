import { describe, expect, it } from 'vitest';
import { getTrackerCapacityTone } from './capacityTone';

describe('getTrackerCapacityTone', () => {
  it('returns empty when remaining is missing', () => {
    expect(getTrackerCapacityTone(undefined)).toBe('empty');
  });

  it('returns over when slides or DA are negative', () => {
    expect(getTrackerCapacityTone({ projectRemainingSlides: -1, creativeRemainingDA: 4 })).toBe(
      'over',
    );
    expect(getTrackerCapacityTone({ projectRemainingSlides: 8, creativeRemainingDA: -2 })).toBe(
      'over',
    );
  });

  it('returns near for low positive remaining', () => {
    expect(getTrackerCapacityTone({ projectRemainingSlides: 8, creativeRemainingDA: 2 })).toBe(
      'near',
    );
    expect(getTrackerCapacityTone({ projectRemainingSlides: 0, creativeRemainingDA: 0 })).toBe(
      'near',
    );
  });

  it('returns mid for moderate remaining', () => {
    expect(getTrackerCapacityTone({ projectRemainingSlides: 12, creativeRemainingDA: 3 })).toBe(
      'mid',
    );
    expect(getTrackerCapacityTone({ projectRemainingSlides: 16, creativeRemainingDA: 4 })).toBe(
      'mid',
    );
  });

  it('returns plenty for high remaining', () => {
    expect(getTrackerCapacityTone({ projectRemainingSlides: 20, creativeRemainingDA: 5 })).toBe(
      'plenty',
    );
    expect(getTrackerCapacityTone({ projectRemainingSlides: 24, creativeRemainingDA: 6 })).toBe(
      'plenty',
    );
  });
});
