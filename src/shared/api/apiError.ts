import axios from 'axios';

export const isApiForbiddenError = (error: unknown): boolean => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const code = (error.response?.data as { code?: string } | undefined)?.code;
    if (status === 403 || code === 'FORBIDDEN') return true;
  }
  if (error instanceof Error) {
    return /permission|không có quyền|do not have (permission|access)|FORBIDDEN/i.test(
      error.message,
    );
  }
  return false;
};

export const getApiErrorMessage = (error: unknown, fallback = 'Request failed'): string => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) {
      return cleanApiValidationMessage(message);
    }
    const status = error.response?.status;
    if (status === 422) {
      return 'Dữ liệu không hợp lệ. Kiểm tra lại form rồi thử lại.';
    }
    if (status === 403) {
      return 'Bạn không có quyền thực hiện thao tác này.';
    }
    if (status === 404) {
      return 'Không tìm thấy dữ liệu.';
    }
  }
  if (error instanceof Error && error.message) {
    if (/status code 422/i.test(error.message)) {
      return 'Dữ liệu không hợp lệ. Kiểm tra lại form rồi thử lại.';
    }
    return error.message;
  }
  return fallback;
};

const cleanApiValidationMessage = (message: string): string => {
  const trimmed = message.replace(/^validation error:\s*/i, '').trim();
  const known: Record<string, string> = {
    'select a job title before saving': 'Chọn Position code / Job title trước khi lưu.',
    'staff is required for project tasks':
      'Project task cần chọn nhân viên — trừ khi chuyển sang Creative Department.',
    'department is invalid': 'Phòng ban không hợp lệ.',
    'department is required for project tasks': 'Project task cần chọn phòng ban.',
    'projectManager is required': 'Cần chọn Project Manager.',
    'taskName is required': 'Cần nhập tên task.',
    'A task with this name already exists':
      'Tên task này đã có trong danh sách. Đổi Task name rồi thử lại.',
    'A group with this name already exists': 'Tên group này đã tồn tại. Đổi tên group rồi thử lại.',
    'task is not awaiting Creative Head assignment':
      'Task này đã được Creative Head khác xử lý hoặc không còn trong hàng chờ.',
    'task is not awaiting Creative Manager assignment':
      'Task này không còn chờ Creative Manager xử lý.',
    'assignee must be a Creative Manager': 'Chỉ được assign cho Creative Manager.',
    'assign Creative Staff, not CM/CH': 'Chỉ được giao cho Creative Staff.',
    'split requires at least 2 subtasks': 'Chia nhỏ cần ít nhất 2 task.',
    'split requires at least 1 subtask': 'Cần ít nhất 1 task con.',
    'mode must be whole or split': 'Chỉ được chia task con (không còn giao nguyên).',
    'mode must be split': 'Chỉ được chia task con (không còn giao nguyên).',
    'chỉ hỗ trợ chia task con (mode=split)': 'Chỉ được chia task con (không còn giao nguyên).',
    'cmUserId is required': 'Chọn Creative Manager.',
    'chỉ đổi CM khi task đang chờ Creative Manager':
      'Chỉ đổi CM khi task đang chờ Creative Manager xử lý.',
    'chỉ Creative Head / Admin được đổi CM': 'Chỉ Creative Head / Admin được đổi CM.',
    'description is required before assigning CM': 'Cần fill brief trước khi assign CM.',
    'chỉ Admin / Head / người tạo task được sửa creative deadline':
      'Chỉ Admin / Head / PM của task hoặc người tạo được sửa Deadline Creative.',
    'chỉ Admin / Head / PM của task hoặc người tạo được sửa creative deadline':
      'Chỉ Admin / Head / PM của task hoặc người tạo được sửa Deadline Creative.',
    'chỉ CM hoặc Admin được tạo task con': 'Chỉ Creative Manager hoặc Admin được thêm task con.',
    "Only the assigned staff can update this task's status":
      'Only the assigned staff can update this status.',
    'Only the assigned staff can update this task status':
      'Only the assigned staff can update this status.',
  };
  return known[trimmed] ?? trimmed;
};

export const rethrowApiError = (error: unknown, fallback?: string): never => {
  throw new Error(getApiErrorMessage(error, fallback));
};
