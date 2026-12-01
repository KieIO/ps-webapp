import { Button, DatePicker, Form, Input, InputNumber, Modal, Select, message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo } from 'react';
import { DATE_FORMAT } from '@/config/constants';
import { ROLES, type Role } from '@/config/permissions';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { TaskUrgencySelect } from '@/features/tasks/components/TaskUrgencySelect/TaskUrgencySelect';
import { EVALUATION_LEVEL_OPTIONS, EVALUATION_LEVEL_LABELS } from '../../constants';
import { useCreateProject } from '../../hooks/useCreateProject';
import { useProjectHeadOptions, useProjectPmOptions } from '../../hooks/useProjectList';
import { useDepartmentOptions } from '@/features/departments/hooks/useDepartmentOptions';
import { CREATE_PROJECT_DEFAULTS, resolveCreateDepartment } from '../../utils/projectDefaults';
import { computeProjectLevel } from '../../utils/projectLevel';
import {
  emptyPerson,
  findPersonOption,
  hasPersonUserId,
  resolvePersonFromForm,
  toPersonSelectOptions,
} from '../../utils/personRef';
import type {
  CreateProjectRequest,
  EvaluationLevel,
  PersonWithCode,
  Project,
  ProjectUrgency,
} from '../../schemas/project.schema';
import { ClientSelectField } from '../ClientSelectField/ClientSelectField';
import {
  ProjectMilestonesFields,
  type MilestoneFormRow,
} from '../ProjectMilestonesFields/ProjectMilestonesFields';
import { formRowsToMilestoneInputs } from '../../utils/milestoneForm';
import { toReplaceMilestonePayload, validateMilestones } from '../../utils/milestoneValidation';
import { canManageProjectMilestones } from '../../utils/milestoneAuth';
import styles from './CreateProjectModal.module.scss';

/** Roles that pre-fill Dept. head with the signed-in user when the modal opens. */
const DEPT_HEAD_AUTO_SELECT_ROLES: readonly Role[] = [ROLES.ADMIN, ROLES.HEAD];

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  /** Prefill project name when opened from create-task "+ Add". */
  initialName?: string;
  /** Called after a successful create (before close). */
  onCreated?: (project: Project) => void;
  /** Raise above Drawer (1000) when nested in Create Task. */
  zIndex?: number;
}

/** Create form omits API fields that are defaulted server-side / at submit (not collected in UI). */
type CreateProjectFormValues = Omit<
  CreateProjectRequest,
  'startDate' | 'endDate' | 'department' | 'evaluation' | 'status' | 'milestones'
> & {
  startDate: Dayjs;
  endDate: Dayjs;
  urgency: ProjectUrgency;
  milestones?: MilestoneFormRow[];
};

const buildDefaultValues = (initialName?: string): CreateProjectFormValues => ({
  clientId: '',
  name: initialName?.trim() ?? '',
  startDate: dayjs(),
  endDate: dayjs().add(2, 'week'),
  urgency: 'auto',
  departmentHead: emptyPerson(),
  brief: '',
  volume: 2,
  nature: 2,
  time: 2,
  additionalFactors: '',
  pm: emptyPerson(),
  salesName: '',
  note: '',
  plannedSlides: null,
  milestones: [],
});

