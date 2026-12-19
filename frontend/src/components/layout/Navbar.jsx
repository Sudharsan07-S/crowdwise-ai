import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ROLE_METADATA } from '../../constants/roles'
import { useAuth } from '../../context/useAuth'
import { BrandLogo } from '../common/BrandLogo'
import { Button } from '../common/Button'

const NAV_LINKS = [
  { label: 'Capabilities', href: '/#capabilities' },
  { label: 'User Roles', href: '/#roles' },
  { label: 'Architecture', href: '/#architecture' },
]

/**
 * Responsive public navigation bar for landing and authentication routes.
 */
export function Navbar({ dark = false }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { isAuthenticated, activeRole } = useAuth()
  const dashboardPath = ROLE_METADATA[activeRole]?.dashboardPath ?? '/dashboard/visitor'

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
        dark
          ? 'border-white/10 bg-navy-950/90 text-white'
          : 'border-slate-200/80 bg-white/90 text-slate-900'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo dark={dark} />

        <nav className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`text-sm font-medium transition-colors ${
                dark
                  ? 'text-slate-300 hover:text-cyan-300'
                  : 'text-slate-600 hover:text-navy-950'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <Button to={dashboardPath} variant={dark ? 'cyan' : 'primary'} size="md">
              Open Dashboard
            </Button>
          ) : (
            <>
              <Button to="/login" variant={dark ? 'ghostDark' : 'ghost'} size="md">
                Sign In
              </Button>
              <Button to="/register" variant={dark ? 'cyan' : 'primary'} size="md">
                Get Started
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg md:hidden ${
            dark ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className={`border-t px-4 py-4 md:hidden ${
            dark ? 'border-white/10 bg-navy-950' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex flex-col space-y-2">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  dark
                    ? 'text-slate-200 hover:bg-white/10'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-200/20 pt-4">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-cyan-500 px-4 text-sm font-semibold text-navy-950"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Button
                  to="/login"
                  variant={dark ? 'outlineDark' : 'outline'}
                  className="w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign In
                </Button>
                <Button
                  to="/register"
                  variant={dark ? 'cyan' : 'primary'}
                  className="w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
