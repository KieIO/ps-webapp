import type { Project } from '../../schemas/project.schema';
import styles from './ProjectBriefTab.module.scss';

interface ProjectBriefTabProps {
  project: Project;
}

const renderSection = (title: string, content: string) => (
  <section>
    <p className={styles.sectionTitle}>{title}</p>
    {content.trim() ? (
      <p className={styles.content}>{content}</p>
    ) : (
      <p className={styles.empty}>Không có</p>
    )}
  </section>
);

export function ProjectBriefTab({ project }: ProjectBriefTabProps) {
  return (
    <div className={styles.stack}>
      {renderSection('Brief', project.brief)}
      {renderSection('Đánh giá', project.evaluation)}
      {renderSection('Ghi chú', project.note)}
      {renderSection('Yếu tố bổ sung', project.additionalFactors)}
    </div>
  );
}
