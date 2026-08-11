import { api } from './api'

import type { ApiResponse } from '../types/auth'
import type {
  CreateInspectionInput,
  InspectionDetail,
  InspectionDetailResult,
  InspectionFilters,
  InspectionListResult,
  InspectionUserOption,
  InspectionUsersResult,
} from '../types/inspection'

export async function fetchInspections(
  filters: InspectionFilters,
): Promise<InspectionListResult> {
  const response = await api.get<
    ApiResponse<InspectionListResult>
  >('/inspections', {
    params: {
      page: filters.page,
      limit: filters.limit,
      status: filters.status,
      search:
        filters.search?.trim() || undefined,
      siteId: filters.siteId,
      inspectorId: filters.inspectorId,
    },
  })

  return response.data.data
}

export async function fetchInspectionDetail(
  inspectionId: number,
): Promise<InspectionDetail> {
  const response = await api.get<
    ApiResponse<InspectionDetailResult>
  >(`/inspections/${inspectionId}`)

  return response.data.data.inspection
}

export async function fetchActiveInspectors(): Promise<
  InspectionUserOption[]
> {
  const response = await api.get<
    ApiResponse<InspectionUsersResult>
  >('/users', {
    params: {
      page: 1,
      limit: 100,
      status: 'active',
      role: 'INSPECTOR',
    },
  })

  return response.data.data.users
}

export async function createInspection(
  input: CreateInspectionInput,
): Promise<void> {
  await api.post('/inspections', input)
}

export async function startInspection(
  inspectionId: number,
): Promise<void> {
  await api.patch(
    `/inspections/${inspectionId}/start`,
  )
}
export interface SaveInspectionAnswerInput {
  responseBoolean?: boolean
  responseText?: string
  responseNumber?: number
  selectedOptionId?: number
  selectedOptionIds?: number[]
  comment?: string
}

export async function saveInspectionAnswer(
  inspectionId: number,
  questionId: number,
  input: SaveInspectionAnswerInput,
): Promise<void> {
  await api.put(
    `/inspections/${inspectionId}/answers/${questionId}`,
    input,
  )
}
export interface CompleteInspectionInput {
  signatureName: string
  generalObservation?: string
}

export async function completeInspection(
  inspectionId: number,
  input: CompleteInspectionInput,
): Promise<void> {
  await api.patch(
    `/inspections/${inspectionId}/complete`,
    input,
  )
}