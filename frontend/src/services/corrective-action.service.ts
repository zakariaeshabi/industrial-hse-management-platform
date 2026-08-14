import { api } from './api'

import type {
  ApiResponse,
} from '../types/auth'
import type {
  CorrectiveActionAssignee,
  CorrectiveActionDetail,
  CorrectiveActionFilters,
  CorrectiveActionListResult,
  CorrectiveActionProgressResult,
  CreateCorrectiveActionInput,
  CreatedCorrectiveAction,
  UpdateCorrectiveActionProgressInput,
  VerifiedCorrectiveAction,
} from '../types/corrective-action'

interface CorrectiveActionDetailResult {
  correctiveAction: CorrectiveActionDetail
}

interface CreatedCorrectiveActionResult {
  correctiveAction: CreatedCorrectiveAction
}

interface CorrectiveActionProgressResponse {
  correctiveAction: CorrectiveActionProgressResult
}

interface VerifiedCorrectiveActionResult {
  correctiveAction: VerifiedCorrectiveAction
}

interface CorrectiveActionAssigneeListResult {
  users: CorrectiveActionAssignee[]
}

export async function fetchCorrectiveActions(
  filters: CorrectiveActionFilters,
): Promise<CorrectiveActionListResult> {
  const response = await api.get<
    ApiResponse<CorrectiveActionListResult>
  >('/corrective-actions', {
    params: {
      page: filters.page,
      limit: filters.limit,
      search:
        filters.search?.trim() ||
        undefined,
      status: filters.status,
      priority: filters.priority,
      overdue: filters.overdue,
      nonConformityId:
        filters.nonConformityId,
      responsibleId:
        filters.responsibleId,
    },
  })

  return response.data.data
}

export async function fetchCorrectiveActionDetail(
  correctiveActionId: number,
): Promise<CorrectiveActionDetail> {
  const response = await api.get<
    ApiResponse<CorrectiveActionDetailResult>
  >(
    `/corrective-actions/${correctiveActionId}`,
  )

  return response.data.data.correctiveAction
}

export async function createCorrectiveAction(
  input: CreateCorrectiveActionInput,
): Promise<CreatedCorrectiveAction> {
  const response = await api.post<
    ApiResponse<CreatedCorrectiveActionResult>
  >('/corrective-actions', input)

  return response.data.data.correctiveAction
}

export async function updateCorrectiveActionProgress(
  correctiveActionId: number,
  input: UpdateCorrectiveActionProgressInput,
): Promise<CorrectiveActionProgressResult> {
  const response = await api.patch<
    ApiResponse<CorrectiveActionProgressResponse>
  >(
    `/corrective-actions/${correctiveActionId}/progress`,
    input,
  )

  return response.data.data.correctiveAction
}

export async function verifyCorrectiveAction(
  correctiveActionId: number,
): Promise<VerifiedCorrectiveAction> {
  const response = await api.patch<
    ApiResponse<VerifiedCorrectiveActionResult>
  >(
    `/corrective-actions/${correctiveActionId}/verify`,
  )

  return response.data.data.correctiveAction
}

export async function fetchCorrectiveActionAssignees():
  Promise<CorrectiveActionAssignee[]> {
  const response = await api.get<
    ApiResponse<CorrectiveActionAssigneeListResult>
  >('/users', {
    params: {
      page: 1,
      limit: 100,
      status: 'active',
    },
  })

  return response.data.data.users
}