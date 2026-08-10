import { z } from 'zod'

export const uploadInspectionEvidenceSchema = z
  .object({
    description: z
      .string()
      .trim()
      .max(
        500,
        'La description est trop longue.',
      )
      .optional(),
  })
  .strict()

export type UploadInspectionEvidenceBody =
  z.infer<
    typeof uploadInspectionEvidenceSchema
  >