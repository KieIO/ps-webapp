import { describe, expect, it } from 'vitest';
import { toReplaceMilestonePayload, validateMilestones } from './milestoneValidation';

const ctx = {
  startDate: '2026-09-01',
  endDate: '2026-09-30',
};

const base = {
  name: 'Nộp đợt 1',
  deadlineDate: '2026-09-10',
  outsideTimeline: false,
  quantity: 10,
  unit: 'slides' as const,
  note: '',
  completed: false,
};

describe('validateMilestones', () => {
  it('accepts milestones within the project date range', () => {
    expect(
      validateMilestones([{ ...base }, { ...base, name: 'Đợt 2', quantity: 20 }], ctx),
    ).toEqual({ ok: true });
  });

  it('rejects deadline outside project range', () => {
    const result = validateMilestones([{ ...base, deadlineDate: '2026-10-01' }], ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toMatch(/within the project schedule/);
    }
  });

  it('allows deadline outside project range when outsideTimeline is set', () => {
    expect(
      validateMilestones(
        [
          {
            ...base,
            deadlineDate: '2026-10-15',
            outsideTimeline: true,
            unit: 'others',
            quantity: null,
          },
        ],
        ctx,
      ),
    ).toEqual({ ok: true });
  });

  it('allows slides sum above the project totalSlides', () => {
    expect(
      validateMilestones(
        [
          { ...base, quantity: 60 },
          { ...base, name: 'Đợt 2', quantity: 50 },
          { ...base, name: 'DA', quantity: 80, unit: 'da' },
        ],
        ctx,
      ),
    ).toEqual({ ok: true });
  });

  it('rejects empty name', () => {
    const result = validateMilestones([{ ...base, name: '  ' }], ctx);
    expect(result.ok).toBe(false);
  });

  it('allows Others without quantity, and keeps a quantity when one is entered', () => {
    expect(
      validateMilestones(
        [
          {
            name: 'Full',
            deadlineDate: '2026-09-10',
            outsideTimeline: false,
            quantity: null,
            unit: 'others',
            note: '',
            completed: false,
          },
          {
            name: 'Full 2',
            deadlineDate: '2026-09-11',
            outsideTimeline: false,
            quantity: 100,
            unit: 'others',
            note: '',
            completed: false,
          },
        ],
        ctx,
      ),
    ).toEqual({ ok: true });
  });

  it('allows empty volume when unit is empty and quantity is null', () => {
    expect(
      validateMilestones(
        [
          {
            name: 'Kickoff',
            deadlineDate: '2026-09-10',
            outsideTimeline: false,
            quantity: null,
            unit: '',
            note: 'Họp nội bộ',
            completed: false,
          },
        ],
        ctx,
      ),
    ).toEqual({ ok: true });
  });

  it('rejects slides unit without quantity', () => {
    const result = validateMilestones(
      [
        {
          name: 'Bad',
          deadlineDate: '2026-09-10',
          outsideTimeline: false,
          quantity: null,
          unit: 'slides',
          note: '',
          completed: false,
        },
      ],
      ctx,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toMatch(/volume must be greater than 0/i);
    }
  });

  it('rejects non-integer quantity', () => {
    const result = validateMilestones([{ ...base, quantity: 3.1, unit: 'da' }], ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toMatch(/integer/i);
    }
  });
});

describe('toReplaceMilestonePayload', () => {
  it('keeps ids and normalizes empty volume to quantity null + unit ""', () => {
    expect(
      toReplaceMilestonePayload([
        {
          id: 'keep-me',
          name: 'A',
          deadlineDate: '2026-09-10T12:00:00.000Z',
          outsideTimeline: false,
          quantity: 10,
          unit: 'slides',
          note: ' x ',
          completed: true,
        },
        {
          id: 'empty',
          name: 'B',
          deadlineDate: '2026-09-11',
          outsideTimeline: false,
          quantity: null,
          unit: '',
          note: '',
          completed: false,
        },
        {
          name: 'C',
          deadlineDate: '2026-09-12',
          outsideTimeline: false,
          quantity: 8,
          unit: 'others',
          note: '',
          completed: false,
        },
      ]),
    ).toEqual([
      {
        id: 'keep-me',
        name: 'A',
        deadlineDate: '2026-09-10',
        outsideTimeline: false,
        quantity: 10,
        unit: 'slides',
        note: 'x',
        completed: true,
      },
      {
        id: 'empty',
        name: 'B',
        deadlineDate: '2026-09-11',
        outsideTimeline: false,
        quantity: null,
        unit: '',
        note: '',
        completed: false,
      },
      {
        name: 'C',
        deadlineDate: '2026-09-12',
        outsideTimeline: false,
        quantity: 8,
        unit: 'others',
        note: '',
        completed: false,
      },
    ]);
  });
});
