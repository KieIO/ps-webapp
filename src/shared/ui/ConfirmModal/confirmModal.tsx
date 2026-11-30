import type { ReactNode } from 'react';
import { Modal, type ModalFuncProps } from 'antd';
import styles from './ConfirmModal.module.scss';

const INFO_HEXAGON_SRC = '/assets/icons/icon-info-hexagon-solid.svg';

export type ConfirmModalTone = 'danger' | 'default';

export type OpenConfirmModalOptions = {
  title: ReactNode;
  content?: ReactNode;
  okText?: string;
  cancelText?: string;
  tone?: ConfirmModalTone;
  onOk?: ModalFuncProps['onOk'];
  onCancel?: ModalFuncProps['onCancel'];
  okButtonProps?: ModalFuncProps['okButtonProps'];
  cancelButtonProps?: ModalFuncProps['cancelButtonProps'];
  width?: number;
  afterClose?: ModalFuncProps['afterClose'];
  /** Extra body below description (e.g. reason textarea). */
  extra?: ReactNode;
};

const renderBody = (title: ReactNode, content?: ReactNode, extra?: ReactNode) => (
  <div className={styles.body}>
    <img className={styles.icon} src={INFO_HEXAGON_SRC} alt="" width={44} height={44} />
    <div className={styles.title}>{title}</div>
    {content != null && content !== '' ? (
      typeof content === 'string' || typeof content === 'number' ? (
        <p className={styles.description}>{content}</p>
      ) : (
        <div className={styles.description}>{content}</div>
      )
    ) : null}
    {extra ? <div className={styles.extra}>{extra}</div> : null}
  </div>
);

/** Figma Modal/Dialog — shared confirm chrome for Popconfirm / Modal.confirm replacements. */
export function openConfirmModal({
  title,
  content,
  extra,
  okText = 'Xác nhận',
  cancelText = 'Huỷ',
  tone = 'danger',
  onOk,
  onCancel,
  okButtonProps,
  cancelButtonProps,
  width = 440,
  afterClose,
}: OpenConfirmModalOptions) {
  const danger = tone === 'danger';

  return Modal.confirm({
    className: styles.root,
    icon: null,
    centered: true,
    width,
    autoFocusButton: null,
    title: renderBody(title, content, extra),
    content: null,
    okText,
    cancelText,
    okButtonProps: {
      danger,
      type: 'primary',
      ...okButtonProps,
    },
    cancelButtonProps: {
      type: 'default',
      ...cancelButtonProps,
    },
    onOk,
    onCancel,
    afterClose,
  });
}
