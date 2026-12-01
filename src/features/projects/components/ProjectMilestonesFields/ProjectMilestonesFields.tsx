import { Button, Checkbox, DatePicker, Form, Input, InputNumber, Select } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import { DATE_FORMAT } from '@/config/constants';
import {
  MILESTONE_UNIT_LABELS,
  MILESTONE_UNITS,
  isSlidesOrDaUnit,
  type MilestoneUnit,
} from '../../schemas/milestone.schema';
import { milestoneFieldLabel } from '../../utils/milestoneFieldLabel';
import styles from '../EditProjectModal/EditProjectModal.module.scss';
import localStyles from './ProjectMilestonesFields.module.scss';

export type MilestoneFormRow = {
  id?: string;
  name: string;
  deadlineDate: Dayjs;
  outsideTimeline?: boolean;
  quantity?: number | null;
  unit?: MilestoneUnit | '';
  note?: string;
  completed?: boolean;
};

interface ProjectMilestonesFieldsProps {
  /** Inclusive project date bounds for the deadline picker. */
  startDate?: Dayjs | null;
  endDate?: Dayjs | null;
  disabled?: boolean;
  /** Only Edit Project / edit milestone — hide on Create project. */
  showCompleted?: boolean;
}

export function ProjectMilestonesFields({
  startDate,
  endDate,
  disabled,
  showCompleted = false,
}: ProjectMilestonesFieldsProps) {
  return (
    <section className={styles.section}>
      <p className={styles.sectionTitle}>Delivery milestones</p>
      <Form.List name="milestones">
        {(fields, { add, remove }) => (
          <div className={localStyles.list}>
            {fields.map((field) => (
              <MilestoneRow
                key={field.key}
                field={field}
                startDate={startDate}
                endDate={endDate}
                disabled={disabled}
                showCompleted={showCompleted}
                onRemove={() => remove(field.name)}
              />
            ))}
            <Button
              type="dashed"
              icon={<PlusOutlined />}
              onClick={() =>
                add({
                  name: '',
                  deadlineDate: startDate ?? undefined,
                  outsideTimeline: false,
                  quantity: null,
                  unit: 'others',
                  note: '',
                  completed: false,
                })
              }
              disabled={disabled}
              block
            >
              Add milestone
            </Button>
          </div>
        )}
      </Form.List>
    </section>
  );
}

function MilestoneRow({
  field,
  startDate,
  endDate,
  disabled,
  showCompleted,
  onRemove,
}: {
  field: { key: number; name: number };
  startDate?: Dayjs | null;
  endDate?: Dayjs | null;
  disabled?: boolean;
  showCompleted: boolean;
  onRemove: () => void;
}) {
  const form = Form.useFormInstance();
  const unit = Form.useWatch(['milestones', field.name, 'unit'], form) as
    | MilestoneUnit
    | ''
    | undefined;
  const outsideTimeline = Boolean(
    Form.useWatch(['milestones', field.name, 'outsideTimeline'], form),
  );
  const volumeRequired = isSlidesOrDaUnit(unit);

  return (
    <div className={localStyles.card}>
      <Form.Item
        name={[field.name, 'name']}
        label={milestoneFieldLabel('Milestone name', true)}
        rules={[{ required: true, message: 'Milestone name is required' }]}
      >
        <Input placeholder="e.g. Draft submission, Round 1 deadline" disabled={disabled} />
      </Form.Item>
      <Form.Item
        name={[field.name, 'outsideTimeline']}
        valuePropName="checked"
        extra="Allows dates outside the project Start–End (feedback, todo, note)."
      >
        <Checkbox disabled={disabled}>Outside project timeline</Checkbox>
      </Form.Item>
      <Form.Item
        name={[field.name, 'deadlineDate']}
        label={milestoneFieldLabel('Deadline date', true)}
        rules={[{ required: true, message: 'Deadline date is required' }]}
      >
        <DatePicker
          format={DATE_FORMAT}
          style={{ width: '100%' }}
          disabled={disabled}
          disabledDate={(current) => {
            if (!current || outsideTimeline) return false;
            if (startDate && current.isBefore(startDate, 'day')) return true;
            if (endDate && current.isAfter(endDate, 'day')) return true;
            return false;
          }}
        />
      </Form.Item>
      <div className={styles.rowThree}>
        <Form.Item name={[field.name, 'unit']} label={milestoneFieldLabel('Unit')}>
          <Select
            disabled={disabled}
            options={MILESTONE_UNITS.map((item) => ({
              value: item,
              label: MILESTONE_UNIT_LABELS[item],
            }))}
          />
        </Form.Item>
        <Form.Item
          name={[field.name, 'quantity']}
          label={milestoneFieldLabel('Volume', volumeRequired)}
          rules={
            volumeRequired
              ? [
                  { required: true, message: 'Volume is required when a unit is selected' },
                  {
                    type: 'integer',
                    min: 1,
                    message: 'Volume must be an integer ≥ 1',
                  },
                ]
              : undefined
          }
        >
          <InputNumber
            min={1}
            step={1}
            precision={0}
            style={{ width: '100%' }}
            disabled={disabled}
            placeholder="Integer"
          />
        </Form.Item>
        <Form.Item name={[field.name, 'note']} label="Note">
          <Input placeholder="Optional" disabled={disabled} />
        </Form.Item>
      </div>
      {showCompleted ? (
        <Form.Item name={[field.name, 'completed']} valuePropName="checked">
          <Checkbox disabled={disabled}>Completed</Checkbox>
        </Form.Item>
      ) : null}
      <Form.Item name={[field.name, 'id']} hidden>
        <Input />
      </Form.Item>
      <Button
        type="text"
        danger
        icon={<DeleteOutlined />}
        onClick={onRemove}
        disabled={disabled}
        className={localStyles.removeBtn}
      >
        Remove milestone
      </Button>
    </div>
  );
}
