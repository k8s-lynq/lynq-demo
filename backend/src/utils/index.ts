import crypto from 'crypto';
import { Template } from '../types';
import { config } from '../config';

export function generateEnvId(): string {
  return `env_${crypto.randomBytes(8).toString('hex')}`;
}

export function generateEnvName(template: Template, count: number): string {
  return `${template}-${count + 1}`;
}

export function generateDomain(): string {
  // Generate a short random subdomain
  const shortId = crypto.randomBytes(4).toString('hex');
  return `${shortId}${config.demoHost}`;
}

export function calculateExpiresAt(ttlMinutes: number): Date {
  const now = new Date();
  return new Date(now.getTime() + ttlMinutes * 60 * 1000);
}
