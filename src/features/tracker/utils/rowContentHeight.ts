import { TRACKER_ROW_HEIGHT } from '../constants';
import type { TrackerProject } from '../schemas/tracker.schema';
import type { ProjectRowLayout } from './blockLanes';

/** Rough average character width at tracker label font sizes (px). */
const AVG_CHAR_WIDTH = 6.5;

const NAME_CONTENT_WIDTH = 148;
const CELL_VERTICAL_PADDING = 12;
const NAME_LINE_HEIGHT = 16.8;
const SALES_LINE_HEIGHT = 12.6;
const SALES_GAP = 2;

function estimateLineCount(text: string, contentWidth: number): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const charsPerLine = Math.max(6, Math.floor(contentWidth / AVG_CHAR_WIDTH));
  return Math.ceil(trimmed.length / charsPerLine);
}

/**
 * Minimum row height so left-panel labels can wrap without clipping.
 * PM/CM is a fixed avatar chip row (see TrackerPmCmCell) — do not inflate by name length.
 */
export function estimateTrackerLeftRowHeight(project: TrackerProject): number {
  const nameLines = Math.max(1, estimateLineCount(project.name, NAME_CONTENT_WIDTH));
  const hasSales = Boolean(project.salesName?.trim());
  const nameHeight =
    CELL_VERTICAL_PADDING +
    nameLines * NAME_LINE_HEIGHT +
    (hasSales ? SALES_GAP + SALES_LINE_HEIGHT : 0);

  return Math.max(TRACKER_ROW_HEIGHT, nameHeight);
}

export function mergeProjectRowLayout(
  blockLayout: ProjectRowLayout,
  project: TrackerProject,
): ProjectRowLayout {
  const rowHeight = Math.max(blockLayout.rowHeight, estimateTrackerLeftRowHeight(project));
  return { ...blockLayout, rowHeight };
}
