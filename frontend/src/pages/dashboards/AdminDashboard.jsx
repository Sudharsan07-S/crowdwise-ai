import { Cloud, Cpu, Database, RefreshCw, Server, ShieldCheck, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/common/Card'
import { EmptyStatePanel } from '../../components/common/EmptyStatePanel'
import { MetricPlaceholderCard } from '../../components/common/MetricPlaceholderCard'
import { PageHeader } from '../../components/common/PageHeader'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { USER_ROLES } from '../../constants/roles'
import { useAuth } from '../../context/useAuth'
import { systemApi } from '../../services/api'

export function AdminDashboard() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [health, setHealth] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOverview = useCallback(async () => {
    const healthData = await systemApi.health()
    const userList = isAdmin ? (await systemApi.adminUsers()).users || [] : []
    return { healthData, userList }
  }, [isAdmin])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { healthData, userList } = await fetchOverview()
      setHealth(healthData)
      setUsers(userList)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [fetchOverview])

  useEffect(() => {
    let active = true
    fetchOverview()
      .then(({ healthData, userList }) => {
        if (!active) return
        setHealth(healthData)
        setUsers(userList)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchOverview])

  const handleRoleChange = async (userId, nextRole) => {
    try {
      const res = await systemApi.updateUserRole(userId, nextRole)
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)))
    } catch (err) {
      setError(err.message)
    }
  }

  const mlMeta = health?.ml?.metadata
  const counts = health?.counts
  const aws = health?.aws

  return (
    <DashboardLayout currentRole={USER_ROLES.ADMIN}>
      <div className="space-y-6">
        <PageHeader
          title="Administrator Governance"
          description="Inspect live Node.js API health, SQLite/DynamoDB database counts, AWS SDK status, and Scikit-learn metrics."
          badge={isAdmin ? 'Admin Authenticated' : 'System Read-Only'}
          actions={
            <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
              <RefreshCw className="h-4 w-4" />
              Refresh Status
            </Button>
          }
        />

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricPlaceholderCard
            label="Database Provider"
            value={health ? health.dbProvider.toUpperCase() : 'Checking...'}
            helper={
              counts
                ? `${counts.users} users • ${counts.events} events • ${counts.queueRecords} queue logs`
                : 'Connecting to backend'
            }
            icon={Database}
            accent="blue"
          />
          <MetricPlaceholderCard
            label="Express API Service"
            value={health?.status === 'ok' ? 'Online' : 'Offline'}
            helper={health ? `Checked ${new Date(health.timestamp).toLocaleTimeString()}` : 'Port 5000'}
            icon={Server}
            accent="navy"
          />
          <MetricPlaceholderCard
            label="Scikit-learn ML Service"
            value={health?.ml?.model_loaded ? 'Model Loaded' : 'Unreachable'}
            helper={
              mlMeta
                ? `Density R² ${mlMeta.metrics.density_r2} • Wait R² ${mlMeta.metrics.wait_r2}`
                : 'FastAPI port 8000'
            }
            icon={Cpu}
            accent="cyan"
          />
          <MetricPlaceholderCard
            label="AWS Integration"
            value={aws?.credentialsConfigured ? 'Credentials Set' : 'SDK Ready (Local Mode)'}
            helper={
              aws
                ? `Region ${aws.region} • S3 ${aws.s3.configured ? aws.s3.bucket : 'Fallback'}`
                : 'DynamoDB, S3, SNS'
            }
            icon={Cloud}
            accent="blue"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          {/* Live Service Matrix */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Infrastructure &amp; Cloud Readiness</CardTitle>
                <CardDescription>Live configuration status reported by the backend `/api/health` endpoint.</CardDescription>
              </div>
              <Badge variant="navy">Live Telemetry</Badge>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                <div className="flex items-center justify-between px-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-navy-950">Database Engine</p>
                    <p className="text-xs text-slate-500">
                      Active provider: {health?.dbProvider ?? 'unknown'}
                    </p>
                  </div>
                  <Badge variant={health ? 'cyan' : 'neutral'}>
                    {health ? 'Connected' : 'Pending'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-navy-950">AWS DynamoDB Adapter</p>
                    <p className="text-xs text-slate-500">
                      Prefix: {aws?.dynamodb?.tablePrefix ?? 'crowdwise_'}
                    </p>
                  </div>
                  <Badge variant={aws?.dynamodb?.enabled ? 'cyan' : 'neutral'}>
                    {aws?.dynamodb?.enabled ? 'Active DB' : 'Standby'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-navy-950">AWS S3 Snapshot Storage</p>
                    <p className="text-xs text-slate-500">
                      {aws?.s3?.bucket ? `Bucket: ${aws.s3.bucket}` : 'Using local fallback until AWS_S3_BUCKET is set'}
                    </p>
                  </div>
                  <Badge variant={aws?.s3?.reachable ? 'cyan' : 'amber'}>
                    {aws?.s3?.reachable ? 'Reachable' : 'Local Fallback'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-navy-950">AWS SNS Crowd Alerts</p>
                    <p className="text-xs text-slate-500">
                      {aws?.sns?.topicArn || 'Set AWS_SNS_TOPIC_ARN to enable SMS/email alerts'}
                    </p>
                  </div>
                  <Badge variant={aws?.sns?.configured ? 'cyan' : 'neutral'}>
                    {aws?.sns?.configured ? 'Configured' : 'Optional'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Scikit-learn Model Metrics */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Scikit-learn Model Evaluation</CardTitle>
                <CardDescription>Metrics computed on real train/test splits of historical &amp; logged queue data.</CardDescription>
              </div>
              <Badge variant={mlMeta ? 'cyan' : 'neutral'}>
                {mlMeta?.model_version ?? 'Not Loaded'}
              </Badge>
            </CardHeader>
            <CardContent>
              {mlMeta ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">Crowd Density MAE</p>
                    <p className="mt-1 text-xl font-bold text-navy-950">
                      {mlMeta.metrics.density_mae}%
                    </p>
                    <p className="mt-1 text-xs text-slate-500">R² Score: {mlMeta.metrics.density_r2}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">Queue Wait MAE</p>
                    <p className="mt-1 text-xl font-bold text-navy-950">
                      {mlMeta.metrics.wait_mae} min
                    </p>
                    <p className="mt-1 text-xs text-slate-500">R² Score: {mlMeta.metrics.wait_r2}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
                    <p className="text-xs text-slate-500">Training Dataset Coverage</p>
                    <p className="mt-1 text-sm font-semibold text-navy-950">
                      {mlMeta.total_samples} total samples ({mlMeta.extra_samples} from DB queue logs)
                    </p>
                  </div>
                </div>
              ) : (
                <EmptyStatePanel
                  icon={Cpu}
                  statusLabel="ML Service Offline"
                  title="Python ML Metrics Unavailable"
                  description="Start the FastAPI Scikit-learn server on port 8000 to view model accuracy metrics."
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* User Governance Table */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>User Accounts &amp; Role Governance</CardTitle>
              <CardDescription>Manage Visitor, Event Organizer, and Administrator privileges.</CardDescription>
            </div>
            <Badge variant="neutral">{isAdmin ? `${users.length} Users` : 'Admin Sign-In Required'}</Badge>
          </CardHeader>
          <CardContent>
            {!isAdmin ? (
              <EmptyStatePanel
                icon={ShieldCheck}
                statusLabel="Restricted Endpoint"
                title="Administrator Sign-In Required"
                description="Register or sign in with an Administrator account to inspect and update registered user roles."
                action={
                  <Button to="/register" variant="outline" size="sm">
                    Register Admin Account
                  </Button>
                }
              />
            ) : users.length === 0 ? (
              <EmptyStatePanel
                icon={Users}
                statusLabel="No Users"
                title="No Users Registered"
                description="Registered accounts will appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4 font-semibold">Name</th>
                      <th className="py-2 pr-4 font-semibold">Email</th>
                      <th className="py-2 pr-4 font-semibold">Organization</th>
                      <th className="py-2 pr-4 font-semibold">Role</th>
                      <th className="py-2 font-semibold">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-4 font-medium text-navy-950">{u.name}</td>
                        <td className="py-2.5 pr-4">{u.email}</td>
                        <td className="py-2.5 pr-4">{u.organization || '—'}</td>
                        <td className="py-2.5 pr-4">
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                          >
                            <option value="visitor">Visitor</option>
                            <option value="organizer">Event Organizer</option>
                            <option value="admin">Administrator</option>
                          </select>
                        </td>
                        <td className="py-2.5 text-slate-500">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
