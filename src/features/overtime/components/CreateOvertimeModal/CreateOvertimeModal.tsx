import { Button, DatePicker, Form, Input, InputNumber, Modal, Select, TimePicker } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { DATE_FORMAT } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { useProjectList } from '@/features/projects/hooks/useProjectList';
import { useUserList } from '@/features/users/hooks/useUserList';
import { OT_REASON_CATEGORY_OPTIONS } from '../../constants';
import { useCreateOvertime } from '../../hooks/useOvertime';
import {
  buildOvertimeWriteFields,
  disabledTimeFromNow,
  hoursFromTimeRange,
  otTimeRangePastRule,
  shouldClearPastTimeRange,
} from '../../utils/otForm';
import styles from './CreateOvertimeModal.module.scss';

interface CreateOvertimeFormValues {
  projectId: string;
  assigneeId: string;
  otDate: Dayjs;
  timeRange: [Dayjs, Dayjs];
  estimatedHours: number;
  reasonCategories: string[];
  reason: string;
}

interface CreateOvertimeModalProps {
  open: boolean;
  onClose: () => void;
  defaultProjectId?: string;
}

type DisabledTime = ReturnType<typeof disabledTimeFromNow>;

/** Figma Từ / Đến pair — still stores Ant `timeRange` tuple for existing OT logic. */
function OtTimeRangeFields({
  value,
  onChange,
  disabledTime,
}: {
  value?: [Dayjs, Dayjs];
  onChange?: (value: [Dayjs, Dayjs] | undefined) => void;
  disabledTime: DisabledTime;
}) {
  const [draft, setDraft] = useState<[Dayjs | null, Dayjs | null]>([
    value?.[0] ?? null,
    value?.[1] ?? null,
  ]);

  // Sync Form → draft for complete ranges; clear draft when Form wipes a complete range.
  useEffect(() => {
    if (value?.[0] && value?.[1]) {
      setDraft([value[0], value[1]]);
      return;
    }
    if (value == null) {
      setDraft((prev) => (prev[0] && prev[1] ? [null, null] : prev));
    }
  }, [value]);

  const setPart = (index: 0 | 1, next: Dayjs | null) => {
    const start = index === 0 ? next : draft[0];
    const end = index === 1 ? next : draft[1];
    setDraft([start, end]);
    if (start && end) {
      onChange?.([start, end]);
      return;
    }
    onChange?.(undefined);
  };

  return (
    <div className={styles.row}>
      <div className={styles.timeField}>
        <span className={styles.fieldLabel}>Từ</span>
        <TimePicker
          format="HH:mm"
          placeholder="Chọn giờ"
          style={{ width: '100%' }}
          value={draft[0]}
          disabledTime={disabledTime}
          hideDisabledOptions
          onChange={(next) => setPart(0, next)}
        />
      </div>
      <div className={styles.timeField}>
        <span className={styles.fieldLabel}>Đến</span>
        <TimePicker
          format="HH:mm"
          placeholder="Chọn giờ"
          style={{ width: '100%' }}
          value={draft[1]}
          disabledTime={disabledTime}
          hideDisabledOptions
          onChange={(next) => setPart(1, next)}
        />
      </div>
    </div>
  );
}

