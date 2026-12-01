import { useMutation, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { invalidateProjectAndTaskQueries } from '@/shared/utils/queryInvalidation';
import { myTaskApi } from '../api';
import type { AssignCreativeManagerRequest } from '../schemas/task.schema';

interface AssignCreativeManagerVariables {
  id: string;
  payload: AssignCreativeManagerRequest;
}

export const useAssignCreativeManager = () => {
  const queryClient = useQueryClient();
  const userId = useAppSelector((state) => state.auth.user?.id);

  return useMutation({
    mutationFn: ({ id, payload }: AssignCreativeManagerVariables) =>
      myTaskApi.assignCreativeManager(id, payload, userId),
    onSuccess: (_task, variables) => {
      invalidateProjectAndTaskQueries(queryClient);
      message.success(
        variables.payload.mode === 'split'
          ? 'Split and assigned subtasks to Staff.'
          : 'Task assigned to Staff. Staff has 15 minutes to confirm.',
      );
    },
    onError: (error: Error) => {
      message.error(error.message || 'Could not assign task to Staff');
    },
  });
};
