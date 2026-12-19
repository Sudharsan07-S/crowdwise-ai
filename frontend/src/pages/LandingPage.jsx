import {
  ArrowRight,
  BarChart3,
  CalendarRange,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  Layers,
  Map,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { Card } from '../components/common/Card'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { ROLE_LIST, USER_ROLES } from '../constants/roles'

const CAPABILITIES = [
  {
    icon: Users,
    title: 'Crowd Density Forecasting',
    description:
      'Model zone-level occupancy patterns ahead of high-footfall festival schedules to support safer, smoother visitor movement.',
  },
  {
    icon: Clock,
    title: 'Queue Wait-Time Estimation',
    description:
      'Estimate entry gate and attraction queue durations so attendees can plan arrival windows with confidence.',
  },
  {
    icon: BarChart3,
    title: 'Peak Hour Forecasting',
    description:
      'Visualize hourly surge trajectories using Scikit-learn predictive pipelines and Recharts analytical views.',
  },
  {
    icon: Map,
    title: 'Geospatial Zone Mapping',
    description:
      'Map festival grounds, gates, and public hubs cleanly with React Leaflet and OpenStreetMap layers.',
  },
]

const ROLE_ICON_MAP = {
  [USER_ROLES.VISITOR]: Compass,
  [USER_ROLES.ORGANIZER]: CalendarRange,
  [USER_ROLES.ADMIN]: ShieldCheck,
}

const ROLE_HIGHLIGHTS = {
  [USER_ROLES.VISITOR]: [
    'Browse upcoming festivals and public venues',
    'Review forecasted peak windows before leaving',
    'Inspect venue gates on interactive OpenStreetMap views',
  ],
  [USER_ROLES.ORGANIZER]: [
    'Define event schedules, gates, and zone boundaries',
    'Monitor queue forecast panels and surge readiness',
    'Coordinate gate throughput and crowd mitigation plans',
  ],
  [USER_ROLES.ADMIN]: [
    'Govern role access across visitors and organizers',
    'Track ML model pipeline and API readiness',
    'Oversee platform governance and cloud deployment phases',
  ],
}

const ARCHITECTURE_STAGES = [
  {
    phase: 'Frontend Layer',
    title: 'React + Vite + OpenStreetMap',
    stack: 'React 19, Vite, Tailwind CSS, React Router, Lucide, Recharts, React Leaflet',
    status: 'Implemented',
  },
  {
    phase: 'Backend & ML Layer',
    title: 'Express API & Scikit-learn',
    stack: 'Node.js, Express.js, JWT Auth, SQLite / DynamoDB, Python FastAPI + Scikit-learn',
    status: 'Implemented',
  },
  {
    phase: 'Cloud Layer',
    title: 'AWS SDK Integration',
    stack: 'Amazon DynamoDB, Amazon S3 Snapshots, Amazon SNS Threshold Alerts',
    status: 'Configured',
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar dark />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-blue-600/15 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <Badge variant="darkCyan" className="mb-5">
              <Sparkles className="h-3.5 w-3.5" />
              Winter Hacks 2026 &bull; National Hackathon Project
            </Badge>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Predict the Crowd.{' '}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Skip the Queue.
              </span>{' '}
              Enjoy the Celebration.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              <strong className="font-semibold text-white">CrowdWise AI</strong> is an AI-powered
              Festive Crowd &amp; Queue Prediction Platform designed to forecast crowd density,
              estimate queue wait times, and highlight peak hours across festivals and public events.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button to="/register" variant="cyan" size="lg">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button to="/login" variant="outlineDark" size="lg">
                Sign In to Portal
              </Button>
              <Button to="/dashboard/visitor" variant="ghostDark" size="lg">
                Preview Dashboards
              </Button>
            </div>
          </div>

          {/* Architectural Blueprint Card (No fake telemetry) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-navy-900/90 p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Platform Blueprint
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white">CrowdWise AI System</h2>
                </div>
                <Badge variant="darkCyan">Full-Stack Ready</Badge>
              </div>

              <div className="mt-5 space-y-3.5">
                {ARCHITECTURE_STAGES.map((stage) => (
                  <div
                    key={stage.phase}
                    className="rounded-xl border border-white/10 bg-navy-950/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-cyan-300">{stage.phase}</span>
                      <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-200">
                        {stage.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-white">{stage.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{stage.stack}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section id="capabilities" className="border-b border-slate-100 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <Badge variant="blue">Core Capabilities</Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-950 sm:text-4xl">
              Built for high-density festivals and public gatherings
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Replace reactive crowd control with structured forecasting modules for visitors,
              event organizers, and platform administrators.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.title} className="p-6 hover:border-blue-200 hover:shadow-md">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-navy-950">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Role-Based Portals Section */}
      <section id="roles" className="bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <Badge variant="cyan">Three User Roles</Badge>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-950 sm:text-4xl">
                Dedicated workspaces for every stakeholder
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Dedicated role portals connected to the Express API, database, and Scikit-learn
                prediction service.
              </p>
            </div>
            <Button to="/register" variant="secondary">
              Create Role Account
            </Button>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {ROLE_LIST.map((role) => {
              const Icon = ROLE_ICON_MAP[role.id]
              const highlights = ROLE_HIGHLIGHTS[role.id] ?? []
              return (
                <Card key={role.id} className="flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-cyan-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant="neutral">{role.badgeText}</Badge>
                    </div>
                    <h3 className="mt-5 text-xl font-bold text-navy-950">{role.label}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{role.summary}</p>

                    <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
                      {highlights.map((point) => (
                        <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-2">
                    <Button to={role.dashboardPath} variant="outline" className="w-full">
                      Open {role.shortLabel} Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Architecture & Stack Section */}
      <section id="architecture" className="border-t border-slate-200/80 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <Badge variant="navy">Technology Stack</Badge>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-950">
                Modular architecture built for scalable phases
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                A modular full-stack architecture combining a React + Vite frontend, Node.js/Express
                API, dual-mode SQLite/DynamoDB storage, Python Scikit-learn models, and AWS SDK v3.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <Card className="p-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-navy-950">
                  <Layers className="h-4 w-4 text-blue-600" />
                  <span>Frontend Layer</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  React.js, Vite, Tailwind CSS, React Router DOM, Lucide Icons, Recharts, and React
                  Leaflet with OpenStreetMap.
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-navy-950">
                  <Cpu className="h-4 w-4 text-cyan-600" />
                  <span>Backend, ML &amp; AWS Cloud</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Node.js &amp; Express.js REST API, Python + Scikit-learn forecasting, SQLite local
                  persistence, and AWS DynamoDB / S3 / SNS SDK integration.
                </p>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
