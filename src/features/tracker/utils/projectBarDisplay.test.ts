import { describe, expect, it } from 'vitest';
import {
  formatProjectBarLabel,
  getBarElapsedFillPercent,
  getProjectBarFillPercent,
} from './projectBarDisplay';

describe('formatProjectBarLabel', () => {
  it('formats planned progress like Figma', () => {
    expect(formatProjectBarLabel({ name: 'ACCOR 1', totalSlides: 12, plannedSlides: 83 })).toBe(
      '12/83 slides · 14%',
    );
  });

  it('appends fill percent when planned is missing', () => {
    expect(
      formatProjectBarLabel({ name: 'christmas', totalSlides: 14, plannedSlides: null }, 55),
    ).toBe('14 slides · 55%');
  });

  it('falls back to calculated slides or name', () => {
    expect(formatProjectBarLabel({ name: 'christmas', totalSlides: 14, plannedSlides: null })).toBe(
      '14 slides',
    );
    expect(formatProjectBarLabel({ name: 'christmas', totalSlides: 0, plannedSlides: null })).toBe(
      'christmas',
    );
  });
});

describe('getProjectBarFillPercent', () => {
  it('uses slides ratio when planned is set', () => {
    expect(
      getProjectBarFillPercent(
        { totalSlides: 50, plannedSlides: 100 },
        '2026-11-01',
        '2026-11-30',
        '2026-11-15',
      ),
    ).toBe(50);
  });

  it('uses elapsed time when planned is missing', () => {
    expect(
      getProjectBarFillPercent(
        { totalSlides: 14, plannedSlides: null },
        '2026-11-01',
        '2026-11-11',
        '2026-11-06',
      ),
    ).toBe(50);
    expect(
      getProjectBarFillPercent(
        { totalSlides: 14, plannedSlides: null },
        '2026-11-01',
        '2026-11-11',
        '2026-10-20',
      ),
    ).toBe(0);
    expect(
      getProjectBarFillPercent(
        { totalSlides: 14, plannedSlides: null },
        '2026-11-01',
        '2026-11-11',
        '2026-11-20',
      ),
    ).toBe(100);
  });
});

describe('getBarElapsedFillPercent', () => {
  it('matches the time-based project fill path', () => {
    expect(getBarElapsedFillPercent('2026-11-01', '2026-11-11', '2026-11-06')).toBe(50);
  });
});
