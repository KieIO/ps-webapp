import { TaskManagementView } from '@/features/tasks/components/TaskManagementView/TaskManagementView';

export default function MyTasksPage() {
  return (
    <TaskManagementView
      title="Task dự án"
      subtitle="Theo dõi task theo dự án, deadline, nhân sự và kết quả đánh giá"
      taskCategory="project"
    />
  );
}
