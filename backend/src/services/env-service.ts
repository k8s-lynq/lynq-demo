import { config } from '../config';
import * as db from '../db/queries';
import { Environment, Template, ErrorCode } from '../types';
import {
  generateEnvId,
  generateEnvName,
  generateDomain,
  calculateExpiresAt,
} from '../utils';

export class EnvService {
  async listEnvironments(userId: string): Promise<Environment[]> {
    return db.findEnvironmentsByUserId(userId);
  }

  async createEnvironment(userId: string, template: Template): Promise<Environment> {
    // Check global limits
    if (config.globalEnvLimits > 0) {
      const globalCount = await db.countActiveEnvironments();
      if (globalCount >= config.globalEnvLimits) {
        throw new Error(ErrorCode.GLOBAL_ENV_LIMITS_EXCEEDED);
      }
    }

    // Check user limits
    if (config.availableCreationEnvCount > 0) {
      const userCount = await db.countUserActiveEnvironments(userId);
      if (userCount >= config.availableCreationEnvCount) {
        throw new Error(ErrorCode.USER_ENV_LIMIT_EXCEEDED);
      }
    }

    // Validate template
    const validTemplates: Template[] = ['siyuan', 'light-note'];
    if (!validTemplates.includes(template)) {
      throw new Error(ErrorCode.INVALID_TEMPLATE);
    }

    // Generate environment data
    const envId = generateEnvId();
    const userEnvs = await db.findEnvironmentsByUserId(userId);
    const name = generateEnvName(template, userEnvs.length);
    const domain = generateDomain();
    const expiresAt = calculateExpiresAt(config.envTtlMinutes);

    // Create environment
    await db.createEnvironment({
      id: envId,
      userId,
      template,
      name,
      domain,
      expiresAt,
    });

    // Simulate async environment creation
    this.simulateEnvCreation(envId);

    // Return created environment
    const env = await db.findEnvironmentById(envId);
    if (!env) {
      throw new Error(ErrorCode.INTERNAL_ERROR);
    }
    return env;
  }

  async deleteEnvironment(envId: string, userId: string): Promise<void> {
    const env = await db.findEnvironmentById(envId);
    if (!env) {
      throw new Error(ErrorCode.ENV_NOT_FOUND);
    }
    if (env.userId !== userId) {
      throw new Error(ErrorCode.UNAUTHORIZED);
    }

    await db.updateEnvironmentStatus(envId, 'deleting');

    // Simulate async deletion
    setTimeout(async () => {
      await db.deleteEnvironment(envId);
    }, 1000);
  }

  async bulkDeleteEnvironments(userId: string): Promise<void> {
    await db.deleteEnvironmentsByUserId(userId);
  }

  // Check domain health and update environment status
  private async simulateEnvCreation(envId: string): Promise<void> {
    const env = await db.findEnvironmentById(envId);
    if (!env) {
      console.error(`Environment ${envId} not found`);
      return;
    }

    const domain = env.domain;
    const maxRetries = config.domainCheckMaxRetries;
    const intervalMs = config.domainCheckIntervalMs;
    const timeoutMs = config.domainCheckTimeoutMs;

    let retryCount = 0;

    const checkDomain = async (): Promise<boolean> => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        const response = await fetch(`https://${domain}`, {
          method: 'HEAD',
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Consider 2xx and 3xx as success
        return response.ok || (response.status >= 300 && response.status < 400);
      } catch (error) {
        // Domain not ready yet (connection refused, timeout, DNS error, etc.)
        console.log(`[${envId}] Domain check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return false;
      }
    };

    const pollDomain = async () => {
      retryCount++;

      console.log(`[${envId}] Checking domain ${domain} (attempt ${retryCount}/${maxRetries})`);

      const isReady = await checkDomain();

      if (isReady) {
        console.log(`[${envId}] Domain ${domain} is ready!`);
        await db.updateEnvironmentStatus(envId, 'ready');
        return;
      }

      if (retryCount >= maxRetries) {
        console.error(`[${envId}] Domain ${domain} failed to become ready after ${maxRetries} attempts`);
        await db.updateEnvironmentStatus(envId, 'failed');
        return;
      }

      // Schedule next check
      setTimeout(pollDomain, intervalMs);
    };

    // Start polling
    pollDomain();
  }

  // Background job to cleanup expired environments
  async cleanupExpiredEnvironments(): Promise<void> {
    const expiredEnvs = await db.findExpiredEnvironments();
    for (const env of expiredEnvs) {
      await db.updateEnvironmentStatus(env.id, 'expired');
    }
  }
}

export const envService = new EnvService();
