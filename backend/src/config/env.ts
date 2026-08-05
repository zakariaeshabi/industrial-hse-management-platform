import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z.coerce
    .number()
    .int()
    .positive()
    .default(5000),

  FRONTEND_URL: z
    .string()
    .url()
    .default('http://localhost:5173'),
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  console.error(
    'Configuration environnement invalide :',
z.flattenError(result.error).fieldErrors,  )

  process.exit(1)
}

export const env = result.data