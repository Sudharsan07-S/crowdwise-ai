import L from 'leaflet'
import { MapPin } from 'lucide-react'
import { useEffect } from 'react'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { Badge } from './Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card'

const DEFAULT_LAT = 28.6139
const DEFAULT_LNG = 77.209

const CONGESTION_COLORS = {
  Low: '#10b981',
  Moderate: '#f59e0b',
  High: '#f97316',
  Critical: '#ef4444',
}

function createPinIcon(color = '#2563eb') {
  return L.divIcon({
    className: 'crowdwise-map-pin',
    html: `<span style="display:block;width:16px;height:16px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.4);"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  })
}

const EVENT_ICON = createPinIcon('#2563eb')
const ZONE_ICON = createPinIcon('#06b6d4')

function RecenterMap({ lat, lng }) {
  const map = useMap()
  useEffect(() => {
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.setView([lat, lng], 13, { animate: true })
    }
  }, [lat, lng, map])
  return null
}

/**
 * Interactive OpenStreetMap view showing database events, zones, and ML congestion circles.
 */
export function VenueMap({
  title = 'Venue & Zone Map',
  description = 'OpenStreetMap geospatial canvas displaying registered events, gates, and predicted congestion zones.',
  event = null,
  zones = [],
  prediction = null,
}) {
  const eventLat = event ? Number(event.latitude) : DEFAULT_LAT
  const eventLng = event ? Number(event.longitude) : DEFAULT_LNG
  const safeLat = Number.isFinite(eventLat) ? eventLat : DEFAULT_LAT
  const safeLng = Number.isFinite(eventLng) ? eventLng : DEFAULT_LNG

  const targetZone = prediction?.zone_id
    ? zones.find((z) => z.id === prediction.zone_id) ?? null
    : null
  const circleLat = targetZone ? Number(targetZone.latitude) : safeLat
  const circleLng = targetZone ? Number(targetZone.longitude) : safeLng
  const circleColor = prediction
    ? CONGESTION_COLORS[prediction.congestion_level] || '#06b6d4'
    : null
  const circleRadius = prediction
    ? Math.max(180, Math.round(Number(prediction.predicted_density_pct || 40) * 5.5))
    : 0

  return (
    <Card className="min-w-0">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <Badge variant="cyan">OpenStreetMap</Badge>
      </CardHeader>
      <CardContent>
        <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <MapContainer
            center={[safeLat, safeLng]}
            zoom={12}
            scrollWheelZoom={false}
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {event && <RecenterMap lat={safeLat} lng={safeLng} />}

            {event && prediction && circleColor && (
              <Circle
                center={[circleLat, circleLng]}
                radius={circleRadius}
                pathOptions={{
                  color: circleColor,
                  fillColor: circleColor,
                  fillOpacity: 0.22,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold text-navy-950">
                      {targetZone ? `${targetZone.name} Forecast` : `${event.title} Forecast`}
                    </p>
                    <p className="text-slate-700">
                      Density: <strong>{prediction.predicted_density_pct}%</strong> (
                      {prediction.congestion_level})
                    </p>
                    <p className="text-slate-600">
                      Est. Wait: {prediction.predicted_wait_minutes} min
                    </p>
                  </div>
                </Popup>
              </Circle>
            )}

            {event && (
              <Marker position={[safeLat, safeLng]} icon={EVENT_ICON}>
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold text-navy-950">{event.title}</p>
                    <p className="text-slate-600">
                      {event.venue_name}, {event.city}
                    </p>
                    <p className="mt-1 text-slate-500">
                      Capacity: {Number(event.capacity || 0).toLocaleString()}
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}

            {zones.map((zone) => {
              const zLat = Number(zone.latitude)
              const zLng = Number(zone.longitude)
              if (!Number.isFinite(zLat) || !Number.isFinite(zLng)) return null
              return (
                <Marker key={zone.id} position={[zLat, zLng]} icon={ZONE_ICON}>
                  <Popup>
                    <div className="text-xs">
                      <p className="font-semibold text-navy-950">{zone.name}</p>
                      <p className="text-slate-600">
                        Gates: {zone.gate_count} &bull; Max Cap:{' '}
                        {Number(zone.max_capacity || 0).toLocaleString()}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              )
            })}
          </MapContainer>

          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2 shadow-sm backdrop-blur-xs">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
              <span>
                {event
                  ? `${event.venue_name}, ${event.city} (${zones.length} zone${zones.length === 1 ? '' : 's'})`
                  : 'No event selected.'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                Venue
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" />
                Zone
              </span>
              {prediction && (
                <span className="inline-flex items-center gap-1 font-semibold text-navy-950">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: circleColor }}
                  />
                  {prediction.congestion_level}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
