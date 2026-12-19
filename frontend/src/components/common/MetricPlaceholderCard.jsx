import { Card } from './Card'

/**
 * Phase 1 KPI placeholder card. Displays structural metric slots without fake telemetry.
 */
export function MetricPlaceholderCard({
  label,
  value = 'Pending Phase 2',
  helper,
  icon: Icon,
  accent = 'blue',
}) {
  const accentStyles =
    accent === 'cyan'
      ? 'bg-cyan-50 text-cyan-600 border-cyan-100'
      : accent === 'navy'
        ? 'bg-navy-900 text-cyan-300 border-navy-800'
        : 'bg-blue-50 text-blue-600 border-blue-100'

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-lg font-semibold text-navy-950">{value}</p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accentStyles}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {helper && <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">{helper}</p>}
    </Card>
  )
}
