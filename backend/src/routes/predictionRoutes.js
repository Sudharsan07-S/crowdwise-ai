import crypto from 'node:crypto'
import { Router } from 'express'
import { store } from '../db/index.js'
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js'
import { publishCrowdThresholdAlert } from '../services/awsService.js'
import { forecast24Hours, predictSingle, retrainMlModel } from '../services/mlClient.js'

export const predictionRoutes = Router()

predictionRoutes.get('/event/:eventId', async (req, res) => {
  try {
    const predictions = await store.listPredictionsByEvent(req.params.eventId)
    return res.json({ predictions })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

predictionRoutes.post('/forecast', optionalAuth, async (req, res) => {
  try {
    const {
      event_id,
      zone_id = null,
      hour_of_day = 18,
      day_of_week = 5,
      is_weekend = 1,
      weather_index = 0,
      active_gates,
    } = req.body ?? {}

    if (!event_id) {
      return res.status(400).json({ error: 'event_id is required.' })
    }

    const event = await store.findEventById(event_id)
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' })
    }

    let targetCapacity = Number(event.capacity)
    let targetGates = Math.max(1, Number(active_gates || event.active_gates))
    let zone = null

    if (zone_id) {
      zone = await store.findZoneById(zone_id)
      if (zone && zone.event_id === event.id) {
        targetCapacity = Number(zone.max_capacity)
        targetGates = Math.max(1, Number(active_gates || zone.gate_count))
      }
    }

    const mlInput = {
      hour_of_day: Math.min(23, Math.max(0, Number(hour_of_day))),
      day_of_week: Math.min(6, Math.max(0, Number(day_of_week))),
      is_weekend: Number(is_weekend) ? 1 : 0,
      festival_tier: Number(event.festival_tier || 2),
      venue_capacity: targetCapacity,
      active_gates: targetGates,
      weather_index: Math.min(2, Math.max(0, Number(weather_index))),
    }

    const [pointPrediction, curve24h] = await Promise.all([
      predictSingle(mlInput),
      forecast24Hours({
        day_of_week: mlInput.day_of_week,
        is_weekend: mlInput.is_weekend,
        festival_tier: mlInput.festival_tier,
        venue_capacity: mlInput.venue_capacity,
        active_gates: mlInput.active_gates,
        weather_index: mlInput.weather_index,
      }),
    ])

    const saved = {
      id: crypto.randomUUID(),
      event_id: event.id,
      zone_id: zone_id || null,
      requested_by: req.user?.sub ?? null,
      input_payload: mlInput,
      predicted_density_pct: pointPrediction.predicted_density_pct,
      predicted_wait_minutes: pointPrediction.predicted_wait_minutes,
      congestion_level: pointPrediction.congestion_level,
      model_version: pointPrediction.model_version,
      created_at: new Date().toISOString(),
    }

    await store.createPrediction(saved)

    let alertStatus = null
    if (pointPrediction.predicted_density_pct >= 85) {
      alertStatus = await publishCrowdThresholdAlert({
        subject: `CrowdWise AI High Congestion Alert: ${event.title}`,
        message: `Predicted density ${pointPrediction.predicted_density_pct}% (${pointPrediction.congestion_level}) with ${pointPrediction.predicted_wait_minutes} min queue wait at ${event.venue_name}.`,
      })
    }

    return res.json({
      prediction: saved,
      forecast24h: curve24h,
      snsAlert: alertStatus,
    })
  } catch (err) {
    return res.status(502).json({ error: err.message })
  }
})

predictionRoutes.post('/retrain', requireAuth, requireRole('organizer', 'admin'), async (_req, res) => {
  try {
    const [events, records] = await Promise.all([store.listEvents(), store.listAllQueueRecords()])
    const eventMap = new Map(events.map((e) => [e.id, e]))

    const trainingRows = records
      .map((r) => {
        const ev = eventMap.get(r.event_id)
        if (!ev || !ev.capacity) return null
        const densityPct = Math.min(100, Math.max(0, (r.observed_headcount / ev.capacity) * 100))
        return {
          hour_of_day: r.hour_of_day,
          day_of_week: r.day_of_week,
          is_weekend: r.is_weekend,
          festival_tier: ev.festival_tier || 2,
          venue_capacity: ev.capacity,
          active_gates: r.active_gates,
          weather_index: r.weather_index,
          crowd_density_pct: Number(densityPct.toFixed(1)),
          queue_wait_minutes: r.observed_wait_minutes,
        }
      })
      .filter(Boolean)

    const result = await retrainMlModel(trainingRows)
    return res.json(result)
  } catch (err) {
    return res.status(502).json({ error: err.message })
  }
})
