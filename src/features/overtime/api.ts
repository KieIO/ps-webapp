import api from '@/shared/api/base.api';
import { getApiErrorMessage } from '@/shared/api/apiError';
import { z } from 'zod';
import {
  AssignableOtTaskSchema,
  AssignOtTaskRequestSchema,
  CreateOvertimeRequestSchema,
  OvertimeDashboardSchema,
  OvertimeListFiltersSchema,
  OvertimeProjectSchema,
  OvertimeRecordSchema,
  OvertimeSettingsSchema,
  RejectOvertimeRequestSchema,
  ReviewOtResultRequestSchema,
  UpdateOvertimeRequestSchema,
  type AssignableOtTask,
  type AssignOtTaskRequest,
  type CreateOvertimeRequest,
  type OvertimeDashboard,
  type OvertimeListFilters,
  type OvertimeProject,
  type OvertimeRecord,
  type OvertimeSettings,
  type RejectOvertimeRequest,
  type ReviewOtResultRequest,
  type UpdateOvertimeRequest,
} from './schemas/overtime.schema';

export const overtimeApi = {
  getList: async (filters: OvertimeListFilters = {}): Promise<OvertimeRecord[]> => {
    const params = OvertimeListFiltersSchema.parse(filters);
    const response = await api.get('/overtime', { params }).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not load OT list'));
    });
    return z.array(OvertimeRecordSchema).parse(response.data);
  },

  getProjectOptions: async (fromDate: string, toDate: string): Promise<OvertimeProject[]> => {
    const response = await api
      .get('/overtime/project-options', { params: { fromDate, toDate } })
      .catch((error: unknown) => {
        throw new Error(getApiErrorMessage(error, 'Could not load OT project list'));
      });
    return z.array(OvertimeProjectSchema).parse(response.data);
  },

  getPending: async (): Promise<OvertimeRecord[]> => {
    const response = await api.get('/overtime/pending').catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not load pending OT'));
    });
    return z.array(OvertimeRecordSchema).parse(response.data);
  },

  getById: async (id: string): Promise<OvertimeRecord> => {
    const response = await api.get(`/overtime/${id}`).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not load OT details'));
    });
    return OvertimeRecordSchema.parse(response.data);
  },

  create: async (payload: CreateOvertimeRequest): Promise<OvertimeRecord> => {
    const data = CreateOvertimeRequestSchema.parse(payload);
    const response = await api.post('/overtime', data).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not create OT request'));
    });
    return OvertimeRecordSchema.parse(response.data);
  },

  update: async (id: string, payload: UpdateOvertimeRequest): Promise<OvertimeRecord> => {
    const data = UpdateOvertimeRequestSchema.parse(payload);
    const response = await api.patch(`/overtime/${id}`, data).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not update OT request'));
    });
    return OvertimeRecordSchema.parse(response.data);
  },

  approve: async (id: string): Promise<OvertimeRecord> => {
    const response = await api.post(`/overtime/${id}/approve`).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not approve OT'));
    });
    return OvertimeRecordSchema.parse(response.data);
  },

  reject: async (id: string, payload: RejectOvertimeRequest): Promise<OvertimeRecord> => {
    const data = RejectOvertimeRequestSchema.parse(payload);
    const response = await api.post(`/overtime/${id}/reject`, data).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not reject OT'));
    });
    return OvertimeRecordSchema.parse(response.data);
  },

  assignTask: async (id: string, payload: AssignOtTaskRequest): Promise<OvertimeRecord> => {
    const data = AssignOtTaskRequestSchema.parse(payload);
    const response = await api.post(`/overtime/${id}/assign-task`, data).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not assign OT task'));
    });
    return OvertimeRecordSchema.parse(response.data);
  },

  getAssignableTasks: async (id: string): Promise<AssignableOtTask[]> => {
    const response = await api.get(`/overtime/${id}/assignable-tasks`).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not load assignable tasks'));
    });
    return z.array(AssignableOtTaskSchema).parse(response.data);
  },

  reviewResult: async (id: string, payload: ReviewOtResultRequest): Promise<OvertimeRecord> => {
    const data = ReviewOtResultRequestSchema.parse(payload);
    const response = await api
      .post(`/overtime/${id}/review-result`, data)
      .catch((error: unknown) => {
        throw new Error(getApiErrorMessage(error, 'Could not review OT result'));
      });
    return OvertimeRecordSchema.parse(response.data);
  },

  getDashboard: async (year: number, month: number): Promise<OvertimeDashboard> => {
    const response = await api
      .get('/overtime/dashboard', { params: { year, month } })
      .catch((error: unknown) => {
        throw new Error(getApiErrorMessage(error, 'Could not load OT dashboard'));
      });
    return OvertimeDashboardSchema.parse(response.data);
  },

  getSettings: async (): Promise<OvertimeSettings> => {
    const response = await api.get('/settings/ot').catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not load OT settings'));
    });
    return OvertimeSettingsSchema.parse(response.data);
  },

  updateSettings: async (payload: OvertimeSettings): Promise<OvertimeSettings> => {
    const data = OvertimeSettingsSchema.parse(payload);
    const response = await api.put('/settings/ot', data).catch((error: unknown) => {
      throw new Error(getApiErrorMessage(error, 'Could not save OT settings'));
    });
    return OvertimeSettingsSchema.parse(response.data);
  },
};
