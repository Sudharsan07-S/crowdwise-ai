export const USER_ROLES = {
  VISITOR: 'visitor',
  ORGANIZER: 'organizer',
  ADMIN: 'admin',
}

export const ROLE_METADATA = {
  [USER_ROLES.VISITOR]: {
    id: USER_ROLES.VISITOR,
    label: 'Visitor',
    shortLabel: 'Visitor',
    dashboardPath: '/dashboard/visitor',
    summary: 'Explore upcoming festivals, review predicted peak windows, and plan low-wait entry times.',
    badgeText: 'Attendee Experience',
  },
  [USER_ROLES.ORGANIZER]: {
    id: USER_ROLES.ORGANIZER,
    label: 'Event Organizer',
    shortLabel: 'Organizer',
    dashboardPath: '/dashboard/organizer',
    summary: 'Configure event zones, monitor gate queue estimates, and prepare crowd mitigation workflows.',
    badgeText: 'Operations & Venues',
  },
  [USER_ROLES.ADMIN]: {
    id: USER_ROLES.ADMIN,
    label: 'Administrator',
    shortLabel: 'Admin',
    dashboardPath: '/dashboard/admin',
    summary: 'Oversee platform governance, model integration status, role access, and system readiness.',
    badgeText: 'Platform Governance',
  },
}

export const ROLE_LIST = [
  ROLE_METADATA[USER_ROLES.VISITOR],
  ROLE_METADATA[USER_ROLES.ORGANIZER],
  ROLE_METADATA[USER_ROLES.ADMIN],
]
