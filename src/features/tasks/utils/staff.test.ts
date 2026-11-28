import { describe, expect, it } from 'vitest';
import { dedupeTaskStaff, formatTaskStaffNames } from './staff';

describe('dedupeTaskStaff', () => {
  it('keeps one row per userId', () => {
    expect(
      dedupeTaskStaff([
        { code: 'PO.009', name: 'Hoan Thong', userId: 'cm-1' },
        { code: 'PO.009', name: 'Hoan Thong', userId: 'cm-1' },
      ]),
    ).toEqual([{ code: 'PO.009', name: 'Hoan Thong', userId: 'cm-1' }]);
  });

  it('formats names without duplicates', () => {
    expect(
      formatTaskStaffNames([
        { code: 'A', name: 'Hoan Thong', userId: 'cm-1' },
        { code: 'A', name: 'Hoan Thong', userId: 'cm-1' },
      ]),
    ).toBe('Hoan Thong');
  });
});
