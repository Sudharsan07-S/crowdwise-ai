import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from '../config/env.js'

let dbInstance = null

function getDb() {
  if (dbInstance) return dbInstance

  fs.mkdirSync(path.dirname(config.sqlitePath), { recursive: true })
  dbInstance = new DatabaseSync(config.sqlitePath)
  dbInstance.exec('PRAGMA foreign_keys = ON;')

  dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('visitor', 'organizer', 'admin')),
      organization TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      organizer_id TEXT NOT NULL,
      title TEXT NOT NULL,
      festival_type TEXT NOT NULL DEFAULT 'Cultural Festival',
      festival_tier INTEGER NOT NULL DEFAULT 2,
      venue_name TEXT NOT NULL,
      city TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      capacity INTEGER NOT NULL,
      active_gates INTEGER NOT NULL DEFAULT 6,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      created_at TEXT NOT NULL,
      FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS zones (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      name TEXT NOT NULL,
      gate_count INTEGER NOT NULL DEFAULT 2,
      max_capacity INTEGER NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS queue_records (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      zone_id TEXT,
      recorded_by TEXT NOT NULL,
      hour_of_day INTEGER NOT NULL,
      day_of_week INTEGER NOT NULL DEFAULT 5,
      is_weekend INTEGER NOT NULL DEFAULT 1,
      observed_headcount INTEGER NOT NULL,
      observed_wait_minutes REAL NOT NULL,
      active_gates INTEGER NOT NULL,
      weather_index INTEGER NOT NULL DEFAULT 0,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
      FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL,
      FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS predictions (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      zone_id TEXT,
      requested_by TEXT,
      input_payload TEXT NOT NULL,
      predicted_density_pct REAL NOT NULL,
      predicted_wait_minutes REAL NOT NULL,
      congestion_level TEXT NOT NULL,
      model_version TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      zone_id TEXT,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      reported_wait_minutes REAL NOT NULL,
      crowd_rating INTEGER NOT NULL,
      comment TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
      FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `)

  return dbInstance
}

export const sqliteStore = {
  providerName: 'sqlite',

  async init() {
    getDb()
  },

  async createUser(user) {
    const db = getDb()
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, organization, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      user.id,
      user.name,
      user.email,
      user.password_hash,
      user.role,
      user.organization ?? '',
      user.status ?? 'active',
      user.created_at,
    )
    return user
  },

  async findUserByEmail(email) {
    const db = getDb()
    return db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email) ?? null
  },

  async findUserById(id) {
    const db = getDb()
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id) ?? null
  },

  async listUsers() {
    const db = getDb()
    return db
      .prepare('SELECT id, name, email, role, organization, status, created_at FROM users ORDER BY created_at DESC')
      .all()
  },

  async updateUserRole(id, role) {
    const db = getDb()
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id)
    return db
      .prepare('SELECT id, name, email, role, organization, status, created_at FROM users WHERE id = ?')
      .get(id) ?? null
  },

  async createEvent(ev) {
    const db = getDb()
    db.prepare(
      `INSERT INTO events (
        id, organizer_id, title, festival_type, festival_tier, venue_name, city,
        latitude, longitude, capacity, active_gates, start_date, end_date, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      ev.id,
      ev.organizer_id,
      ev.title,
      ev.festival_type,
      ev.festival_tier,
      ev.venue_name,
      ev.city,
      ev.latitude,
      ev.longitude,
      ev.capacity,
      ev.active_gates,
      ev.start_date,
      ev.end_date,
      ev.status ?? 'scheduled',
      ev.created_at,
    )
    return ev
  },

  async listEvents() {
    const db = getDb()
    return db.prepare('SELECT * FROM events ORDER BY created_at DESC').all()
  },

  async findEventById(id) {
    const db = getDb()
    return db.prepare('SELECT * FROM events WHERE id = ?').get(id) ?? null
  },

  async updateEvent(id, fields) {
    const db = getDb()
    db.prepare(
      `UPDATE events
       SET title = ?, festival_type = ?, festival_tier = ?, venue_name = ?, city = ?,
           latitude = ?, longitude = ?, capacity = ?, active_gates = ?, start_date = ?, end_date = ?
       WHERE id = ?`,
    ).run(
      fields.title,
      fields.festival_type,
      fields.festival_tier,
      fields.venue_name,
      fields.city,
      fields.latitude,
      fields.longitude,
      fields.capacity,
      fields.active_gates,
      fields.start_date,
      fields.end_date,
      id,
    )
    return db.prepare('SELECT * FROM events WHERE id = ?').get(id) ?? null
  },

  async deleteEvent(id) {
    const db = getDb()
    const info = db.prepare('DELETE FROM events WHERE id = ?').run(id)
    return info.changes > 0
  },

  async createZone(zone) {
    const db = getDb()
    db.prepare(
      `INSERT INTO zones (id, event_id, name, gate_count, max_capacity, latitude, longitude, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      zone.id,
      zone.event_id,
      zone.name,
      zone.gate_count,
      zone.max_capacity,
      zone.latitude,
      zone.longitude,
      zone.created_at,
    )
    return zone
  },

  async listZonesByEvent(eventId) {
    const db = getDb()
    return db.prepare('SELECT * FROM zones WHERE event_id = ? ORDER BY created_at ASC').all(eventId)
  },

  async findZoneById(id) {
    const db = getDb()
    return db.prepare('SELECT * FROM zones WHERE id = ?').get(id) ?? null
  },

  async createQueueRecord(rec) {
    const db = getDb()
    db.prepare(
      `INSERT INTO queue_records (
        id, event_id, zone_id, recorded_by, hour_of_day, day_of_week, is_weekend,
        observed_headcount, observed_wait_minutes, active_gates, weather_index, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      rec.id,
      rec.event_id,
      rec.zone_id ?? null,
      rec.recorded_by,
      rec.hour_of_day,
      rec.day_of_week,
      rec.is_weekend,
      rec.observed_headcount,
      rec.observed_wait_minutes,
      rec.active_gates,
      rec.weather_index,
      rec.notes ?? '',
      rec.created_at,
    )
    return rec
  },

  async listQueueRecordsByEvent(eventId) {
    const db = getDb()
    return db
      .prepare('SELECT * FROM queue_records WHERE event_id = ? ORDER BY created_at DESC')
      .all(eventId)
  },

  async listAllQueueRecords() {
    const db = getDb()
    return db.prepare('SELECT * FROM queue_records ORDER BY created_at DESC').all()
  },

  async createPrediction(pred) {
    const db = getDb()
    db.prepare(
      `INSERT INTO predictions (
        id, event_id, zone_id, requested_by, input_payload,
        predicted_density_pct, predicted_wait_minutes, congestion_level, model_version, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      pred.id,
      pred.event_id,
      pred.zone_id ?? null,
      pred.requested_by ?? null,
      JSON.stringify(pred.input_payload),
      pred.predicted_density_pct,
      pred.predicted_wait_minutes,
      pred.congestion_level,
      pred.model_version,
      pred.created_at,
    )
    return pred
  },

  async listPredictionsByEvent(eventId) {
    const db = getDb()
    const rows = db
      .prepare('SELECT * FROM predictions WHERE event_id = ? ORDER BY created_at DESC LIMIT 25')
      .all(eventId)
    return rows.map((row) => ({
      ...row,
      input_payload: JSON.parse(row.input_payload),
    }))
  },

  async createCheckin(checkin) {
    const db = getDb()
    db.prepare(
      `INSERT INTO checkins (
        id, event_id, zone_id, user_id, user_name, reported_wait_minutes, crowd_rating, comment, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      checkin.id,
      checkin.event_id,
      checkin.zone_id ?? null,
      checkin.user_id,
      checkin.user_name,
      checkin.reported_wait_minutes,
      checkin.crowd_rating,
      checkin.comment ?? '',
      checkin.created_at,
    )
    return checkin
  },

  async listCheckinsByEvent(eventId) {
    const db = getDb()
    return db
      .prepare('SELECT * FROM checkins WHERE event_id = ? ORDER BY created_at DESC LIMIT 30')
      .all(eventId)
  },

  async getCounts() {
    const db = getDb()
    const users = db.prepare('SELECT COUNT(*) AS count FROM users').get().count
    const events = db.prepare('SELECT COUNT(*) AS count FROM events').get().count
    const zones = db.prepare('SELECT COUNT(*) AS count FROM zones').get().count
    const queueRecords = db.prepare('SELECT COUNT(*) AS count FROM queue_records').get().count
    const predictions = db.prepare('SELECT COUNT(*) AS count FROM predictions').get().count
    const checkins = db.prepare('SELECT COUNT(*) AS count FROM checkins').get().count
    return { users, events, zones, queueRecords, predictions, checkins }
  },
}
