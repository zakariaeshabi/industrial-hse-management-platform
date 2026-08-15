export interface SiteSettings {
  id: number
  code: string
  name: string
  location: string
  description: string | null
  isActive: boolean
  updatedAt: string
}

export interface WorkZoneSettings {
  id: number
  code: string
  name: string
  description: string | null
  isActive: boolean
  updatedAt: string
}

export interface ChecklistCategorySettings {
  id: number
  code: string
  name: string
  description: string | null
  isActive: boolean
  updatedAt: string
}

export interface GeneralSettings {
  applicationName: string
  organizationName: string
  defaultPageSize: number
  notificationsEnabled: boolean
  darkModeEnabled: boolean
}

export interface SettingsSnapshot {
  site: SiteSettings
  workZones: WorkZoneSettings[]
  categories: ChecklistCategorySettings[]
  general: GeneralSettings
}

export interface UpdateSiteSettingsPayload {
  code: string
  name: string
  location: string
  description?: string
  isActive: boolean
}

export interface WorkZonePayload {
  code: string
  name: string
  description?: string
  isActive: boolean
}

export interface ChecklistCategorySettingsPayload {
  code: string
  name: string
  description?: string
  isActive: boolean
}

export interface UpdateGeneralSettingsPayload {
  applicationName: string
  organizationName: string
  defaultPageSize: number
  notificationsEnabled: boolean
  darkModeEnabled: boolean
}

export interface WorkZoneOptionsResult {
  workZones: WorkZoneSettings[]
}