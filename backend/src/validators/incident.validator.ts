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