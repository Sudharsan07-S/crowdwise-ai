import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from './config/env.js'
import { store } from './db/index.js'
import { adminRoutes } from './routes/adminRoutes.js'
import { authRoutes } from './routes/authRoutes.js'
import { eventRoutes } from './routes/eventRoutes.js'
import { predictionRoutes } from './routes/predictionRoutes.js'
import { queueRoutes } from './routes/queueRoutes.js'
import { storageRoutes } from './routes/storageRoutes.js'
import { zoneRoutes } from './routes/zoneRoutes.js'
import { getAwsStatus } from './services/awsService.js'
import { getMlHealth } from './services/mlClient.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendDistDir = path.resolve(__dirname, '../../frontend/dist')
const configuredOrigins = config.corsOrigin.split(',').map((s) => s.trim())

export function createApp() {
  const app = express()

  app.use(helmet({ contentSecurityPolicy: false }))
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true)
        if (
          configuredOrigins.includes(origin) ||
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
        ) {
          return callback(null, true)
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`))
      },
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '2mb' }))

  app.get('/api/health', async (_req, res) => {
    try {
      const [counts, aws, ml] = await Promise.all([
        store.getCounts(),
        getAwsStatus(),
        getMlHealth(),
      ])
      res.json({
        status: 'ok',
        service: 'crowdwise-backend',
        dbProvider: store.providerName,
        counts,
        aws,
        ml,
        timestamp: new Date().toISOString(),
      })
    } catch (err) {
      res.status(500).json({ status: 'error', error: err.message })
    }
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/events', eventRoutes)
  app.use('/api/zones', zoneRoutes)
  app.use('/api/queues', queueRoutes)
  app.use('/api/predictions', predictionRoutes)
  app.use('/api/storage', storageRoutes)
  app.use('/api/admin', adminRoutes)

  const indexHtmlPath = path.join(frontendDistDir, 'index.html')
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(frontendDistDir))
    app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(indexHtmlPath)
    })
  }

  return app
}
