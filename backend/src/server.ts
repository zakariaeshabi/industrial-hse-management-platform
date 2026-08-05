import { app } from './app'
import { env } from './config/env'

const server = app.listen(env.PORT, () => {
  console.log('')
  console.log('========================================')
  console.log('  HSE JFC2 — Command Center API')
  console.log(`  URL : http://localhost:${env.PORT}`)
  console.log(`  Environnement : ${env.NODE_ENV}`)
  console.log('========================================')
  console.log('')
})

const shutdown = (signal: string) => {
  console.log(`\n${signal} reçu. Arrêt du serveur...`)

  server.close((error) => {
    if (error) {
      console.error(
        'Erreur pendant l’arrêt du serveur :',
        error,
      )

      process.exit(1)
    }

    console.log('Serveur arrêté proprement.')
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))