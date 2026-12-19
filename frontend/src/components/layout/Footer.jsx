import { Link } from 'react-router-dom'
import { BrandLogo } from '../common/BrandLogo'

/**
 * Global footer for public pages.
 */
export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <BrandLogo dark />
            <p className="max-w-xs text-sm leading-relaxed text-slate-400">
              Predict the Crowd. Skip the Queue. Enjoy the Celebration.
            </p>
            <p className="text-xs font-medium text-cyan-400">Winter Hacks 2026 &bull; Full-Stack AI Platform</p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Platform Portals</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/dashboard/visitor" className="transition-colors hover:text-cyan-300">
                  Visitor Dashboard
                </Link>
              </li>
              <li>
                <Link to="/dashboard/organizer" className="transition-colors hover:text-cyan-300">
                  Event Organizer Console
                </Link>
              </li>
              <li>
                <Link to="/dashboard/admin" className="transition-colors hover:text-cyan-300">
                  Administrator Governance
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Account Access</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/login" className="transition-colors hover:text-cyan-300">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition-colors hover:text-cyan-300">
                  Create Account
                </Link>
              </li>
              <li>
                <a href="/#architecture" className="transition-colors hover:text-cyan-300">
                  System Architecture
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; 2026 CrowdWise AI. Built for Winter Hacks 2026.</p>
          <p>React + Express.js + Python Scikit-learn + AWS SDK</p>
        </div>
      </div>
    </footer>
  )
}
