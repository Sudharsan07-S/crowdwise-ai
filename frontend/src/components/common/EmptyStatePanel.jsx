import { Badge } from './Badge'

/**
 * Clean empty state component for unconfigured Phase 1 modules.
 */
export function EmptyStatePanel({
  icon: Icon,
  title,
  description,
  statusLabel = 'Phase 2 Integration Pending',
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center ${className}`}
    >
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 shadow-2xs">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <Badge variant="neutral" className="mb-2.5">
        {statusLabel}
      </Badge>
      <h4 className="text-sm font-semibold text-navy-950">{title}</h4>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
