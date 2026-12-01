import { useMutation } from '@tanstack/react-query';
import { message } from 'antd';
import { myTaskApi } from '../api';

export type RemindMyTaskVariables = {
  id: string;
  /** Why the manager is reminding — drives success toast copy. */
  issue?: 'unconfirmed' | 'deadline_risk';
};

const mapRemindError = (raw: string): string => {
  if (raw.includes('no assignees with linked')) {
    return 'Could not send: staff has no linked account';
  }
  if (raw.includes('task has no assignees')) {
    return 'Could not send: task has no assignee';
  }
  if (raw.includes('no active assignees')) {
    return 'Could not send: no active staff to notify';
  }
  if (raw.includes('cancelled task')) {
    return 'Could not send: task is cancelled';
  }
  if (raw.includes('finished task')) {
    return 'Could not send: task is completed';
  }
  if (raw.includes('declined task')) {
    return 'Could not send: task was declined';
  }
  return raw || 'Could not send reminder';
};

const successCopy = (issue: RemindMyTaskVariables['issue'], count: number): string => {
  const noun =
    issue === 'deadline_risk'
      ? 'deadline reminder'
      : issue === 'unconfirmed'
        ? 'update reminder'
        : 'reminder';
  if (count > 1) {
    return `Sent ${noun} to ${count} people`;
  }
  return `Sent ${noun}`;
};

export const useRemindMyTask = () =>
  useMutation({
    mutationFn: ({ id }: RemindMyTaskVariables) => myTaskApi.remind(id),
    onSuccess: (result, variables) => {
      // Recipients get SSE; sender does not need inbox invalidation.
      message.success(successCopy(variables.issue, result.notifiedCount));
    },
    onError: (error: Error) => {
      message.error(mapRemindError(error.message || ''));
    },
  });
