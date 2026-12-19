import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { store } from '../src/db/index.js'

const DEMO_PASSWORD = 'DemoUser@2026'

async function ensureUser({ name, email, role, organization = '' }) {
  const existing = await store.findUserByEmail(email)
  if (existing) return existing

  const password_hash = await bcrypt.hash(DEMO_PASSWORD, 10)
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    password_hash,
    role,
    organization,
    status: 'active',
    created_at: new Date().toISOString(),
  }
  await store.createUser(user)
  return user
}

async function run() {
  await store.init()

  const organizer = await ensureUser({
    name: 'Aarav Menon (Demo Organizer)',
    email: 'demo.organizer@crowdwise.ai',
    role: 'organizer',
    organization: 'Winter Hacks Cultural Trust',
  })

  await ensureUser({
    name: 'Diya Nair (Demo Visitor)',
    email: 'demo.visitor@crowdwise.ai',
    role: 'visitor',
  })

  await ensureUser({
    name: 'Vikram Rao (Demo Admin)',
    email: 'demo.admin@crowdwise.ai',
    role: 'admin',
  })

  const existingEvents = await store.listEvents()
  if (existingEvents.some((e) => e.organizer_id === organizer.id)) {
    console.log('Demo events already seeded. Skipping duplicate creation.')
    return
  }

  const demoEvents = [
    {
      title: 'Winter Lantern Gala',
      festival_type: 'Cultural Festival',
      festival_tier: 2,
      venue_name: 'CODISSIA Trade Fair Complex',
      city: 'Coimbatore',
      latitude: 11.0445,
      longitude: 77.0372,
      capacity: 18000,
      active_gates: 8,
      start_date: '2026-12-24',
      end_date: '2026-12-26',
      zones: [
        { name: 'North Entry Gate', gate_count: 4, max_capacity: 7500, latOffset: 0.0015, lngOffset: 0.0012 },
        { name: 'Main Stage Courtyard', gate_count: 2, max_capacity: 6500, latOffset: -0.0012, lngOffset: 0.0015 },
      ],
    },
    {
      title: 'Marina Heritage & Music Fest',
      festival_type: 'Music & Arts',
      festival_tier: 3,
      venue_name: 'Island Grounds',
      city: 'Chennai',
      latitude: 13.0762,
      longitude: 80.2785,
      capacity: 30000,
      active_gates: 12,
      start_date: '2026-12-27',
      end_date: '2026-12-29',
      zones: [
        { name: 'East Seafront Gate', gate_count: 6, max_capacity: 14000, latOffset: 0.0014, lngOffset: 0.0018 },
        { name: 'Food & Crafts Pavilion', gate_count: 4, max_capacity: 9000, latOffset: -0.0015, lngOffset: -0.0012 },
      ],
    },
    {
      title: 'National Winter Craft Fair',
      festival_type: 'Public Exhibition',
      festival_tier: 3,
      venue_name: 'Pragati Maidan',
      city: 'New Delhi',
      latitude: 28.6189,
      longitude: 77.2471,
      capacity: 25000,
      active_gates: 10,
      start_date: '2026-12-30',
      end_date: '2027-01-02',
      zones: [
        { name: 'Metro Gate 1', gate_count: 5, max_capacity: 11000, latOffset: 0.0012, lngOffset: -0.0014 },
      ],
    },
  ]

  for (const spec of demoEvents) {
    const event = {
      id: crypto.randomUUID(),
      organizer_id: organizer.id,
      title: spec.title,
      festival_type: spec.festival_type,
      festival_tier: spec.festival_tier,
      venue_name: spec.venue_name,
      city: spec.city,
      latitude: spec.latitude,
      longitude: spec.longitude,
      capacity: spec.capacity,
      active_gates: spec.active_gates,
      start_date: spec.start_date,
      end_date: spec.end_date,
      status: 'scheduled',
      created_at: new Date().toISOString(),
    }
    await store.createEvent(event)

    for (const z of spec.zones) {
      await store.createZone({
        id: crypto.randomUUID(),
        event_id: event.id,
        name: z.name,
        gate_count: z.gate_count,
        max_capacity: z.max_capacity,
        latitude: Number((event.latitude + z.latOffset).toFixed(4)),
        longitude: Number((event.longitude + z.lngOffset).toFixed(4)),
        created_at: new Date().toISOString(),
      })
    }

    const sampleHours = [
      { hour: 10, densityRatio: 0.35, wait: 9 },
      { hour: 14, densityRatio: 0.58, wait: 18 },
      { hour: 18, densityRatio: 0.86, wait: 39 },
      { hour: 20, densityRatio: 0.92, wait: 44 },
    ]
    for (const s of sampleHours) {
      await store.createQueueRecord({
        id: crypto.randomUUID(),
        event_id: event.id,
        zone_id: null,
        recorded_by: organizer.id,
        hour_of_day: s.hour,
        day_of_week: 5,
        is_weekend: 1,
        observed_headcount: Math.round(event.capacity * s.densityRatio),
        observed_wait_minutes: s.wait,
        active_gates: event.active_gates,
        weather_index: 0,
        notes: 'Demo historical baseline record',
        created_at: new Date().toISOString(),
      })
    }
  }

  console.log('Seeded CrowdWise AI hackathon demo accounts and events:')
  console.log(`  Organizer: demo.organizer@crowdwise.ai / ${DEMO_PASSWORD}`)
  console.log(`  Visitor:   demo.visitor@crowdwise.ai   / ${DEMO_PASSWORD}`)
  console.log(`  Admin:     demo.admin@crowdwise.ai     / ${DEMO_PASSWORD}`)
}

run().catch((err) => {
  console.error('Demo seed failed:', err)
  process.exit(1)
})
