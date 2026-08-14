import { api } from './api'

import type {
  ApiResponse,
} from '../types/auth'
import type {
  CreateIncidentInput,
  IncidentDetail,
  IncidentDetailResult,
  IncidentFilters,
  IncidentListResult,
  UpdateIncidentStatusInput,
} from '../types/incident'

interface CreatedIncidentResult {
  incident: {
    id: number
    reference: string
  }
}

export async function fetchIncidents(
  filters: IncidentFilters,
): Promise<IncidentListResult> {
  const response = await api.get<
    ApiResponse<IncidentListResult>
  >('/incidents', {
    params: {
      page: filters.page,
      limit: filters.limit,
      search:
        filters.search?.trim() ||
        undefined,
      status: filters.status,
      incidentType:
        filters.incidentType,
      riskLevel: filters.riskLevel,
      siteId: filters.siteId,
      assignedToId:
        filters.assignedToId,
    },
  })

  return response.data.data
}

export async function fetchIncidentDetail(
  incidentId: number,
): Promise<IncidentDetail> {
  const response = await api.get<
    ApiResponse<IncidentDetailResult>
  >(`/incidents/${incidentId}`)

  return response.data.data.incident
}

export async function createIncident(
  input: CreateIncidentInput,
): Promise<{
  id: number
  reference: string
}> {
  const response = await api.post<
    ApiResponse<CreatedIncidentResult>
  >('/incidents', input)

  return response.data.data.incident
}

export async function updateIncidentStatus(
  incidentId: number,
  input: UpdateIncidentStatusInput,
): Promise<void> {
  await api.patch(
    `/incidents/${incidentId}/status`,
    input,
  )
}

export async function closeIncident(
  incidentId: number,
): Promise<void> {
  await api.patch(
    `/incidents/${incidentId}/close`,
  )
}

export interface IncidentAssigneeOption {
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

interface IncidentAssigneeListResult {
  users: IncidentAssigneeOption[]
}

export async function fetchIncidentAssignees():
  Promise<IncidentAssigneeOption[]> {
  const response = await api.get<
    ApiResponse<IncidentAssigneeListResult>
  >('/users', {
    params: {
      page: 1,
      limit: 100,
      status: 'active',
    },
  })

  return response.data.data.users
}