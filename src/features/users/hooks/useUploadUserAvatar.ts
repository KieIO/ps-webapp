import { useMutation, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useAppDispatch } from '@/shared/hooks/useAppDispatch';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { patchAuthUser } from '@/store/slices/authSlice';
import { userApi } from '../api';
import type { User } from '../schemas/user.schema';
import { authPatchFromProfile } from '../utils/authUserFromProfile';

interface UploadAvatarVariables {
  id: string;
  file: File;
}

export const useUploadUserAvatar = () => {
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();
  const actorId = useAppSelector((state) => state.auth.user?.id);

  return useMutation({
    mutationFn: ({ id, file }: UploadAvatarVariables) => userApi.uploadAvatar(id, file),
    onSuccess: (user: User) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.setQueryData(['users', user.id], user);
      if (actorId && actorId === user.id) {
        dispatch(patchAuthUser(authPatchFromProfile(user)));
      }
      message.success('Avatar updated');
    },
    onError: (error: Error) => {
      message.error(error.message || 'Failed to upload avatar');
    },
  });
};
