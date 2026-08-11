export interface AuthRole {
  id: number
  code: string
  name: string
}

export interface AuthSite {
  id: number
  code: string
  name: string
  location: string | null
}

export interface AuthUser {
  id: number
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  jobTitle: string | null
  department: string | null
  isActive: boolean
  role: AuthRole
  site: AuthSite | null
  permissions: string[]
}

export interface ApiResponse<T> {
  success: boolean
  message?: string
  code?: string
  data: T
}

export interface LoginResponseData {
  accessToken: string
  user: AuthUser
}

export interface RefreshResponseData {
  accessToken: string
}

export interface CurrentUserResponseData {
  user: AuthUser
}