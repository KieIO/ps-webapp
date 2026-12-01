import { TaskManagementView } from '@/features/tasks/components/TaskManagementView/TaskManagementView';

export default function NonProjectTasksPage() {
  return (
    <TaskManagementView
      title="Non-project tasks"
      subtitle="Track internal tasks by deadline, staff, and evaluation results"
      taskCategory="non_project"
    />
  );
}
