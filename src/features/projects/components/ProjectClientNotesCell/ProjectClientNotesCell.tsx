import { Tooltip } from 'antd';
import { useMemo } from 'react';
import { useClientNotes } from '@/features/client-notes/hooks/useClientNotes';
import type { ClientNote } from '@/features/client-notes/schemas/clientNote.schema';
import styles from './ProjectClientNotesCell.module.scss';

interface ProjectClientNotesCellProps {
  clientId: string | undefined;
  projectId: string;
}

const notePreview = (note: ClientNote): string => {
  const title = note.title.trim();
  const body = note.body.trim();
  if (title && body) return `${title}: ${body}`;
  return title || body;
};

/** Notes tied to this project, plus client-wide notes (no related project). */
const notesForProject = (notes: ClientNote[], projectId: string): ClientNote[] =>
  notes.filter((note) => !note.relatedProjectId || note.relatedProjectId === projectId);

export function ProjectClientNotesCell({ clientId, projectId }: ProjectClientNotesCellProps) {
  const { data, isLoading } = useClientNotes(clientId ?? '', { enabled: Boolean(clientId) });
  const relevant = useMemo(
    () => notesForProject(data?.items ?? [], projectId),
    [data?.items, projectId],
  );

  if (!clientId) return <span className={styles.empty}>—</span>;
  if (isLoading) return <span className={styles.muted}>…</span>;
  if (relevant.length === 0) return <span className={styles.empty}>—</span>;

  const previews = relevant.map(notePreview).filter(Boolean);
  const summary = previews.join(' · ');
  const title = previews.join('\n\n');

  return (
    <Tooltip title={<span className={styles.tooltip}>{title}</span>}>
      <span className={styles.truncate}>{summary}</span>
    </Tooltip>
  );
}
