export type EnvStatus = 'creating' | 'ready' | 'expired' | 'deleting' | 'deleted' | 'failed';
export type Template = 'siyuan' | 'light-note';

export interface Environment {
  id: string;
  userId: string;
  template: Template;
  name: string;
  domain: string;
  status: EnvStatus;
  createdAt: string;
  expiresAt: string;
  updatedAt: string;
}

export interface CreateEnvRequest {
  userId: string;
  template: Template;
}

export interface DeleteEnvRequest {
  envId: string;
  userId: string;
}

export interface BulkDeleteEnvRequest {
  userId: string;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}
