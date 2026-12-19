import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ROLE_LIST, ROLE_METADATA, USER_ROLES } from '../src/constants/roles.js'
import { parseQueueCsv, SAMPLE_QUEUE_CSV } from '../src/utils/csvParser.js'
import { lookupKnownCityCoords } from '../src/utils/geocode.js'

describe('Frontend CrowdWise AI Utilities', () => {
  it('parses valid sample queue CSV rows cleanly', () => {
    const rows = parseQueueCsv(SAMPLE_QUEUE_CSV)
    assert.equal(rows.length, 4)
    assert.equal(rows[0].hour_of_day, 10)
    assert.equal(rows[0].observed_headcount, 4200)
    assert.equal(rows[0].observed_wait_minutes, 11)
  })

  it('rejects CSV missing required columns', () => {
    assert.throws(
      () => parseQueueCsv('hour_of_day,notes\n10,test'),
      /Missing required CSV column/,
    )
  })

  it('resolves known Indian festival cities and handles unknown cities', () => {
    const coimbatore = lookupKnownCityCoords('Coimbatore')
    assert.deepEqual(coimbatore, { lat: 11.0168, lng: 76.9558 })
    assert.equal(lookupKnownCityCoords('Unknown Atlantis'), null)
  })

  it('defines all three user role dashboards consistently', () => {
    assert.equal(ROLE_LIST.length, 3)
    assert.equal(ROLE_METADATA[USER_ROLES.VISITOR].dashboardPath, '/dashboard/visitor')
    assert.equal(ROLE_METADATA[USER_ROLES.ORGANIZER].dashboardPath, '/dashboard/organizer')
    assert.equal(ROLE_METADATA[USER_ROLES.ADMIN].dashboardPath, '/dashboard/admin')
  })
})
