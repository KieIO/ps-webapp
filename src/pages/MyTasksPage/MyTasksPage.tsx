import { TaskManagementView } from '@/features/tasks/components/TaskManagementView/TaskManagementView';

export default function MyTasksPage() {
  return (
    <TaskManagementView
      title="Project tasks"
      subtitle="Track tasks by project, deadline, staff, and evaluation results"
      taskCategory="project"
    />
  );
}
