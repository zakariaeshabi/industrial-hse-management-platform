import type {
  NonConformityRiskLevel,
  NonConformitySeverity,
  NonConformityStatus,
} from './non-conformity'

export type CorrectiveActionPriority =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL'

export type CorrectiveActionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'PENDING_VERIFICATION'
  | 'COMPLETED'
  | 'CANCELLED'

export interface CorrectiveActionPerson {
  id: number
  employeeNumber?: string
  firstName: string
  lastName: string
  email?: string
}

export interface CorrectiveActionSite {
  id: number
  code: string
  name: string
  location?: string | null
}

export interface CorrectiveActionNonConformity {
  id: number
  reference: string
  title: string
  status: NonConformityStatus
}

export interface CorrectiveActionListItem {
  id: number
  reference: string
  title: string
  description: string
  priority: CorrectiveActionPriority
  dueDate: string
  status: CorrectiveActionStatus
  progressPercent: number
  completionNotes: string | null
  completedAt: string | null
  verifiedAt: string | null
  createdAt: string
  updatedAt: string
  isOverdue: boolean

  nonConformity: CorrectiveActionNonConformity
  site: CorrectiveActionSite
  responsible: CorrectiveActionPerson
  createdBy: CorrectiveActionPerson
  verifiedBy: CorrectiveActionPerson | null
}

export interface CorrectiveActionPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export interface CorrectiveActionListResult {
  correctiveActions: CorrectiveActionListItem[]
  pagination: CorrectiveActionPagination
}

export interface CorrectiveActionFilters {
  page: number
  limit: number
  search?: string

  status:
    | 'all'
    | CorrectiveActionStatus

  priority:
    | 'all'
    | CorrectiveActionPriority

  overdue:
    | 'all'
    | 'yes'
    | 'no'

  nonConformityId?: number
  responsibleId?: number
}

export interface CorrectiveActionDetail {
  id: number
  reference: string
  title: string
  description: string
  priority: CorrectiveActionPriority
  dueDate: string
  status: CorrectiveActionStatus
  progressPercent: number
  completionNotes: string | null
  completedAt: string | null
  verifiedAt: string | null
  createdAt: string
  updatedAt: string
  isOverdue: boolean

  nonConformity: {
    id: number
    reference: string
    title: string
    severity: NonConformitySeverity
    riskLevel: NonConformityRiskLevel
    status: NonConformityStatus
    dueDate: string | null
  }

  site: {
    id: number
    code: string
    name: string
    location: string | null
  }

  responsible: {
    id: number
    employeeNumber: string
    firstName: string
    lastName: string
    email: string
  }

  createdBy: {
    id: number
    employeeNumber: string
    firstName: string
    lastName: string
    email: string
  }

  verifiedBy: {
    id: number
    employeeNumber: string | null
    firstName: string | null
    lastName: string | null
    email: string | null
  } | null
}

export interface CreateCorrectiveActionInput {
  reference: string
  nonConformityId: number
  title: string
  description: string
  priority: CorrectiveActionPriority
  responsibleId: number
  dueDate: string
}

export interface CreatedCorrectiveAction {
  id: number
  reference: string
  title: string
  description: string
  priority: CorrectiveActionPriority
  dueDate: string
  status: CorrectiveActionStatus
  progressPercent: number
  createdAt: string
  updatedAt: string
  createdBy: number

  nonConformity: {
    id: number
    reference: string
    status: NonConformityStatus
  }

  responsible: {
    id: number
    employeeNumber: string
    firstName: string
    lastName: string
    email: string
  }
}

export interface UpdateCorrectiveActionProgressInput {
  progressPercent: number
  completionNotes?: string
}

export interface CorrectiveActionProgressResult {
  id: number
  reference: string
  status: CorrectiveActionStatus
  progressPercent: number
  completionNotes: string | null
  completedAt: string | null
  updatedAt: string

  nonConformity: {
    id: number
    reference: string
    status: NonConformityStatus
  }

  responsible: {
    id: number
    employeeNumber: string
    firstName: string
    lastName: string
  }
}

export interface VerifiedCorrectiveAction {
  id: number
  reference: string
  status: CorrectiveActionStatus
  progressPercent: number
  completedAt: string | null
  verifiedAt: string
  updatedAt: string

  nonConformity: {
    id: number
    reference: string
    status: NonConformityStatus
  }

  verifiedBy: {
    id: number
    employeeNumber: string
    firstName: string
    lastName: string
  }
}

export interface CorrectiveActionAssignee {
  id: number
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  jobTitle: string | null
  department: string | null
  isActive: boolean

  role: {
    code: string
    name: string
  }

  site: {
    code: string
    name: string
  }
}