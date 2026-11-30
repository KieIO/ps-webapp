import type { Project } from '../schemas/project.schema';

/** Figma delete-project confirm body — task count + archive hint. */
export const deleteProjectConfirmDescription = (project: Pick<Project, 'taskCount'>): string => {
  const taskCount = project.taskCount ?? 0;
  return `Dự án cùng ${taskCount} task và lịch sử đánh giá sẽ bị xoá vĩnh viễn. Không thể hoàn tác. Nếu chỉ muốn ẩn khỏi danh sách, hãy lưu trữ dự án.`;
};
