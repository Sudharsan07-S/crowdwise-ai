import { BarChart3 } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from './Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card'

/**
 * Renders 24-hour Scikit-learn predictions when provided, or an empty state when no forecast is loaded.
 */
export function ForecastChart({
  title,
  description,
  data = [],
  modelVersion,
  headerAction,
  emptyTitle = 'No Forecast Loaded',
  emptyMessage = 'Select an event and run the Scikit-learn prediction model to view hourly crowd density and queue wait times.',
}) {
  const hasData = Array.isArray(data) && data.length > 0

  return (
    <Card className="min-w-0">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant={hasData ? 'cyan' : 'blue'}>
            {hasData ? modelVersion || 'Scikit-learn Live' : 'Awaiting Forecast'}
          </Badge>
          {headerAction}
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative h-72 w-full min-w-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50/50 p-2">
          <ResponsiveContainer width="100%" height={272} minWidth={0}>
            <AreaChart data={hasData ? data : []} margin={{ top: 16, right: 16, left: -12, bottom: 4 }}>
              <defs>
                <linearGradient id="densityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={[0, 100]} />
              {hasData && (
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#cbd5e1',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) =>
                    name === 'predicted_density_pct'
                      ? [`${value}%`, 'Crowd Density']
                      : [`${value} min`, 'Est. Queue Wait']
                  }
                />
              )}
              {hasData && (
                <>
                  <Area
                    type="monotone"
                    dataKey="predicted_density_pct"
                    stroke="#0284c7"
                    strokeWidth={2.2}
                    fill="url(#densityGradient)"
                  />
                  <Area
                    type="monotone"
                    dataKey="predicted_wait_minutes"
                    stroke="#1e293b"
                    strokeWidth={1.8}
                    fillOpacity={0}
                  />
                </>
              )}
            </AreaChart>
          </ResponsiveContainer>

          {!hasData && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 px-6 text-center backdrop-blur-[1px]">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 shadow-2xs">
                <BarChart3 className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-navy-950">{emptyTitle}</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">{emptyMessage}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
