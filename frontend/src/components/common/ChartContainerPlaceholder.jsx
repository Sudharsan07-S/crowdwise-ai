import { BarChart3 } from 'lucide-react'
import { AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { Badge } from './Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card'

const EMPTY_SERIES = []

/**
 * Recharts structural container configured for Phase 2 forecast series.
 * Intentionally renders an empty dataset with an explicit placeholder overlay.
 */
export function ChartContainerPlaceholder({
  title,
  description,
  emptyTitle = 'No Forecast Data Loaded',
  emptyMessage = 'Time-series charts will render once the Express API and Scikit-learn prediction service are connected in Phase 2.',
  badgeText = 'Recharts Ready',
}) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <Badge variant="blue">{badgeText}</Badge>
      </CardHeader>
      <CardContent>
        <div className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50/50">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={EMPTY_SERIES} margin={{ top: 16, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} domain={[0, 100]} />
            </AreaChart>
          </ResponsiveContainer>

          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/75 px-6 text-center backdrop-blur-[1px]">
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 shadow-2xs">
              <BarChart3 className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-navy-950">{emptyTitle}</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">{emptyMessage}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
