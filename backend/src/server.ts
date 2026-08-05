import { app } from './app'
import {
  databasePool,
  testDatabaseConnection,
} from './config/database'
import { env } from './config/env'

async function startServer(): Promise<void> {
  try {
    await testDatabaseConnection()

    console.log(
      `MySQL connecté : ${env.DB_NAME}@${env.DB_HOST}:${env.DB_PORT}`,
    )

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

      server.close(async (error) => {
        if (error) {
          console.error(
            'Erreur pendant l’arrêt du serveur :',
            error,
          )

          process.exit(1)
        }

        await databasePool.end()

        console.log('Connexion MySQL fermée.')
        console.log('Serveur arrêté proprement.')

        process.exit(0)
      })
    }

    process.on('SIGINT', () => shutdown('SIGINT'))
    process.on('SIGTERM', () => shutdown('SIGTERM'))
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Erreur inconnue'

    console.error(
      'Impossible de connecter le backend à MySQL :',
      message,
    )

    await databasePool.end()
    process.exit(1)
  }
}

void startServer()