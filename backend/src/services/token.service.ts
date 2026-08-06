import {
  createHash,
  randomBytes,
} from 'node:crypto'
import { sign } from 'jsonwebtoken'
import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { env } from '../config/env'
import { AppError } from '../middlewares/errorHandler'

interface StoredRefreshTokenRow extends RowDataPacket {
  id: number
  user_id: number
  expires_at: Date | string
  revoked_at: Date | string | null
  is_active: number
  role_code: string
}

export interface SessionMetadata {
  ipAddress?: string | null
  userAgent?: string | null
}

export interface RotatedSession {
  refreshToken: string
  userId: number
  roleCode: string
}

export const accessTokenExpiresInSeconds =
  env.JWT_ACCESS_EXPIRES_MINUTES * 60

function generateRefreshToken(): string {
  return randomBytes(64).toString('base64url')
}

function hashRefreshToken(token: string): string {
  return createHash('sha256')
    .update(token)
    .digest('hex')
}

function isRefreshTokenFormatValid(
  token: string,
): boolean {
  return /^[A-Za-z0-9_-]{80,100}$/.test(token)
}

function getRefreshTokenExpiry(): Date {
  return new Date(
    Date.now() +
      env.REFRESH_TOKEN_EXPIRES_DAYS *
        24 *
        60 *
        60 *
        1000,
  )
}

function normalizeMetadata(
  metadata: SessionMetadata,
) {
  return {
    ipAddress:
      metadata.ipAddress?.slice(0, 45) || null,
    userAgent:
      metadata.userAgent?.slice(0, 500) || null,
  }
}

export function createAccessToken(
  userId: number,
  roleCode: string,
): string {
  return sign(
    {
      role: roleCode,
    },
    env.JWT_ACCESS_SECRET,
    {
      subject: String(userId),
      expiresIn: accessTokenExpiresInSeconds,
      issuer: 'hse-jfc2-api',
      audience: 'hse-jfc2-web',
    },
  )
}

export async function issueRefreshToken(
  userId: number,
  metadata: SessionMetadata,
): Promise<string> {
  const token = generateRefreshToken()
  const tokenHash = hashRefreshToken(token)
  const expiresAt = getRefreshTokenExpiry()
  const normalized = normalizeMetadata(metadata)

  await databasePool.execute(
    `
      INSERT INTO refresh_tokens (
        user_id,
        token_hash,
        expires_at,
        created_ip,
        user_agent
      )
      VALUES (?, ?, ?, ?, ?)
    `,
    [
      userId,
      tokenHash,
      expiresAt,
      normalized.ipAddress,
      normalized.userAgent,
    ],
  )

  return token
}

export async function rotateRefreshToken(
  token: string,
  metadata: SessionMetadata,
): Promise<RotatedSession> {
  if (!isRefreshTokenFormatValid(token)) {
    throw new AppError(
      401,
      'La session est invalide ou expirée.',
      'INVALID_REFRESH_TOKEN',
    )
  }

  const tokenHash = hashRefreshToken(token)
  const connection = await databasePool.getConnection()
  let transactionActive = false

  try {
    await connection.beginTransaction()
    transactionActive = true

    const [tokenRows] =
      await connection.execute<StoredRefreshTokenRow[]>(
        `
          SELECT
            rt.id,
            rt.user_id,
            rt.expires_at,
            rt.revoked_at,
            u.is_active,
            r.code AS role_code
          FROM refresh_tokens AS rt
          INNER JOIN users AS u
            ON u.id = rt.user_id
          INNER JOIN roles AS r
            ON r.id = u.role_id
          WHERE rt.token_hash = ?
          LIMIT 1
          FOR UPDATE
        `,
        [tokenHash],
      )

    const storedToken = tokenRows[0]

    if (!storedToken) {
      throw new AppError(
        401,
        'La session est invalide ou expirée.',
        'INVALID_REFRESH_TOKEN',
      )
    }

    if (storedToken.revoked_at) {
      await connection.execute(
        `
          UPDATE refresh_tokens
          SET revoked_at = COALESCE(
            revoked_at,
            CURRENT_TIMESTAMP
          )
          WHERE user_id = ?
        `,
        [storedToken.user_id],
      )

      await connection.commit()
      transactionActive = false

      throw new AppError(
        401,
        'La session a été révoquée.',
        'REFRESH_TOKEN_REUSED',
      )
    }

    const expiresAt =
      new Date(storedToken.expires_at).getTime()

    if (expiresAt <= Date.now()) {
      await connection.execute(
        `
          UPDATE refresh_tokens
          SET revoked_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
        [storedToken.id],
      )

      await connection.commit()
      transactionActive = false

      throw new AppError(
        401,
        'La session a expiré.',
        'REFRESH_TOKEN_EXPIRED',
      )
    }

    if (!storedToken.is_active) {
      await connection.execute(
        `
          UPDATE refresh_tokens
          SET revoked_at = COALESCE(
            revoked_at,
            CURRENT_TIMESTAMP
          )
          WHERE user_id = ?
        `,
        [storedToken.user_id],
      )

      await connection.commit()
      transactionActive = false

      throw new AppError(
        401,
        'La session utilisateur est invalide.',
        'INVALID_USER_SESSION',
      )
    }

    await connection.execute(
      `
        UPDATE refresh_tokens
        SET revoked_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [storedToken.id],
    )

    const newToken = generateRefreshToken()
    const newTokenHash =
      hashRefreshToken(newToken)
    const normalized =
      normalizeMetadata(metadata)

    await connection.execute(
      `
        INSERT INTO refresh_tokens (
          user_id,
          token_hash,
          expires_at,
          created_ip,
          user_agent
        )
        VALUES (?, ?, ?, ?, ?)
      `,
      [
        storedToken.user_id,
        newTokenHash,
        getRefreshTokenExpiry(),
        normalized.ipAddress,
        normalized.userAgent,
      ],
    )

    await connection.commit()
    transactionActive = false

    return {
      refreshToken: newToken,
      userId: storedToken.user_id,
      roleCode: storedToken.role_code,
    }
  } catch (error) {
    if (transactionActive) {
      await connection.rollback()
    }

    throw error
  } finally {
    connection.release()
  }
}

export async function revokeRefreshToken(
  token: string,
): Promise<void> {
  if (!isRefreshTokenFormatValid(token)) {
    return
  }

  await databasePool.execute(
    `
      UPDATE refresh_tokens
      SET revoked_at = COALESCE(
        revoked_at,
        CURRENT_TIMESTAMP
      )
      WHERE token_hash = ?
    `,
    [hashRefreshToken(token)],
  )
}