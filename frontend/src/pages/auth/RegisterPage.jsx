import { ArrowRight, Building2, Lock, Mail, Server, User } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '../../components/common/Badge'
import { BrandLogo } from '../../components/common/BrandLogo'
import { Button } from '../../components/common/Button'
import { InputField, SelectField } from '../../components/common/InputField'
import { Navbar } from '../../components/layout/Navbar'
import { ROLE_LIST, ROLE_METADATA, USER_ROLES } from '../../constants/roles'
import { useAuth } from '../../context/useAuth'

export function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState(USER_ROLES.VISITOR)
  const [organization, setOrganization] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!name.trim()) {
      nextErrors.name = 'Full name is required.'
    }
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Please enter a valid email address.'
    }
    if (role === USER_ROLES.ORGANIZER && !organization.trim()) {
      nextErrors.organization = 'Please provide your organization or venue name.'
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setServerError('')
    setSubmitting(true)

    try {
      const user = await register({ name, email, password, role, organization })
      navigate(ROLE_METADATA[user.role]?.dashboardPath ?? '/dashboard/visitor')
    } catch (err) {
      setServerError(err.message || 'Registration failed.')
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
                Winter Hacks 2026
              </Badge>
              <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                Create your CrowdWise AI account
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Register as a Visitor, Event Organizer, or Administrator to store events, submit
                queue observations, and run Scikit-learn forecasts.
              </p>
            </div>

            <div className="mt-8 rounded-2xl border border-white/10 bg-navy-900/80 p-4 text-xs leading-relaxed text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-cyan-300">
                <Server className="h-4 w-4" />
                <span>Persistent Account Storage</span>
              </div>
              <p className="mt-1.5 text-slate-400">
                New accounts are persisted via the Express.js API in SQLite (local) or AWS DynamoDB
                when configured.
              </p>
            </div>
          </div>

          <div className="p-8 lg:col-span-7 lg:p-10">
            <h2 className="text-xl font-bold text-navy-950">Account Registration</h2>
            <p className="mt-1 text-sm text-slate-500">
              Create your account and choose your role to get started.
            </p>

            {serverError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <InputField
                  id="register-name"
                  label="Full Name"
                  icon={User}
                  placeholder="Aarav Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={errors.name}
                  autoComplete="name"
                />

                <SelectField
                  id="register-role"
                  label="Account Role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  options={ROLE_LIST.map((r) => ({ value: r.id, label: r.label }))}
                />
              </div>

              <InputField
                id="register-email"
                label="Email Address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                autoComplete="email"
              />

              {role === USER_ROLES.ORGANIZER && (
                <InputField
                  id="register-org"
                  label="Organization / Festival Name"
                  icon={Building2}
                  placeholder="e.g., City Cultural Trust"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  error={errors.organization}
                />
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <InputField
                  id="register-password"
                  label="Password"
                  type="password"
                  icon={Lock}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={errors.password}
                  autoComplete="new-password"
                />

                <InputField
                  id="register-confirm"
                  label="Confirm Password"
                  type="password"
                  icon={Lock}
                  placeholder="Repeat password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={errors.confirmPassword}
                  autoComplete="new-password"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="mt-2 w-full"
                disabled={submitting}
              >
                {submitting ? 'Creating Account...' : 'Create Account & Continue'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700">
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