export function CreateProjectModal({
  open,
  onClose,
  initialName,
  onCreated,
  zIndex,
}: CreateProjectModalProps) {
  const [form] = Form.useForm<CreateProjectFormValues>();
  const { mutate, isPending } = useCreateProject();
  const { data: headOptions = [] } = useProjectHeadOptions();
  const { data: pmOptions = [] } = useProjectPmOptions();
  const { items: departmentItems } = useDepartmentOptions({ enabled: open });
  const currentUser = useAppSelector((state) => state.auth.user);

  const defaultDepartmentHead = useMemo((): PersonWithCode | undefined => {
    if (!currentUser?.id || !currentUser.role) return undefined;
    if (!DEPT_HEAD_AUTO_SELECT_ROLES.includes(currentUser.role as Role)) return undefined;

    const match = headOptions.find((entry) => entry.userId === currentUser.id);
    if (!match) return undefined;

    return { code: match.code, name: match.name, userId: match.userId };
  }, [currentUser, headOptions]);

  const volume = Form.useWatch('volume', form);
  const nature = Form.useWatch('nature', form);
  const time = Form.useWatch('time', form);
  const watchedStart = Form.useWatch('startDate', form);
  const watchedEnd = Form.useWatch('endDate', form);
  const canEditMilestones = canManageProjectMilestones(currentUser?.role as Role | undefined);

  const previewLevel: EvaluationLevel | undefined =
    volume != null && nature != null && time != null
      ? computeProjectLevel(volume, nature, time)
      : undefined;

  // Reset the form only when the modal opens — not when head options finish loading.
  useEffect(() => {
    if (!open) return;
    form.setFieldsValue(buildDefaultValues(initialName));
  }, [open, form, initialName]);

  // Prefill dept. head without wiping fields the user may already have entered.
  useEffect(() => {
    if (!open || !defaultDepartmentHead) return;
    const currentUserId = form.getFieldValue(['departmentHead', 'userId']);
    if (currentUserId) return;
    form.setFieldValue('departmentHead', defaultDepartmentHead);
  }, [open, form, defaultDepartmentHead]);

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  const handleDepartmentHeadSelect = (userId: string | undefined) => {
    if (!userId) {
      form.setFieldValue('departmentHead', emptyPerson());
      return;
    }
    const head = findPersonOption(headOptions, userId);
    if (head) {
      form.setFieldValue('departmentHead', {
        code: head.code,
        name: head.name,
        userId: head.userId,
      });
    }
  };

  const handlePmSelect = (userId: string | undefined) => {
    if (!userId) {
      form.setFieldValue('pm', emptyPerson());
      return;
    }
    const pm = findPersonOption(pmOptions, userId);
    if (pm) {
      form.setFieldValue('pm', { code: pm.code, name: pm.name, userId: pm.userId });
    }
  };

  const handleFinish = (values: CreateProjectFormValues) => {
    const stored = form.getFieldsValue(true) as CreateProjectFormValues;
    const departmentHead = resolvePersonFromForm(
      values.departmentHead,
      stored.departmentHead,
      headOptions,
    );
    const pm = resolvePersonFromForm(values.pm, stored.pm, pmOptions);

    if (!hasPersonUserId(departmentHead) || !hasPersonUserId(pm)) {
      message.error('Please select a department head and PM from the list');
      return;
    }

    const department = resolveCreateDepartment(departmentItems.map((entry) => entry.code));
    if (!department) {
      message.error(
        'No departments configured. Add one in Settings → Department management, then try again.',
      );
      return;
    }

    const payload: CreateProjectRequest = {
      ...CREATE_PROJECT_DEFAULTS,
      clientId: values.clientId,
      name: values.name,
      // Calendar dates in VN (YYYY-MM-DD) — avoid toISOString UTC day-shift on Tracker.
      startDate: values.startDate.format('YYYY-MM-DD'),
      endDate: values.endDate.format('YYYY-MM-DD'),
      department,
      departmentHead,
      brief: values.brief ?? '',
      volume: values.volume,
      nature: values.nature,
      time: values.time,
      additionalFactors: values.additionalFactors ?? '',
      pm,
      salesName: values.salesName?.trim() ?? '',
      note: values.note ?? '',
      urgency: values.urgency,
      plannedSlides: values.plannedSlides ?? null,
    };

    if (canEditMilestones) {
      const milestoneInputs = formRowsToMilestoneInputs(values.milestones);
      const check = validateMilestones(milestoneInputs, {
        startDate: values.startDate.format('YYYY-MM-DD'),
        endDate: values.endDate.format('YYYY-MM-DD'),
      });
      if (!check.ok) {
        message.error(check.message);
        return;
      }
      payload.milestones = toReplaceMilestonePayload(milestoneInputs);
    }

    mutate(payload, {
      onSuccess: (project) => {
        form.resetFields();
        onCreated?.(project);
        onClose();
      },
    });
  };

  return (
    <Modal
      title={
        <div className={styles.titleBlock}>
          <p className={styles.title}>Create project</p>
          <p className={styles.caption}>
            New projects start as Not updated. You can assign tasks after creating.
          </p>
        </div>
      }
      open={open}
      onCancel={handleClose}
      destroyOnHidden
      width={560}
      zIndex={zIndex}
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
            Create project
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
          name="name"
          label="Project name"
          rules={[{ required: true, message: 'Project name is required' }]}
        >
          <Input placeholder="e.g. ACCOR Q4 Pitch" />
        </Form.Item>

        <Form.Item
          name="clientId"
          label="Client"
          rules={[{ required: true, message: 'Client is required' }]}
        >
          <ClientSelectField placeholder="Select client" />
        </Form.Item>

        <div className={styles.row}>
          <Form.Item
            name="startDate"
            label="Start date"
            rules={[{ required: true, message: 'Start date is required' }]}
          >
            <DatePicker format={DATE_FORMAT} placeholder="dd/mm/yyyy" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="endDate"
            label="End date"
            rules={[{ required: true, message: 'End date is required' }]}
          >
            <DatePicker format={DATE_FORMAT} placeholder="dd/mm/yyyy" style={{ width: '100%' }} />
          </Form.Item>
        </div>

        <div className={styles.row}>
          <Form.Item
            name="urgency"
            label="Priority"
            rules={[{ required: true, message: 'Urgency is required' }]}
          >
            <TaskUrgencySelect />
          </Form.Item>
          <Form.Item label="Level">
            <div className={styles.levelField} aria-live="polite">
              {previewLevel != null ? (
                EVALUATION_LEVEL_LABELS[previewLevel]
              ) : (
                <span className={styles.levelPlaceholder}>Select level</span>
              )}
            </div>
          </Form.Item>
        </div>

        <Form.Item
          name={['pm', 'userId']}
          label="Responsible PM"
          rules={[{ required: true, message: 'PM is required' }]}
        >
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Select PM"
            onChange={handlePmSelect}
            options={toPersonSelectOptions(pmOptions)}
          />
        </Form.Item>

        <Form.Item name="brief" label="Brief">
          <Input.TextArea rows={4} placeholder="Short description of client requirements" />
        </Form.Item>

        <Form.Item
          name="plannedSlides"
          label="Planned slides"
          extra="Optional — Tracker Total shows calculated/planned (e.g. 83/139)"
        >
          <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="e.g. 139" />
        </Form.Item>

        <section className={styles.section}>
          <p className={styles.sectionTitle}>People</p>
          <Form.Item
            name={['departmentHead', 'userId']}
            label="Dept. head"
            rules={[{ required: true, message: 'Department head is required' }]}
          >
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Select department head"
              onChange={handleDepartmentHeadSelect}
              options={toPersonSelectOptions(headOptions)}
            />
          </Form.Item>
          <Form.Item name="salesName" label="Sales" extra="">
            <Input maxLength={255} allowClear placeholder="e.g. Nguyen Van A" />
          </Form.Item>
        </section>

        <section className={styles.section}>
          <p className={styles.sectionTitle}>Evaluation</p>
          <div className={styles.rowThree}>
            <Form.Item
              name="volume"
              label="Volume"
              rules={[{ required: true, message: 'Volume is required' }]}
            >
              <Select options={[...EVALUATION_LEVEL_OPTIONS]} />
            </Form.Item>
            <Form.Item
              name="nature"
              label="Nature"
              rules={[{ required: true, message: 'Nature is required' }]}
            >
              <Select options={[...EVALUATION_LEVEL_OPTIONS]} />
            </Form.Item>
            <Form.Item
              name="time"
              label="Time"
              rules={[{ required: true, message: 'Time is required' }]}
            >
              <Select options={[...EVALUATION_LEVEL_OPTIONS]} />
            </Form.Item>
          </div>
          <Form.Item name="additionalFactors" label="Additional factors">
            <Input />
          </Form.Item>
        </section>

        <section className={styles.section}>
          <Form.Item name="note" label="Note">
            <Input.TextArea rows={2} />
          </Form.Item>
        </section>

        {canEditMilestones ? (
          <ProjectMilestonesFields startDate={watchedStart} endDate={watchedEnd} />
        ) : null}
      </Form>
    </Modal>
  );
}
