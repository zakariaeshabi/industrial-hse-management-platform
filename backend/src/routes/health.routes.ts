import { Router } from 'express'

import { env } from '../config/env'

export const healthRouter = Router()

healthRouter.get('/', (_request, response) => {
  response.status(200).json({
    success: true,
    message: 'API HSE JFC2 opérationnelle',
    data: {
      service: 'HSE Command Center API',
      environment: env.NODE_ENV,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  })
})