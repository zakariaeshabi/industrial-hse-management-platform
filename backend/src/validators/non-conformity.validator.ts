import { z } from 'zod'

export const createNonConformitySchema = z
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

    inspectionId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    incidentId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    siteId: z.coerce
      .number()
      .int()
      .positive(),

    title: z
      .string()
      .trim()
      .min(3, 'Le titre est obligatoire.')
      .max(200, 'Le titre est trop long.'),

    description: z
      .string()
      .trim()
      .min(
        10,
        'La description doit contenir au moins 10 caractères.',
      )
      .max(
        10000,
        'La description est trop longue.',
      ),

    requirementReference: z
      .string()
      .trim()
      .max(
        200,
        'La référence réglementaire est trop longue.',
      )
      .optional(),

    severity: z.enum([
      'MINOR',
      'MAJOR',
      'CRITICAL',
    ]),

    riskLevel: z.enum([
      'LOW',
      'MODERATE',
      'HIGH',
      'CRITICAL',
    ]),

    area: z
      .string()
      .trim()
      .max(150, 'La zone est trop longue.')
      .optional(),

    assignedToId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    dueDate: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}$/,
        'La date limite doit respecter le format AAAA-MM-JJ.',
      )
      .refine(
        (value) =>
          !Number.isNaN(
            new Date(
              `${value}T00:00:00.000Z`,
            ).getTime(),
          ),
        'La date limite est invalide.',
      )
      .optional(),
  })
  .strict()
  .refine(
    (data) =>
      !(
        data.inspectionId &&
        data.incidentId
      ),
    {
      message:
        'Une non-conformité ne peut pas être liée simultanément à une inspection et à un incident.',
      path: ['incidentId'],
    },
  )

export type CreateNonConformityBody =
  z.infer<
    typeof createNonConformitySchema
  >

  export const listNonConformitiesQuerySchema = z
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
        'OPEN',
        'IN_PROGRESS',
        'PENDING_VERIFICATION',
        'CLOSED',
        'CANCELLED',
      ])
      .default('all'),

    severity: z
      .enum([
        'all',
        'MINOR',
        'MAJOR',
        'CRITICAL',
      ])
      .default('all'),

    riskLevel: z
      .enum([
        'all',
        'LOW',
        'MODERATE',
        'HIGH',
        'CRITICAL',
      ])
      .default('all'),

    overdue: z
      .enum([
        'all',
        'yes',
        'no',
      ])
      .default('all'),

    siteId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    assignedToId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),
  })
  .strict()

export type ListNonConformitiesQuery =
  z.infer<
    typeof listNonConformitiesQuerySchema
  >

export const nonConformityIdParamsSchema = z
  .object({
    nonConformityId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type NonConformityIdParams =
  z.infer<
    typeof nonConformityIdParamsSchema
  >

  export const closeNonConformitySchema = z
  .object({
    rootCause: z
      .string()
      .trim()
      .min(
        5,
        'La cause racine doit contenir au moins 5 caractères.',
      )
      .max(
        10000,
        'La cause racine est trop longue.',
      ),

    closureComment: z
      .string()
      .trim()
      .min(
        5,
        'Le commentaire de clôture doit contenir au moins 5 caractères.',
      )
      .max(
        10000,
        'Le commentaire de clôture est trop long.',
      ),
  })
  .strict()

export type CloseNonConformityBody = z.infer<
  typeof closeNonConformitySchema
>