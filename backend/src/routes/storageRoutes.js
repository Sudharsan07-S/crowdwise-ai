import { Router } from 'express'
import { store } from '../db/index.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { saveSnapshotArtifact } from '../services/awsService.js'

export const storageRoutes = Router()

storageRoutes.post(
  '/snapshot/:eventId',
  requireAuth,
  requireRole('organizer', 'admin'),
  async (req, res) => {
    try {
      const event = await store.findEventById(req.params.eventId)
      if (!event) {
        return res.status(404).json({ error: 'Event not found.' })
      }

      const [zones, queueRecords, predictions] = await Promise.all([
        store.listZonesByEvent(event.id),
        store.listQueueRecordsByEvent(event.id),
        store.listPredictionsByEvent(event.id),
      ])

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const key = `snapshots/${event.id}/${timestamp}.json`

      const artifact = await saveSnapshotArtifact({
        key,
        content: {
          exported_at: new Date().toISOString(),
          exported_by: req.user.email,
          event,
          zones,
          queueRecords,
          predictions,
        },
        contentType: 'application/json',
      })

      return res.status(201).json({ snapshot: artifact })
    } catch (err) {
      return res.status(500).json({ error: err.message })
    }
  },
)
