import type { ApiResponse } from '../types/auth'
import type {
  ChecklistCategorySettings,
  ChecklistCategorySettingsPayload,
  GeneralSettings,
  SettingsSnapshot,
  SiteSettings,
  UpdateGeneralSettingsPayload,
  UpdateSiteSettingsPayload,
  WorkZoneOptionsResult,
  WorkZonePayload,
  WorkZoneSettings,
} from '../types/settings'
import { api } from './api'

interface UpdateSiteResponse {
  site: SiteSettings
}

interface WorkZoneResponse {
  workZone: WorkZoneSettings
}

interface CategoryResponse {
  category: ChecklistCategorySettings
}

interface GeneralSettingsResponse {
  general: GeneralSettings
}

export async function fetchSettings(): Promise<SettingsSnapshot> {
  const response =
    await api.get<ApiResponse<SettingsSnapshot>>('/settings')

  return response.data.data
}

export async function fetchWorkZoneOptions(): Promise<WorkZoneSettings[]> {
  const response =
    await api.get<ApiResponse<WorkZoneOptionsResult>>(
      '/settings/work-zones/options',
    )

  return response.data.data.workZones
}

export async function updateSiteSettings(
  payload: UpdateSiteSettingsPayload,
): Promise<SiteSettings> {
  const response =
    await api.patch<ApiResponse<UpdateSiteResponse>>(
      '/settings/site',
      payload,
    )

  return response.data.data.site
}

export async function createWorkZone(
  payload: WorkZonePayload,
): Promise<WorkZoneSettings> {
  const response =
    await api.post<ApiResponse<WorkZoneResponse>>(
      '/settings/work-zones',
      payload,
    )

  return response.data.data.workZone
}

export async function updateWorkZone(
  workZoneId: number,
  payload: WorkZonePayload,
): Promise<WorkZoneSettings> {
  const response =
    await api.patch<ApiResponse<WorkZoneResponse>>(
      `/settings/work-zones/${workZoneId}`,
      payload,
    )

  return response.data.data.workZone
}

export async function createChecklistCategorySetting(
  payload: ChecklistCategorySettingsPayload,
): Promise<ChecklistCategorySettings> {
  const response =
    await api.post<ApiResponse<CategoryResponse>>(
      '/settings/categories',
      payload,
    )

  return response.data.data.category
}

export async function updateChecklistCategorySetting(
  categoryId: number,
  payload: ChecklistCategorySettingsPayload,
): Promise<ChecklistCategorySettings> {
  const response =
    await api.patch<ApiResponse<CategoryResponse>>(
      `/settings/categories/${categoryId}`,
      payload,
    )

  return response.data.data.category
}

export async function updateGeneralSettings(
  payload: UpdateGeneralSettingsPayload,
): Promise<GeneralSettings> {
  const response =
    await api.patch<ApiResponse<GeneralSettingsResponse>>(
      '/settings/general',
      payload,
    )

  return response.data.data.general
}

export async function fetchApplicationSettings(): Promise<GeneralSettings> {
  const response =
    await api.get<ApiResponse<GeneralSettingsResponse>>(
      '/settings/application',
    )

  return response.data.data.general
}