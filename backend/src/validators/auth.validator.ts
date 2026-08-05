import { z } from 'zod'

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, 'L’adresse e-mail est obligatoire.')
      .email('L’adresse e-mail est invalide.')
      .max(190, 'L’adresse e-mail est trop longue.'),

    password: z
      .string()
      .min(1, 'Le mot de passe est obligatoire.')
      .max(128, 'Le mot de passe est trop long.'),
  })
  .strict()

export type LoginBody = z.infer<typeof loginSchema>