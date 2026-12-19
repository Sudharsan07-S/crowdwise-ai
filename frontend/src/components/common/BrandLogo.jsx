import { Activity } from 'lucide-react'
import { Link } from 'react-router-dom'

/**
 * CrowdWise AI brand mark and wordmark.
 */
export function BrandLogo({ to = '/', dark = false, size = 'md' }) {
  const iconBoxSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl'
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'
  const titleSize = size === 'sm' ? 'text-base' : 'text-lg'

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <span
        className={`inline-flex items-center justify-center bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-sm shadow-blue-600/25 transition-transform duration-150 group-hover:scale-[1.03] ${iconBoxSize}`}
      >
        <Activity className={iconSize} strokeWidth={2.25} />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-bold tracking-tight ${titleSize} ${
            dark ? 'text-white' : 'text-navy-950'
          }`}
        >
          CrowdWise <span className="text-cyan-500">AI</span>
        </span>
      </span>
    </Link>
  )
}
