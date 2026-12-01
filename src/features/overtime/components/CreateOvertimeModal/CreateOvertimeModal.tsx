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

/** Figma From / To pair — still stores Ant `timeRange` tuple for existing OT logic. */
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
        <span className={styles.fieldLabel}>From</span>
        <TimePicker
          format="HH:mm"
          placeholder="Select time"
          style={{ width: '100%' }}
          value={draft[0]}
          disabledTime={disabledTime}
          hideDisabledOptions
          onChange={(next) => setPart(0, next)}
        />
      </div>
      <div className={styles.timeField}>
        <span className={styles.fieldLabel}>To</span>
        <TimePicker
          format="HH:mm"
          placeholder="Select time"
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
          <p className={styles.title}>New OT request</p>
          <p className={styles.caption}>
            The request is sent to the department head for approval. Actual OT hours update after
            completion.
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
            Cancel
          </Button>
          <Button
            type="primary"
            className={styles.submitBtn}
            loading={isPending}
            onClick={() => form.submit()}
          >
            Submit request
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
        <Form.Item
          name="otDate"
          label="OT date"
          rules={[{ required: true, message: 'Select a date' }]}
        >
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
          rules={[{ required: true, message: 'Select a time window' }, otTimeRangePastRule(otDate)]}
        >
          <OtTimeRangeFields key={String(open)} disabledTime={timeDisabled} />
        </Form.Item>

        <Form.Item
          name="projectId"
          label="Project"
          rules={[{ required: true, message: 'Select a project' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Select project"
            disabled={Boolean(defaultProjectId)}
            options={(projectList?.items ?? []).map((project) => ({
              value: project.id,
              label: project.name,
            }))}
          />
        </Form.Item>

        <Form.Item
          name="assigneeId"
          label="OT staff"
          rules={[{ required: true, message: 'Select staff' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Select staff"
            options={staffOptions}
          />
        </Form.Item>

        <Form.Item
          name="reasonCategories"
          label="OT reason"
          rules={[{ required: true, type: 'array', min: 1, message: 'Select at least one reason' }]}
        >
          <Select
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Select reasons"
            options={[...OT_REASON_CATEGORY_OPTIONS]}
            maxTagCount="responsive"
          />
        </Form.Item>

        <Form.Item
          name="estimatedHours"
          label="Estimated (hours)"
          extra="Auto-calculated from the selected time window"
          rules={[{ required: true, message: 'Select a time window to calculate hours' }]}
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
          label="Notes"
          rules={[{ required: true, message: 'Enter a detailed OT reason' }]}
        >
          <Input.TextArea rows={4} placeholder="Work to complete during OT" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
