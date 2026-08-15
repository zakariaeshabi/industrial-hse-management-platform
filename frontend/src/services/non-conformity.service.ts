import type { ApiResponse } from '../types/auth'
import type {
  CreateNonConformityInput,
  NonConformityDetail,
  NonConformityDetailResult,
  NonConformityFilters,
  NonConformityListResult,
} from '../types/non-conformity'

import { api } from './api'

interface CreatedNonConformityResult {
  nonConformity: {
    id: number
    reference: string
  }
}

export async function fetchNonConformities(
  filters: NonConformityFilters,
): Promise<NonConformityListResult> {
  const response = await api.get<
    ApiResponse<NonConformityListResult>
  >('/non-conformities', {
    params: {
      page: filters.page,
      limit: filters.limit,
      search:
        filters.search?.trim() ||
        undefined,
      status: filters.status,
      severity: filters.severity,
      riskLevel: filters.riskLevel,
      overdue: filters.overdue,
      siteId: filters.siteId,
      assignedToId:
        filters.assignedToId,
    },
  })

  return response.data.data
}

export async function createNonConformity(
  input: CreateNonConformityInput,
) {
  const response = await api.post<
    ApiResponse<CreatedNonConformityResult>
  >('/non-conformities', input)

  return response.data.data.nonConformity
}

export async function fetchNonConformityDetail(
  nonConformityId: number,
): Promise<NonConformityDetail> {
  const response = await api.get<
    ApiResponse<NonConformityDetailResult>
  >(
    `/non-conformities/${nonConformityId}`,
  )

  return response.data.data.nonConformity
}

export interface CloseNonConformityInput {
  rootCause: string
  closureComment: string
}

export async function closeNonConformity(
  nonConformityId: number,
  input: CloseNonConformityInput,
): Promise<void> {
  await api.patch(
    `/non-conformities/${nonConformityId}/close`,
    input,
  )
}