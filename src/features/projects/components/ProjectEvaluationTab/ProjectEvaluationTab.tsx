import type { Project } from '../../schemas/project.schema';
import { PROJECT_TABLE_COLUMN_HEADERS } from '../../constants';
import styles from './ProjectEvaluationTab.module.scss';

interface ProjectEvaluationTabProps {
  project: Project;
}

const renderSection = (title: string, content: string) => (
  <section>
    <p className={styles.sectionTitle}>{title}</p>
    {content.trim() ? (
      <p className={styles.content}>{content}</p>
    ) : (
      <p className={styles.empty}>Not set</p>
    )}
  </section>
);

/** Head / Admin quality score + note (same fields as Evaluate project modal). */
export function ProjectEvaluationTab({ project }: ProjectEvaluationTabProps) {
  return (
    <div className={styles.stack}>
      {renderSection(PROJECT_TABLE_COLUMN_HEADERS.evaluation, project.evaluation ?? '')}
      {renderSection(PROJECT_TABLE_COLUMN_HEADERS.note, project.note ?? '')}
    </div>
  );
}
