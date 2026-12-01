import { useMutation, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import type { Role } from '@/config/permissions';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { invalidateProjectAndTaskQueries } from '@/shared/utils/queryInvalidation';
import { myTaskApi } from '../api';
import type { UpdateCreativePipelineRequest } from '../schemas/task.schema';

interface UpdateCreativePipelineVariables {
  id: string;
  payload: UpdateCreativePipelineRequest;
}

export const useUpdateCreativePipeline = () => {
  const queryClient = useQueryClient();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const role = useAppSelector((state) => state.auth.user?.role) as Role | undefined;

  return useMutation({
    mutationFn: ({ id, payload }: UpdateCreativePipelineVariables) =>
      myTaskApi.updateCreativePipeline(id, payload, userId, role),
    onSuccess: (_task, variables) => {
      invalidateProjectAndTaskQueries(queryClient);
      const added = variables.payload.addSubtasks?.length ?? 0;
      message.success(
        variables.payload.cmUserId
          ? 'Creative Manager updated. The new CM will be notified on the Creative queue.'
          : variables.payload.staffUserId
            ? 'Task updated and Staff reassigned. New staff has 15 minutes to confirm.'
            : added > 0
              ? `Added ${added} subtask(s).`
              : 'Creative task updated.',
      );
    },
    onError: (error: Error) => {
      message.error(error.message || 'Could not update Creative task');
    },
  });
};
