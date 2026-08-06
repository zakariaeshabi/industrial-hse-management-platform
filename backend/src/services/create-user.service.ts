import bcrypt from 'bcryptjs'
import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { CreateUserBody } from '../validators/user.validator'

interface LookupRow extends RowDataPacket {
  id: number
  code: string
  name: string
}

interface ExistingUserRow extends RowDataPacket {
  id: number
  email: string
  employee_number: string
}

function isDuplicateEntryError(
  error: unknown,
): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ER_DUP_ENTRY'
  )
}

export async function createUser(
  input: CreateUserBody,
) {
  const [roleRows] =
    await databasePool.execute<LookupRow[]>(
      `
        SELECT id, code, name
        FROM roles
        WHERE code = ?
        LIMIT 1
      `,
      [input.roleCode],
    )

  const role = roleRows[0]

  if (!role) {
    throw new AppError(
      422,
      'Le rôle sélectionné est introuvable.',
      'ROLE_NOT_FOUND',
    )
  }

  const [siteRows] =
    await databasePool.execute<LookupRow[]>(
      `
        SELECT id, code, name
        FROM sites
        WHERE code = ?
        LIMIT 1
      `,
      [input.siteCode],
    )

  const site = siteRows[0]

  if (!site) {
    throw new AppError(
      422,
      'Le site sélectionné est introuvable.',
      'SITE_NOT_FOUND',
    )
  }

  const [existingRows] =
    await databasePool.execute<ExistingUserRow[]>(
      `
        SELECT id, email, employee_number
        FROM users
        WHERE email = ?
          OR employee_number = ?
        LIMIT 1
      `,
      [input.email, input.employeeNumber],
    )

  const existingUser = existingRows[0]

  if (existingUser) {
    if (
      existingUser.email.toLowerCase() ===
      input.email.toLowerCase()
    ) {
      throw new AppError(
        409,
        'Cette adresse e-mail est déjà utilisée.',
        'EMAIL_ALREADY_USED',
      )
    }

    throw new AppError(
      409,
      'Ce matricule est déjà utilisé.',
      'EMPLOYEE_NUMBER_ALREADY_USED',
    )
  }

  const passwordHash = await bcrypt.hash(
    input.password,
    12,
  )

  try {
    const [result] =
      await databasePool.execute<ResultSetHeader>(
        `
          INSERT INTO users (
            employee_number,
            first_name,
            last_name,
            email,
            password_hash,
            job_title,
            department,
            role_id,
            site_id,
            is_active
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `,
        [
          input.employeeNumber,
          input.firstName,
          input.lastName,
          input.email,
          passwordHash,
          input.jobTitle || null,
          input.department || null,
          role.id,
          site.id,
        ],
      )

    return {
      id: result.insertId,
      employeeNumber: input.employeeNumber,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      jobTitle: input.jobTitle || null,
      department: input.department || null,
      isActive: true,
      role: {
        code: role.code,
        name: role.name,
      },
      site: {
        code: site.code,
        name: site.name,
      },
    }
  } catch (error) {
    if (isDuplicateEntryError(error)) {
      throw new AppError(
        409,
        'Un utilisateur avec cet e-mail ou ce matricule existe déjà.',
        'USER_ALREADY_EXISTS',
      )
    }

    throw error
  }
}