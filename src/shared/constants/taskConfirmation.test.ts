import { describe, expect, it } from 'vitest';
import {
  CONFIRMATION_LABELS,
  TRACKER_BLOCK_LABELS,
  TRACKER_BLOCK_LEGEND,
  TRACKER_VISIBLE_TASK_BLOCK_TYPES,
} from './taskConfirmation';

describe('tracker task legend vs list status wording', () => {
  it('legend shows Unconfirmed, In progress and Completed', () => {
    expect([...TRACKER_VISIBLE_TASK_BLOCK_TYPES]).toEqual(['pending', 'active', 'completed']);
    expect(TRACKER_BLOCK_LEGEND.map((item) => item.label)).toEqual([
      'Unconfirmed',
      'In progress',
      'Completed',
    ]);
  });

  it('pending uses Unconfirmed; active uses In progress', () => {
    expect(TRACKER_BLOCK_LABELS.pending).toBe(CONFIRMATION_LABELS.not_updated);
    expect(TRACKER_BLOCK_LABELS.active).toBe(CONFIRMATION_LABELS.confirmed);
    expect(TRACKER_BLOCK_LABELS.pending).toBe('Unconfirmed');
    expect(TRACKER_BLOCK_LABELS.active).toBe('In progress');
  });
});
