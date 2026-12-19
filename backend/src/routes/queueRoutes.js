import crypto from 'node:crypto'
import { Router } from 'express'
import { store } from '../db/index.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

export const queueRoutes = Router()

queueRoutes.get('/event/:eventId', async (req, res) => {
  try {
    const records = await store.listQueueRecordsByEvent(req.params.eventId)
    return res.json({ records })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

queueRoutes.post('/', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  try {
    const {
      event_id,
      zone_id = null,
      hour_of_day,
      day_of_week = 5,
      is_weekend = 1,
      observed_headcount,
      observed_wait_minutes,
      active_gates,
      weather_index = 0,
      notes = '',
    } = req.body ?? {}

    if (
      !event_id ||
      hour_of_day === undefined ||
      observed_headcount === undefined ||
      observed_wait_minutes === undefined
    ) {
      return res.status(400).json({
        error: 'event_id, hour_of_day, observed_headcount, and observed_wait_minutes are required.',
      })
    }

    const event = await store.findEventById(event_id)
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' })
    }

    const record = {
      id: crypto.randomUUID(),
      event_id,
      zone_id: zone_id || null,
      recorded_by: req.user.sub,
      hour_of_day: Math.min(23, Math.max(0, Number(hour_of_day))),
      day_of_week: Math.min(6, Math.max(0, Number(day_of_week))),
      is_weekend: Number(is_weekend) ? 1 : 0,
      observed_headcount: Math.max(0, Number(observed_headcount)),
      observed_wait_minutes: Math.max(0, Number(observed_wait_minutes)),
      active_gates: Math.max(1, Number(active_gates || event.active_gates)),
      weather_index: Math.min(2, Math.max(0, Number(weather_index))),
      notes: String(notes || '').trim(),
      created_at: new Date().toISOString(),
    }

    await store.createQueueRecord(record)
    return res.status(201).json({ record })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

queueRoutes.post('/bulk', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  try {
    const { event_id, zone_id = null, rows = [] } = req.body ?? {}
    if (!event_id || !Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'event_id and a non-empty rows array are required.' })
    }

    const event = await store.findEventById(event_id)
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' })
    }

    const inserted = []
    for (const row of rows) {
      const hour = Number(row.hour_of_day)
      const headcount = Number(row.observed_headcount)
      const waitMin = Number(row.observed_wait_minutes)
      if (!Number.isFinite(hour) || !Number.isFinite(headcount) || !Number.isFinite(waitMin)) {
        continue
      }
      const record = {
        id: crypto.randomUUID(),
        event_id,
        zone_id: row.zone_id || zone_id || null,
        recorded_by: req.user.sub,
        hour_of_day: Math.min(23, Math.max(0, hour)),
        day_of_week: Math.min(6, Math.max(0, Number(row.day_of_week ?? 5))),
        is_weekend: Number(row.is_weekend ?? 1) ? 1 : 0,
        observed_headcount: Math.max(0, headcount),
        observed_wait_minutes: Math.max(0, waitMin),
        active_gates: Math.max(1, Number(row.active_gates || event.active_gates)),
        weather_index: Math.min(2, Math.max(0, Number(row.weather_index ?? 0))),
        notes: String(row.notes || 'CSV bulk import').trim(),
        created_at: new Date().toISOString(),
      }
      await store.createQueueRecord(record)
      inserted.push(record)
    }

    if (inserted.length === 0) {
      return res.status(400).json({ error: 'No valid rows found in CSV payload.' })
    }

    return res.status(201).json({ insertedCount: inserted.length, records: inserted })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

queueRoutes.get('/checkins/:eventId', async (req, res) => {
  try {
    const checkins = await store.listCheckinsByEvent(req.params.eventId)
    return res.json({ checkins })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

queueRoutes.post('/checkin', requireAuth, async (req, res) => {
  try {
    const {
      event_id,
      zone_id = null,
      reported_wait_minutes,
      crowd_rating = 3,
      comment = '',
    } = req.body ?? {}

    if (!event_id || reported_wait_minutes === undefined) {
      return res
        .status(400)
        .json({ error: 'event_id and reported_wait_minutes are required.' })
    }

    const event = await store.findEventById(event_id)
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' })
    }

    const checkin = {
      id: crypto.randomUUID(),
      event_id,
      zone_id: zone_id || null,
      user_id: req.user.sub,
      user_name: req.user.name || req.user.email,
      reported_wait_minutes: Math.min(240, Math.max(0, Number(reported_wait_minutes))),
      crowd_rating: Math.min(5, Math.max(1, Number(crowd_rating) || 3)),
      comment: String(comment || '').trim(),
      created_at: new Date().toISOString(),
    }

    await store.createCheckin(checkin)
    return res.status(201).json({ checkin })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})
