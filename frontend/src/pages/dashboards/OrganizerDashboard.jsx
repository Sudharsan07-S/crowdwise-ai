import {
  Activity,
  CalendarPlus,
  CloudUpload,
  DoorOpen,
  Download,
  FileSpreadsheet,
  Layers,
  MapPin,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/common/Card'
import { EmptyStatePanel } from '../../components/common/EmptyStatePanel'
import { ForecastChart } from '../../components/common/ForecastChart'
import { InputField, SelectField } from '../../components/common/InputField'
import { MetricPlaceholderCard } from '../../components/common/MetricPlaceholderCard'
import { PageHeader } from '../../components/common/PageHeader'
import { VenueMap } from '../../components/common/VenueMap'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { USER_ROLES } from '../../constants/roles'
import { useAuth } from '../../context/useAuth'
import {
  eventsApi,
  predictionsApi,
  queuesApi,
  storageApi,
  systemApi,
  zonesApi,
} from '../../services/api'
import { parseQueueCsv, SAMPLE_QUEUE_CSV } from '../../utils/csvParser'
import { lookupKnownCityCoords, resolveVenueCoordinates } from '../../utils/geocode'

const INITIAL_EVENT_FORM = {
  title: '',
  festival_type: 'Cultural Festival',
  festival_tier: '2',
  venue_name: '',
  city: '',
  latitude: '28.6139',
  longitude: '77.2090',
  capacity: '15000',
  active_gates: '8',
  start_date: '2026-12-24',
  end_date: '2026-12-26',
}

export function OrganizerDashboard() {
  const { user } = useAuth()
  const canMutate = user && (user.role === 'organizer' || user.role === 'admin')

  const [events, setEvents] = useState([])
  const [selectedEventId, setSelectedEventId] = useState('')
  const [selectedZoneId, setSelectedZoneId] = useState('')
  const [zones, setZones] = useState([])
  const [queueRecords, setQueueRecords] = useState([])
  const [forecastResult, setForecastResult] = useState(null)
  const [snapshotResult, setSnapshotResult] = useState(null)
  const [serviceHealth, setServiceHealth] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [busyAction, setBusyAction] = useState('')
  const [editingEventId, setEditingEventId] = useState('')

  const [eventForm, setEventForm] = useState(INITIAL_EVENT_FORM)

  const [zoneForm, setZoneForm] = useState({
    name: '',
    gate_count: '3',
    max_capacity: '4000',
  })

  const [queueForm, setQueueForm] = useState({
    hour_of_day: '18',
    observed_headcount: '',
    observed_wait_minutes: '',
    weather_index: '0',
    notes: '',
  })

  useEffect(() => {
    let active = true
    Promise.all([eventsApi.list(), systemApi.health().catch(() => null)])
      .then(([evRes, healthRes]) => {
        if (!active) return
        const list = evRes.events || []
        setEvents(list)
        setSelectedEventId((prev) => prev || list[0]?.id || '')
        if (healthRes) setServiceHealth(healthRes)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
    return () => {
      active = false
    }
  }, [])

  const loadEventDetails = useCallback(async (eventId) => {
    if (!eventId) return
    try {
      const [zRes, qRes] = await Promise.all([
        zonesApi.listByEvent(eventId),
        queuesApi.listByEvent(eventId),
      ])
      setZones(zRes.zones || [])
      setQueueRecords(qRes.records || [])
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    if (!selectedEventId) return
    let active = true
    Promise.all([
      zonesApi.listByEvent(selectedEventId),
      queuesApi.listByEvent(selectedEventId),
    ])
      .then(([zRes, qRes]) => {
        if (!active) return
        setZones(zRes.zones || [])
        setQueueRecords(qRes.records || [])
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
    return () => {
      active = false
    }
  }, [selectedEventId])

  const activeZones = selectedEventId ? zones : []
  const activeQueueRecords = selectedEventId ? queueRecords : []
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null

  const handleLookupCoords = async () => {
    if (!eventForm.city && !eventForm.venue_name) return
    setBusyAction('geocode')
    setError('')
    const found = await resolveVenueCoordinates(eventForm.venue_name, eventForm.city)
    setBusyAction('')
    if (found) {
      setEventForm((prev) => ({
        ...prev,
        latitude: String(found.lat),
        longitude: String(found.lng),
      }))
      setStatusMessage(
        `Located coordinates for ${eventForm.city || eventForm.venue_name} (${found.source}).`,
      )
    } else {
      setError('Could not auto-locate city coordinates. Please enter Latitude/Longitude manually.')
    }
  }

  const handleStartEditEvent = () => {
    if (!selectedEvent) return
    setEditingEventId(selectedEvent.id)
    setEventForm({
      title: selectedEvent.title,
      festival_type: selectedEvent.festival_type || 'Cultural Festival',
      festival_tier: String(selectedEvent.festival_tier || 2),
      venue_name: selectedEvent.venue_name,
      city: selectedEvent.city,
      latitude: String(selectedEvent.latitude),
      longitude: String(selectedEvent.longitude),
      capacity: String(selectedEvent.capacity),
      active_gates: String(selectedEvent.active_gates),
      start_date: selectedEvent.start_date,
      end_date: selectedEvent.end_date,
    })
  }

  const handleCancelEdit = () => {
    setEditingEventId('')
    setEventForm(INITIAL_EVENT_FORM)
  }

  const handleSubmitEvent = async (e) => {
    e.preventDefault()
    setError('')
    setStatusMessage('')
    setBusyAction('event')
    try {
      let lat = Number(eventForm.latitude)
      let lng = Number(eventForm.longitude)

      if (lat === 28.6139 && lng === 77.209 && eventForm.city) {
        const known = lookupKnownCityCoords(eventForm.city)
        if (known) {
          lat = known.lat
          lng = known.lng
        }
      }

      const payload = {
        ...eventForm,
        festival_tier: Number(eventForm.festival_tier),
        latitude: lat,
        longitude: lng,
        capacity: Number(eventForm.capacity),
        active_gates: Number(eventForm.active_gates),
      }

      if (editingEventId) {
        const res = await eventsApi.update(editingEventId, payload)
        setEvents((prev) => prev.map((ev) => (ev.id === editingEventId ? res.event : ev)))
        setEditingEventId('')
        setEventForm(INITIAL_EVENT_FORM)
        setStatusMessage(`Updated event "${res.event.title}".`)
      } else {
        const res = await eventsApi.create(payload)
        setEvents((prev) => [res.event, ...prev])
        setSelectedEventId(res.event.id)
        setSelectedZoneId('')
        setForecastResult(null)
        setEventForm(INITIAL_EVENT_FORM)
        setStatusMessage(`Created event "${res.event.title}" in database.`)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAction('')
    }
  }

  const handleDeleteEvent = async () => {
    if (!selectedEvent) return
    setError('')
    setStatusMessage('')
    setBusyAction('delete-event')
    try {
      await eventsApi.remove(selectedEvent.id)
      const remaining = events.filter((ev) => ev.id !== selectedEvent.id)
      setEvents(remaining)
      setSelectedEventId(remaining[0]?.id || '')
      setSelectedZoneId('')
      setForecastResult(null)
      if (editingEventId === selectedEvent.id) {
        handleCancelEdit()
      }
      setStatusMessage(`Deleted event "${selectedEvent.title}".`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAction('')
    }
  }

  const handleCreateZone = async (e) => {
    e.preventDefault()
    if (!selectedEvent) return
    setError('')
    setStatusMessage('')
    setBusyAction('zone')
    try {
      const offset = (activeZones.length + 1) * 0.0014
      const zLat = Number((Number(selectedEvent.latitude) + offset).toFixed(4))
      const zLng = Number((Number(selectedEvent.longitude) + offset).toFixed(4))

      await zonesApi.create({
        event_id: selectedEvent.id,
        name: zoneForm.name,
        gate_count: Number(zoneForm.gate_count),
        max_capacity: Number(zoneForm.max_capacity),
        latitude: zLat,
        longitude: zLng,
      })
      const createdName = zoneForm.name
      setZoneForm({ name: '', gate_count: '3', max_capacity: '4000' })
      await loadEventDetails(selectedEvent.id)
      setStatusMessage(`Zone "${createdName}" added to "${selectedEvent.title}".`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAction('')
    }
  }

  const handleLogQueue = async (e) => {
    e.preventDefault()
    if (!selectedEvent) return
    setError('')
    setStatusMessage('')
    setBusyAction('queue')
    try {
      await queuesApi.create({
        event_id: selectedEvent.id,
        zone_id: selectedZoneId || null,
        hour_of_day: Number(queueForm.hour_of_day),
        observed_headcount: Number(queueForm.observed_headcount),
        observed_wait_minutes: Number(queueForm.observed_wait_minutes),
        active_gates: selectedEvent.active_gates,
        weather_index: Number(queueForm.weather_index),
        notes: queueForm.notes,
      })
      setQueueForm((prev) => ({
        ...prev,
        observed_headcount: '',
        observed_wait_minutes: '',
        notes: '',
      }))
      await loadEventDetails(selectedEvent.id)
      setStatusMessage('Queue observation saved to database.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAction('')
    }
  }

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !selectedEvent) return
    setError('')
    setStatusMessage('')
    setBusyAction('csv')
    try {
      const text = await file.text()
      const rows = parseQueueCsv(text)
      const res = await queuesApi.bulkUpload({
        event_id: selectedEvent.id,
        zone_id: selectedZoneId || null,
        rows,
      })
      await loadEventDetails(selectedEvent.id)
      setStatusMessage(`Imported ${res.insertedCount} queue observations from ${file.name}.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAction('')
    }
  }

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_QUEUE_CSV], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'crowdwise-sample-queues.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleRunForecast = async () => {
    if (!selectedEvent) return
    setError('')
    setStatusMessage('')
    setBusyAction('forecast')
    try {
      const res = await predictionsApi.forecast({
        event_id: selectedEvent.id,
        zone_id: selectedZoneId || null,
        hour_of_day: 19,
        is_weekend: 1,
        weather_index: 0,
      })
      setForecastResult(res)
      const targetName = selectedZoneId
        ? activeZones.find((z) => z.id === selectedZoneId)?.name || 'Zone'
        : selectedEvent.title
      setStatusMessage(
        `Scikit-learn forecast for ${targetName}: ${res.forecast24h.peak_hour.predicted_density_pct}% peak density at ${res.forecast24h.peak_hour.label}.`,
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAction('')
    }
  }

  const handleRetrain = async () => {
    setError('')
    setStatusMessage('')
    setBusyAction('retrain')
    try {
      const res = await predictionsApi.retrain()
      setStatusMessage(
        `ML models retrained on ${res.metadata.total_samples} total samples (Density R²: ${res.metadata.metrics.density_r2}).`,
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAction('')
    }
  }

  const handleExportSnapshot = async () => {
    if (!selectedEvent) return
    setError('')
    setStatusMessage('')
    setBusyAction('snapshot')
    try {
      const res = await storageApi.exportSnapshot(selectedEvent.id)
      setSnapshotResult(res.snapshot)
      setStatusMessage(`Snapshot exported via ${res.snapshot.storage}.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAction('')
    }
  }

  return (
    <DashboardLayout currentRole={USER_ROLES.ORGANIZER}>
      <div className="space-y-6">
        <PageHeader
          title="Event Organizer Console"
          description="Create or edit events, configure zones, bulk import queue CSVs, and run zone-level ML forecasts."
          badge={canMutate ? 'Organizer Active' : 'Read-Only Preview'}
          actions={
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRetrain}
                disabled={!canMutate || busyAction === 'retrain'}
              >
                <RefreshCw className="h-4 w-4" />
                {busyAction === 'retrain' ? 'Retraining...' : 'Retrain ML Model'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportSnapshot}
                disabled={!canMutate || !selectedEvent || busyAction === 'snapshot'}
              >
                <CloudUpload className="h-4 w-4" />
                {busyAction === 'snapshot' ? 'Exporting...' : 'Export to S3'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleRunForecast}
                disabled={!selectedEvent || busyAction === 'forecast'}
              >
                <Sparkles className="h-4 w-4" />
                {busyAction === 'forecast' ? 'Running...' : 'Run 24h ML Forecast'}
              </Button>
            </>
          }
        />

        {serviceHealth && !serviceHealth.ml?.model_loaded && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <strong>Python ML Service Offline:</strong> Start the ML server on port 8000 (`uvicorn
            app:app --port 8000`) to enable Run 24h ML Forecast and Retrain ML Model.
          </div>
        )}

        {!canMutate && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span>
              Sign in with an <strong>Event Organizer</strong> or <strong>Admin</strong> account to
              create events, map zones, and upload queue CSVs.
            </span>
            <Button to="/register" variant="outline" size="sm">
              Register Organizer
            </Button>
          </div>
        )}

        {statusMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            {statusMessage}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {snapshotResult && (
          <div className="rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-xs text-cyan-900">
            <strong>Snapshot Storage ({snapshotResult.storage}):</strong> {snapshotResult.location}
            {snapshotResult.note && (
              <span className="ml-2 text-cyan-700">({snapshotResult.note})</span>
            )}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricPlaceholderCard
            label="Managed Events"
            value={`${events.length} Stored`}
            helper="Persisted in SQLite / DynamoDB"
            icon={Layers}
            accent="blue"
          />
          <MetricPlaceholderCard
            label="Mapped Zones"
            value={`${activeZones.length} Zones`}
            helper={selectedEvent ? `For ${selectedEvent.title}` : 'Select an event'}
            icon={DoorOpen}
            accent="cyan"
          />
          <MetricPlaceholderCard
            label="Queue Records Logged"
            value={`${activeQueueRecords.length} Records`}
            helper="Available for Scikit-learn retraining"
            icon={Users}
            accent="navy"
          />
          <MetricPlaceholderCard
            label="Latest ML Peak Forecast"
            value={
              forecastResult
                ? `${forecastResult.forecast24h.peak_hour.predicted_density_pct}% at ${forecastResult.forecast24h.peak_hour.label}`
                : 'Not Run Yet'
            }
            helper={
              forecastResult
                ? `${forecastResult.prediction.congestion_level} • ${forecastResult.prediction.model_version}`
                : 'Click Run 24h ML Forecast'
            }
            icon={Activity}
            accent="blue"
          />
        </div>

        {/* Active Event & Zone Workspace */}
        {events.length > 0 && (
          <Card className="p-5">
            <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-5">
                <SelectField
                  id="org-active-event"
                  label="Active Event Workspace"
                  value={selectedEventId}
                  onChange={(e) => {
                    setSelectedEventId(e.target.value)
                    setSelectedZoneId('')
                    setForecastResult(null)
                  }}
                  options={events.map((ev) => ({
                    value: ev.id,
                    label: `${ev.title} — ${ev.venue_name}, ${ev.city}`,
                  }))}
                />
              </div>

              <div className="lg:col-span-3">
                <SelectField
                  id="org-active-zone"
                  label="Forecast Scope (Venue or Zone)"
                  value={selectedZoneId}
                  onChange={(e) => {
                    setSelectedZoneId(e.target.value)
                    setForecastResult(null)
                  }}
                  options={[
                    { value: '', label: 'Whole Venue (All Gates)' },
                    ...activeZones.map((z) => ({
                      value: z.id,
                      label: `${z.name} (${z.gate_count} gates)`,
                    })),
                  ]}
                />
              </div>

              {selectedEvent && (
                <div className="flex flex-wrap items-center justify-end gap-2 lg:col-span-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleStartEditEvent}
                    disabled={!canMutate}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeleteEvent}
                    disabled={!canMutate || busyAction === 'delete-event'}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    Delete
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleRunForecast}
                    disabled={busyAction === 'forecast'}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {busyAction === 'forecast' ? 'Running...' : 'Run Forecast'}
                  </Button>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Chart & Map */}
        <div className="grid gap-6 xl:grid-cols-2">
          <ForecastChart
            title="Zone Throughput & Surge Forecast"
            description="24-hour Scikit-learn prediction curve for the selected venue or gate zone."
            data={forecastResult?.forecast24h?.hourly}
            modelVersion={forecastResult?.prediction?.model_version}
            headerAction={
              <Button
                variant="outline"
                size="sm"
                onClick={handleRunForecast}
                disabled={!selectedEvent || busyAction === 'forecast'}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {busyAction === 'forecast' ? 'Running...' : 'Predict'}
              </Button>
            }
          />
          <VenueMap
            title="Venue, Zone & Congestion Map"
            description="OpenStreetMap markers with color-coded Scikit-learn congestion overlay."
            event={selectedEvent}
            zones={activeZones}
            prediction={forecastResult?.prediction}
          />
        </div>

        {/* Create/Edit Event + Add Zone & Queue/CSV Forms */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{editingEventId ? 'Edit Selected Event' : 'Register New Event'}</CardTitle>
                <CardDescription>
                  {editingEventId
                    ? 'Modify event capacity, gate count, or coordinates.'
                    : 'Saves festival details and coordinates to the database.'}
                </CardDescription>
              </div>
              <CalendarPlus className="h-5 w-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitEvent} className="space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <InputField
                    id="ev-title"
                    label="Event Title"
                    placeholder="Winter Lantern Festival"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                    required
                  />
                  <InputField
                    id="ev-venue"
                    label="Venue Name"
                    placeholder="Central Parade Grounds"
                    value={eventForm.venue_name}
                    onChange={(e) => setEventForm({ ...eventForm, venue_name: e.target.value })}
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <InputField
                    id="ev-city"
                    label="City"
                    placeholder="Coimbatore"
                    value={eventForm.city}
                    onChange={(e) => setEventForm({ ...eventForm, city: e.target.value })}
                    required
                  />
                  <InputField
                    id="ev-cap"
                    label="Capacity"
                    type="number"
                    value={eventForm.capacity}
                    onChange={(e) => setEventForm({ ...eventForm, capacity: e.target.value })}
                    required
                  />
                  <InputField
                    id="ev-gates"
                    label="Active Gates"
                    type="number"
                    value={eventForm.active_gates}
                    onChange={(e) => setEventForm({ ...eventForm, active_gates: e.target.value })}
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <SelectField
                    id="ev-tier"
                    label="Festival Tier"
                    value={eventForm.festival_tier}
                    onChange={(e) => setEventForm({ ...eventForm, festival_tier: e.target.value })}
                    options={[
                      { value: '1', label: 'Tier 1 (Local)' },
                      { value: '2', label: 'Tier 2 (City)' },
                      { value: '3', label: 'Tier 3 (National)' },
                    ]}
                  />
                  <InputField
                    id="ev-lat"
                    label="Latitude"
                    type="number"
                    step="0.0001"
                    value={eventForm.latitude}
                    onChange={(e) => setEventForm({ ...eventForm, latitude: e.target.value })}
                  />
                  <InputField
                    id="ev-lng"
                    label="Longitude"
                    type="number"
                    step="0.0001"
                    value={eventForm.longitude}
                    onChange={(e) => setEventForm({ ...eventForm, longitude: e.target.value })}
                  />
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={handleLookupCoords}
                    disabled={(!eventForm.city && !eventForm.venue_name) || busyAction === 'geocode'}
                  >
                    <MapPin className="h-4 w-4" />
                    {busyAction === 'geocode' ? 'Locating...' : 'Find City Coords'}
                  </Button>
                  {editingEventId && (
                    <Button type="button" variant="ghost" size="md" onClick={handleCancelEdit}>
                      Cancel Edit
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    className="flex-1"
                    disabled={!canMutate || busyAction === 'event'}
                  >
                    {busyAction === 'event'
                      ? 'Saving...'
                      : editingEventId
                        ? 'Save Changes'
                        : 'Create Event'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Zones, Queue Logs &amp; CSV Import</CardTitle>
                <CardDescription>
                  Add entry zones, log single observations, or bulk import historical CSV rows.
                </CardDescription>
              </div>
              <DoorOpen className="h-5 w-5 text-cyan-600" />
            </CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={handleCreateZone} className="space-y-3 border-b border-slate-100 pb-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  1. Add Entry Zone {selectedEvent ? `for "${selectedEvent.title}"` : ''}
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <InputField
                    id="zone-name"
                    label="Zone Name"
                    placeholder="North Gate A"
                    value={zoneForm.name}
                    onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
                    required
                  />
                  <InputField
                    id="zone-gates"
                    label="Gates"
                    type="number"
                    value={zoneForm.gate_count}
                    onChange={(e) => setZoneForm({ ...zoneForm, gate_count: e.target.value })}
                    required
                  />
                  <InputField
                    id="zone-cap"
                    label="Max Capacity"
                    type="number"
                    value={zoneForm.max_capacity}
                    onChange={(e) => setZoneForm({ ...zoneForm, max_capacity: e.target.value })}
                    required
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Auto-plots near venue coordinates on OpenStreetMap.
                  </span>
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={!canMutate || !selectedEvent || busyAction === 'zone'}
                  >
                    {busyAction === 'zone' ? 'Adding...' : 'Add Zone'}
                  </Button>
                </div>

                {activeZones.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeZones.map((z) => (
                      <Badge key={z.id} variant="cyan">
                        {z.name} ({z.gate_count} gates)
                      </Badge>
                    ))}
                  </div>
                )}
              </form>

              <form onSubmit={handleLogQueue} className="space-y-3 border-b border-slate-100 pb-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  2. Log Observed Queue Record
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <InputField
                    id="q-hour"
                    label="Hour (0-23)"
                    type="number"
                    min="0"
                    max="23"
                    value={queueForm.hour_of_day}
                    onChange={(e) => setQueueForm({ ...queueForm, hour_of_day: e.target.value })}
                    required
                  />
                  <InputField
                    id="q-headcount"
                    label="Headcount"
                    type="number"
                    placeholder="9500"
                    value={queueForm.observed_headcount}
                    onChange={(e) =>
                      setQueueForm({ ...queueForm, observed_headcount: e.target.value })
                    }
                    required
                  />
                  <InputField
                    id="q-wait"
                    label="Wait (min)"
                    type="number"
                    step="0.5"
                    placeholder="24"
                    value={queueForm.observed_wait_minutes}
                    onChange={(e) =>
                      setQueueForm({ ...queueForm, observed_wait_minutes: e.target.value })
                    }
                    required
                  />
                </div>
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  disabled={!canMutate || !selectedEvent || busyAction === 'queue'}
                >
                  {busyAction === 'queue' ? 'Saving...' : 'Save Queue Observation'}
                </Button>
              </form>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  3. Bulk CSV Import for ML Retraining
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button type="button" variant="outline" size="sm" onClick={handleDownloadSampleCsv}>
                    <Download className="h-3.5 w-3.5" />
                    Sample CSV
                  </Button>
                  <label
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 ${
                      !canMutate || !selectedEvent || busyAction === 'csv'
                        ? 'pointer-events-none opacity-50'
                        : ''
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>{busyAction === 'csv' ? 'Importing...' : 'Upload Queue CSV'}</span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      className="hidden"
                      onChange={handleCsvUpload}
                      disabled={!canMutate || !selectedEvent || busyAction === 'csv'}
                    />
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recorded Queue Logs Table */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recorded Queue Observations</CardTitle>
              <CardDescription>Real queue entries persisted for the active event.</CardDescription>
            </div>
            <Badge variant="neutral">{activeQueueRecords.length} Rows</Badge>
          </CardHeader>
          <CardContent>
            {activeQueueRecords.length === 0 ? (
              <EmptyStatePanel
                icon={Users}
                statusLabel="No Queue Logs"
                title="No Queue Observations Recorded"
                description="Log an observation or upload a CSV file above to store queue data and retrain the Scikit-learn model."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4 font-semibold">Hour</th>
                      <th className="py-2 pr-4 font-semibold">Headcount</th>
                      <th className="py-2 pr-4 font-semibold">Observed Wait</th>
                      <th className="py-2 pr-4 font-semibold">Active Gates</th>
                      <th className="py-2 pr-4 font-semibold">Notes</th>
                      <th className="py-2 font-semibold">Recorded At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {activeQueueRecords.map((rec) => (
                      <tr key={rec.id}>
                        <td className="py-2.5 pr-4 font-medium">
                          {String(rec.hour_of_day).padStart(2, '0')}:00
                        </td>
                        <td className="py-2.5 pr-4">{rec.observed_headcount.toLocaleString()}</td>
                        <td className="py-2.5 pr-4">{rec.observed_wait_minutes} min</td>
                        <td className="py-2.5 pr-4">{rec.active_gates}</td>
                        <td className="py-2.5 pr-4 text-slate-500">{rec.notes || '—'}</td>
                        <td className="py-2.5 text-slate-500">
                          {new Date(rec.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
