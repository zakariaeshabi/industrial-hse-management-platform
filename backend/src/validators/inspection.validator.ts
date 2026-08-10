import { z } from 'zod'

export const createInspectionSchema = z
  .object({
    reference: z
      .string()
      .trim()
      .min(3, 'La référence est obligatoire.')
      .max(50, 'La référence est trop longue.')
      .regex(
        /^[A-Za-z0-9-]+$/,
        'La référence contient des caractères invalides.',
      )
      .transform((value) => value.toUpperCase()),

    title: z
      .string()
      .trim()
      .min(3, 'Le titre est obligatoire.')
      .max(200, 'Le titre est trop long.'),

    description: z
      .string()
      .trim()
      .max(5000, 'La description est trop longue.')
      .optional(),

    checklistId: z.coerce
      .number()
      .int()
      .positive(),

    siteId: z.coerce
      .number()
      .int()
      .positive(),

    area: z
      .string()
      .trim()
      .max(150, 'La zone est trop longue.')
      .optional(),

    scheduledAt: z
      .string()
      .datetime({
        offset: true,
        message:
          'La date de planification est invalide.',
      })
      .refine(
        (value) =>
          new Date(value).getTime() > Date.now(),
        'La date doit être située dans le futur.',
      ),

    inspectorId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type CreateInspectionBody = z.infer<
  typeof createInspectionSchema
>

export const listInspectionsQuerySchema = z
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
      .enum([
        'all',
        'PLANNED',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLED',
      ])
      .default('all'),

    siteId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    inspectorId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),
  })
  .strict()

export type ListInspectionsQuery = z.infer<
  typeof listInspectionsQuerySchema
>

export const inspectionIdParamsSchema = z
  .object({
    inspectionId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type InspectionIdParams = z.infer<
  typeof inspectionIdParamsSchema
>
export const inspectionAnswerParamsSchema = z
  .object({
    inspectionId: z.coerce
      .number()
      .int()
      .positive(),

    questionId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export const saveInspectionAnswerSchema = z
  .object({
    responseBoolean: z
      .boolean()
      .optional(),

    responseText: z
      .string()
      .trim()
      .max(5000, 'La réponse est trop longue.')
      .optional(),

    responseNumber: z
      .number()
      .finite()
      .optional(),

    selectedOptionId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    selectedOptionIds: z
      .array(
        z.coerce
          .number()
          .int()
          .positive(),
      )
      .min(1)
      .max(50)
      .refine(
        (values) =>
          new Set(values).size === values.length,
        'Une option ne peut pas être sélectionnée plusieurs fois.',
      )
      .optional(),

    comment: z
      .string()
      .trim()
      .max(2000, 'Le commentaire est trop long.')
      .optional(),
  })
  .strict()

export type InspectionAnswerParams = z.infer<
  typeof inspectionAnswerParamsSchema
>

export type SaveInspectionAnswerBody = z.infer<
  typeof saveInspectionAnswerSchema
>

export const completeInspectionSchema = z
  .object({
    generalObservation: z
      .string()
      .trim()
      .max(
        10000,
        'L’observation générale est trop longue.',
      )
      .optional(),

    signatureName: z
      .string()
      .trim()
      .min(
        2,
        'Le nom du signataire est obligatoire.',
      )
      .max(
        200,
        'Le nom du signataire est trop long.',
      ),
  })
  .strict()

export type CompleteInspectionBody = z.infer<
  typeof completeInspectionSchema
>
export const cancelInspectionSchema = z
  .object({
    cancellationReason: z
      .string()
      .trim()
      .min(
        5,
        'Le motif d’annulation doit contenir au moins 5 caractères.',
      )
      .max(
        500,
        'Le motif d’annulation est trop long.',
      ),
  })
  .strict()

export type CancelInspectionBody = z.infer<
  typeof cancelInspectionSchema
>
