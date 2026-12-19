import crypto from 'node:crypto'
import { Router } from 'express'
import { store } from '../db/index.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

export const eventRoutes = Router()

eventRoutes.get('/', async (_req, res) => {
  try {
    const events = await store.listEvents()
    return res.json({ events })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

eventRoutes.get('/:id', async (req, res) => {
  try {
    const event = await store.findEventById(req.params.id)
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' })
    }
    const zones = await store.listZonesByEvent(event.id)
    return res.json({ event, zones })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

eventRoutes.post('/', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  try {
    const {
      title,
      festival_type = 'Cultural Festival',
      festival_tier = 2,
      venue_name,
      city,
      latitude = 28.6139,
      longitude = 77.209,
      capacity,
      active_gates = 6,
      start_date,
      end_date,
    } = req.body ?? {}

    if (!title || !venue_name || !city || !capacity || !start_date || !end_date) {
      return res.status(400).json({
        error: 'title, venue_name, city, capacity, start_date, and end_date are required.',
      })
    }

    const event = {
      id: crypto.randomUUID(),
      organizer_id: req.user.sub,
      title: String(title).trim(),
      festival_type: String(festival_type).trim(),
      festival_tier: Math.min(3, Math.max(1, Number(festival_tier) || 2)),
      venue_name: String(venue_name).trim(),
      city: String(city).trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
      capacity: Number(capacity),
      active_gates: Math.max(1, Number(active_gates) || 6),
      start_date: String(start_date),
      end_date: String(end_date),
      status: 'scheduled',
      created_at: new Date().toISOString(),
    }

    await store.createEvent(event)
    return res.status(201).json({ event })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

eventRoutes.put('/:id', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  try {
    const existing = await store.findEventById(req.params.id)
    if (!existing) {
      return res.status(404).json({ error: 'Event not found.' })
    }
    if (req.user.role !== 'admin' && existing.organizer_id !== req.user.sub) {
      return res.status(403).json({ error: 'You can only edit events you created.' })
    }

    const body = req.body ?? {}
    const updatedFields = {
      title: String(body.title ?? existing.title).trim(),
      festival_type: String(body.festival_type ?? existing.festival_type).trim(),
      festival_tier: Math.min(3, Math.max(1, Number(body.festival_tier ?? existing.festival_tier))),
      venue_name: String(body.venue_name ?? existing.venue_name).trim(),
      city: String(body.city ?? existing.city).trim(),
      latitude: body.latitude !== undefined ? Number(body.latitude) : existing.latitude,
      longitude: body.longitude !== undefined ? Number(body.longitude) : existing.longitude,
      capacity: body.capacity !== undefined ? Number(body.capacity) : existing.capacity,
      active_gates: Math.max(1, Number(body.active_gates ?? existing.active_gates)),
      start_date: String(body.start_date ?? existing.start_date),
      end_date: String(body.end_date ?? existing.end_date),
    }

    const event = await store.updateEvent(existing.id, updatedFields)
    return res.json({ event })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

eventRoutes.delete('/:id', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  try {
    const event = await store.findEventById(req.params.id)
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' })
    }
    if (req.user.role !== 'admin' && event.organizer_id !== req.user.sub) {
      return res.status(403).json({ error: 'You can only delete events you created.' })
    }
    await store.deleteEvent(event.id)
    return res.json({ deleted: true, id: event.id })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})
