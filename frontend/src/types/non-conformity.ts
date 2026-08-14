export type NonConformitySeverity =
  | 'MINOR'
  | 'MAJOR'
  | 'CRITICAL'

export type NonConformityRiskLevel =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

export type NonConformityStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'PENDING_VERIFICATION'
  | 'CLOSED'
  | 'CANCELLED'

export interface NonConformityFilters {
  page: number
  limit: number
  search?: string
  status: NonConformityStatus | 'all'
  severity:
    | NonConformitySeverity
    | 'all'
  riskLevel:
    | NonConformityRiskLevel
    | 'all'
  overdue: 'all' | 'yes' | 'no'
  siteId?: number
  assignedToId?: number
}

export interface NonConformitySite {
  id: number
  code: string
  name: string
}

export interface NonConformityUserSummary {
  id: number
  firstName: string
  lastName: string
}

export interface NonConformityListItem {
  id: number
  reference: string
  title: string
  description: string
  requirementReference: string | null
  severity: NonConformitySeverity
  riskLevel: NonConformityRiskLevel
  area: string | null
  dueDate: string | null
  status: NonConformityStatus
  isOverdue: boolean

  inspection: {
    id: number
    reference: string | null
  } | null

  incident: {
    id: number
    reference: string | null
  } | null

  site: NonConformitySite
  detectedBy: NonConformityUserSummary
  assignedTo:
    | NonConformityUserSummary
    | null

  createdAt: string
  updatedAt: string
}

export interface NonConformityListResult {
  nonConformities:
    NonConformityListItem[]

  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasPreviousPage: boolean
    hasNextPage: boolean
  }
}

export interface CreateNonConformityInput {
  reference: string
  siteId: number
  title: string
  description: string
  requirementReference?: string
  severity: NonConformitySeverity
  riskLevel: NonConformityRiskLevel
  area?: string
  assignedToId?: number
  dueDate?: string
}

export interface NonConformityPersonDetail {
  id: number
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
}

export interface NonConformityDetail {
  id: number
  reference: string
  title: string
  description: string
  requirementReference: string | null
  severity: NonConformitySeverity
  riskLevel: NonConformityRiskLevel
  area: string | null
  dueDate: string | null
  status: NonConformityStatus
  rootCause: string | null
  closureComment: string | null
  closedAt: string | null
  createdAt: string
  updatedAt: string

  site: {
    id: number
    code: string
    name: string
    location: string | null
  }

  inspection: {
    id: number
    reference: string | null
    title: string | null
    status: string | null
  } | null

  incident: {
    id: number
    reference: string | null
    title: string | null
    status: string | null
  } | null

  detectedBy:
    NonConformityPersonDetail

  assignedTo:
    | NonConformityPersonDetail
    | null

  closedBy:
    | NonConformityPersonDetail
    | null
}

export interface NonConformityDetailResult {
  nonConformity: NonConformityDetail
}