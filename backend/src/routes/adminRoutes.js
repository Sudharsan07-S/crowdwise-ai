import { Router } from 'express'
import { store } from '../db/index.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { getAwsStatus } from '../services/awsService.js'
import { getMlHealth } from '../services/mlClient.js'

const VALID_ROLES = new Set(['visitor', 'organizer', 'admin'])
export const adminRoutes = Router()

adminRoutes.get('/overview', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    const [counts, aws, ml] = await Promise.all([
      store.getCounts(),
      getAwsStatus(),
      getMlHealth(),
    ])
    return res.json({
      dbProvider: store.providerName,
      counts,
      aws,
      ml,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

adminRoutes.get('/users', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    const users = await store.listUsers()
    return res.json({ users })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

adminRoutes.patch('/users/:id/role', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { role } = req.body ?? {}
    if (!VALID_ROLES.has(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be visitor, organizer, or admin.' })
    }
    const updated = await store.updateUserRole(req.params.id, role)
    if (!updated) {
      return res.status(404).json({ error: 'User not found.' })
    }
    return res.json({ user: updated })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})
