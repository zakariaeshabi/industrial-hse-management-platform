import { z } from 'zod'

export const listChecklistsQuerySchema = z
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
      .max(150)
      .optional(),

    status: z
      .enum([
        'all',
        'DRAFT',
        'PUBLISHED',
        'ARCHIVED',
      ])
      .default('all'),

    category: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .optional(),
  })
  .strict()

export type ListChecklistsQuery = z.infer<
  typeof listChecklistsQuerySchema
>

const questionOptionSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1)
      .max(150),

    optionValue: z
      .string()
      .trim()
      .min(1)
      .max(100),

    isCompliant: z
      .boolean()
      .nullable()
      .optional(),
  })
  .strict()

const checklistQuestionSchema = z
  .object({
    sectionName: z
      .string()
      .trim()
      .max(150)
      .optional(),

    questionText: z
      .string()
      .trim()
      .min(3)
      .max(2000),

    helpText: z
      .string()
      .trim()
      .max(2000)
      .optional(),

    responseType: z.enum([
      'YES_NO',
      'TEXT',
      'NUMBER',
      'SINGLE_CHOICE',
      'MULTIPLE_CHOICE',
    ]),

    isRequired: z
      .boolean()
      .default(true),

    isCritical: z
      .boolean()
      .default(false),

    expectedValue: z
      .string()
      .trim()
      .max(255)
      .optional(),

    weight: z
      .number()
      .positive()
      .max(100)
      .default(1),

    options: z
      .array(questionOptionSchema)
      .max(20)
      .default([]),
  })
  .strict()
  .superRefine((question, context) => {
    const choiceTypes = new Set([
      'SINGLE_CHOICE',
      'MULTIPLE_CHOICE',
    ])

    const requiresOptions =
      choiceTypes.has(question.responseType)

    if (
      requiresOptions &&
      question.options.length < 2
    ) {
      context.addIssue({
        code: 'custom',
        path: ['options'],
        message:
          'Une question à choix doit contenir au moins deux options.',
      })
    }

    if (
      !requiresOptions &&
      question.options.length > 0
    ) {
      context.addIssue({
        code: 'custom',
        path: ['options'],
        message:
          'Ce type de question ne doit pas contenir d’options.',
      })
    }

    const normalizedValues =
      question.options.map((option) =>
        option.optionValue.toLowerCase(),
      )

    if (
      new Set(normalizedValues).size !==
      normalizedValues.length
    ) {
      context.addIssue({
        code: 'custom',
        path: ['options'],
        message:
          'Les valeurs des options doivent être uniques.',
      })
    }
  })

export const createChecklistSchema = z
  .object({
    reference: z
      .string()
      .trim()
      .min(3)
      .max(50)
      .regex(
        /^[A-Z0-9_-]+$/,
        'La référence doit utiliser des lettres majuscules, chiffres, tirets ou underscores.',
      ),

    title: z
      .string()
      .trim()
      .min(3)
      .max(200),

    description: z
      .string()
      .trim()
      .max(5000)
      .optional(),

    categoryCode: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .transform((value) =>
        value.toUpperCase(),
      ),

    estimatedDurationMinutes: z
      .number()
      .int()
      .min(1)
      .max(1440)
      .optional(),

    questions: z
      .array(checklistQuestionSchema)
      .min(
        1,
        'La checklist doit contenir au moins une question.',
      )
      .max(100),
  })
  .strict()

export type CreateChecklistBody = z.infer<
  typeof createChecklistSchema
>

export const checklistIdParamsSchema = z
  .object({
    checklistId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type ChecklistIdParams = z.infer<
  typeof checklistIdParamsSchema
>