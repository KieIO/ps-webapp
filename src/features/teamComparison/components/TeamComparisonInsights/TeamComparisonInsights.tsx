import { ArrowUpRight, CheckCircle2, CircleAlert, Presentation } from 'lucide-react';
import type { TeamComparisonInsight } from '../../utils/buildInsights';
import styles from './TeamComparisonInsights.module.scss';

interface TeamComparisonInsightsProps {
  monthLabel: string;
  insights: TeamComparisonInsight[];
}

function splitInsight(text: string): { title: string; detail: string | null } {
  const colon = text.indexOf(': ');
  if (colon > 0 && colon < 80) {
    return { title: text.slice(0, colon), detail: text.slice(colon + 2) };
  }
  const dash = text.indexOf(' — ');
  if (dash > 0) {
    return { title: text.slice(0, dash), detail: text.slice(dash + 3) };
  }
  return { title: text, detail: null };
}

function iconForInsight(insight: TeamComparisonInsight) {
  if (insight.id.includes('output')) return <Presentation size={16} aria-hidden />;
  if (insight.tone === 'positive') return <ArrowUpRight size={16} aria-hidden />;
  if (insight.tone === 'warning') return <CircleAlert size={16} aria-hidden />;
  return <CheckCircle2 size={16} aria-hidden />;
}

export function TeamComparisonInsights({ monthLabel, insights }: TeamComparisonInsightsProps) {
  const monthOnly = monthLabel.split('/')[0] ?? monthLabel;

  return (
    <article className={styles.panel}>
      <header className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Tóm tắt tháng {monthOnly}</h2>
      </header>

      {insights.length === 0 ? (
        <p className={styles.empty}>Chưa đủ dữ liệu cho kỳ này</p>
      ) : (
        <ul className={styles.list}>
          {insights.map((insight) => {
            const { title, detail } = splitInsight(insight.text);
            return (
              <li key={insight.id} className={`${styles.item} ${styles[insight.tone]}`}>
                <span className={styles.iconBubble}>{iconForInsight(insight)}</span>
                <div className={styles.copy}>
                  <p className={styles.title}>{title}</p>
                  {detail ? <p className={styles.detail}>{detail}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
