import { CameraOutlined, UserOutlined } from '@ant-design/icons';
import { Avatar, Spin, Upload, message } from 'antd';
import type { UploadProps } from 'antd';
import { getAvatarTone } from '@/shared/utils/avatarTone';
import { resolveMediaUrl } from '@/shared/utils/mediaUrl';
import { getInitials } from '@/shared/utils/person';
import { useUploadUserAvatar } from '../../hooks/useUploadUserAvatar';
import styles from './UserAvatarUpload.module.scss';

const ACCEPTED = 'image/jpeg,image/jpg,image/png,image/webp';
const ACCEPTED_TYPES = new Set(ACCEPTED.split(','));
const MAX_BYTES = 2 * 1024 * 1024;

interface UserAvatarUploadProps {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  canEdit: boolean;
  size?: number;
}

export function UserAvatarUpload({
  userId,
  name,
  avatarUrl,
  canEdit,
  size = 72,
}: UserAvatarUploadProps) {
  const { mutate, isPending } = useUploadUserAvatar();
  const src = resolveMediaUrl(avatarUrl);
  const initials = getInitials(name);

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    // Empty type: let the server sniff magic bytes (some OS/browser combos omit MIME).
    if (file.type && !ACCEPTED_TYPES.has(file.type)) {
      message.error('Use a JPEG, PNG, or WebP image');
      return Upload.LIST_IGNORE;
    }
    if (file.size > MAX_BYTES) {
      message.error('Image must be 2 MB or smaller');
      return Upload.LIST_IGNORE;
    }
    mutate({ id: userId, file });
    return false;
  };

  const avatar = (
    <Avatar
      size={size}
      src={src}
      icon={!src && !initials ? <UserOutlined /> : undefined}
      style={src ? undefined : { backgroundColor: getAvatarTone(name) }}
      className={styles.avatar}
    >
      {!src ? initials : null}
    </Avatar>
  );

  if (!canEdit) {
    return <div className={styles.wrap}>{avatar}</div>;
  }

  return (
    <Upload
      accept={ACCEPTED}
      showUploadList={false}
      beforeUpload={beforeUpload}
      disabled={isPending}
      className={styles.upload}
    >
      <button
        type="button"
        className={styles.trigger}
        aria-label="Change avatar"
        disabled={isPending}
      >
        {avatar}
        <span className={styles.overlay}>
          {isPending ? <Spin size="small" /> : <CameraOutlined />}
        </span>
      </button>
    </Upload>
  );
}
