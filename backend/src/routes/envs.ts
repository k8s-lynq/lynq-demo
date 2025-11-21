import { Router, Request, Response } from 'express';
import { envService } from '../services/env-service';
import {
  createEnvSchema,
  deleteEnvSchema,
  bulkDeleteEnvSchema,
  listEnvSchema,
  ErrorCode,
  ApiError,
} from '../types';
import { ZodError } from 'zod';

const router = Router();

// GET /api/envs/list
router.get('/list', async (req: Request, res: Response) => {
  try {
    const { userId } = listEnvSchema.parse(req.query);
    const envs = await envService.listEnvironments(userId);
    res.json(envs);
  } catch (error) {
    handleError(error, res);
  }
});

// POST /api/envs/create
router.post('/create', async (req: Request, res: Response) => {
  try {
    const { userId, template } = createEnvSchema.parse(req.body);
    const env = await envService.createEnvironment(userId, template);
    res.status(201).json(env);
  } catch (error) {
    handleError(error, res);
  }
});

// POST /api/envs/delete
router.post('/delete', async (req: Request, res: Response) => {
  try {
    const { envId, userId } = deleteEnvSchema.parse(req.body);
    await envService.deleteEnvironment(envId, userId);
    res.json({ success: true });
  } catch (error) {
    handleError(error, res);
  }
});

// POST /api/envs/bulkDelete
router.post('/bulkDelete', async (req: Request, res: Response) => {
  try {
    const { userId } = bulkDeleteEnvSchema.parse(req.body);
    await envService.bulkDeleteEnvironments(userId);
    res.json({ success: true });
  } catch (error) {
    handleError(error, res);
  }
});

function handleError(error: unknown, res: Response): void {
  console.error('API Error:', error);

  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid request data',
        details: error.errors,
      },
    });
    return;
  }

  if (error instanceof Error) {
    // Handle known error codes
    switch (error.message) {
      case ErrorCode.GLOBAL_ENV_LIMITS_EXCEEDED:
        res.status(429).json({
          error: {
            code: ErrorCode.GLOBAL_ENV_LIMITS_EXCEEDED,
            message: '신규 환경을 생성할 수 없습니다. 전체 서버 환경 수가 제한을 초과했습니다.',
          },
        } as ApiError);
        return;

      case ErrorCode.USER_ENV_LIMIT_EXCEEDED:
        res.status(400).json({
          error: {
            code: ErrorCode.USER_ENV_LIMIT_EXCEEDED,
            message: '사용자당 생성 가능한 환경 수를 초과했습니다.',
          },
        } as ApiError);
        return;

      case ErrorCode.INVALID_TEMPLATE:
        res.status(400).json({
          error: {
            code: ErrorCode.INVALID_TEMPLATE,
            message: '유효하지 않은 템플릿입니다.',
          },
        } as ApiError);
        return;

      case ErrorCode.ENV_NOT_FOUND:
        res.status(404).json({
          error: {
            code: ErrorCode.ENV_NOT_FOUND,
            message: '환경을 찾을 수 없습니다.',
          },
        } as ApiError);
        return;

      case ErrorCode.UNAUTHORIZED:
        res.status(403).json({
          error: {
            code: ErrorCode.UNAUTHORIZED,
            message: '이 환경에 대한 권한이 없습니다.',
          },
        } as ApiError);
        return;
    }
  }

  // Default error response
  res.status(500).json({
    error: {
      code: ErrorCode.INTERNAL_ERROR,
      message: '서버 내부 오류가 발생했습니다.',
    },
  } as ApiError);
}

export default router;
