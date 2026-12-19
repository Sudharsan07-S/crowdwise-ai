import {
  CalendarSearch,
  Clock,
  Compass,
  MapPin,
  MessageSquarePlus,
  Sparkles,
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
import { eventsApi, predictionsApi, queuesApi, systemApi, zonesApi } from '../../services/api'

export function VisitorDashboard() {
  const { isAuthenticated } = useAuth()

  const [events, setEvents] = useState([])
  const [selectedEventId, setSelectedEventId] = useState('')
  const [selectedZoneId, setSelectedZoneId] = useState('')
  const [zones, setZones] = useState([])
  const [checkins, setCheckins] = useState([])
  const [hourOfDay, setHourOfDay] = useState('18')
  const [weatherIndex, setWeatherIndex] = useState('0')
  const [isWeekend, setIsWeekend] = useState('1')

  const [checkinWait, setCheckinWait] = useState('')
  const [checkinRating, setCheckinRating] = useState('3')
  const [checkinComment, setCheckinComment] = useState('')

  const [forecastResult, setForecastResult] = useState(null)
  const [serviceHealth, setServiceHealth] = useState(null)
  const [loadingEvents, setLoadingEvents] = useState(true)
  const [runningForecast, setRunningForecast] = useState(false)
  const [submittingCheckin, setSubmittingCheckin] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([eventsApi.list(), systemApi.health().catch(() => null)])
      .then(([res, healthRes]) => {
        const list = res.events || []
        setEvents(list)
        if (list.length > 0) {
          setSelectedEventId(list[0].id)
        }
        if (healthRes) setServiceHealth(healthRes)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingEvents(false))
  }, [])

  const refreshEventExtras = useCallback(async (eventId) => {
    if (!eventId) return
    const [zRes, cRes] = await Promise.all([
      zonesApi.listByEvent(eventId).catch(() => ({ zones: [] })),
      queuesApi.listCheckins(eventId).catch(() => ({ checkins: [] })),
    ])
    setZones(zRes.zones || [])
    setCheckins(cRes.checkins || [])
  }, [])

  useEffect(() => {
    if (!selectedEventId) return
    let active = true
    Promise.all([
      zonesApi.listByEvent(selectedEventId).catch(() => ({ zones: [] })),
      queuesApi.listCheckins(selectedEventId).catch(() => ({ checkins: [] })),
    ]).then(([zRes, cRes]) => {
      if (!active) return
      setZones(zRes.zones || [])
      setCheckins(cRes.checkins || [])
    })
    return () => {
      active = false
    }
  }, [selectedEventId])

  const activeZones = selectedEventId ? zones : []
  const activeCheckins = selectedEventId ? checkins : []
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null

  const handleRunForecast = async () => {
    if (!selectedEvent) return
    setRunningForecast(true)
    setError('')
    setStatusMessage('')
    try {
      const res = await predictionsApi.forecast({
        event_id: selectedEvent.id,
        zone_id: selectedZoneId || null,
        hour_of_day: Number(hourOfDay),
        is_weekend: Number(isWeekend),
        weather_index: Number(weatherIndex),
      })
      setForecastResult(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setRunningForecast(false)
    }
  }

  const handleSubmitCheckin = async (e) => {
    e.preventDefault()
    if (!selectedEvent) return
    setSubmittingCheckin(true)
    setError('')
    setStatusMessage('')
    try {
      await queuesApi.submitCheckin({
        event_id: selectedEvent.id,
        zone_id: selectedZoneId || null,
        reported_wait_minutes: Number(checkinWait),
        crowd_rating: Number(checkinRating),
        comment: checkinComment,
      })
      setCheckinWait('')
      setCheckinComment('')
      await refreshEventExtras(selectedEvent.id)
      setStatusMessage('Thank you! Your queue check-in has been recorded.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmittingCheckin(false)
    }
  }

  const point = forecastResult?.prediction
  const curve = forecastResult?.forecast24h

  return (
    <DashboardLayout currentRole={USER_ROLES.VISITOR}>
      <div className="space-y-6">
        <PageHeader
          title="Visitor Dashboard"
          description="Select an active festival or gate zone to run Scikit-learn forecasts and report live queue wait times."
          badge={serviceHealth?.ml?.model_loaded ? 'ML Connected' : 'Visitor Portal'}
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={handleRunForecast}
              disabled={!selectedEvent || runningForecast}
            >
              <Sparkles className="h-4 w-4" />
              {runningForecast ? 'Predicting...' : 'Run Crowd Forecast'}
            </Button>
          }
        />

        {serviceHealth && !serviceHealth.ml?.model_loaded && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <strong>Python ML Service Offline:</strong> Start `uvicorn app:app --port 8000` in
            `ml-service` to run Crowd Forecast predictions.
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

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricPlaceholderCard
            label="Selected Event"
            value={selectedEvent ? selectedEvent.title : 'None Selected'}
            helper={
              selectedEvent
                ? `${selectedEvent.venue_name}, ${selectedEvent.city}`
                : 'Select or register an event'
            }
            icon={Compass}
            accent="blue"
          />
          <MetricPlaceholderCard
            label="Predicted Crowd Density"
            value={point ? `${point.predicted_density_pct}% (${point.congestion_level})` : 'Run Forecast'}
            helper={point ? `Model: ${point.model_version}` : 'Click Run Crowd Forecast'}
            icon={Users}
            accent="cyan"
          />
          <MetricPlaceholderCard
            label="Estimated Queue Wait"
            value={point ? `${point.predicted_wait_minutes} min` : 'Not Calculated'}
            helper={
              selectedEvent
                ? `Across ${selectedEvent.active_gates} venue gates`
                : 'Awaiting event selection'
            }
            icon={Clock}
            accent="blue"
          />
          <MetricPlaceholderCard
            label="Best Arrival Window"
            value={
              curve?.recommended_arrival_hour
                ? `${curve.recommended_arrival_hour.label} (${curve.recommended_arrival_hour.predicted_wait_minutes}m)`
                : 'Pending Forecast'
            }
            helper={
              curve?.peak_hour
                ? `Peak surge at ${curve.peak_hour.label} (${curve.peak_hour.predicted_density_pct}%)`
                : '24-hour curve computes peak window'
            }
            icon={MapPin}
            accent="navy"
          />
        </div>

        {/* Forecast Parameter Controls */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Plan Your Visit</CardTitle>
              <CardDescription>Choose an event, optional gate zone, and arrival conditions.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="neutral">{events.length} Events</Badge>
              {selectedEvent && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleRunForecast}
                  disabled={runningForecast}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {runningForecast ? 'Predicting...' : 'Run Crowd Forecast'}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {loadingEvents ? (
              <p className="text-sm text-slate-500">Loading events from database...</p>
            ) : events.length === 0 ? (
              <EmptyStatePanel
                icon={CalendarSearch}
                title="No Events Created Yet"
                statusLabel="Database Empty"
                description="Sign in as an Event Organizer and create a festival in the Organizer Console to run predictions."
                action={
                  <Button to="/dashboard/organizer" variant="outline" size="sm">
                    Open Organizer Console
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <SelectField
                    id="visitor-event"
                    label="Festival / Event"
                    value={selectedEventId}
                    onChange={(e) => {
                      setSelectedEventId(e.target.value)
                      setSelectedZoneId('')
                      setForecastResult(null)
                    }}
                    options={events.map((ev) => ({
                      value: ev.id,
                      label: `${ev.title} (${ev.city})`,
                    }))}
                  />
                  <SelectField
                    id="visitor-zone"
                    label="Target Zone"
                    value={selectedZoneId}
                    onChange={(e) => {
                      setSelectedZoneId(e.target.value)
                      setForecastResult(null)
                    }}
                    options={[
                      { value: '', label: 'Whole Venue' },
                      ...activeZones.map((z) => ({
                        value: z.id,
                        label: `${z.name} (${z.gate_count} gates)`,
                      })),
                    ]}
                  />
                  <SelectField
                    id="visitor-hour"
                    label="Arrival Hour"
                    value={hourOfDay}
                    onChange={(e) => setHourOfDay(e.target.value)}
                    options={Array.from({ length: 24 }, (_, h) => ({
                      value: String(h),
                      label: `${String(h).padStart(2, '0')}:00`,
                    }))}
                  />
                  <SelectField
                    id="visitor-weekend"
                    label="Day Type"
                    value={isWeekend}
                    onChange={(e) => setIsWeekend(e.target.value)}
                    options={[
                      { value: '1', label: 'Weekend / Holiday' },
                      { value: '0', label: 'Weekday' },
                    ]}
                  />
                  <SelectField
                    id="visitor-weather"
                    label="Weather"
                    value={weatherIndex}
                    onChange={(e) => setWeatherIndex(e.target.value)}
                    options={[
                      { value: '0', label: 'Clear / Pleasant' },
                      { value: '1', label: 'Cloudy / Humid' },
                      { value: '2', label: 'Rain / Adverse' },
                    ]}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chart & Map */}
        <div className="grid gap-6 xl:grid-cols-2">
          <ForecastChart
            title="24-Hour Peak Hour & Queue Forecast"
            description="Predicted crowd density (%) and queue wait time (minutes) across the day."
            data={curve?.hourly}
            modelVersion={curve?.model_version}
            headerAction={
              <Button
                variant="outline"
                size="sm"
                onClick={handleRunForecast}
                disabled={!selectedEvent || runningForecast}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {runningForecast ? 'Predicting...' : 'Forecast'}
              </Button>
            }
          />

          <VenueMap
            title="Festival Ground, Gates & Congestion Map"
            description="OpenStreetMap markers with color-coded congestion circles when forecasted."
            event={selectedEvent}
            zones={activeZones}
            prediction={point}
          />
        </div>

        {/* Visitor Queue Check-In & Community Feed */}
        {selectedEvent && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Report Gate Queue Check-In</CardTitle>
                  <CardDescription>
                    Share your observed wait time at {selectedEvent.title} to help fellow visitors.
                  </CardDescription>
                </div>
                <MessageSquarePlus className="h-5 w-5 text-blue-600" />
              </CardHeader>
              <CardContent>
                {!isAuthenticated ? (
                  <EmptyStatePanel
                    icon={MessageSquarePlus}
                    statusLabel="Sign In Required"
                    title="Sign in to submit a queue check-in"
                    description="Register or sign in as a Visitor to report live gate wait times."
                    action={
                      <Button to="/login" variant="outline" size="sm">
                        Sign In
                      </Button>
                    }
                  />
                ) : (
                  <form onSubmit={handleSubmitCheckin} className="space-y-3.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <InputField
                        id="checkin-wait"
                        label="Observed Wait (min)"
                        type="number"
                        min="0"
                        max="240"
                        placeholder="15"
                        value={checkinWait}
                        onChange={(e) => setCheckinWait(e.target.value)}
                        required
                      />
                      <SelectField
                        id="checkin-rating"
                        label="Crowd Level (1-5)"
                        value={checkinRating}
                        onChange={(e) => setCheckinRating(e.target.value)}
                        options={[
                          { value: '1', label: '1 — Very Quiet' },
                          { value: '2', label: '2 — Light Crowd' },
                          { value: '3', label: '3 — Moderate' },
                          { value: '4', label: '4 — Busy' },
                          { value: '5', label: '5 — Packed' },
                        ]}
                      />
                    </div>
                    <InputField
                      id="checkin-comment"
                      label="Short Gate Note (optional)"
                      placeholder="North gate moving fast right now"
                      value={checkinComment}
                      onChange={(e) => setCheckinComment(e.target.value)}
                    />
                    <Button type="submit" variant="primary" disabled={submittingCheckin}>
                      {submittingCheckin ? 'Submitting...' : 'Submit Queue Check-In'}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent Visitor Check-Ins</CardTitle>
                  <CardDescription>Real visitor reports persisted for this event.</CardDescription>
                </div>
                <Badge variant="neutral">{activeCheckins.length} Reports</Badge>
              </CardHeader>
              <CardContent>
                {activeCheckins.length === 0 ? (
                  <EmptyStatePanel
                    icon={Users}
                    statusLabel="No Reports Yet"
                    title="No Visitor Check-Ins Yet"
                    description="Check-ins submitted by visitors at the venue will appear here."
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {activeCheckins.map((c) => (
                      <div key={c.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                        <div>
                          <p className="font-semibold text-navy-950">
                            {c.user_name} &bull; {c.reported_wait_minutes} min wait
                          </p>
                          {c.comment && <p className="mt-0.5 text-slate-600">{c.comment}</p>}
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {new Date(c.created_at).toLocaleString()}
                          </p>
                        </div>
                        <Badge variant={c.crowd_rating >= 4 ? 'amber' : 'cyan'}>
                          Crowd {c.crowd_rating}/5
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
