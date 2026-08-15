import { z } from 'zod'

const codeSchema = z
  .string()
  .trim()
  .min(2)
  .max(50)
  .transform((value) => value.toUpperCase())
  .refine(
    (value) => /^[A-Z0-9_-]+$/.test(value),
    {
      message:
        'Le code doit utiliser des lettres, chiffres, tirets ou underscores.',
    },
  )

export const settingsEntityIdParamsSchema = z
  .object({
    entityId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export const updateSiteSettingsSchema = z
  .object({
    code: codeSchema,

    name: z
      .string()
      .trim()
      .min(3)
      .max(150),

    location: z
      .string()
      .trim()
      .min(2)
      .max(150),

    description: z
      .string()
      .trim()
      .max(2000)
      .optional(),

    isActive: z.boolean(),
  })
  .strict()

export const workZoneSchema = z
  .object({
    code: codeSchema,

    name: z
      .string()
      .trim()
      .min(2)
      .max(150),

    description: z
      .string()
      .trim()
      .max(500)
      .optional(),

    isActive: z
      .boolean()
      .default(true),
  })
  .strict()

export const checklistCategorySettingsSchema = z
  .object({
    code: codeSchema,

    name: z
      .string()
      .trim()
      .min(2)
      .max(120),

    description: z
      .string()
      .trim()
      .max(500)
      .optional(),

    isActive: z
      .boolean()
      .default(true),
  })
  .strict()

export const updateGeneralSettingsSchema = z
  .object({
    applicationName: z
      .string()
      .trim()
      .min(2)
      .max(100),

    organizationName: z
      .string()
      .trim()
      .min(2)
      .max(150),

    defaultPageSize: z
      .number()
      .int()
      .min(5)
      .max(100),

    notificationsEnabled: z.boolean(),

    darkModeEnabled: z.boolean(),
  })
  .strict()

export type SettingsEntityIdParams =
  z.infer<
    typeof settingsEntityIdParamsSchema
  >

export type UpdateSiteSettingsBody =
  z.infer<
    typeof updateSiteSettingsSchema
  >

export type WorkZoneBody =
  z.infer<
    typeof workZoneSchema
  >

export type ChecklistCategorySettingsBody =
  z.infer<
    typeof checklistCategorySettingsSchema
  >

export type UpdateGeneralSettingsBody =
  z.infer<
    typeof updateGeneralSettingsSchema
  >