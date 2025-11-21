import axios from 'axios';
import {
  Environment,
  CreateEnvRequest,
  DeleteEnvRequest,
  BulkDeleteEnvRequest,
} from '../types';

const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const envsApi = {
  list: (userId: string) =>
    apiClient.get<Environment[]>('/envs/list', { params: { userId } }),

  create: (data: CreateEnvRequest) =>
    apiClient.post<Environment>('/envs/create', data),

  delete: (data: DeleteEnvRequest) =>
    apiClient.post<{ success: boolean }>('/envs/delete', data),

  bulkDelete: (data: BulkDeleteEnvRequest) =>
    apiClient.post<{ success: boolean }>('/envs/bulkDelete', data),
};
