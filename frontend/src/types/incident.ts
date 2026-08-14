export type IncidentType =
  | 'ACCIDENT'
  | 'NEAR_MISS'
  | 'HAZARD'
  | 'ENVIRONMENTAL'
  | 'OTHER'

export type IncidentStatus =
  | 'REPORTED'
  | 'UNDER_INVESTIGATION'
  | 'ACTION_REQUIRED'
  | 'RESOLVED'
  | 'CLOSED'

export type IncidentRiskLevel =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

export interface IncidentPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export interface IncidentSiteSummary {
  id: number
  code: string
  name: string
}

export interface IncidentUserSummary {
  id: number
  firstName: string
  lastName: string
}

export interface IncidentListItem {
  id: number
  reference: string
  title: string
  description: string
  incidentType: IncidentType
  severity: number
  probability: number
  riskScore: number
  riskLevel: IncidentRiskLevel
  area: string | null
  occurredAt: string
  status: IncidentStatus
  immediateActions: string | null

  site: IncidentSiteSummary
  reportedBy: IncidentUserSummary
  assignedTo: IncidentUserSummary | null

  createdAt: string
  updatedAt: string
}

export interface IncidentFilters {
  page: number
  limit: number
  search?: string
  status: IncidentStatus | 'all'
  incidentType: IncidentType | 'all'
  riskLevel: IncidentRiskLevel | 'all'
  siteId?: number
  assignedToId?: number
}

export interface IncidentListResult {
  incidents: IncidentListItem[]
  pagination: IncidentPagination
}

export interface IncidentUserDetail {
  id: number
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
}

export interface IncidentDetail {
  id: number
  reference: string
  title: string
  description: string
  incidentType: IncidentType
  severity: number
  probability: number
  riskScore: number
  riskLevel: IncidentRiskLevel
  area: string | null
  occurredAt: string
  status: IncidentStatus
  immediateActions: string | null
  rootCause: string | null
  resolvedAt: string | null

  site: {
    id: number
    code: string
    name: string
    location: string | null
  }

  reportedBy: IncidentUserDetail
  assignedTo: IncidentUserDetail | null

  createdAt: string
  updatedAt: string
}

export interface IncidentDetailResult {
  incident: IncidentDetail
}

export interface CreateIncidentInput {
  reference: string
  title: string
  description: string
  incidentType: IncidentType
  severity: number
  probability: number
  siteId: number
  area?: string
  occurredAt: string
  assignedToId?: number
  immediateActions?: string
}

export type UpdatableIncidentStatus =
  | 'UNDER_INVESTIGATION'
  | 'ACTION_REQUIRED'
  | 'RESOLVED'

export interface UpdateIncidentStatusInput {
  status: UpdatableIncidentStatus
  rootCause?: string
  immediateActions?: string
}