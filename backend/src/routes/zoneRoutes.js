import crypto from 'node:crypto'
import { Router } from 'express'
import { store } from '../db/index.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

export const zoneRoutes = Router()

zoneRoutes.get('/event/:eventId', async (req, res) => {
  try {
    const zones = await store.listZonesByEvent(req.params.eventId)
    return res.json({ zones })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

zoneRoutes.post('/', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  try {
    const { event_id, name, gate_count = 2, max_capacity, latitude, longitude } = req.body ?? {}

    if (!event_id || !name || !max_capacity) {
      return res.status(400).json({ error: 'event_id, name, and max_capacity are required.' })
    }

    const event = await store.findEventById(event_id)
    if (!event) {
      return res.status(404).json({ error: 'Parent event not found.' })
    }

    const zone = {
      id: crypto.randomUUID(),
      event_id,
      name: String(name).trim(),
      gate_count: Math.max(1, Number(gate_count) || 2),
      max_capacity: Number(max_capacity),
      latitude: latitude !== undefined ? Number(latitude) : event.latitude,
      longitude: longitude !== undefined ? Number(longitude) : event.longitude,
      created_at: new Date().toISOString(),
    }

    await store.createZone(zone)
    return res.status(201).json({ zone })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})
