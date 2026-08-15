export type UserRoleCode =
  | 'ADMIN'
  | 'HSE_MANAGER'
  | 'INSPECTOR'
  | 'AUDITOR'

export type UserStatusFilter =
  | 'all'
  | 'active'
  | 'inactive'

export interface UserRoleSummary {
  code: UserRoleCode
  name: string
}

export interface UserSiteSummary {
  code: string
  name: string
}

export interface UserListItem {
  id: number
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  jobTitle: string | null
  department: string | null
  isActive: boolean

  role: UserRoleSummary
  site: UserSiteSummary
}

export interface UserPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export interface UserFilters {
  page: number
  limit: number
  search?: string
  status: UserStatusFilter
  role?: UserRoleCode
}

export interface UsersResult {
  users: UserListItem[]
  pagination: UserPagination
}

export interface CreateUserPayload {
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  password: string
  jobTitle?: string
  department?: string
  roleCode: UserRoleCode
  siteCode: string
}

export interface UserStatusResult {
  id: number
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  isActive: boolean

  role: UserRoleSummary
}