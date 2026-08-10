import { z } from 'zod'

export const createIncidentSchema = z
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
      .min(
        10,
        'La description doit contenir au moins 10 caractères.',
      )
      .max(
        10000,
        'La description est trop longue.',
      ),

    incidentType: z.enum([
      'ACCIDENT',
      'NEAR_MISS',
      'HAZARD',
      'ENVIRONMENTAL',
      'OTHER',
    ]),

    severity: z.coerce
      .number()
      .int()
      .min(1)
      .max(5),

    probability: z.coerce
      .number()
      .int()
      .min(1)
      .max(5),

    siteId: z.coerce
      .number()
      .int()
      .positive(),

    area: z
      .string()
      .trim()
      .max(150, 'La zone est trop longue.')
      .optional(),

    occurredAt: z
      .string()
      .datetime({
        offset: true,
        message:
          'La date de l’incident est invalide.',
      })
      .refine(
        (value) =>
          new Date(value).getTime() <=
          Date.now() + 5 * 60 * 1000,
        'La date de l’incident ne peut pas être située dans le futur.',
      ),

    assignedToId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    immediateActions: z
      .string()
      .trim()
      .max(
        5000,
        'Les actions immédiates sont trop longues.',
      )
      .optional(),
  })
  .strict()

export type CreateIncidentBody = z.infer<
  typeof createIncidentSchema
>
export const listIncidentsQuerySchema = z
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
        'REPORTED',
        'UNDER_INVESTIGATION',
        'ACTION_REQUIRED',
        'RESOLVED',
        'CLOSED',
      ])
      .default('all'),

    incidentType: z
      .enum([
        'all',
        'ACCIDENT',
        'NEAR_MISS',
        'HAZARD',
        'ENVIRONMENTAL',
        'OTHER',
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

export type ListIncidentsQuery = z.infer<
  typeof listIncidentsQuerySchema
>

export const incidentIdParamsSchema = z
  .object({
    incidentId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type IncidentIdParams = z.infer<
  typeof incidentIdParamsSchema
>
export const updateIncidentStatusSchema = z
  .object({
    status: z.enum([
      'UNDER_INVESTIGATION',
      'ACTION_REQUIRED',
      'RESOLVED',
    ]),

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
      )
      .optional(),

    immediateActions: z
      .string()
      .trim()
      .max(
        5000,
        'Les actions immédiates sont trop longues.',
      )
      .optional(),
  })
  .strict()

export type UpdateIncidentStatusBody =
  z.infer<
    typeof updateIncidentStatusSchema
  >