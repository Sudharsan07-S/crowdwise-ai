import { Link } from 'react-router-dom'

const VARIANT_CLASSES = {
  primary:
    'bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500 shadow-sm shadow-blue-600/20',
  cyan:
    'bg-cyan-500 text-navy-950 hover:bg-cyan-400 focus-visible:ring-cyan-400 shadow-sm shadow-cyan-500/20 font-semibold',
  secondary:
    'bg-navy-900 text-white hover:bg-navy-800 focus-visible:ring-navy-700 shadow-sm',
  outline:
    'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300 focus-visible:ring-slate-400',
  outlineDark:
    'border border-slate-700 bg-navy-900/60 text-slate-100 hover:bg-navy-800 hover:border-slate-600 focus-visible:ring-cyan-400',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-400',
  ghostDark: 'text-slate-300 hover:bg-white/10 hover:text-white focus-visible:ring-cyan-400',
}

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
}

/**
 * Reusable action button supporting both native button and React Router Link modes.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer'
  const combined = `${baseClasses} ${VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary} ${
    SIZE_CLASSES[size] ?? SIZE_CLASSES.md
  } ${className}`

  if (to) {
    return (
      <Link to={to} className={combined} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <button type={type} disabled={disabled} className={combined} {...props}>
      {children}
    </button>
  )
}
