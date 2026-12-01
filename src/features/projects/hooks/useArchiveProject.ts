import { useMutation, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { invalidateProjectAndTaskQueries } from '@/shared/utils/queryInvalidation';
import { projectApi } from '../api';

export const useArchiveProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => projectApi.archive(id),
    onSuccess: () => {
      invalidateProjectAndTaskQueries(queryClient);
      message.success('Project archived');
    },
    onError: (error: Error) => {
      message.error(error.message || 'Could not archive project');
    },
  });
};

export const useUnarchiveProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => projectApi.unarchive(id),
    onSuccess: () => {
      invalidateProjectAndTaskQueries(queryClient);
      message.success('Project restored');
    },
    onError: (error: Error) => {
      message.error(error.message || 'Could not restore project');
    },
  });
};
