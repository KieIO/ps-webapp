import { Input, message } from 'antd';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';

export type DeclineReasonModalOptions = {
  title: string;
  description: string;
  onConfirm: (reason: string) => void | Promise<void>;
};

/** Confirm decline with a required reason (CH / CM / Staff). */
export const openDeclineReasonModal = ({
  title,
  description,
  onConfirm,
}: DeclineReasonModalOptions): void => {
  let reason = '';

  openConfirmModal({
    title,
    content: description,
    okText: 'Từ chối',
    cancelText: 'Quay lại',
    tone: 'danger',
    extra: (
      <Input.TextArea
        rows={3}
        placeholder="Nhập lý do từ chối (bắt buộc)"
        maxLength={2000}
        onChange={(event) => {
          reason = event.target.value;
        }}
      />
    ),
    onOk: () => {
      const trimmed = reason.trim();
      if (!trimmed) {
        message.error('Vui lòng nhập lý do từ chối');
        return Promise.reject(new Error('decline reason required'));
      }
      return Promise.resolve(onConfirm(trimmed));
    },
  });
};
