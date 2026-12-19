import { createApp } from './app.js'
import { config } from './config/env.js'
import { store } from './db/index.js'

async function start() {
  await store.init()
  const app = createApp()
  app.listen(config.port, () => {
    console.log(
      `CrowdWise AI backend listening on http://localhost:${config.port} (DB: ${store.providerName})`,
    )
  })
}

start().catch((err) => {
  console.error('Failed to start backend server:', err)
  process.exit(1)
})
