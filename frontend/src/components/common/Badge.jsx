const BADGE_VARIANTS = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  navy: 'bg-navy-900 text-cyan-300 border-navy-700',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  darkCyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
}

/**
 * Compact status or category badge.
 */
export function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        BADGE_VARIANTS[variant] ?? BADGE_VARIANTS.neutral
      } ${className}`}
    >
      {children}
    </span>
  )
}
