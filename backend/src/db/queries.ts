import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { getPool } from './connection';
import { Environment, EnvStatus, Template } from '../types';

export async function createEnvironment(env: {
  id: string;
  userId: string;
  template: Template;
  name: string;
  domain: string;
  expiresAt: Date;
}): Promise<void> {
  const pool = getPool();
  await pool.execute(
    `INSERT INTO environments (id, user_id, template, name, domain, status, expires_at)
     VALUES (?, ?, ?, ?, ?, 'creating', ?)`,
    [env.id, env.userId, env.template, env.name, env.domain, env.expiresAt]
  );
}

export async function findEnvironmentsByUserId(userId: string): Promise<Environment[]> {
  const pool = getPool();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, user_id as userId, template, name, domain, status,
            created_at as createdAt, expires_at as expiresAt, updated_at as updatedAt
     FROM environments
     WHERE user_id = ? AND status != 'deleted'
     ORDER BY created_at DESC`,
    [userId]
  );
  return rows as Environment[];
}

export async function findEnvironmentById(envId: string): Promise<Environment | null> {
  const pool = getPool();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, user_id as userId, template, name, domain, status,
            created_at as createdAt, expires_at as expiresAt, updated_at as updatedAt
     FROM environments
     WHERE id = ? AND status != 'deleted'
     LIMIT 1`,
    [envId]
  );
  return rows.length > 0 ? (rows[0] as Environment) : null;
}

export async function updateEnvironmentStatus(envId: string, status: EnvStatus): Promise<void> {
  const pool = getPool();
  await pool.execute(
    `UPDATE environments SET status = ? WHERE id = ?`,
    [status, envId]
  );
}

export async function deleteEnvironment(envId: string): Promise<void> {
  const pool = getPool();
  await pool.execute(
    `UPDATE environments SET status = 'deleted' WHERE id = ?`,
    [envId]
  );
}

export async function deleteEnvironmentsByUserId(userId: string): Promise<void> {
  const pool = getPool();
  await pool.execute(
    `UPDATE environments SET status = 'deleted' WHERE user_id = ? AND status != 'deleted'`,
    [userId]
  );
}

export async function countActiveEnvironments(): Promise<number> {
  const pool = getPool();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) as count
     FROM environments
     WHERE status IN ('creating', 'ready') AND status != 'deleted'`
  );
  return rows[0].count;
}

export async function countUserActiveEnvironments(userId: string): Promise<number> {
  const pool = getPool();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) as count
     FROM environments
     WHERE user_id = ? AND status IN ('creating', 'ready') AND status != 'deleted'`,
    [userId]
  );
  return rows[0].count;
}

export async function findExpiredEnvironments(): Promise<Environment[]> {
  const pool = getPool();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, user_id as userId, template, name, domain, status,
            created_at as createdAt, expires_at as expiresAt, updated_at as updatedAt
     FROM environments
     WHERE status = 'ready' AND expires_at <= NOW()`
  );
  return rows as Environment[];
}
