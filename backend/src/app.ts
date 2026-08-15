import { dashboardRouter } from './routes/dashboard.routes'
import cookieParser from 'cookie-parser'
import { notificationRouter } from './routes/notification.routes'
import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { incidentRouter } from './routes/incident.routes'
import { nonConformityRouter } from './routes/non-conformity.routes'
import { env } from './config/env'
import { correctiveActionRouter } from './routes/corrective-action.routes'
import { reportRouter } from './routes/report.routes'
import { settingsRouter } from './routes/settings.routes'
import {
  errorHandler,
  notFoundHandler,
} from './middlewares/errorHandler'
import { authRouter } from './routes/auth.routes'
import { checklistRouter } from './routes/checklist.routes'
import { healthRouter } from './routes/health.routes'
import { inspectionRouter } from './routes/inspection.routes'
import { userRouter } from './routes/user.routes'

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
app.use(
  express.urlencoded({
    extended: true,
    limit: '1mb',
  }),
)
app.use(cookieParser())

app.get('/api/v1', (_request, response) => {
  response.status(200).json({
    success: true,
    message: 'Bienvenue sur l’API HSE JFC2',
    version: '1.0.0',
  })
})

app.use('/api/v1/auth', authRouter)
app.use('/api/v1/health', healthRouter)
app.use('/api/v1/users', userRouter)
app.use('/api/v1/checklists', checklistRouter)
app.use('/api/v1/inspections', inspectionRouter)
app.use('/api/v1/incidents', incidentRouter)
app.use(
  '/api/v1/non-conformities',
  nonConformityRouter,
)
app.use(
  '/api/v1/corrective-actions',
  correctiveActionRouter,
)
app.use(
  '/api/v1/notifications',
  notificationRouter,
)
app.use(
  '/api/v1/dashboard',
  dashboardRouter,
)
app.use(
  '/api/v1/reports',
  reportRouter,
)
app.use(
  '/api/v1/settings',
  settingsRouter,
)
// Ces gestionnaires doivent toujours rester à la fin.
app.use(notFoundHandler)
app.use(errorHandler)