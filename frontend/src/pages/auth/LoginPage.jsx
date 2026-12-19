import { ArrowRight, Lock, Mail, Server } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '../../components/common/Badge'
import { BrandLogo } from '../../components/common/BrandLogo'
import { Button } from '../../components/common/Button'
import { InputField } from '../../components/common/InputField'
import { Navbar } from '../../components/layout/Navbar'
import { ROLE_METADATA } from '../../constants/roles'
import { useAuth } from '../../context/useAuth'

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Please enter a valid email address.'
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setServerError('')
    setSubmitting(true)

    try {
      const user = await login({ email, password })
      navigate(ROLE_METADATA[user.role]?.dashboardPath ?? '/dashboard/visitor')
    } catch (err) {
      setServerError(err.message || 'Sign-in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12">
          <div className="flex flex-col justify-between bg-navy-950 p-8 text-white lg:col-span-5 lg:p-10">
            <div>
              <BrandLogo dark />
              <Badge variant="darkCyan" className="mt-6">
                JWT &amp; Role Access
              </Badge>
              <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                Sign in to CrowdWise AI
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Predict the Crowd. Skip the Queue. Enjoy the Celebration. Authenticate to access
                your Visitor, Event Organizer, or Administrator workspace.
              </p>
            </div>

            <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/80 p-4 text-xs leading-relaxed text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-cyan-300">
                <Server className="h-4 w-4" />
                <span>Connected Backend Authentication</span>
              </div>
              <p className="mt-1.5 text-slate-400">
                Credentials are verified by the Express.js API against SQLite or AWS DynamoDB with
                bcrypt password hashing and JWT sessions.
              </p>
            </div>
          </div>

          <div className="p-8 lg:col-span-7 lg:p-10">
            <h2 className="text-xl font-bold text-navy-950">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">
              Sign in with your registered email and password.
            </p>

            {serverError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
              <InputField
                id="login-email"
                label="Email Address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                autoComplete="email"
              />

              <InputField
                id="login-password"
                label="Password"
                type="password"
                icon={Lock}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                autoComplete="current-password"
              />

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
                {submitting ? 'Signing In...' : 'Sign In & Open Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-700">
                Create one now
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
