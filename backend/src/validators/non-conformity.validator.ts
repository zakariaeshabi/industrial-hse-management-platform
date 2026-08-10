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