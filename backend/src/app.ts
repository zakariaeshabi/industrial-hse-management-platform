import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'

import { env } from './config/env'
import {
  errorHandler,
  notFoundHandler,
} from './middlewares/errorHandler'
import { healthRouter } from './routes/health.routes'

export const app = express()

app.disable('x-powered-by')

app.use(helmet())

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
)

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

app.get('/api/v1', (_request, response) => {
  response.status(200).json({
    success: true,
    message: 'Bienvenue sur l’API HSE JFC2',
    version: '1.0.0',
  })
})

app.use('/api/v1/health', healthRouter)

app.use(notFoundHandler)
app.use(errorHandler)