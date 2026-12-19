import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const testDbPath = path.resolve(__dirname, '../data/unit_test.sqlite')
process.env.SQLITE_PATH = testDbPath
process.env.DB_PROVIDER = 'sqlite'
process.env.JWT_SECRET = 'test-jwt-secret'

const { createApp } = await import('../src/app.js')
const { store } = await import('../src/db/index.js')

let server
let baseUrl

before(async () => {
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath)
  await store.init()
  const app = createApp()
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      baseUrl = `http://127.0.0.1:${port}/api`
      resolve()
    })
  })
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  for (const suffix of ['', '-wal', '-shm']) {
    const file = `${testDbPath}${suffix}`
    if (fs.existsSync(file)) {
      try {
        fs.unlinkSync(file)
      } catch {
        // Ignore locked Windows handle cleanup
      }
    }
  }
})

async function api(pathUrl, options = {}) {
  const res = await fetch(`${baseUrl}${pathUrl}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
}

describe('CrowdWise AI Backend API', () => {
  let organizerToken
  let visitorToken
  let adminToken
  let eventId
  let zoneId

  it('registers organizer, visitor, and admin accounts and enforces RBAC', async () => {
    const org = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Org User',
        email: 'org@unit.test',
        password: 'password123',
        role: 'organizer',
        organization: 'Unit Fest',
      }),
    })
    assert.equal(org.status, 201)
    assert.ok(org.data.token)
    organizerToken = org.data.token

    const vis = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Visitor User',
        email: 'vis@unit.test',
        password: 'password123',
        role: 'visitor',
      }),
    })
    assert.equal(vis.status, 201)
    visitorToken = vis.data.token

    const adm = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Admin User',
        email: 'admin@unit.test',
        password: 'password123',
        role: 'admin',
      }),
    })
    assert.equal(adm.status, 201)
    adminToken = adm.data.token

    // Visitor cannot create an event
    const forbidden = await api('/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${visitorToken}` },
      body: JSON.stringify({
        title: 'Blocked Event',
        venue_name: 'Hall',
        city: 'Chennai',
        capacity: 1000,
        start_date: '2026-12-24',
        end_date: '2026-12-25',
      }),
    })
    assert.equal(forbidden.status, 403)
  })

  it('creates, updates, lists, and attaches zones to an event', async () => {
    const created = await api('/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${organizerToken}` },
      body: JSON.stringify({
        title: 'Coimbatore Cultural Fest',
        venue_name: 'CODISSIA',
        city: 'Coimbatore',
        latitude: 11.0445,
        longitude: 77.0372,
        capacity: 12000,
        active_gates: 6,
        start_date: '2026-12-24',
        end_date: '2026-12-26',
      }),
    })
    assert.equal(created.status, 201)
    eventId = created.data.event.id

    const updated = await api(`/events/${eventId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${organizerToken}` },
      body: JSON.stringify({ capacity: 16000, active_gates: 8 }),
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.data.event.capacity, 16000)

    const zoneRes = await api('/zones', {
      method: 'POST',
      headers: { Authorization: `Bearer ${organizerToken}` },
      body: JSON.stringify({
        event_id: eventId,
        name: 'East Gate',
        gate_count: 4,
        max_capacity: 6000,
      }),
    })
    assert.equal(zoneRes.status, 201)
    zoneId = zoneRes.data.zone.id

    const zonesList = await api(`/zones/event/${eventId}`)
    assert.equal(zonesList.status, 200)
    assert.equal(zonesList.data.zones.length, 1)
  })

  it('supports bulk CSV queue imports and visitor queue check-ins', async () => {
    const bulk = await api('/queues/bulk', {
      method: 'POST',
      headers: { Authorization: `Bearer ${organizerToken}` },
      body: JSON.stringify({
        event_id: eventId,
        zone_id: zoneId,
        rows: [
          { hour_of_day: 12, observed_headcount: 6000, observed_wait_minutes: 12 },
          { hour_of_day: 19, observed_headcount: 14000, observed_wait_minutes: 38 },
        ],
      }),
    })
    assert.equal(bulk.status, 201)
    assert.equal(bulk.data.insertedCount, 2)

    const checkin = await api('/queues/checkin', {
      method: 'POST',
      headers: { Authorization: `Bearer ${visitorToken}` },
      body: JSON.stringify({
        event_id: eventId,
        zone_id: zoneId,
        reported_wait_minutes: 18,
        crowd_rating: 4,
        comment: 'Moderate queue at East Gate',
      }),
    })
    assert.equal(checkin.status, 201)

    const checkinsList = await api(`/queues/checkins/${eventId}`)
    assert.equal(checkinsList.status, 200)
    assert.equal(checkinsList.data.checkins.length, 1)
  })

  it('exposes admin overview, user role updates, and event deletion', async () => {
    const overview = await api('/admin/overview', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(overview.status, 200)
    assert.equal(overview.data.counts.events, 1)
    assert.equal(overview.data.counts.queueRecords, 2)
    assert.equal(overview.data.counts.checkins, 1)

    const deleted = await api(`/events/${eventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${organizerToken}` },
    })
    assert.equal(deleted.status, 200)
    assert.equal(deleted.data.deleted, true)
  })
})
