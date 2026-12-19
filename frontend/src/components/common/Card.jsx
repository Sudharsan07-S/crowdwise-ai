/**
 * Clean SaaS card container and sub-components.
 */
export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-shadow duration-150 ${className}`}
    >
      {children}
    </div>
  )
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 ${className}`}>
      {children}
    </div>
  )
}

export function CardTitle({ children, className = '' }) {
  return <h3 className={`text-base font-semibold text-navy-950 ${className}`}>{children}</h3>
}

export function CardDescription({ children, className = '' }) {
  return <p className={`mt-0.5 text-xs text-slate-500 ${className}`}>{children}</p>
}

export function CardContent({ children, className = '' }) {
  return <div className={`p-5 ${className}`}>{children}</div>
}
