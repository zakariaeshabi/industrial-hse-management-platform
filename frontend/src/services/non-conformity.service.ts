import type { ApiResponse } from '../types/auth'
import type {
  NonConformityFilters,
  NonConformityListResult,
} from '../types/non-conformity'
import { api } from './api'

export async function fetchNonConformities(
  filters: NonConformityFilters,
): Promise<NonConformityListResult> {
  const response = await api.get<ApiResponse<NonConformityListResult>>(
    '/non-conformities',
    {
      params: {
        page: filters.page,
        limit: filters.limit,
        search: filters.search?.trim() || undefined,
        status: filters.status,
        severity: filters.severity,
        riskLevel: filters.riskLevel,
        overdue: filters.overdue,
        siteId: filters.siteId,
        assignedToId: filters.assignedToId,
      },
    },
  )

  return response.data.data
}
