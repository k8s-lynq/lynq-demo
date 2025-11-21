import { z } from 'zod';

// Env Status
export type EnvStatus = 'creating' | 'ready' | 'expired' | 'deleting' | 'deleted' | 'failed';

// Template Type
export type Template = 'siyuan' | 'light-note';

// Environment
export interface Environment {
  id: string;
  userId: string;
  template: Template;
  name: string;
  domain: string;
  status: EnvStatus;
  createdAt: Date;
  expiresAt: Date;
  updatedAt: Date;
}

// API Request Schemas
export const createEnvSchema = z.object({
  userId: z.string().uuid(),
  template: z.enum(['siyuan', 'light-note']),
});

export const deleteEnvSchema = z.object({
  envId: z.string(),
  userId: z.string().uuid(),
});

export const bulkDeleteEnvSchema = z.object({
  userId: z.string().uuid(),
});

export const listEnvSchema = z.object({
  userId: z.string().uuid(),
});

// API Error Codes
export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  GLOBAL_ENV_LIMITS_EXCEEDED = 'GLOBAL_ENV_LIMITS_EXCEEDED',
  USER_ENV_LIMIT_EXCEEDED = 'USER_ENV_LIMIT_EXCEEDED',
  INVALID_TEMPLATE = 'INVALID_TEMPLATE',
  ENV_NOT_FOUND = 'ENV_NOT_FOUND',
  UNAUTHORIZED = 'UNAUTHORIZED',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

// API Error Response
export interface ApiError {
  error: {
    code: ErrorCode;
    message: string;
  };
}
