import { z } from 'zod'

export const listUsersQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int()
      .positive()
      .default(1),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20),

    search: z
      .string()
      .trim()
      .max(100)
      .optional(),

    status: z
      .enum(['all', 'active', 'inactive'])
      .default('all'),

    role: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .optional(),
  })
  .strict()

export const createUserSchema = z
  .object({
    employeeNumber: z
      .string()
      .trim()
      .min(3)
      .max(50)
      .regex(
        /^[A-Za-z0-9_-]+$/,
        'Le matricule contient des caractères invalides.',
      ),

    firstName: z
      .string()
      .trim()
      .min(2)
      .max(100),

    lastName: z
      .string()
      .trim()
      .min(2)
      .max(100),

    email: z
      .string()
      .trim()
      .email()
      .max(190)
      .transform((email) => email.toLowerCase()),

    password: z
      .string()
      .min(12)
      .max(72)
      .regex(
        /[a-z]/,
        'Le mot de passe doit contenir une minuscule.',
      )
      .regex(
        /[A-Z]/,
        'Le mot de passe doit contenir une majuscule.',
      )
      .regex(
        /[0-9]/,
        'Le mot de passe doit contenir un chiffre.',
      ),

    jobTitle: z
      .string()
      .trim()
      .max(120)
      .optional(),

    department: z
      .string()
      .trim()
      .max(120)
      .optional(),

    roleCode: z.enum([
      'ADMIN',
      'HSE_MANAGER',
      'INSPECTOR',
      'AUDITOR',
    ]),

    siteCode: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .default('JFC2'),
  })
  .strict()

export type ListUsersQuery = z.infer<
  typeof listUsersQuerySchema
>

export type CreateUserBody = z.infer<
  typeof createUserSchema
>

export const userIdParamsSchema = z
  .object({
    userId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export const updateUserStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict()

export type UserIdParams = z.infer<
  typeof userIdParamsSchema
>

export type UpdateUserStatusBody = z.infer<
  typeof updateUserStatusSchema
>