import { MapPin } from 'lucide-react'
import { MapContainer, TileLayer } from 'react-leaflet'
import { Badge } from './Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card'

const DEFAULT_CENTER = [28.6139, 77.209] // Neutral reference coordinate (New Delhi)

/**
 * React Leaflet + OpenStreetMap viewport configured without fabricated crowd layers.
 */
export function MapViewportPlaceholder({
  title = 'Venue & Zone Map',
  description = 'OpenStreetMap geospatial canvas prepared for event boundaries and gate zones.',
  overlayNotice = 'No active event zones or crowd layers loaded (Phase 1 placeholder).',
}) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Badge variant="cyan">OpenStreetMap</Badge>
      </CardHeader>
      <CardContent>
        <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <MapContainer
            center={DEFAULT_CENTER}
            zoom={12}
            scrollWheelZoom={false}
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </MapContainer>

          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 shadow-sm backdrop-blur-xs">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
              <span>{overlayNotice}</span>
            </div>
            <span className="hidden shrink-0 rounded-md bg-navy-900 px-2 py-0.5 text-[11px] font-medium text-cyan-300 sm:inline-block">
              Telemetry Off
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