export function CreateOvertimeModal({ open, onClose, defaultProjectId }: CreateOvertimeModalProps) {
  const [form] = Form.useForm<CreateOvertimeFormValues>();
  const { mutate, isPending } = useCreateOvertime();
  const { data: projectList } = useProjectList({});
  const otDate = Form.useWatch('otDate', form);
  const timeRange = Form.useWatch('timeRange', form) as [Dayjs, Dayjs] | undefined;
  // OT assignee = Staff only (employee), not Head/CH/Admin.
  const { data: staffList } = useUserList(
    { role: ROLES.EMPLOYEE, status: 'active' },
    { enabled: open },
  );
  const staffOptions = useMemo(
    () =>
      (staffList?.items ?? []).map((user) => ({
        value: user.id,
        label: user.name,
      })),
    [staffList?.items],
  );

  const timeDisabled = useMemo(() => disabledTimeFromNow(otDate), [otDate]);

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        projectId: defaultProjectId,
        otDate: dayjs(),
        reasonCategories: undefined,
      });
    } else {
      form.resetFields();
    }
  }, [open, defaultProjectId, form]);

  useEffect(() => {
    if (!open) return;
    form.setFieldValue('estimatedHours', hoursFromTimeRange(timeRange ?? null));
  }, [open, form, timeRange]);

  const handleOtDateChange = (value: Dayjs | null) => {
    const current = form.getFieldValue('timeRange') as [Dayjs, Dayjs] | undefined;
    if (shouldClearPastTimeRange(value, current)) {
      form.setFieldsValue({ timeRange: undefined, estimatedHours: undefined });
    }
  };

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  const handleFinish = (values: CreateOvertimeFormValues) => {
    const payload = buildOvertimeWriteFields(values);
    if (!payload) return;

    mutate(payload, {
      onSuccess: () => {
        form.resetFields();
        onClose();
      },
    });
  };

  return (
    <Modal
      title={
        <div className={styles.titleBlock}>
          <p className={styles.title}>Tạo yêu cầu OT</p>
          <p className={styles.caption}>
            Yêu cầu được gửi cho Trưởng phòng duyệt. Giờ OT thực tế cập nhật sau khi làm xong.
          </p>
        </div>
      }
      open={open}
      onCancel={handleClose}
      destroyOnHidden
      width={560}
      classNames={{ root: styles.root }}
      footer={
        <div className={styles.footer}>
          <Button className={styles.cancelBtn} onClick={handleClose} disabled={isPending}>
            Huỷ
          </Button>
          <Button
            type="primary"
            className={styles.submitBtn}
            loading={isPending}
            onClick={() => form.submit()}
          >
            Gửi yêu cầu
          </Button>
        </div>
      }
    >
      <Form
        form={form}
        layout="vertical"
        className={styles.form}
        onFinish={handleFinish}
        requiredMark={false}
      >
        <Form.Item name="otDate" label="Ngày OT" rules={[{ required: true, message: 'Chọn ngày' }]}>
          <DatePicker
            format={DATE_FORMAT}
            placeholder="dd/mm/yyyy"
            style={{ width: '100%' }}
            disabledDate={(current) => current.isBefore(dayjs(), 'day')}
            onChange={handleOtDateChange}
          />
        </Form.Item>

        <Form.Item
          name="timeRange"
          rules={[{ required: true, message: 'Chọn khung giờ' }, otTimeRangePastRule(otDate)]}
        >
          <OtTimeRangeFields key={String(open)} disabledTime={timeDisabled} />
        </Form.Item>

        <Form.Item
          name="projectId"
          label="Dự án"
          rules={[{ required: true, message: 'Chọn dự án' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Chọn dự án"
            disabled={Boolean(defaultProjectId)}
            options={(projectList?.items ?? []).map((project) => ({
              value: project.id,
              label: project.name,
            }))}
          />
        </Form.Item>

        <Form.Item
          name="assigneeId"
          label="Người làm OT"
          rules={[{ required: true, message: 'Chọn nhân sự' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Chọn staff"
            options={staffOptions}
          />
        </Form.Item>

        <Form.Item
          name="reasonCategories"
          label="Lý do OT"
          rules={[{ required: true, type: 'array', min: 1, message: 'Chọn ít nhất một lý do' }]}
        >
          <Select
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Chọn lý do"
            options={[...OT_REASON_CATEGORY_OPTIONS]}
            maxTagCount="responsive"
          />
        </Form.Item>

        <Form.Item
          name="estimatedHours"
          label="Ước tính (giờ)"
          extra="Tự tính từ khung giờ đã chọn"
          rules={[{ required: true, message: 'Chọn khung giờ để tính số giờ' }]}
        >
          <InputNumber
            style={{ width: '100%' }}
            min={0}
            step={0.01}
            disabled
            readOnly
            placeholder="0"
          />
        </Form.Item>

        <Form.Item
          name="reason"
          label="Ghi chú"
          rules={[{ required: true, message: 'Nhập mô tả chi tiết lý do OT' }]}
        >
          <Input.TextArea rows={4} placeholder="Việc cần làm trong giờ OT" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
