export const SAMPLE_QUEUE_CSV = `hour_of_day,observed_headcount,observed_wait_minutes,day_of_week,is_weekend,weather_index,notes
10,4200,11,5,1,0,Morning opening wave
14,7800,19,5,1,0,Afternoon cultural program
18,12400,34,5,1,0,Evening lantern lighting
20,13600,41,5,1,0,Main stage peak hour`

/**
 * Parses a CSV string of queue observations into backend-ready row objects.
 */
export function parseQueueCsv(csvText) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.')
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const required = ['hour_of_day', 'observed_headcount', 'observed_wait_minutes']
  for (const col of required) {
    if (!headers.includes(col)) {
      throw new Error(`Missing required CSV column: ${col}`)
    }
  }

  const rows = []
  for (let i = 1; i < lines.length; i += 1) {
    const values = lines[i].split(',').map((v) => v.trim())
    if (values.length < required.length) continue
    const obj = {}
    headers.forEach((header, idx) => {
      obj[header] = values[idx] ?? ''
    })
    const hour = Number(obj.hour_of_day)
    const headcount = Number(obj.observed_headcount)
    const waitMin = Number(obj.observed_wait_minutes)
    if (!Number.isFinite(hour) || !Number.isFinite(headcount) || !Number.isFinite(waitMin)) {
      continue
    }
    rows.push({
      hour_of_day: hour,
      observed_headcount: headcount,
      observed_wait_minutes: waitMin,
      day_of_week: obj.day_of_week !== '' ? Number(obj.day_of_week) : 5,
      is_weekend: obj.is_weekend !== '' ? Number(obj.is_weekend) : 1,
      weather_index: obj.weather_index !== '' ? Number(obj.weather_index) : 0,
      notes: obj.notes || 'CSV bulk import',
    })
  }

  if (rows.length === 0) {
    throw new Error('No valid numeric queue rows found in CSV.')
  }

  return rows
}
