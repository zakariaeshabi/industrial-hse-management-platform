import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z.coerce.number().int().positive().default(5000),

  FRONTEND_URL: z
    .url()
    .default('http://localhost:5173'),

  DB_HOST: z.string().min(1).default('127.0.0.1'),

  DB_PORT: z.coerce.number().int().positive().default(3306),

  DB_NAME: z.string().min(1).default('hse_jfc2'),

  DB_USER: z.string().min(1).default('root'),

  DB_PASSWORD: z.string().default(''),
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  console.error(
    'Configuration environnement invalide :',
    z.flattenError(result.error).fieldErrors,
  )

  process.exit(1)
}

export const env = result.data