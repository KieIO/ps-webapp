import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useDebounce } from 'use-debounce';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import { getApiErrorMessage } from '@/shared/api/apiError';
import { env } from '@/config/env';
import { getCapacityFormulaForCode } from '../../mock/capacityFormula.data';
import { useJobTitleList } from '../../hooks/useJobTitleList';
import { useUpdateJobTitleCapacity } from '../../hooks/useUpdateJobTitleCapacity';
import type { JobTitleListFilters, JobTitleListItem } from '../../schemas/title.schema';
import { CreateJobTitleModal } from '../CreateJobTitleModal/CreateJobTitleModal';
import { JobTitleFilters } from '../JobTitleFilters/JobTitleFilters';
import { JobTitleTable } from '../JobTitleTable/JobTitleTable';

const DEFAULT_FILTERS: JobTitleListFilters = {};

export type CapacityDraft = Pick<JobTitleListItem, 'dailyCapacityPoints' | 'taskConversionRatio'>;
export type CapacityDraftMap = Record<string, CapacityDraft>;

interface JobTitleListProps {
  showCapacityColumns?: boolean;
  editableCapacity?: boolean;
  /** Figma catalog page: flat filters + table, create lives in page header. */
  catalogLayout?: boolean;
  /** Capacity formula settings: catalog chrome + draft/save/restore flow. */
  capacityFormulaLayout?: boolean;
  drafts?: CapacityDraftMap;
  onDraftsChange?: (drafts: CapacityDraftMap) => void;
  saveRequestToken?: number;
  onSaveSettled?: (ok: boolean) => void;
  restoreRequestToken?: number;
  /** Rendered between filters and table (Figma formula hint). */
  banner?: ReactNode;
}

export function JobTitleList({
  showCapacityColumns = false,
  editableCapacity = false,
  catalogLayout = false,
  capacityFormulaLayout = false,
  drafts,
  onDraftsChange,
  saveRequestToken = 0,
  onSaveSettled,
  restoreRequestToken = 0,
  banner,
}: JobTitleListProps) {
  const [filters, setFilters] = useState<JobTitleListFilters>(DEFAULT_FILTERS);
  const [createOpen, setCreateOpen] = useState(false);
  const [debouncedSearch] = useDebounce(filters.search, 300);
  const lastSaveToken = useRef(0);
  const lastRestoreToken = useRef(0);
  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const { mutateAsync } = useUpdateJobTitleCapacity();
  const mutateAsyncRef = useRef(mutateAsync);
  mutateAsyncRef.current = mutateAsync;
  const onDraftsChangeRef = useRef(onDraftsChange);
  onDraftsChangeRef.current = onDraftsChange;
  const onSaveSettledRef = useRef(onSaveSettled);
  onSaveSettledRef.current = onSaveSettled;

  const queryFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch],
  );

  const { data, isLoading, refetch } = useJobTitleList(queryFilters);
  const items = data?.items ?? [];
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const refetchRef = useRef(refetch);
  refetchRef.current = refetch;

  const handleCapacityDraft = (
    id: string,
    payload: Pick<JobTitleListItem, 'dailyCapacityPoints' | 'taskConversionRatio'>,
  ) => {
    if (!onDraftsChange) return;
    const current = items.find((item) => item.id === id);
    if (!current) return;

    const matchesServer =
      current.dailyCapacityPoints === payload.dailyCapacityPoints &&
      current.taskConversionRatio === payload.taskConversionRatio;

    const next = { ...(drafts ?? {}) };
    if (matchesServer) {
      delete next[id];
    } else {
      next[id] = payload;
    }
    onDraftsChange(next);
  };

  useEffect(() => {
    if (
      !capacityFormulaLayout ||
      saveRequestToken === 0 ||
      saveRequestToken === lastSaveToken.current
    ) {
      return;
    }
    lastSaveToken.current = saveRequestToken;

    const entries = Object.entries(draftsRef.current ?? {});
    if (entries.length === 0) {
      onSaveSettledRef.current?.(true);
      return;
    }

    let settled = false;
    void (async () => {
      try {
        await Promise.all(entries.map(([id, payload]) => mutateAsyncRef.current({ id, payload })));
        onDraftsChangeRef.current?.({});
        settled = true;
        onSaveSettledRef.current?.(true);
      } catch {
        settled = true;
        onSaveSettledRef.current?.(false);
      }
    })();

    return () => {
      // React Strict Mode remounts effects; release the token so Save can retry.
      if (!settled) {
        lastSaveToken.current = saveRequestToken - 1;
      }
    };
  }, [capacityFormulaLayout, saveRequestToken]);

  useEffect(() => {
    if (
      !capacityFormulaLayout ||
      restoreRequestToken === 0 ||
      restoreRequestToken === lastRestoreToken.current
    ) {
      return;
    }

    // Wait for rows before consuming the token (filtered/empty load would otherwise no-op forever).
    const currentItems = itemsRef.current;
    if (currentItems.length === 0) return;

    lastRestoreToken.current = restoreRequestToken;
    const snapshot = currentItems;

    void (async () => {
      try {
        // Live API has no “defaults” endpoint — only re-seed from FE formula table in mock mode.
        if (env.useTitlesMock) {
          await Promise.all(
            snapshot.map((item) => {
              const defaults = getCapacityFormulaForCode(item.code);
              return mutateAsyncRef.current({
                id: item.id,
                payload: {
                  dailyCapacityPoints: defaults.dailyCapacityPoints,
                  taskConversionRatio: defaults.taskConversionRatio,
                },
              });
            }),
          );
        }
        onDraftsChangeRef.current?.({});
        await refetchRef.current();
        message.success(env.useTitlesMock ? 'Defaults restored' : 'Unsaved edits discarded');
      } catch (error: unknown) {
        message.error(getApiErrorMessage(error, 'Could not restore defaults'));
      }
    })();
  }, [capacityFormulaLayout, items.length, restoreRequestToken]);

  const filtersNode = (
    <JobTitleFilters
      filters={filters}
      onChange={setFilters}
      onReset={catalogLayout ? undefined : () => setFilters(DEFAULT_FILTERS)}
      catalogLayout={catalogLayout}
      hideLevelFilter={capacityFormulaLayout}
    />
  );

  const tableNode = (
    <JobTitleTable
      titles={items}
      loading={isLoading}
      showCapacityColumns={showCapacityColumns}
      editableCapacity={editableCapacity}
      catalogLayout={catalogLayout}
      capacityFormulaLayout={capacityFormulaLayout}
      drafts={drafts}
      onCapacityDraft={capacityFormulaLayout ? handleCapacityDraft : undefined}
    />
  );

  if (catalogLayout) {
    return (
      <>
        {filtersNode}
        {banner}
        {tableNode}
      </>
    );
  }

  return (
    <>
      {filtersNode}

      <CardWrapper
        title="Job titles"
        subtitle={`${data?.total ?? 0} total`}
        actions={
          editableCapacity ? undefined : (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              Create job title
            </Button>
          )
        }
      >
        {tableNode}
      </CardWrapper>

      {!editableCapacity && (
        <CreateJobTitleModal open={createOpen} onClose={() => setCreateOpen(false)} />
      )}
    </>
  );
}
