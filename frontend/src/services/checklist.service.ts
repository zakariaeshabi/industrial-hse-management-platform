import { api } from './api'

import type { ApiResponse } from '../types/auth'
import type {
  ChecklistCategoriesResult,
  ChecklistCategory,
  ChecklistDetail,
  ChecklistDetailResult,
  ChecklistFilters,
  ChecklistListResult,
  CreateChecklistInput,
} from '../types/checklist'

export async function fetchChecklists(
  filters: ChecklistFilters,
): Promise<ChecklistListResult> {
  const response = await api.get<
    ApiResponse<ChecklistListResult>
  >('/checklists', {
    params: {
      page: filters.page,
      limit: filters.limit,
      status: filters.status,
      search:
        filters.search?.trim() || undefined,
      category:
        filters.category || undefined,
    },
  })

  return response.data.data
}

export async function fetchChecklistCategories(): Promise<
  ChecklistCategory[]
> {
  const response = await api.get<
    ApiResponse<ChecklistCategoriesResult>
  >('/checklists/categories')

  return response.data.data.categories
}

export async function fetchChecklistDetail(
  checklistId: number,
): Promise<ChecklistDetail> {
  const response = await api.get<
    ApiResponse<ChecklistDetailResult>
  >(`/checklists/${checklistId}`)

  return response.data.data.checklist
}

export async function createChecklist(
  input: CreateChecklistInput,
): Promise<void> {
  await api.post('/checklists', input)
}

export async function publishChecklist(
  checklistId: number,
): Promise<void> {
  await api.patch(
    `/checklists/${checklistId}/publish`,
  )
}

export async function archiveChecklist(
  checklistId: number,
): Promise<void> {
  await api.patch(
    `/checklists/${checklistId}/archive`,
  )
}