import { ArrowLeft, Compass } from 'lucide-react'
import { Button } from '../components/common/Button'
import { Navbar } from '../components/layout/Navbar'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-cyan-300 shadow-sm">
          <Compass className="h-7 w-7" />
        </div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-navy-950">Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The route you requested does not exist in CrowdWise AI.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/" variant="primary">
            <ArrowLeft className="h-4 w-4" />
            Return Home
          </Button>
          <Button to="/dashboard/visitor" variant="outline">
            Open Visitor Dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}
